const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        batch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Batch",
            required: true
        },

        enrollmentDate: {
            type: Date,
            default: Date.now,
            required: true
        },

        status: {
            type: String,
            enum: [
                "Active",
                "Completed",
                "Cancelled"
            ],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate student enrollment in the same batch
enrollmentSchema.index(
    { student: 1, batch: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "Enrollment",
    enrollmentSchema
);