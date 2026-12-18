
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

const userRoutes = require("./routes/userRoutes");
app.use("/api/users", userRoutes);

const courseRoutes = require("./routes/courseRoutes");
app.use("/api/courses", courseRoutes);

const batchRoutes = require("./routes/batchRoutes");
app.use("/api/batches", batchRoutes);

const enrollmentRoutes = require("./routes/enrollmentRoutes");
app.use("/api/enrollments", enrollmentRoutes);

const attendanceRoutes = require("./routes/attendanceRoutes");
app.use("/api/attendance", attendanceRoutes);

const trainerRoutes = require("./routes/trainerRoutes");
app.use("/api/trainers", trainerRoutes);

const studentRoutes = require("./routes/studentRoutes");
app.use("/api/students", studentRoutes);

const authenticate = require("./middleware/authMiddleware");
const authorize = require("./middleware/roleMiddleware");

app.get("/api/protected", authenticate, (req, res) => {
    res.json({
        message: "Protected route accessed successfully",
        user: req.user
    });
});

// Test API
app.get("/", (req, res) => {
    res.json({
        message: "Training Institute Management System API is running"
    });
});

// Admin access
app.get("/api/admin", authenticate, authorize("admin"), (req, res) => {
    res.json({
        message: "Admin access successful"
    });
});

// Trainer access
app.get("/api/trainer", authenticate, authorize("trainer"), (req, res) => {
    res.json({
        message: "Trainer access successful"
    });
});

// Student access
app.get("/api/student", authenticate, authorize("student"), (req, res) => {
    res.json({
        message: "Student access successful"
    });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    });
