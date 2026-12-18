import { useState, useEffect } from "react";
import {
    Layers,
    Calendar,
    Clock,
    CheckCircle,
    Plus,
    Search,
    RefreshCw,
    Pencil,
    Trash2,
    X
} from "lucide-react";

import api from "../services/api";
import "../styles/BatchManagement.css";

const initialForm = {
    name: "",
    code: "",
    course: "",
    trainer: "",
    startDate: "",
    endDate: "",
    timing: "",
    capacity: "",
    status: "Upcoming"
};

export default function BatchManagement() {

    const [batches, setBatches] = useState([]);
    const [courses, setCourses] = useState([]);
    const [trainers, setTrainers] = useState([]);

    const [form, setForm] = useState(initialForm);
    const [search, setSearch] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
    if (success) {
        const timer = setTimeout(() => {
            setSuccess("");
        }, 3000);

        return () => clearTimeout(timer);
    }
}, [success]);


    // FETCH DATA FROM BACKEND

    const fetchData = async (showMessage = false) => {

        setLoading(true);
        setError("");

        if (showMessage) {
            setSearch("");
            setSuccess("");
        }

        try {

            const [batchRes, courseRes, trainerRes] =
                await Promise.all([
                    api.get("/batches"),
                    api.get("/courses"),
                    api.get("/users?role=trainer")
                ]);

            setBatches(batchRes.data.batches);
            setCourses(courseRes.data.courses);
            setTrainers(trainerRes.data.users);

            if (showMessage) {
                setSuccess("Records refreshed successfully!");
            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to load batch details"
            );

        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchData();
    }, []);


    // ADD BATCH FORM

    const openAddModal = () => {

        setForm({ ...initialForm });
        setEditingId(null);
        setError("");
        setSuccess("");
        setShowModal(true);
    };


    // EDIT BATCH FORM

    const openEditModal = (batch) => {

        setEditingId(batch.id);

        setForm({
            name: batch.name,
            code: batch.code,
            course: batch.course?._id || "",
            trainer: batch.trainer?._id || "",
            startDate: batch.startDate?.slice(0, 10) || "",
            endDate: batch.endDate?.slice(0, 10) || "",
            timing: batch.timing,
            capacity: batch.capacity,
            status: batch.status
        });

        setError("");
        setSuccess("");
        setShowModal(true);
    };


    // CLOSE FORM

    const closeModal = () => {

        setShowModal(false);
        setEditingId(null);
        setForm({ ...initialForm });
        setError("");
    };


    // HANDLE INPUT CHANGES

    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };


    // CREATE OR UPDATE BATCH

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        if (form.endDate <= form.startDate) {
            setError("End date must be after start date.");
            return;
        }

        if (
            !Number.isInteger(Number(form.capacity)) ||
            Number(form.capacity) < 1
        ) {
            setError("Capacity must be a positive whole number.");
            return;
        }

        setSaving(true);

        const payload = {
            ...form,
            code: form.code.trim().toUpperCase(),
            capacity: Number(form.capacity)
        };

        try {

            if (editingId) {

                await api.put(
                    `/batches/${editingId}`,
                    payload
                );

                setSuccess("Batch updated successfully!");

            } else {

                await api.post("/batches", payload);

                setSuccess("Batch created successfully!");
            }

            closeModal();
            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to save batch"
            );

        } finally {
            setSaving(false);
        }
    };


    // DELETE BATCH

    const handleDelete = async (batch) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete ${batch.name}?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {

            await api.delete(`/batches/${batch.id}`);

            setSuccess("Batch deleted successfully!");

            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to delete batch"
            );
        }
    };


    // SEARCH BATCHES

    const filteredBatches = batches.filter((batch) => {

        const keyword = search.trim().toLowerCase();

        return [
            batch.name,
            batch.code,
            batch.course?.name,
            batch.trainer?.name,
            batch.status
        ].some((value) =>
            String(value || "")
                .toLowerCase()
                .includes(keyword)
        );
    });


    // BATCH STATISTICS

    const upcomingCount = batches.filter(
        (batch) => batch.status === "Upcoming"
    ).length;

    const ongoingCount = batches.filter(
        (batch) => batch.status === "Ongoing"
    ).length;

    const completedCount = batches.filter(
        (batch) => batch.status === "Completed"
    ).length;


    // FORMAT DATE

    const formatDate = (date) => {

        if (!date) return "—";

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC"
            }
        );
    };


    // FRONTEND UI

    return (

        <div className="bm-container">

            <div className="bm-heading">

                <div>
                    <h2>Batch Management</h2>
                    <p>
                        Manage institute batches, courses and trainers.
                    </p>
                </div>

                <button
                    className="bm-primary"
                    onClick={openAddModal}
                >
                    <Plus size={18} />
                    Add Batch
                </button>

            </div>


            {/* STATISTICS */}

            <div className="bm-stats">

                <div className="bm-stat">
                    <div className="bm-icon purple">
                        <Layers />
                    </div>
                    <div>
                        <p>Total Batches</p>
                        <h2>{batches.length}</h2>
                    </div>
                </div>

                <div className="bm-stat">
                    <div className="bm-icon orange">
                        <Calendar />
                    </div>
                    <div>
                        <p>Upcoming</p>
                        <h2>{upcomingCount}</h2>
                    </div>
                </div>

                <div className="bm-stat">
                    <div className="bm-icon green">
                        <Clock />
                    </div>
                    <div>
                        <p>Ongoing</p>
                        <h2>{ongoingCount}</h2>
                    </div>
                </div>

                <div className="bm-stat">
                    <div className="bm-icon blue">
                        <CheckCircle />
                    </div>
                    <div>
                        <p>Completed</p>
                        <h2>{completedCount}</h2>
                    </div>
                </div>

            </div>


            {/* MESSAGES */}

            {success && (
                <div className="bm-success">
                    {success}
                </div>
            )}

            {error && !showModal && (
                <div className="bm-error">
                    {error}
                </div>
            )}


            {/* BATCH TABLE */}

            <div className="bm-panel">

                <div className="bm-toolbar">

                    <div className="bm-search">

                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search batches..."
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                        />

                    </div>

                    <button
                        className="bm-refresh"
                        onClick={() => fetchData(true)}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={17}
                            className={
                                loading ? "bm-spinning" : ""
                            }
                        />

                        {loading ? "Refreshing..." : "Refresh"}

                    </button>

                </div>


                <div className="bm-table-wrapper">

                    <table className="bm-table">

                        <thead>
                            <tr>
                                <th>Sl. No.</th>
                                <th>Batch Code</th>
                                <th>Batch Name</th>
                                <th>Course</th>
                                <th>Trainer</th>
                                <th>Start Date</th>
                                <th>End Date</th>
                                <th>Timing</th>
                                <th>Capacity</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (

                                <tr>
                                    <td colSpan={11}>
                                        Loading batches...
                                    </td>
                                </tr>

                            ) : filteredBatches.length === 0 ? (

                                <tr>
                                    <td colSpan={11}>
                                        No batches found
                                    </td>
                                </tr>

                            ) : (

                                filteredBatches.map((batch, index) => (

                                    <tr key={batch.id}>

                                        <td>{index + 1}</td>

                                        <td>{batch.code}</td>

                                        <td>{batch.name}</td>

                                        <td>
                                            {batch.course?.name || "Unavailable"}
                                        </td>

                                        <td>
                                            {batch.trainer?.name || "Unavailable"}
                                        </td>

                                        <td>
                                            {formatDate(batch.startDate)}
                                        </td>

                                        <td>
                                            {formatDate(batch.endDate)}
                                        </td>

                                        <td>{batch.timing}</td>

                                        <td>{batch.capacity}</td>

                                        <td>
                                            <span
                                                className={
                                                    `bm-status ${batch.status.toLowerCase()}`
                                                }
                                            >
                                                {batch.status}
                                            </span>
                                        </td>

                                        <td>

                                            <div className="bm-actions">

                                                <button
                                                    className="bm-edit"
                                                    title="Edit Batch"
                                                    aria-label="Edit Batch"
                                                    onClick={() =>
                                                        openEditModal(batch)
                                                    }
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="bm-delete"
                                                    title="Delete Batch"
                                                    aria-label="Delete Batch"
                                                    onClick={() =>
                                                        handleDelete(batch)
                                                    }
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))
                            )}

                        </tbody>

                    </table>

                </div>

                <div className="bm-footer">
                    Showing {filteredBatches.length} of {batches.length} records
                </div>

            </div>


            {/* ADD / EDIT BATCH MODAL */}

            {showModal && (

                <div className="bm-overlay">

                    <div
                        className="bm-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="bm-modal-title"
                    >

                        <div className="bm-modal-header">

                            <h2 id="bm-modal-title">
                                {editingId ? "Edit Batch" : "Add New Batch"}
                            </h2>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                                aria-label="Close"
                            >
                                <X size={22} />
                            </button>

                        </div>

                        {error && (
                            <div className="bm-error">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>

                            <div className="bm-form-grid">

                                <label>
                                    Batch Name <span>*</span>

                                    <input
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="Enter batch name"
                                        required
                                    />
                                </label>


                                <label>
                                    Batch Code <span>*</span>

                                    <input
                                        name="code"
                                        value={form.code}
                                        onChange={handleChange}
                                        placeholder="Example: PYB01"
                                        required
                                    />
                                </label>


                                <label>
                                    Course <span>*</span>

                                    <select
                                        name="course"
                                        value={form.course}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="">
                                            Select Course
                                        </option>

                                        {courses
                                            .filter((course) =>
                                                course.status === "Active" ||
                                                course.id === form.course
                                            )
                                            .map((course) => (

                                                <option
                                                    key={course.id}
                                                    value={course.id}
                                                >
                                                    {course.name} ({course.code})
                                                </option>

                                            ))
                                        }

                                    </select>
                                </label>


                                <label>
                                    Trainer <span>*</span>

                                    <select
                                        name="trainer"
                                        value={form.trainer}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="">
                                            Select Trainer
                                        </option>

                                        {trainers.map((trainer) => (

                                            <option
                                                key={trainer.id}
                                                value={trainer.id}
                                            >
                                                {trainer.name}
                                            </option>

                                        ))}

                                    </select>
                                </label>


                                <label>
                                    Start Date <span>*</span>

                                    <input
                                        type="date"
                                        name="startDate"
                                        value={form.startDate}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>


                                <label>
                                    End Date <span>*</span>

                                    <input
                                        type="date"
                                        name="endDate"
                                        value={form.endDate}
                                        min={form.startDate}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>


                                <label>
                                    Class Timing <span>*</span>

                                    <select
    name="timing"
    value={form.timing}
    onChange={handleChange}
    required
>
    <option value="">Select time slot</option>

    <option value="10 AM - 12 PM">
        Morning (10 AM - 12 PM)
    </option>

    <option value="1 PM - 3 PM">
        Afternoon (1 PM - 3 PM)
    </option>

    <option value="4 PM - 6 PM">
        Evening (4 PM - 6 PM)
    </option>
</select>
                                </label>


                                <label>
                                    Capacity <span>*</span>

                                    <input
                                        type="number"
                                        name="capacity"
                                        value={form.capacity}
                                        onChange={handleChange}
                                        min="1"
                                        step="1"
                                        placeholder="Enter capacity"
                                        required
                                    />
                                </label>


                                <label>
                                    Status <span>*</span>

                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="Upcoming">
                                            Upcoming
                                        </option>

                                        <option value="Ongoing">
                                            Ongoing
                                        </option>

                                        <option value="Completed">
                                            Completed
                                        </option>

                                    </select>
                                </label>

                            </div>


                            <div className="bm-modal-footer">

                                <button
                                    type="button"
                                    className="bm-cancel"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="bm-primary"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Batch"
                                            : "Save Batch"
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