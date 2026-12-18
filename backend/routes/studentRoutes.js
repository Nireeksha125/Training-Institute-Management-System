const express = require("express");

const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");
const {
    populateAttendance,
    flattenAttendance
} = require("../utils/attendanceHelper");

const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

// Only students can access these routes
router.use(authenticate, authorize("student"));

// STUDENT DASHBOARD

router.get("/dashboard", async (req, res) => {
    try {
        const studentId = req.user.id;

        // Get student profile
        const profile = await User.findOne({
            _id: studentId,
            role: "student"
        }).select("name email phone role createdAt");

        if (!profile) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        // Get student's enrollments
        const enrollments = await Enrollment.find({
            student: studentId
        })
        .populate({
            path: "batch",
            populate: [
                {
                    path: "course"
                },
                {
                    path: "trainer",
                    select: "name email phone"
                }
            ]
        })
        .sort({ createdAt: -1 });

        // Get student's attendance
const attendanceDocuments = await populateAttendance(
    Attendance.find({
        "records.studentId": studentId
    }).sort({ date: -1 })
);

const attendance = flattenAttendance(
    attendanceDocuments,
    studentId
);

        // Active enrollments
        const activeEnrollments = enrollments.filter(
            item => item.status === "Active"
        );

        // Unique active courses
        const totalCourses = new Set(
            activeEnrollments
                .filter(item => item.batch?.course)
                .map(item =>
                    item.batch.course._id.toString()
                )
        ).size;

        // Unique active batches
        const totalBatches = new Set(
            activeEnrollments
                .filter(item => item.batch)
                .map(item =>
                    item.batch._id.toString()
                )
        ).size;

        // Completed enrollments
        const completedEnrollments = enrollments.filter(
            item => item.status === "Completed"
        ).length;

        // Attendance statistics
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

        // Send dashboard data
        res.status(200).json({
            profile,

            statistics: {
                totalCourses,
                totalBatches,
                totalEnrollments: enrollments.length,
                activeEnrollments: activeEnrollments.length,
                completedEnrollments,
                totalAttendance: attendance.length,
                present,
                absent,
                percentage
            },

            enrollments,
            attendance
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to load student dashboard"
        });
    }
});

module.exports = router;