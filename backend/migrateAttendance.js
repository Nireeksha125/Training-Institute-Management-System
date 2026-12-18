const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

async function migrateAttendance() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully");

        const db = mongoose.connection.db;

        if (db.databaseName !== "training_institute_db") {
            throw new Error("Unexpected database name");
        }

        const oldCollection = db.collection("attendances");

        const newCollection = db.collection("attendance");

        const oldRecords = await oldCollection.find({}).toArray();

        if (oldRecords.length === 0) {
            throw new Error("No existing attendance records found");
        }

        const groups = new Map();

        const seen = new Set();

        let convertedLate = 0;

        for (const record of oldRecords) {

            if (
                !record.student ||
                !record.batch ||
                !record.markedBy ||
                !(record.date instanceof Date) ||
                Number.isNaN(record.date.getTime())
            ) {
                throw new Error("Invalid existing attendance record");
            }

            if (!["Present", "Absent", "Late"].includes(record.status)) {
                throw new Error("Unexpected attendance status");
            }

            const date = new Date(record.date);

            date.setUTCHours(0, 0, 0, 0);

            const key =
                `${record.batch}_${date.toISOString()}`;

            const studentKey = `${key}_${record.student}`;

            if (seen.has(studentKey)) {
                throw new Error("Duplicate attendance record found");
            }

            seen.add(studentKey);

            if (!groups.has(key)) {

                groups.set(key, {
                    batchId: record.batch,
                    date,
                    records: [],
                    markedBy: record.markedBy,
                    createdAt: record.createdAt || date,
                    updatedAt: record.updatedAt || date
                });
            }

            const group = groups.get(key);

            if (String(group.markedBy) !== String(record.markedBy)) {
                throw new Error("Different attendance markers in the same batch and date");
            }

            let status = record.status;

            let remarks = record.remarks || "";

            if (status === "Late") {

                status = "Present";

                remarks = [
                    remarks,
                    "Original status: Late"
                ].filter(Boolean).join(" | ");

                convertedLate++;
            }

            group.records.push({
                _id: record._id,
                studentId: record.student,
                status,
                remarks,
                createdAt: record.createdAt || date,
                updatedAt: record.updatedAt || date
            });

            if (record.createdAt && record.createdAt < group.createdAt) {
                group.createdAt = record.createdAt;
            }

            if (record.updatedAt && record.updatedAt > group.updatedAt) {
                group.updatedAt = record.updatedAt;
            }
        }

        const documents = Array.from(groups.values());

        const records = documents.flatMap(
            document => document.records
        );

        console.log("\n--- MIGRATION PREVIEW ---");

        console.log("Old attendance documents:", oldRecords.length);

        console.log("New attendance documents:", documents.length);

        console.log("Total student records:", records.length);

        console.log(
            "Present:",
            records.filter(r => r.status === "Present").length
        );

        console.log(
            "Absent:",
            records.filter(r => r.status === "Absent").length
        );

        console.log("Late converted to Present:", convertedLate);

        const existing = await newCollection.countDocuments();

        console.log("Existing destination documents:", existing);

        if (existing > 0) {
            throw new Error("Destination already contains data");
        }

        if (!process.argv.includes("--apply")) {
    console.log("\nPreview completed successfully.");
    console.log("No database records were changed.");
    return;
}

if (
    oldRecords.length !== 14 ||
    documents.length !== 5 ||
    records.length !== 14 ||
    convertedLate !== 1
) {
    throw new Error("Data differs from the verified preview");
}

// Prevent duplicate batch-wise attendance
await newCollection.createIndex(
    { batchId: 1, date: 1 },
    { unique: true }
);

// Insert attendance in the new structure
await newCollection.insertMany(documents);

// Verify the migrated data
const savedDocuments = await newCollection.find({}).toArray();

const savedRecords = savedDocuments.flatMap(
    document => document.records
);

if (
    savedDocuments.length !== documents.length ||
    savedRecords.length !== records.length
) {
    throw new Error("Migration verification failed");
}

console.log("\n--- MIGRATION SUCCESSFUL ---");

console.log("New documents saved:", savedDocuments.length);

console.log("Student records preserved:", savedRecords.length);

console.log("Original attendance collection is unchanged.");

    } catch (error) {

        console.error("Migration error:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }
}

migrateAttendance();