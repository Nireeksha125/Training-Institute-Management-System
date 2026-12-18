
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    phone: {
    type: String,
    required: true,
    trim: true,
    match: [
        /^[0-9]{10}$/,
        "Phone number must contain exactly 10 digits"
    ]},
    role: {
        type: String,
        enum: ["admin", "trainer", "student"],
        required: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("User", userSchema);
