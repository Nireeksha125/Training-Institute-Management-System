const express = require("express");
const mongoose = require("mongoose");

const Attendance = require("../models/Attendance");
const Enrollment = require("../models/Enrollment");
const Batch = require("../models/Batch");

const authenticate = require("../middleware/authMiddleware");

const {
    populateAttendance,
    flattenAttendance
} = require("../utils/attendanceHelper");

const router = express.Router();

const statuses = ["Present", "Absent"];

router.use(authenticate);

// ROLE-BASED ACCESS

router.use((req, res, next) => {
    if (
        req.user.role === "admin" &&
        req.method === "GET"
    ) {
        return next();
    }

    if (
        req.user.role === "trainer" &&
        ["GET", "POST", "PUT"].includes(req.method)
    ) {
        return next();
    }

    return res.status(403).json({
        message: "You do not have permission to perform this action"
    });
});

// VALIDATE ID

function isValidId(id) {
    return mongoose.isValidObjectId(id);
}

// CHECK BATCH ACCESS

async function canAccessBatch(req, batchId) {
    if (req.user.role === "admin") {
        return true;
    }

    return Boolean(await Batch.exists({
        _id: batchId,
        trainer: req.user.id
    }));
}

// VALIDATE AND NORMALIZE DATE

function normalizeDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const date = new Date(value + "T00:00:00.000Z");

    if (
        isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        return null;
    }

    return date;
}

// ERROR RESPONSE

function fail(res, status, message) {
    return res.status(status).json({ message });
}

// HANDLE ERRORS

function handleError(error, res) {
    if (error.code === 11000) {
        return fail(
            res,
            409,
            "Attendance has already been marked for this batch on the selected date"
        );
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return fail(res, 400, error.message);
    }

    console.error(error);

    return fail(res, 500, "Internal server error");
}

// GET ACTIVELY ENROLLED STUDENTS

router.get("/students/:batchId", async (req, res) => {
    try {
        const { batchId } = req.params;

        if (!isValidId(batchId)) {
            return fail(res, 400, "Invalid batch ID");
        }

        if (!(await canAccessBatch(req, batchId))) {
            return fail(
                res,
                403,
                "You can only access your assigned batches"
            );
        }

        const batch = await Batch.findById(batchId);

        if (!batch) {
            return fail(res, 404, "Batch not found");
        }

        const enrollments = await Enrollment.find({
            batch: batchId,
            status: "Active"
        }).populate("student", "name email phone");

        const students = enrollments
            .map(item => item.student)
            .filter(Boolean);

        res.status(200).json({
            count: students.length,
            students
        });

    } catch (error) {
        handleError(error, res);
    }
});

// MARK BATCH ATTENDANCE

router.post("/", async (req, res) => {
    try {
        const { date, records } = req.body;

        const batchId =
            req.body.batchId ?? req.body.batch;

        if (!isValidId(batchId)) {
            return fail(res, 400, "Invalid batch ID");
        }

        const attendanceDate = normalizeDate(date);

        if (!attendanceDate) {
            return fail(res, 400, "Invalid attendance date");
        }

        if (!Array.isArray(records) || records.length === 0) {
            return fail(res, 400, "Attendance records are required");
        }

        if (!(await canAccessBatch(req, batchId))) {
            return fail(
                res,
                403,
                "You can only mark attendance for your assigned batches"
            );
        }

        const batchDetails = await Batch.findById(batchId);

        if (!batchDetails) {
            return fail(res, 404, "Batch not found");
        }

        // Validate batch schedule

        const batchStart = new Date(batchDetails.startDate);
        const batchEnd = new Date(batchDetails.endDate);

        batchStart.setUTCHours(0, 0, 0, 0);
        batchEnd.setUTCHours(0, 0, 0, 0);

        if (
            !batchDetails.startDate ||
            !batchDetails.endDate ||
            isNaN(batchStart.getTime()) ||
            isNaN(batchEnd.getTime())
        ) {
            return fail(res, 400, "Invalid batch schedule");
        }

        if (attendanceDate < batchStart) {
            return fail(
                res,
                400,
                "Attendance cannot be marked before the batch start date"
            );
        }

        if (attendanceDate > batchEnd) {
            return fail(
                res,
                400,
                "Attendance cannot be marked after the batch end date"
            );
        }

        // Prevent duplicate batch attendance

        const existingAttendance = await Attendance.exists({
            batchId,
            date: attendanceDate
        });

        if (existingAttendance) {
            return fail(
                res,
                409,
                "Attendance has already been marked for this batch on the selected date"
            );
        }

        // Get active students

        const enrollments = await Enrollment.find({
            batch: batchId,
            status: "Active"
        });

        const enrolledStudents = new Set(
            enrollments.map(item => String(item.student))
        );

        const submittedStudents = new Set();

        const attendanceRecords = [];

        for (const record of records) {

            const studentId =
                record?.studentId ?? record?.student;

            if (!isValidId(studentId)) {
                return fail(res, 400, "Invalid student ID");
            }

            if (!enrolledStudents.has(String(studentId))) {
                return fail(
                    res,
                    400,
                    "Student is not actively enrolled in this batch"
                );
            }

            if (submittedStudents.has(String(studentId))) {
                return fail(
                    res,
                    400,
                    "Duplicate student in attendance records"
                );
            }

            if (!statuses.includes(record.status)) {
                return fail(res, 400, "Invalid attendance status");
            }

            if (
                record.remarks !== undefined &&
                typeof record.remarks !== "string"
            ) {
                return fail(res, 400, "Invalid remarks");
            }

            submittedStudents.add(String(studentId));

            attendanceRecords.push({
                studentId,
                status: record.status,
                remarks: record.remarks || ""
            });
        }

        // Ensure attendance for all active students

        if (submittedStudents.size !== enrolledStudents.size) {
            return fail(
                res,
                400,
                "Please mark attendance for all active students"
            );
        }

        // Save one document for the batch and date

        const savedAttendance = await Attendance.create({
            batchId,
            date: attendanceDate,
            records: attendanceRecords,
            markedBy: req.user.id
        });

        const documents = await populateAttendance(
            Attendance.find({
                _id: savedAttendance._id
            })
        );

        const attendance = flattenAttendance(documents);

        res.status(201).json({
            message: "Attendance marked successfully",
            count: attendance.length,
            attendance
        });

    } catch (error) {
        handleError(error, res);
    }
});

// GET ATTENDANCE RECORDS

router.get("/", async (req, res) => {
    try {
        const { batch, student, date, status } = req.query;

        const filter = {};

        if (batch) {
            if (!isValidId(batch)) {
                return fail(res, 400, "Invalid batch ID");
            }

            filter.batchId = batch;
        }

        if (student) {
            if (!isValidId(student)) {
                return fail(res, 400, "Invalid student ID");
            }

            filter["records.studentId"] = student;
        }

        if (date) {
            const normalizedDate = normalizeDate(date);

            if (!normalizedDate) {
                return fail(res, 400, "Invalid attendance date");
            }

            filter.date = normalizedDate;
        }

        if (status && !statuses.includes(status)) {
            return fail(res, 400, "Invalid attendance status");
        }

        // Restrict trainer access

        if (req.user.role === "trainer") {

            if (batch) {
                if (!(await canAccessBatch(req, batch))) {
                    return fail(
                        res,
                        403,
                        "Access denied to this batch"
                    );
                }
            } else {
                const assignedBatches = await Batch.find({
                    trainer: req.user.id
                }).select("_id");

                filter.batchId = {
                    $in: assignedBatches.map(item => item._id)
                };
            }
        }

        const documents = await populateAttendance(
            Attendance.find(filter).sort({
                date: -1,
                createdAt: -1
            })
        );

        let attendance = flattenAttendance(
            documents,
            student || null
        );

        if (status) {
            attendance = attendance.filter(
                item => item.status === status
            );
        }

        const present = attendance.filter(
            item => item.status === "Present"
        ).length;

        const absent = attendance.filter(
            item => item.status === "Absent"
        ).length;

        const percentage = attendance.length
            ? Number(
                (present / attendance.length * 100).toFixed(2)
            )
            : 0;

        res.status(200).json({
            count: attendance.length,
            statistics: {
                total: attendance.length,
                present,
                absent,
                percentage
            },
            attendance
        });

    } catch (error) {
        handleError(error, res);
    }
});

// GET SINGLE STUDENT ATTENDANCE RECORD

router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return fail(res, 400, "Invalid attendance ID");
        }

        const document = await populateAttendance(
            Attendance.findOne({
                "records._id": id
            })
        );

        if (!document) {
            return fail(res, 404, "Attendance record not found");
        }

        const batchId =
            document.batchId?._id || document.batchId;

        if (!(await canAccessBatch(req, batchId))) {
            return fail(res, 403, "Access denied");
        }

        const attendance = flattenAttendance([document])
            .find(item => String(item._id) === id);

        res.status(200).json({ attendance });

    } catch (error) {
        handleError(error, res);
    }
});

// UPDATE STUDENT ATTENDANCE

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        if (!isValidId(id)) {
            return fail(res, 400, "Invalid attendance ID");
        }

        const document = await Attendance.findOne({
            "records._id": id
        });

        if (!document) {
            return fail(res, 404, "Attendance record not found");
        }

        if (!(await canAccessBatch(req, document.batchId))) {
            return fail(
                res,
                403,
                "You can only update attendance for your assigned batches"
            );
        }

        const updates = {};

        if (status !== undefined) {
            if (!statuses.includes(status)) {
                return fail(res, 400, "Invalid attendance status");
            }

            updates["records.$.status"] = status;
        }

        if (remarks !== undefined) {
            if (typeof remarks !== "string") {
                return fail(res, 400, "Invalid remarks");
            }

            updates["records.$.remarks"] = remarks.trim();
        }

        if (Object.keys(updates).length === 0) {
            return fail(res, 400, "No updates provided");
        }

        updates["records.$.updatedAt"] = new Date();

        const updatedDocument = await populateAttendance(
            Attendance.findOneAndUpdate(
                {
                    _id: document._id,
                    batchId: document.batchId,
                    "records._id": id
                },
                {
                    $set: updates
                },
                {
                    returnDocument: "after",
                    runValidators: true
                }
            )
        );

        if (!updatedDocument) {
            return fail(res, 404, "Attendance record not found");
        }

        const attendance = flattenAttendance([updatedDocument])
            .find(item => String(item._id) === id);

        res.status(200).json({
            message: "Attendance updated successfully",
            attendance
        });

    } catch (error) {
        handleError(error, res);
    }
});

module.exports = router;