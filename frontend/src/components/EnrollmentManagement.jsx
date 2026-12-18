import { useState, useEffect } from "react";

import {
    ClipboardList,
    Users,
    CheckCircle,
    XCircle,
    Plus,
    Search,
    RefreshCw,
    Pencil,
    Trash2,
    X
} from "lucide-react";

import api from "../services/api";
import "../styles/EnrollmentManagement.css";


// GET TODAY'S DATE

const getToday = () => {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
};


// INITIAL FORM

const initialForm = () => ({
    student: "",
    batch: "",
    enrollmentDate: getToday(),
    status: "Active"
});


function EnrollmentManagement() {

    const [enrollments, setEnrollments] = useState([]);
    const [students, setStudents] = useState([]);
    const [batches, setBatches] = useState([]);

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState(initialForm);

    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");
    const [success, setSuccess] = useState("");

    // Automatically clear error messages after 3 seconds
useEffect(() => {
    if (!error) return;

    const timer = setTimeout(() => {
        setError("");
    }, 3000);

    return () => clearTimeout(timer);
}, [error]);


    // GET RECORD ID

    const getId = (record) => {
        return record?._id || record?.id || "";
    };


    // FETCH ENROLLMENTS, STUDENTS AND BATCHES

    const fetchData = async (showMessage = false) => {

        setLoading(true);
        setError("");

        if (showMessage) {
            setSearch("");
            setSuccess("");
        }

        try {

            const [
                enrollmentResponse,
                studentResponse,
                batchResponse
            ] = await Promise.all([

                api.get("/enrollments"),

                api.get("/users?role=student"),

                api.get("/batches")

            ]);

            setEnrollments(
                enrollmentResponse.data.enrollments || []
            );

            setStudents(
                studentResponse.data.users || []
            );

            setBatches(
                batchResponse.data.batches || []
            );

            if (showMessage) {
                setSuccess("Records refreshed successfully!");
            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to retrieve enrollment records."
            );

        } finally {

            setLoading(false);

        }
    };


    // LOAD DATA WHEN PAGE OPENS

    useEffect(() => {

        fetchData();

    }, []);


    // AUTOMATICALLY REMOVE SUCCESS MESSAGE

    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {

            setSuccess("");

        }, 3000);

        return () => clearTimeout(timer);

    }, [success]);


    // HANDLE FORM INPUT

    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm((previous) => ({

            ...previous,

            [name]: value

        }));

        setFormError("");

    };


    // OPEN ADD ENROLLMENT FORM

    const openAddModal = () => {

        setEditingId(null);

        setForm(initialForm());

        setFormError("");
        setError("");
        setSuccess("");

        setShowModal(true);

    };


    // OPEN EDIT ENROLLMENT FORM

    const openEditModal = (enrollment) => {

        setEditingId(getId(enrollment));

        setForm({

            student: getId(enrollment.student),

            batch: getId(enrollment.batch),

            enrollmentDate:
                enrollment.enrollmentDate?.slice(0, 10)
                || getToday(),

            status: enrollment.status

        });

        setFormError("");
        setError("");
        setSuccess("");

        setShowModal(true);

    };


    // CLOSE FORM

    const closeModal = () => {

        if (saving) return;

        setShowModal(false);

        setEditingId(null);

        setForm(initialForm());

        setFormError("");

    };


    // SELECTED BATCH DETAILS

    const selectedBatch = batches.find(

        (batch) => getId(batch) === form.batch

    );


    // SAVE OR UPDATE ENROLLMENT

    const handleSubmit = async (e) => {

        e.preventDefault();

        setFormError("");
        setSuccess("");

        if (
            !form.student ||
            !form.batch ||
            !form.enrollmentDate
        ) {

            setFormError(
                "Please fill all required fields."
            );

            return;

        }

        setSaving(true);

        try {

            let response;

            if (editingId) {

                response = await api.put(

                    `/enrollments/${editingId}`,

                    form

                );

            } else {

                response = await api.post(

                    "/enrollments",

                    form

                );

            }

            setShowModal(false);

            setEditingId(null);

            setForm(initialForm());

            setSuccess(response.data.message);

            await fetchData();

        } catch (err) {

            setFormError(

                err.response?.data?.message ||
                "Failed to save enrollment."

            );

        } finally {

            setSaving(false);

        }

    };


    // DELETE ENROLLMENT

    const handleDelete = async (enrollment) => {

        const confirmed = window.confirm(

            `Are you sure you want to delete the enrollment of ${
                enrollment.student?.name || "this student"
            }?`

        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {

            const response = await api.delete(

                `/enrollments/${getId(enrollment)}`

            );

            setSuccess(response.data.message);

            await fetchData();

        } catch (err) {

            setError(

                err.response?.data?.message ||
                "Failed to delete enrollment."

            );

        }

    };


    // SEARCH ENROLLMENTS

    const filteredEnrollments = enrollments.filter(

        (enrollment) => {

            const searchValue = search.toLowerCase().trim();

            return [

                enrollment.student?.name,

                enrollment.student?.email,

                enrollment.batch?.name,

                enrollment.batch?.batchName,

                enrollment.batch?.code,

                enrollment.batch?.batchCode,

                enrollment.batch?.course?.name,

                enrollment.batch?.trainer?.name,

                enrollment.status

            ].some((value) =>

                String(value || "")
                    .toLowerCase()
                    .includes(searchValue)

            );

        }

    );


    // CALCULATE STATISTICS

    const activeCount = enrollments.filter(

        (item) => item.status === "Active"

    ).length;


    const completedCount = enrollments.filter(

        (item) => item.status === "Completed"

    ).length;


    const cancelledCount = enrollments.filter(

        (item) => item.status === "Cancelled"

    ).length;


    // STATISTICS CARDS

    const statistics = [

        {
            title: "Total Enrollments",
            count: enrollments.length,
            icon: ClipboardList,
            color: "purple"
        },

        {
            title: "Active",
            count: activeCount,
            icon: Users,
            color: "green"
        },

        {
            title: "Completed",
            count: completedCount,
            icon: CheckCircle,
            color: "blue"
        },

        {
            title: "Cancelled",
            count: cancelledCount,
            icon: XCircle,
            color: "red"
        }

    ];


    // FORMAT DATE

    const formatDate = (date) => {

        if (!date) return "—";

        return new Date(date).toLocaleDateString(

            "en-GB",

            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC"
            }

        );

    };


    return (

        <div className="em-container">

            {/* PAGE HEADER */}

            <div className="em-header">

                <div>

                    <h1>Enrollment Management</h1>

                    <p>
                        Manage student enrollments and batch assignments.
                    </p>

                </div>

                <button
                    className="em-primary-btn"
                    onClick={openAddModal}
                    disabled={loading}
                >

                    <Plus size={19} />

                    Add Enrollment

                </button>

            </div>


            {/* STATISTICS */}

            <div className="em-stats">

                {statistics.map((item) => {

                    const Icon = item.icon;

                    return (

                        <div
                            className="em-stat-card"
                            key={item.title}
                        >

                            <div
                                className={`em-stat-icon ${item.color}`}
                            >

                                <Icon size={25} />

                            </div>

                            <div>

                                <p>{item.title}</p>

                                <h2>{item.count}</h2>

                            </div>

                        </div>

                    );

                })}

            </div>


            {/* SUCCESS AND ERROR MESSAGES */}

            {success && (

                <div className="em-success">

                    {success}

                </div>

            )}

            {error && (

                <div className="em-error">

                    {error}

                </div>

            )}


            {/* ENROLLMENT TABLE */}

            <div className="em-table-card">

                <div className="em-toolbar">

                    <div className="em-search">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search enrollments..."
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                        />

                    </div>

                    <button
                        className="em-refresh-btn"
                        onClick={() => fetchData(true)}
                        disabled={loading}
                    >

                        <RefreshCw
                            size={17}
                            className={
                                loading ? "em-spinning" : ""
                            }
                        />

                        {loading ? "Refreshing..." : "Refresh"}

                    </button>

                </div>


                <div className="em-table-wrapper">

                    <table className="em-table">

                        <thead>

                            <tr>

                                <th>Sl. No.</th>

                                <th>Student Name</th>

                                <th>Batch</th>

                                <th>Course</th>

                                <th>Trainer</th>

                                <th>Enrollment Date</th>

                                <th>Status</th>

                                <th>Actions</th>

                            </tr>

                        </thead>

                        <tbody>

                            {loading ? (

                                <tr>

                                    <td colSpan="8">

                                        Loading enrollments...

                                    </td>

                                </tr>

                            ) : filteredEnrollments.length === 0 ? (

                                <tr>

                                    <td colSpan="8">

                                        No enrollments found

                                    </td>

                                </tr>

                            ) : (

                                filteredEnrollments.map(
                                    (enrollment, index) => (

                                    <tr key={getId(enrollment)}>

                                        <td>{index + 1}</td>

                                        <td>

                                            <strong>

                                                {enrollment.student?.name || "—"}

                                            </strong>

                                            <small>

                                                {enrollment.student?.email}

                                            </small>

                                        </td>

                                        <td>

                                            {enrollment.batch?.name ||
                                             enrollment.batch?.batchName ||
                                             "—"}

                                        </td>

                                        <td>

                                            {enrollment.batch?.course?.name ||
                                             "—"}

                                        </td>

                                        <td>

                                            {enrollment.batch?.trainer?.name ||
                                             "—"}

                                        </td>

                                        <td>

                                            {formatDate(
                                                enrollment.enrollmentDate
                                            )}

                                        </td>

                                        <td>

                                            <span
                                                className={`em-status ${
                                                    enrollment.status.toLowerCase()
                                                }`}
                                            >

                                                {enrollment.status}

                                            </span>

                                        </td>

                                        <td>

                                            <div className="em-actions">

                                                <button
                                                    className="em-edit-btn"
                                                    title="Edit enrollment"
                                                    aria-label="Edit enrollment"
                                                    onClick={() =>
                                                        openEditModal(enrollment)
                                                    }
                                                >

                                                    <Pencil size={17} />

                                                </button>

                                                <button
                                                    className="em-delete-btn"
                                                    title="Delete enrollment"
                                                    aria-label="Delete enrollment"
                                                    onClick={() =>
                                                        handleDelete(enrollment)
                                                    }
                                                >

                                                    <Trash2 size={17} />

                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))

                            )}

                        </tbody>

                    </table>

                </div>


                <div className="em-table-footer">

                    Showing {filteredEnrollments.length} of{" "}
                    {enrollments.length} records

                </div>

            </div>


            {/* ADD AND EDIT MODAL */}

            {showModal && (

                <div className="em-modal-overlay">

                    <div
                        className="em-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="em-modal-title"
                    >

                        <div className="em-modal-header">

                            <h2 id="em-modal-title">

                                {editingId
                                    ? "Edit Enrollment"
                                    : "Add New Enrollment"}

                            </h2>

                            <button
                                className="em-close-btn"
                                onClick={closeModal}
                                disabled={saving}
                                aria-label="Close form"
                            >

                                <X size={23} />

                            </button>

                        </div>


                        {formError && (

                            <div className="em-error">

                                {formError}

                            </div>

                        )}


                        <form onSubmit={handleSubmit}>

                            <div className="em-form-grid">


                                {/* STUDENT */}

                                <div className="em-form-group">

                                    <label htmlFor="em-student">

                                        Student
                                        <span>*</span>

                                    </label>

                                    <select
                                        id="em-student"
                                        name="student"
                                        value={form.student}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="">

                                            Select Student

                                        </option>

                                        {students.map((student) => (

                                            <option
                                                key={getId(student)}
                                                value={getId(student)}
                                            >

                                                {student.name} - {student.email}

                                            </option>

                                        ))}

                                    </select>

                                </div>


                                {/* BATCH */}

                                <div className="em-form-group">

                                    <label htmlFor="em-batch">

                                        Batch
                                        <span>*</span>

                                    </label>

                                    <select
                                        id="em-batch"
                                        name="batch"
                                        value={form.batch}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="">

                                            Select Batch

                                        </option>

                                        {batches.map((batch) => (

                                            <option
                                                key={getId(batch)}
                                                value={getId(batch)}
                                            >

                                                {batch.name || batch.batchName}

                                                {" - "}

                                                {batch.code || batch.batchCode}

                                            </option>

                                        ))}

                                    </select>

                                </div>


                                {/* SELECTED BATCH INFORMATION */}

                                {selectedBatch && (

                                    <div className="em-batch-details">

                                        <h3>Batch Details</h3>

                                        <div className="em-details-grid">

                                            <p>

                                                <strong>Course:</strong>{" "}

                                                {selectedBatch.course?.name || "—"}

                                            </p>

                                            <p>

                                                <strong>Trainer:</strong>{" "}

                                                {selectedBatch.trainer?.name || "—"}

                                            </p>

                                            <p>

                                                <strong>Class Timing:</strong>{" "}

                                                {selectedBatch.timing ||
                                                 selectedBatch.classTiming ||
                                                 "—"}

                                            </p>

                                            <p>

                                                <strong>Capacity:</strong>{" "}

                                                {selectedBatch.capacity}

                                            </p>

                                            <p>

                                                <strong>Batch Status:</strong>{" "}

                                                {selectedBatch.status}

                                            </p>

                                        </div>

                                    </div>

                                )}


                                {/* ENROLLMENT DATE */}

                                <div className="em-form-group">

                                    <label htmlFor="em-date">

                                        Enrollment Date
                                        <span>*</span>

                                    </label>

                                    <input
                                        id="em-date"
                                        type="date"
                                        name="enrollmentDate"
                                        value={form.enrollmentDate}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>


                                {/* STATUS */}

                                <div className="em-form-group">

                                    <label htmlFor="em-status">

                                        Status
                                        <span>*</span>

                                    </label>

                                    <select
                                        id="em-status"
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="Active">

                                            Active

                                        </option>

                                        <option value="Completed">

                                            Completed

                                        </option>

                                        <option value="Cancelled">

                                            Cancelled

                                        </option>

                                    </select>

                                </div>

                            </div>


                            {/* FORM BUTTONS */}

                            <div className="em-modal-actions">

                                <button
                                    type="button"
                                    className="em-cancel-btn"
                                    onClick={closeModal}
                                    disabled={saving}
                                >

                                    Cancel

                                </button>

                                <button
                                    type="submit"
                                    className="em-primary-btn"
                                    disabled={saving}
                                >

                                    {saving

                                        ? "Saving..."

                                        : editingId

                                        ? "Update Enrollment"

                                        : "Save Enrollment"

                                    }

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );

}

export default EnrollmentManagement;