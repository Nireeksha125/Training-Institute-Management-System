function populateAttendance(query) {
    return query
        .populate("records.studentId", "name email phone")
        .populate("markedBy", "name role")
        .populate({
            path: "batchId",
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
        })
        .lean();
}

function flattenAttendance(documents, studentId = null) {
    return documents.flatMap(document =>
        document.records
            .filter(record => {
                if (!studentId) {
                    return true;
                }

                const id =
                    record.studentId?._id || record.studentId;

                return String(id) === String(studentId);
            })
            .map(record => ({
                _id: record._id,

                id: record._id,

                student: record.studentId,

                batch: document.batchId,

                date: document.date,

                status: record.status,

                remarks: record.remarks || "",

                markedBy: document.markedBy,

                createdAt: record.createdAt,

                updatedAt: record.updatedAt
            }))
    );
}

module.exports = {
    populateAttendance,
    flattenAttendance
};