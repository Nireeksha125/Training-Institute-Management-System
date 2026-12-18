const express = require("express");
const mongoose = require("mongoose");

const Batch = require("../models/Batch");
const Course = require("../models/Course");
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

// Only administrators can manage batches
router.use(authenticate, authorize("admin"));


// FORMAT BATCH RESPONSE

const formatBatch = (batch) => ({
    id: batch._id,
    name: batch.name,
    code: batch.code,
    course: batch.course,
    trainer: batch.trainer,
    startDate: batch.startDate,
    endDate: batch.endDate,
    timing: batch.timing,
    capacity: batch.capacity,
    status: batch.status,
    createdAt: batch.createdAt
});


// VALIDATE BATCH DETAILS

const validateBatch = async (data, existingBatch = null) => {

    const {
        name,
        code,
        course,
        trainer,
        startDate,
        endDate,
        timing,
        capacity,
        status
    } = data;

    const validText = (value) =>
        typeof value === "string" &&
        value.trim().length > 0;

    if (![name, code, timing].every(validText)) {
        return "Batch name, code and timing are required";
    }

    if (
        !mongoose.isValidObjectId(course) ||
        !mongoose.isValidObjectId(trainer)
    ) {
        return "Please select a valid course and trainer";
    }

    if (!startDate || !endDate) {
        return "Start date and end date are required";
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())
    ) {
        return "Please enter valid dates";
    }

    if (end <= start) {
        return "End date must be after start date";
    }

    if (
        !Number.isInteger(capacity) ||
        capacity < 1
    ) {
        return "Capacity must be a positive whole number";
    }

    if (
        !["Upcoming", "Ongoing", "Completed"]
            .includes(status)
    ) {
        return "Invalid batch status";
    }

    // Check whether the course exists

    const selectedCourse = await Course.findById(course);

    if (!selectedCourse) {
        return "Selected course does not exist";
    }

    const sameCourse =
        existingBatch &&
        String(existingBatch.course) === String(course);

    if (
        selectedCourse.status !== "Active" &&
        !sameCourse
    ) {
        return "Please select an active course";
    }

    // Check whether the selected user is a trainer

    const selectedTrainer = await User.findOne({
        _id: trainer,
        role: "trainer"
    });

    if (!selectedTrainer) {
        return "Selected trainer does not exist";
    }

    return null;
};


// HANDLE DATABASE ERRORS

const handleError = (error, res) => {

    if (error.code === 11000) {
        return res.status(409).json({
            message: "Batch code already exists"
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Invalid batch details"
        });
    }

    console.error(error.message);

    return res.status(500).json({
        message: "Internal server error"
    });
};


// 1. CREATE BATCH

router.post("/", async (req, res) => {

    try {

        const {
            name,
            code,
            course,
            trainer,
            startDate,
            endDate,
            timing,
            capacity,
            status = "Upcoming"
        } = req.body;

        const data = {
            name,
            code,
            course,
            trainer,
            startDate,
            endDate,
            timing,
            capacity,
            status
        };

        const validationError = await validateBatch(data);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const normalizedCode = code.trim().toUpperCase();

        const existingBatch = await Batch.findOne({
            code: normalizedCode
        });

        if (existingBatch) {
            return res.status(409).json({
                message: "Batch code already exists"
            });
        }

        const batch = await Batch.create({
            name: name.trim(),
            code: normalizedCode,
            course,
            trainer,
            startDate,
            endDate,
            timing: timing.trim(),
            capacity,
            status
        });

        await batch.populate("course", "name code status");
        await batch.populate("trainer", "name email");

        res.status(201).json({
            message: "Batch created successfully",
            batch: formatBatch(batch)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 2. GET ALL BATCHES

router.get("/", async (req, res) => {

    try {

        const batches = await Batch.find()
            .populate("course", "name code status")
            .populate("trainer", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: batches.length,
            batches: batches.map(formatBatch)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 3. UPDATE BATCH

router.put("/:id", async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid batch ID"
            });
        }

        const batch = await Batch.findById(id);

        if (!batch) {
            return res.status(404).json({
                message: "Batch not found"
            });
        }

        const validationError =
            await validateBatch(req.body, batch);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const {
            name,
            code,
            course,
            trainer,
            startDate,
            endDate,
            timing,
            capacity,
            status
        } = req.body;

        const normalizedCode = code.trim().toUpperCase();

        const existingBatch = await Batch.findOne({
            code: normalizedCode,
            _id: { $ne: id }
        });

        if (existingBatch) {
            return res.status(409).json({
                message: "Batch code already exists"
            });
        }

        batch.name = name.trim();
        // PREVENT CAPACITY BELOW ACTIVE ENROLLMENTS

const activeStudentCount = await Enrollment.countDocuments({
    batch: id,
    status: "Active"
});

if (capacity < activeStudentCount) {
    return res.status(409).json({
        message: `Capacity cannot be less than ${activeStudentCount} actively enrolled students`
    });
}


// PREVENT COURSE CHANGE WHEN ENROLLMENT HISTORY EXISTS

if (String(batch.course) !== String(course)) {

    const linkedEnrollment = await Enrollment.exists({
        batch: id
    });

    const linkedAttendance = await Attendance.exists({
    batchId: id
});

    if (linkedEnrollment || linkedAttendance) {
        return res.status(409).json({
            message: "Cannot change the course because enrollment or attendance history exists"
        });
    }
}


// PROTECT EXISTING ATTENDANCE DATES

const start = new Date(startDate);
const end = new Date(endDate);

start.setUTCHours(0, 0, 0, 0);
end.setUTCHours(23, 59, 59, 999);

const invalidAttendance = await Attendance.exists({
    batchId: id,
    $or: [
        { date: { $lt: start } },
        { date: { $gt: end } }
    ]
});

if (invalidAttendance) {
    return res.status(409).json({
        message: "Batch dates cannot exclude existing attendance records"
    });
}
        batch.code = normalizedCode;
        batch.course = course;
        batch.trainer = trainer;
        batch.startDate = startDate;
        batch.endDate = endDate;
        batch.timing = timing.trim();
        batch.capacity = capacity;
        batch.status = status;

        await batch.save();

        await batch.populate("course", "name code status");
        await batch.populate("trainer", "name email");

        res.status(200).json({
            message: "Batch updated successfully",
            batch: formatBatch(batch)
        });

    } catch (error) {
        handleError(error, res);
    }
});

// 4. DELETE BATCH

router.delete("/:id", async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid batch ID"
            });
        }

        const batch = await Batch.findById(id);

        if (!batch) {
            return res.status(404).json({
                message: "Batch not found"
            });
        }

        // Check existing enrollments
        const linkedEnrollment = await Enrollment.exists({
            batch: id
        });

        if (linkedEnrollment) {
            return res.status(409).json({
                message: "Cannot delete this batch because students are enrolled or enrollment history exists"
            });
        }

        // Check existing attendance records
        const linkedAttendance = await Attendance.exists({
    batchId: id
});

        if (linkedAttendance) {
            return res.status(409).json({
                message: "Cannot delete this batch because attendance records exist"
            });
        }

        await Batch.findByIdAndDelete(id);

        res.status(200).json({
            message: "Batch deleted successfully"
        });

    } catch (error) {
        handleError(error, res);
    }
});


module.exports = router;