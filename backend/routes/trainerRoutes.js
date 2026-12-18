const express = require("express");

const Batch = require("../models/Batch");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");
const {
    populateAttendance,
    flattenAttendance
} = require("../utils/attendanceHelper");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

// Only trainers can access these routes
router.use(authenticate, authorize("trainer"));

// TRAINER DASHBOARD

router.get("/dashboard", async (req, res) => {
    try {
        const trainerId = req.user.id;

        // Get assigned batches
        const batches = await Batch.find({
            trainer: trainerId
        })
        .populate("course")
        .sort({ createdAt: -1 });

        const batchIds = batches.map(batch => batch._id);

        // Get enrolled students
        const enrollments = await Enrollment.find({
            batch: { $in: batchIds },
            status: "Active"
        })
        .populate("student", "name email phone")
        .populate({
            path: "batch",
            populate: {
                path: "course",
                select: "name code"
            }
        });

        // Get attendance records
const attendanceDocuments = await populateAttendance(
    Attendance.find({
        batchId: { $in: batchIds }
    }).sort({ date: -1 })
);

const attendance = flattenAttendance(attendanceDocuments);

        const totalStudents = new Set(
            enrollments
                .filter(item => item.student)
                .map(item => item.student._id.toString())
        ).size;

        const totalCourses = new Set(
            batches
                .filter(batch => batch.course)
                .map(batch => batch.course._id.toString())
        ).size;

        const present = attendance.filter(
            item => item.status === "Present"
        ).length;

        const absent = attendance.filter(
            item => item.status === "Absent"
        ).length;

        const percentage = attendance.length
    ? Number(
        (present / attendance.length * 100).toFixed(1)
    )
    : 0;

        res.status(200).json({
            statistics: {
                totalBatches: batches.length,
                totalCourses,
                totalStudents,
                totalAttendance: attendance.length,
                present,
                absent,
                percentage
            },
            batches,
            enrollments,
            attendance
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load trainer dashboard"
        });
    }
});

module.exports = router;