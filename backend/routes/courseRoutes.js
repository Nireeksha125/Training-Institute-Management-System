const express = require("express");
const mongoose = require("mongoose");

const Course = require("../models/Course");
const Batch = require("../models/Batch");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

// Only administrators can manage courses
router.use(authenticate, authorize("admin"));

// Format course response
const formatCourse = (course) => ({
    id: course._id,
    name: course.name,
    code: course.code,
    description: course.description,
    duration: course.duration,
    fee: course.fee,
    status: course.status,
    createdAt: course.createdAt
});

// Validate course details
const validateCourse = (data) => {
    const { name, code, description, duration, fee, status } = data;

    const validText = (value) =>
        typeof value === "string" && value.trim().length > 0;

    if (![name, code, description].every(validText)) {
        return "Name, code and description are required";
    }

    if (
        typeof duration !== "number" ||
        !Number.isInteger(duration) ||
        duration < 1
    ) {
        return "Duration must be a positive whole number";
    }

    if (
        typeof fee !== "number" ||
        !Number.isFinite(fee) ||
        fee < 0
    ) {
        return "Fee must be a valid non-negative number";
    }

    if (!["Active", "Inactive"].includes(status)) {
        return "Invalid course status";
    }

    return null;
};

// Handle database errors
const handleError = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Course code already exists"
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Invalid course details"
        });
    }

    console.error(error.message);

    return res.status(500).json({
        message: "Internal server error"
    });
};


// 1. CREATE COURSE

router.post("/", async (req, res) => {
    try {
        const {
            name,
            code,
            description,
            duration,
            fee,
            status = "Active"
        } = req.body;

        const data = {
            name,
            code,
            description,
            duration,
            fee,
            status
        };

        const validationError = validateCourse(data);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const normalizedCode = code.trim().toUpperCase();

        const existingCourse = await Course.findOne({
            code: normalizedCode
        });

        if (existingCourse) {
            return res.status(409).json({
                message: "Course code already exists"
            });
        }

        const course = await Course.create({
            name: name.trim(),
            code: normalizedCode,
            description: description.trim(),
            duration,
            fee,
            status
        });

        res.status(201).json({
            message: "Course created successfully",
            course: formatCourse(course)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 2. GET ALL COURSES

router.get("/", async (req, res) => {
    try {
        const courses = await Course.find()
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: courses.length,
            courses: courses.map(formatCourse)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 3. UPDATE COURSE

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid course ID"
            });
        }

        const {
            name,
            code,
            description,
            duration,
            fee,
            status
        } = req.body;

        const validationError = validateCourse(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const course = await Course.findById(id);

        if (!course) {
            return res.status(404).json({
                message: "Course not found"
            });
        }

        const normalizedCode = code.trim().toUpperCase();

        const existingCourse = await Course.findOne({
            code: normalizedCode,
            _id: { $ne: id }
        });

        if (existingCourse) {
            return res.status(409).json({
                message: "Course code already exists"
            });
        }

        course.name = name.trim();
        course.code = normalizedCode;
        course.description = description.trim();
        course.duration = duration;
        course.fee = fee;
        course.status = status;

        await course.save();

        res.status(200).json({
            message: "Course updated successfully",
            course: formatCourse(course)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 4. DELETE COURSE

router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid course ID"
            });
        }

        const course = await Course.findById(id);

        if (!course) {
            return res.status(404).json({
                message: "Course not found"
            });
        }

        // Check whether the course has associated batches
        const linkedBatch = await Batch.exists({
            course: id
        });

        if (linkedBatch) {
            return res.status(409).json({
                message: "Cannot delete this course because it is assigned to one or more batches"
            });
        }

        await Course.findByIdAndDelete(id);

        res.status(200).json({
            message: "Course deleted successfully"
        });

    } catch (error) {
        handleError(error, res);
    }
});

module.exports = router;