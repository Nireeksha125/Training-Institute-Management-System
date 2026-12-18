import { useState, useEffect } from "react";
import api from "../services/api";
import LogoutButton from "../components/LogoutButton";
import "../styles/TrainerDashboard.css";

import {
    GraduationCap,
    LayoutDashboard,
    Layers,
    BookOpen,
    Users,
    CalendarCheck,
    RefreshCw,
    Search,
    Plus,
    Pencil,
    X
} from "lucide-react";

const statuses = ["Present", "Absent"];

export default function TrainerDashboard() {

    const [activePage, setActivePage] = useState("Dashboard");

    const [data, setData] = useState({
        statistics: {},
        batches: [],
        enrollments: [],
        attendance: []
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
    if (!error) return;

    const timer = setTimeout(() => {
        setError("");
    }, 3000);

    return () => clearTimeout(timer);
}, [error]);
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [batchFilter, setBatchFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");

    const [modal, setModal] = useState(null);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    // FETCH TRAINER DASHBOARD

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const res = await api.get("/trainers/dashboard");

            setData(res.data);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load trainer dashboard"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    useEffect(() => {
        if (success) {
            const timer = setTimeout(() => {
                setSuccess("");
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [success]);

    // SIDEBAR MENU

    const menu = [
        {
            name: "Dashboard",
            icon: LayoutDashboard
        },
        {
            name: "My Batches",
            icon: Layers
        },
        {
            name: "My Courses",
            icon: BookOpen
        },
        {
            name: "My Students",
            icon: Users
        },
        {
            name: "Attendance",
            icon: CalendarCheck
        }
    ];

    const changePage = page => {
        setActivePage(page);
        setSearch("");
        setBatchFilter("");
        setStatusFilter("");
        setDateFilter("");
        setSuccess("");
        fetchDashboard();
    };

    // DASHBOARD STATISTICS

    const stats = [
        {
            title: "Assigned Batches",
            value: data.statistics.totalBatches,
            icon: Layers,
            color: "purple",
            page: "My Batches"
        },
        {
            title: "Assigned Courses",
            value: data.statistics.totalCourses,
            icon: BookOpen,
            color: "orange",
            page: "My Courses"
        },
        {
            title: "Total Students",
            value: data.statistics.totalStudents,
            icon: Users,
            color: "green",
            page: "My Students"
        },
        {
            title: "Attendance Records",
            value: data.statistics.totalAttendance,
            icon: CalendarCheck,
            color: "blue",
            page: "Attendance"
        }
    ];

    // GET UNIQUE COURSES

    const courses = Array.from(
        new Map(
            data.batches
                .filter(batch => batch.course)
                .map(batch => [
                    batch.course._id,
                    batch.course
                ])
        ).values()
    );

    // DATE FORMATTING

    const formatDate = value =>
        value
            ? new Date(value).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC"
            })
            : "-";

    const dateKey = value =>
        value ? String(value).slice(0, 10) : "";

    const today = () => {
        const date = new Date();

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // SEARCH FUNCTION

    const matches = (...values) =>
        values.some(value =>
            String(value ?? "")
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        );

    // FILTER BATCHES

    const filteredBatches = data.batches.filter(batch =>
        matches(
            batch.name,
            batch.code,
            batch.course?.name,
            batch.status
        ) &&
        (!statusFilter || batch.status === statusFilter)
    );

    // FILTER COURSES

    const filteredCourses = courses.filter(course =>
        matches(
            course.name,
            course.code,
            course.status
        ) &&
        (!statusFilter || course.status === statusFilter)
    );

    // FILTER STUDENTS

    const filteredStudents = data.enrollments.filter(item =>
        matches(
            item.student?.name,
            item.student?.email,
            item.student?.phone,
            item.batch?.name,
            item.batch?.course?.name
        ) &&
        (!batchFilter || item.batch?._id === batchFilter)
    );

    // FILTER ATTENDANCE

    const filteredAttendance = data.attendance.filter(item =>
        matches(
            item.student?.name,
            item.student?.email,
            item.batch?.name,
            item.status,
            item.remarks
        ) &&
        (!batchFilter || item.batch?._id === batchFilter) &&
        (!statusFilter || item.status === statusFilter) &&
        (!dateFilter || dateKey(item.date) === dateFilter)
    );

    // OPEN MARK ATTENDANCE FORM

    const openMark = () => {
        setFormError("");

        setModal({
            mode: "add",
            batch: "",
            date: today(),
            records: []
        });
    };

    // LOAD STUDENTS FROM SELECTED BATCH

    const selectBatch = batchId => {

        setFormError("");

        const students = data.enrollments
            .filter(item =>
                item.batch?._id === batchId &&
                item.student
            )
            .map(item => ({
                student: item.student._id,
                name: item.student.name,
                email: item.student.email,
                status: "Present",
                remarks: ""
            }));

        setModal(previous => ({
            ...previous,
            batch: batchId,
            records: students
        }));
    };

    // CHANGE INDIVIDUAL ATTENDANCE

    const updateRecord = (studentId, field, value) => {

        setModal(previous => ({
            ...previous,

            records: previous.records.map(record =>
                record.student === studentId
                    ? {
                        ...record,
                        [field]: value
                    }
                    : record
            )
        }));
    };

    // MARK ALL PRESENT

    const markAllPresent = () => {

        setModal(previous => ({
            ...previous,

            records: previous.records.map(record => ({
                ...record,
                status: "Present"
            }))
        }));
    };

    // OPEN EDIT ATTENDANCE FORM

    const openEdit = item => {

        setFormError("");

        setModal({
            mode: "edit",
            id: item._id,
            name: item.student?.name || "-",
            batchName: item.batch?.name || "-",
            date: dateKey(item.date),
            status: item.status,
            remarks: item.remarks || ""
        });
    };

    // SAVE ATTENDANCE

    const saveAttendance = async event => {

        event.preventDefault();

        setSaving(true);
        setFormError("");

        try {

            if (modal.mode === "add") {

                if (!modal.batch || !modal.records.length) {
                    setFormError(
                        "Please select a batch with enrolled students"
                    );
                    return;
                }

                const res = await api.post("/attendance", {
                    batch: modal.batch,
                    date: modal.date,

                    records: modal.records.map(record => ({
                        student: record.student,
                        status: record.status,
                        remarks: record.remarks
                    }))
                });

                setSuccess(
                    res.data.message ||
                    "Attendance marked successfully"
                );

            } else {

                const res = await api.put(
                    `/attendance/${modal.id}`,
                    {
                        status: modal.status,
                        remarks: modal.remarks
                    }
                );

                setSuccess(
                    res.data.message ||
                    "Attendance updated successfully"
                );
            }

            setModal(null);

            await fetchDashboard();

        } catch (err) {

            setFormError(
                err.response?.data?.message ||
                "Failed to save attendance"
            );

        } finally {
            setSaving(false);
        }
    };

    // REFRESH DATA

    const refreshData = async () => {

    setSearch("");
    setBatchFilter("");
    setStatusFilter("");
    setDateFilter("");

    await fetchDashboard();

    setSuccess("Data refreshed successfully");
};

    // STATUS BADGE

    const statusBadge = status => (
        <span
            className={
                `td-badge ${(status || "").toLowerCase()}`
            }
        >
            {status || "-"}
        </span>
    );

    // REUSABLE TABLE

    const renderTable = (headers, rows) => (

        <div className="td-table-wrapper">

            <table className="td-table">

                <thead>
                    <tr>
                        {headers.map(header => (
                            <th key={header}>
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>

                    {rows.length === 0 ? (

                        <tr>
                            <td colSpan={headers.length}>
                                No records found
                            </td>
                        </tr>

                    ) : (

                        rows.map((row, index) => (

                            <tr key={index}>

                                {row.map((cell, i) => (
                                    <td key={i}>
                                        {cell}
                                    </td>
                                ))}

                            </tr>
                        ))
                    )}

                </tbody>

            </table>

            <div className="td-record-count">
                Showing {rows.length} records
            </div>

        </div>
    );

    return (

        <div className="td-layout">

            {/* SIDEBAR */}

            <aside className="td-sidebar">

                <div className="td-logo">
                    <GraduationCap size={32} />
                    EduManage
                </div>

                <p className="td-workspace">
                    TRAINER WORKSPACE
                </p>

                <nav>

                    {menu.map(item => (

                        <button
                            key={item.name}

                            className={
                                activePage === item.name
                                    ? "td-nav active"
                                    : "td-nav"
                            }

                            onClick={() =>
                                changePage(item.name)
                            }
                        >

                            <item.icon size={21} />

                            {item.name}

                        </button>
                    ))}

                </nav>

                <div className="td-logout">
                    <LogoutButton />
                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="td-main">

                <header className="td-topbar">

                    <div>
                        <h2>{activePage}</h2>
                        <p>Training Institute Management</p>
                    </div>

                    <div className="td-profile">

                        <div className="td-avatar">
                            {(user.name || "Trainer")[0]
                                .toUpperCase()}
                        </div>

                        <div>
                            <strong>
                                {user.name || "Trainer"}
                            </strong>

                            <p>Trainer</p>
                        </div>

                    </div>

                </header>

                <div className="td-content">

                    {error && (
                        <div className="td-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="td-success">
                            {success}
                        </div>
                    )}

                    {loading ? (

                        <p>Loading dashboard...</p>

                    ) : activePage === "Dashboard" ? (

                        <>

                            <div className="td-banner">

                                <div>

                                    <small>
                                        TRAINER WORKSPACE
                                    </small>

                                    <h1>
                                        Welcome, {user.name || "Trainer"}!
                                    </h1>

                                    <p>
                                        Manage your assigned batches,
                                        students and training activities.
                                    </p>

                                </div>

                                <GraduationCap size={100} />

                            </div>

                            <h2>Training Overview</h2>

                            <div className="td-stats">

                                {stats.map(item => (

                                    <div
                                        className="td-stat-card"
                                        key={item.title}
                                    >

                                        <div
                                            className={
                                                `td-icon ${item.color}`
                                            }
                                        >
                                            <item.icon size={25} />
                                        </div>

                                        <p>{item.title}</p>

                                        <h2>{item.value ?? 0}</h2>

                                        <button
                                            onClick={() =>
                                                changePage(item.page)
                                            }
                                        >
                                            View details →
                                        </button>

                                    </div>

                                ))}

                            </div>

                            <div className="td-panel">

                                <h2>Attendance Overview</h2>

                                <div className="td-summary">

                                    <div>
                                        <p>Present</p>
                                        <h2>
                                            {data.statistics.present || 0}
                                        </h2>
                                    </div>

                                    <div>
                                        <p>Absent</p>
                                        <h2>
                                            {data.statistics.absent || 0}
                                        </h2>
                                    </div>

                                    <div>
                                        <p>Attendance Percentage</p>
                                        <h2>
                                            {data.statistics.percentage || 0}%
                                        </h2>
                                    </div>

                                </div>

                            </div>

                        </>

                    ) : (

                        <div className="td-panel">

                            {/* PAGE HEADER */}

                            <div className="td-panel-header">

                                <div>

                                    <h2>{activePage}</h2>

                                    <p>
                                        {activePage === "Attendance"
                                            ? "Manage attendance for your assigned batches."
                                            : "View your assigned training details."
                                        }
                                    </p>

                                </div>

                                {activePage === "Attendance" && (

                                    <button
                                        className="td-primary"
                                        onClick={openMark}
                                    >
                                        <Plus size={18} />
                                        Mark Attendance
                                    </button>

                                )}

                            </div>

                            {/* SEARCH AND FILTERS */}

                            <div className="td-filters">

                                <div className="td-search">

                                    <Search size={18} />

                                    <input
                                        type="text"
                                        placeholder={
                                            `Search ${activePage
                                                .replace("My ", "")
                                                .toLowerCase()}...`
                                        }
                                        value={search}
                                        onChange={e =>
                                            setSearch(e.target.value)
                                        }
                                    />

                                </div>

                                {(activePage === "My Students" ||
                                    activePage === "Attendance") && (

                                    <select
                                        value={batchFilter}
                                        onChange={e =>
                                            setBatchFilter(e.target.value)
                                        }
                                    >

                                        <option value="">
                                            All Batches
                                        </option>

                                        {data.batches.map(batch => (

                                            <option
                                                key={batch._id}
                                                value={batch._id}
                                            >
                                                {batch.name}
                                            </option>

                                        ))}

                                    </select>

                                )}

                                {activePage === "My Batches" && (

                                    <select
                                        value={statusFilter}
                                        onChange={e =>
                                            setStatusFilter(e.target.value)
                                        }
                                    >

                                        <option value="">
                                            All Statuses
                                        </option>

                                        <option>Upcoming</option>
                                        <option>Ongoing</option>
                                        <option>Completed</option>

                                    </select>

                                )}

                                {activePage === "My Courses" && (

                                    <select
                                        value={statusFilter}
                                        onChange={e =>
                                            setStatusFilter(e.target.value)
                                        }
                                    >

                                        <option value="">
                                            All Statuses
                                        </option>

                                        <option>Active</option>
                                        <option>Inactive</option>

                                    </select>

                                )}

                                {activePage === "Attendance" && (

                                    <>

                                        <input
                                            type="date"
                                            aria-label="Filter attendance date"
                                            value={dateFilter}
                                            onChange={e =>
                                                setDateFilter(e.target.value)
                                            }
                                        />

                                        <select
                                            value={statusFilter}
                                            onChange={e =>
                                                setStatusFilter(e.target.value)
                                            }
                                        >

                                            <option value="">
                                                All Statuses
                                            </option>

                                            {statuses.map(status => (
                                                <option key={status}>
                                                    {status}
                                                </option>
                                            ))}

                                        </select>

                                    </>

                                )}

                                <button
                                    className="td-refresh"
                                    onClick={refreshData}
                                >
                                    <RefreshCw size={17} />
                                    Refresh
                                </button>

                            </div>

                            {/* MY BATCHES */}

                            {activePage === "My Batches" &&
                                renderTable(

                                    [
                                        "Sl. No.",
                                        "Batch",
                                        "Course",
                                        "Start Date",
                                        "End Date",
                                        "Timing",
                                        "Capacity",
                                        "Status"
                                    ],

                                    filteredBatches.map((batch, i) => [

                                        i + 1,
                                        batch.name,
                                        batch.course?.name || "-",
                                        formatDate(batch.startDate),
                                        formatDate(batch.endDate),

                                        batch.timing ||
                                        batch.timeSlot ||
                                        batch.classTiming ||
                                        batch.classTime ||
                                        batch.schedule ||
                                        "-",

                                        batch.capacity,
                                        statusBadge(batch.status)

                                    ])
                                )
                            }

                            {/* MY COURSES */}

                            {activePage === "My Courses" &&
                                renderTable(

                                    [
                                        "Sl. No.",
                                        "Course",
                                        "Code",
                                        "Duration",
                                        "Fee",
                                        "Status"
                                    ],

                                    filteredCourses.map((course, i) => [

                                        i + 1,
                                        course.name,
                                        course.code,
                                        `${course.duration} months`,
                                        `₹${course.fee}`,
                                        statusBadge(course.status)

                                    ])
                                )
                            }

                            {/* MY STUDENTS */}

                            {activePage === "My Students" &&
                                renderTable(

                                    [
                                        "Sl. No.",
                                        "Student Name",
                                        "Email",
                                        "Phone",
                                        "Batch",
                                        "Course"
                                    ],

                                    filteredStudents.map((item, i) => [

                                        i + 1,
                                        item.student?.name || "-",
                                        item.student?.email || "-",
                                        item.student?.phone || "-",
                                        item.batch?.name || "-",
                                        item.batch?.course?.name || "-"

                                    ])
                                )
                            }

                            {/* ATTENDANCE */}

                            {activePage === "Attendance" &&
                                renderTable(

                                    [
                                        "Sl. No.",
                                        "Student",
                                        "Batch",
                                        "Date",
                                        "Status",
                                        "Remarks",
                                        "Actions"
                                    ],

                                    filteredAttendance.map((item, i) => [

                                        i + 1,
                                        item.student?.name || "-",
                                        item.batch?.name || "-",
                                        formatDate(item.date),
                                        statusBadge(item.status),
                                        item.remarks || "-",

                                        <button
                                            className="td-edit"
                                            title="Edit Attendance"
                                            onClick={() => openEdit(item)}
                                        >
                                            <Pencil size={17} />
                                        </button>

                                    ])
                                )
                            }

                        </div>

                    )}

                </div>

                <footer className="td-footer">
                    © 2026 EduManage. Training Institute Management System.
                </footer>

            </main>

            {/* ATTENDANCE MODAL */}

            {modal && (

                <div className="td-modal-overlay">

                    <form
                        className="td-modal"
                        onSubmit={saveAttendance}
                    >

                        <div className="td-modal-header">

                            <h2>
                                {modal.mode === "add"
                                    ? "Mark Attendance"
                                    : "Edit Attendance"
                                }
                            </h2>

                            <button
                                type="button"
                                className="td-close"
                                disabled={saving}
                                onClick={() => setModal(null)}
                            >
                                <X size={23} />
                            </button>

                        </div>

                        {formError && (

                            <div className="td-error">
                                {formError}
                            </div>

                        )}

                        {modal.mode === "add" ? (

                            <>

                                <div className="td-form-grid">

                                    <label>

                                        Batch *

                                        <select
                                            required
                                            value={modal.batch}
                                            onChange={e =>
                                                selectBatch(e.target.value)
                                            }
                                        >

                                            <option value="">
                                                Select Batch
                                            </option>

                                            {data.batches.map(batch => (

                                                <option
                                                    key={batch._id}
                                                    value={batch._id}
                                                >
                                                    {batch.name}
                                                </option>

                                            ))}

                                        </select>

                                    </label>

                                    <label>

                                        Attendance Date *

                                        <input
                                            required
                                            type="date"
                                            value={modal.date}
                                            onChange={e =>
                                                setModal(previous => ({
                                                    ...previous,
                                                    date: e.target.value
                                                }))
                                            }
                                        />

                                    </label>

                                </div>

                                {modal.batch && (

                                    <div className="td-student-box">

                                        <div className="td-panel-header">

                                            <h3>
                                                Enrolled Students
                                                ({modal.records.length})
                                            </h3>

                                            <button
                                                type="button"
                                                className="td-refresh"
                                                onClick={markAllPresent}
                                            >
                                                Mark All Present
                                            </button>

                                        </div>

                                        {modal.records.length === 0 && (

                                            <p>
                                                No actively enrolled students.
                                            </p>

                                        )}

                                        {modal.records.map(record => (

                                            <div
                                                className="td-record"
                                                key={record.student}
                                            >

                                                <div>

                                                    <strong>
                                                        {record.name}
                                                    </strong>

                                                    <p>
                                                        {record.email}
                                                    </p>

                                                </div>

                                                <select
                                                    value={record.status}
                                                    onChange={e =>
                                                        updateRecord(
                                                            record.student,
                                                            "status",
                                                            e.target.value
                                                        )
                                                    }
                                                >

                                                    {statuses.map(status => (

                                                        <option key={status}>
                                                            {status}
                                                        </option>

                                                    ))}

                                                </select>

                                                <input
                                                    type="text"
                                                    placeholder="Remarks (optional)"
                                                    value={record.remarks}
                                                    onChange={e =>
                                                        updateRecord(
                                                            record.student,
                                                            "remarks",
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                            </div>

                                        ))}

                                    </div>

                                )}

                            </>

                        ) : (

                            <>

                                <div className="td-edit-details">

                                    <p>
                                        <strong>Student: </strong>
                                        {modal.name}
                                    </p>

                                    <p>
                                        <strong>Batch: </strong>
                                        {modal.batchName}
                                    </p>

                                    <p>
                                        <strong>Date: </strong>
                                        {formatDate(modal.date)}
                                    </p>

                                </div>

                                <label>

                                    Status *

                                    <select
                                        value={modal.status}
                                        onChange={e =>
                                            setModal(previous => ({
                                                ...previous,
                                                status: e.target.value
                                            }))
                                        }
                                    >

                                        {statuses.map(status => (

                                            <option key={status}>
                                                {status}
                                            </option>

                                        ))}

                                    </select>

                                </label>

                                <label>

                                    Remarks

                                    <input
                                        type="text"
                                        value={modal.remarks}
                                        onChange={e =>
                                            setModal(previous => ({
                                                ...previous,
                                                remarks: e.target.value
                                            }))
                                        }
                                    />

                                </label>

                            </>

                        )}

                        <div className="td-modal-actions">

                            <button
                                type="button"
                                className="td-refresh"
                                disabled={saving}
                                onClick={() => setModal(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="td-primary"
                                disabled={
                                    saving ||
                                    (
                                        modal.mode === "add" &&
                                        !modal.records.length
                                    )
                                }
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Attendance"
                                }
                            </button>

                        </div>

                    </form>

                </div>

            )}

        </div>
    );
}