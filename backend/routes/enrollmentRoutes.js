const express = require("express");
const mongoose = require("mongoose");

const Enrollment = require("../models/Enrollment");
const User = require("../models/User");
const Batch = require("../models/Batch");
const Attendance = require("../models/Attendance");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

// Only administrators can manage enrollments
router.use(authenticate, authorize("admin"));


// VALIDATE MONGODB ID

function isValidId(id) {
    return mongoose.isValidObjectId(id);
}


// HANDLE ERRORS

function handleError(error, res) {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Student is already enrolled in this batch"
        });
    }

    if (error.name === "ValidationError" ||
        error.name === "CastError") {
        return res.status(400).json({
            message: error.message
        });
    }

    console.error(error);

    return res.status(500).json({
        message: "Internal server error"
    });
}


// POPULATE ENROLLMENT DETAILS

function populateEnrollment(query) {
    return query
        .populate("student", "name email phone role")
        .populate({
            path: "batch",
            populate: [
                {
                    path: "course",
                    select: "name code duration fee status"
                },
                {
                    path: "trainer",
                    select: "name email"
                }
            ]
        });
}


// VALIDATE ENROLLMENT

async function validateEnrollment(
    studentId,
    batchId,
    status,
    excludeId = null
) {
    if (!isValidId(studentId) ||
        !isValidId(batchId)) {
        return "Invalid student or batch ID";
    }

    if (!["Active", "Completed", "Cancelled"].includes(status)) {
        return "Invalid enrollment status";
    }

    const student = await User.findOne({
        _id: studentId,
        role: "student"
    });

    if (!student) {
        return "Student not found";
    }

    const batch = await Batch.findById(batchId);

    if (!batch) {
        return "Batch not found";
    }

    if (batch.status === "Completed" &&
        status === "Active") {
        return "Cannot enroll students in a completed batch";
    }

    // Check duplicate enrollment

    const duplicateQuery = {
        student: studentId,
        batch: batchId
    };

    if (excludeId) {
        duplicateQuery._id = { $ne: excludeId };
    }

    const existingEnrollment =
        await Enrollment.findOne(duplicateQuery);

    if (existingEnrollment) {
        return "Student is already enrolled in this batch";
    }

    // Check batch capacity

    if (status === "Active") {
        const capacityQuery = {
            batch: batchId,
            status: "Active"
        };

        if (excludeId) {
            capacityQuery._id = { $ne: excludeId };
        }

        const enrolledCount =
            await Enrollment.countDocuments(capacityQuery);

        if (enrolledCount >= batch.capacity) {
            return "Batch capacity is full";
        }
    }

    return null;
}


// CREATE ENROLLMENT

router.post("/", async (req, res) => {
    try {
        const {
            student,
            batch,
            enrollmentDate,
            status = "Active"
        } = req.body;

        if (!student || !batch) {
            return res.status(400).json({
                message: "Student and batch are required"
            });
        }

        const validationError = await validateEnrollment(
            student,
            batch,
            status
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const enrollment = await Enrollment.create({
            student,
            batch,
            enrollmentDate: enrollmentDate || new Date(),
            status
        });

        const result = await populateEnrollment(
            Enrollment.findById(enrollment._id)
        );

        res.status(201).json({
            message: "Enrollment created successfully",
            enrollment: result
        });

    } catch (error) {
        handleError(error, res);
    }
});


// GET ALL ENROLLMENTS

router.get("/", async (req, res) => {
    try {
        const enrollments = await populateEnrollment(
            Enrollment.find().sort({ createdAt: -1 })
        );

        res.status(200).json({
            count: enrollments.length,
            enrollments
        });

    } catch (error) {
        handleError(error, res);
    }
});


// GET SINGLE ENROLLMENT

router.get("/:id", async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid enrollment ID"
            });
        }

        const enrollment = await populateEnrollment(
            Enrollment.findById(req.params.id)
        );

        if (!enrollment) {
            return res.status(404).json({
                message: "Enrollment not found"
            });
        }

        res.status(200).json({
            enrollment
        });

    } catch (error) {
        handleError(error, res);
    }
});


// UPDATE ENROLLMENT

router.put("/:id", async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid enrollment ID"
            });
        }

        const enrollment = await Enrollment.findById(
            req.params.id
        );

        if (!enrollment) {
            return res.status(404).json({
                message: "Enrollment not found"
            });
        }

        const student =
            req.body.student ?? enrollment.student;

        const batch =
            req.body.batch ?? enrollment.batch;

        const status =
            req.body.status ?? enrollment.status;

        const enrollmentDate =
            req.body.enrollmentDate ??
            enrollment.enrollmentDate;

        // Prevent changing student or batch if attendance exists

const studentChanged =
    String(student) !== String(enrollment.student);

const batchChanged =
    String(batch) !== String(enrollment.batch);

if (studentChanged || batchChanged) {

    const attendanceExists = await Attendance.exists({
    "records.studentId": enrollment.student,
    batchId: enrollment.batch
});

    if (attendanceExists) {
        return res.status(409).json({
            message: "Cannot change the student or batch because attendance history exists."
        });
    }
}

        const validationError = await validateEnrollment(
            student,
            batch,
            status,
            enrollment._id
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        enrollment.student = student;
        enrollment.batch = batch;
        enrollment.status = status;
        enrollment.enrollmentDate = enrollmentDate;

        await enrollment.save();

        const result = await populateEnrollment(
            Enrollment.findById(enrollment._id)
        );

        res.status(200).json({
            message: "Enrollment updated successfully",
            enrollment: result
        });

    } catch (error) {
        handleError(error, res);
    }
});

// DELETE ENROLLMENT

router.delete("/:id", async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid enrollment ID"
            });
        }

        const enrollment = await Enrollment.findById(
            req.params.id
        );

        if (!enrollment) {
            return res.status(404).json({
                message: "Enrollment not found"
            });
        }

        // Check existing attendance history

        const attendanceExists = await Attendance.exists({
    "records.studentId": enrollment.student,
    batchId: enrollment.batch
});

        if (attendanceExists) {
            return res.status(409).json({
                message: "Cannot delete this enrollment because attendance history exists. Change the status to Cancelled instead."
            });
        }

        await enrollment.deleteOne();

        res.status(200).json({
            message: "Enrollment deleted successfully"
        });

    } catch (error) {
        handleError(error, res);
    }
});

module.exports = router;