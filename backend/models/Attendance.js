const mongoose = require("mongoose");

// Individual student attendance
const attendanceRecordSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: ["Present", "Absent"],
            required: true
        },

        remarks: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Batch-wise attendance
const attendanceSchema = new mongoose.Schema(
    {
        batchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Batch",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        records: {
            type: [attendanceRecordSchema],
            required: true,
            validate: {
                validator: function (records) {
                    if (records.length === 0) {
                        return false;
                    }

                    const studentIds = records.map(
                        record => String(record.studentId)
                    );

                    return new Set(studentIds).size === records.length;
                },

                message: "Attendance must contain unique student records"
            }
        },

        markedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true,
        collection: "attendance"
    }
);

// Normalize date to UTC midnight
attendanceSchema.pre("validate", function () {
    if (this.date && !isNaN(this.date.getTime())) {
        const date = new Date(this.date);

        date.setUTCHours(0, 0, 0, 0);

        this.date = date;
    }
});

// Prevent duplicate attendance for the same batch and date
attendanceSchema.index(
    { batchId: 1, date: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "Attendance",
    attendanceSchema
);