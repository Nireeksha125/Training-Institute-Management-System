const express = require("express");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

const User = require("../models/User");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const Batch = require("../models/Batch");
const Enrollment = require("../models/Enrollment");
const Attendance = require("../models/Attendance");

const router = express.Router();

// All user management APIs require admin access
router.use(authenticate, authorize("admin"));

const allowedRoles = ["trainer", "student"];

const validText = (value) =>
    typeof value === "string" && value.trim().length > 0;

const validEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validPassword = (password) =>
    typeof password === "string" &&
    password.trim().length > 0 &&
    password.length >= 8 &&
    Buffer.byteLength(password) <= 72;

// Format user response without exposing password
const formatUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt
});

// Handle database errors
const handleError = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({
            message: "Email already exists"
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Invalid user details"
        });
    }

    console.error(error.message);

    return res.status(500).json({
        message: "Internal server error"
    });
};


// 1. CREATE STUDENT OR TRAINER

router.post("/", async (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        // Required field validation
        if (![name, email, password, phone, role].every(validText)) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Phone number validation
        if (!/^[0-9]{10}$/.test(phone.trim())) {
            return res.status(400).json({
                message: "Phone number must contain exactly 10 digits"
            });
        }

        // Role validation
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        // Email validation
        if (!validEmail(email.trim())) {
            return res.status(400).json({
                message: "Enter a valid email address"
            });
        }

        // Password validation
        if (!validPassword(password)) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters and at most 72 bytes"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone.trim(),
            role
        });

        res.status(201).json({
            message: "User created successfully",
            user: formatUser(user)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 2. GET ALL STUDENTS OR TRAINERS

router.get("/", async (req, res) => {
    try {
        const { role } = req.query;

        if (role !== undefined && !allowedRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        const filter = role
            ? { role }
            : { role: { $in: allowedRoles } };

        const users = await User.find(filter)
            .select("-password")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: users.length,
            users: users.map(formatUser)
        });

    } catch (error) {
        handleError(error, res);
    }
});


// 3. UPDATE STUDENT OR TRAINER

router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, password } = req.body;

        // Validate user ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        // Required field validation
        if (![name, email, phone].every(validText)) {
            return res.status(400).json({
                message: "Name, email and phone are required"
            });
        }

        // Phone number validation during editing
        if (!/^[0-9]{10}$/.test(phone.trim())) {
            return res.status(400).json({
                message: "Phone number must contain exactly 10 digits"
            });
        }

        // Email validation
        if (!validEmail(email.trim())) {
            return res.status(400).json({
                message: "Enter a valid email address"
            });
        }

        const user = await User.findOne({
            _id: id,
            role: { $in: allowedRoles }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: id }
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        user.name = name.trim();
        user.email = normalizedEmail;
        user.phone = phone.trim();

        // Change password only when provided
        if (password !== undefined && password !== "") {
            if (!validPassword(password)) {
                return res.status(400).json({
                    message: "Password must contain at least 8 characters and at most 72 bytes"
                });
            }

            user.password = await bcrypt.hash(password, 10);
        }

        // Save updated user with schema validation
        await user.save();

        res.status(200).json({
            message: "User updated successfully",
            user: formatUser(user)
        });

    } catch (error) {
        handleError(error, res);
    }
});

// 4. DELETE STUDENT OR TRAINER

router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findOne({
            _id: id,
            role: { $in: allowedRoles }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // STUDENT DELETION PROTECTION

        if (user.role === "student") {

            const linkedEnrollment = await Enrollment.exists({
                student: id
            });

            if (linkedEnrollment) {
                return res.status(409).json({
                    message: "Cannot delete this student because enrollment history exists"
                });
            }

            const linkedAttendance = await Attendance.exists({
    "records.studentId": id
});

            if (linkedAttendance) {
                return res.status(409).json({
                    message: "Cannot delete this student because attendance records exist"
                });
            }
        }

        // TRAINER DELETION PROTECTION

        if (user.role === "trainer") {

            const linkedBatch = await Batch.exists({
                trainer: id
            });

            if (linkedBatch) {
                return res.status(409).json({
                    message: "Cannot delete this trainer because one or more batches are assigned"
                });
            }

            const linkedAttendance = await Attendance.exists({
                markedBy: id
            });

            if (linkedAttendance) {
                return res.status(409).json({
                    message: "Cannot delete this trainer because attendance history exists"
                });
            }
        }

        await User.findByIdAndDelete(id);

        res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        handleError(error, res);
    }
});

module.exports = router;