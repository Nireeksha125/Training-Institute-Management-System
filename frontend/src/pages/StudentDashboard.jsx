import { useState, useEffect } from "react";
import api from "../services/api";
import LogoutButton from "../components/LogoutButton";
import "../styles/StudentDashboard.css";

import {
    GraduationCap,
    LayoutDashboard,
    Layers,
    BookOpen,
    CalendarCheck,
    UserRound,
    RefreshCw,
    Search,
    CheckCircle
} from "lucide-react";

export default function StudentDashboard() {

    const [activePage, setActivePage] = useState("Dashboard");

    const [data, setData] = useState({
        profile: {},
        statistics: {},
        enrollments: [],
        attendance: []
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [batchFilter, setBatchFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    // FETCH STUDENT DASHBOARD

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const res = await api.get("/students/dashboard");

            setData(res.data);
            return true;

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load student dashboard"
            );

            return false;

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    useEffect(() => {
        if (!success) return;

        const timer = setTimeout(() => {
            setSuccess("");
        }, 3000);

        return () => clearTimeout(timer);

    }, [success]);

    // SIDEBAR MENU

    const menu = [
        {
            name: "Dashboard",
            icon: LayoutDashboard
        },
        {
            name: "My Courses",
            icon: BookOpen
        },
        {
            name: "My Batches",
            icon: Layers
        },
        {
            name: "My Attendance",
            icon: CalendarCheck
        },
        {
            name: "My Profile",
            icon: UserRound
        }
    ];

    // RESET FILTERS

    const resetFilters = () => {
        setSearch("");
        setBatchFilter("");
        setStatusFilter("");
        setDateFilter("");
    };

    const changePage = page => {
        setActivePage(page);
        resetFilters();
        setSuccess("");
        fetchDashboard();
    };

    // REFRESH DATA

    const refreshData = async () => {
        resetFilters();
        setSuccess("");

        const refreshed = await fetchDashboard();

        if (refreshed) {
            setSuccess("Data refreshed successfully");
        }
    };

    // DASHBOARD STATISTICS

    const statistics = data.statistics;

    const stats = [
        {
            title: "Active Courses",
            value: statistics.totalCourses,
            icon: BookOpen,
            color: "purple",
            page: "My Courses"
        },
        {
            title: "Active Batches",
            value: statistics.totalBatches,
            icon: Layers,
            color: "orange",
            page: "My Batches"
        },
        {
            title: "Completed Enrollments",
            value: statistics.completedEnrollments,
            icon: CheckCircle,
            color: "green",
            page: "My Courses"
        },
        {
            title: "Attendance Percentage",
            value: `${statistics.percentage ?? 0}%`,
            icon: CalendarCheck,
            color: "blue",
            page: "My Attendance"
        }
    ];

    // UNIQUE BATCHES

    const batches = Array.from(
        new Map(
            data.enrollments
                .filter(item => item.batch)
                .map(item => [
                    item.batch._id,
                    item.batch
                ])
        ).values()
    );

    // ATTENDANCE FILTER BATCHES

    const attendanceBatches = Array.from(
        new Map(
            [...batches,
                ...data.attendance
                    .map(item => item.batch)
                    .filter(Boolean)
            ].map(batch => [batch._id, batch])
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

    // BATCH TIMING

    const formatTiming = batch => {
        if (typeof batch?.timing === "string") {
            return batch.timing;
        }

        const timing = batch?.timing || batch?.timings;

        if (typeof timing === "string") {
            return timing;
        }

        const start =
            timing?.startTime ||
            timing?.start ||
            batch?.startTime;

        const end =
            timing?.endTime ||
            timing?.end ||
            batch?.endTime;

        const formatTime = value => {
            if (!value) return "";

            const match = String(value).match(
                /^(\d{1,2}):(\d{2})(?::\d{2})?$/
            );

            if (!match) return value;

            const hour = Number(match[1]);

            return `${hour % 12 || 12}:${match[2]} ${
                hour >= 12 ? "PM" : "AM"
            }`;
        };

        return start && end
            ? `${formatTime(start)} - ${formatTime(end)}`
            : "-";
    };

    // SEARCH FUNCTION

    const matches = (...values) =>
        values.some(value =>
            String(value ?? "")
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        );

    // FILTER COURSES

    const filteredCourses = data.enrollments.filter(item =>
        matches(
            item.batch?.course?.name,
            item.batch?.course?.code,
            item.batch?.name,
            item.status
        ) &&
        (!statusFilter || item.status === statusFilter)
    );

    // FILTER BATCHES

    const filteredBatches = batches.filter(batch =>
        matches(
            batch.name,
            batch.code,
            batch.course?.name,
            batch.trainer?.name,
            batch.status
        ) &&
        (!statusFilter || batch.status === statusFilter)
    );

    // FILTER ATTENDANCE

    const filteredAttendance = data.attendance.filter(item =>
        matches(
            item.batch?.name,
            item.batch?.course?.name,
            item.status,
            item.remarks
        ) &&
        (!batchFilter || item.batch?._id === batchFilter) &&
        (!statusFilter || item.status === statusFilter) &&
        (!dateFilter || dateKey(item.date) === dateFilter)
    );

    // STATUS BADGE

    const statusBadge = status => (
        <span
            className={`sd-badge ${(status || "").toLowerCase()}`}
        >
            {status || "-"}
        </span>
    );

    // REUSABLE TABLE

    const renderTable = (headers, rows) => (
        <div className="sd-table-wrapper">

            <table className="sd-table">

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

            <div className="sd-record-count">
                Showing {rows.length} records
            </div>

        </div>
    );

    const descriptions = {
        "My Courses":
            "View your enrolled courses and enrollment status.",

        "My Batches":
            "View your batch schedule and assigned trainers.",

        "My Attendance":
            "Track your attendance history and learning progress.",

        "My Profile":
            "View your registered personal information."
    };

    return (

        <div className="sd-layout">

            {/* SIDEBAR */}

            <aside className="sd-sidebar">

                <div className="sd-logo">
                    <GraduationCap size={32} />
                    EduManage
                </div>

                <p className="sd-workspace">
                    STUDENT WORKSPACE
                </p>

                <nav>

                    {menu.map(item => (

                        <button
                            key={item.name}
                            className={
                                activePage === item.name
                                    ? "sd-nav active"
                                    : "sd-nav"
                            }
                            onClick={() => changePage(item.name)}
                        >

                            <item.icon size={21} />

                            {item.name}

                        </button>

                    ))}

                </nav>

                <div className="sd-logout">
                    <LogoutButton />
                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="sd-main">

                <header className="sd-topbar">

                    <div>
                        <h2>{activePage}</h2>
                        <p>Training Institute Management</p>
                    </div>

                    <div className="sd-profile">

                        <div className="sd-avatar">
                            {(user.name || "Student")[0]
                                .toUpperCase()}
                        </div>

                        <div>
                            <strong>
                                {user.name || "Student"}
                            </strong>
                            <p>Student</p>
                        </div>

                    </div>

                </header>

                <div className="sd-content">

                    {error && (
                        <div className="sd-error" role="alert">
                            {error}

                            <button
                                className="sd-refresh"
                                onClick={refreshData}
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="sd-success">
                            {success}
                        </div>
                    )}

                    {loading ? (

                        <p>Loading dashboard...</p>

                    ) : error ? null :

                    activePage === "Dashboard" ? (

                        <>

                            {/* WELCOME BANNER */}

                            <div className="sd-banner">

                                <div>

                                    <small>
                                        STUDENT WORKSPACE
                                    </small>

                                    <h1>
                                        Welcome, {user.name || "Student"}!
                                    </h1>

                                    <p>
                                        Track your courses, batch schedules,
                                        attendance and learning progress.
                                    </p>

                                </div>

                                <GraduationCap size={100} />

                            </div>

                            <div className="sd-overview-header">

                                <h2>Learning Overview</h2>

                                <button
                                    className="sd-refresh"
                                    onClick={refreshData}
                                >
                                    <RefreshCw size={17} />
                                    Refresh
                                </button>

                            </div>

                            {/* STATISTICS CARDS */}

                            <div className="sd-stats">

                                {stats.map(item => (

                                    <div
                                        className="sd-stat-card"
                                        key={item.title}
                                    >

                                        <div
                                            className={`sd-icon ${item.color}`}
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

                            {/* ATTENDANCE SUMMARY */}

                            <div className="sd-panel">

                                <h2>Attendance Overview</h2>

                                <div className="sd-summary">

                                    <div>
                                        <p>Present</p>
                                        <h2 className="sd-present">
                                            {statistics.present || 0}
                                        </h2>
                                    </div>

                                    <div>
                                        <p>Absent</p>
                                        <h2 className="sd-absent">
                                            {statistics.absent || 0}
                                        </h2>
                                    </div>

                                    <div>
                                        <p>Total Attendance Records</p>
                                        <h2>
                                            {statistics.totalAttendance || 0}
                                        </h2>
                                    </div>

                                </div>

                                <div className="sd-progress-section">

                                    <div className="sd-progress-label">

                                        <strong>
                                            Overall Attendance
                                        </strong>

                                        <strong>
                                            {statistics.percentage || 0}%
                                        </strong>

                                    </div>

                                    <div
                                        className="sd-progress-track"
                                        role="progressbar"
                                        aria-label="Overall attendance"
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={
                                            statistics.percentage || 0
                                        }
                                    >

                                        <div
                                            className="sd-progress-fill"
                                            style={{
                                                width: `${
                                                    statistics.percentage || 0
                                                }%`
                                            }}
                                        />

                                    </div>

                                    <p>
                                        Attendance percentage includes
                                        Present records.
                                    </p>

                                </div>

                            </div>

                        </>

                    ) : (

                        <div className="sd-panel">

                            <div className="sd-panel-header">

                                <div>
                                    <h2>{activePage}</h2>
                                    <p>{descriptions[activePage]}</p>
                                </div>

                            </div>

                            {/* SEARCH AND FILTERS */}

                            <div className="sd-filters">

                                {activePage !== "My Profile" && (

                                    <div className="sd-search">

                                        <Search size={18} />

                                        <input
                                            type="text"
                                            placeholder={`Search ${
                                                activePage
                                                    .replace("My ", "")
                                                    .toLowerCase()
                                            }...`}
                                            value={search}
                                            onChange={e =>
                                                setSearch(e.target.value)
                                            }
                                        />

                                    </div>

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
                                        <option>Completed</option>
                                        <option>Cancelled</option>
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

                                {activePage === "My Attendance" && (

                                    <>

                                        <select
                                            value={batchFilter}
                                            onChange={e =>
                                                setBatchFilter(e.target.value)
                                            }
                                        >

                                            <option value="">
                                                All Batches
                                            </option>

                                            {attendanceBatches.map(batch => (
                                                <option
                                                    key={batch._id}
                                                    value={batch._id}
                                                >
                                                    {batch.name}
                                                </option>
                                            ))}

                                        </select>

                                        <select
                                            value={statusFilter}
                                            onChange={e =>
                                                setStatusFilter(e.target.value)
                                            }
                                        >
                                            <option value="">
                                                All Statuses
                                            </option>
                                            <option>Present</option>
                                            <option>Absent</option>
                                        </select>

                                        <input
                                            type="date"
                                            aria-label="Filter attendance date"
                                            value={dateFilter}
                                            onChange={e =>
                                                setDateFilter(e.target.value)
                                            }
                                        />

                                    </>

                                )}

                                <button
                                    className="sd-refresh"
                                    onClick={refreshData}
                                >
                                    <RefreshCw size={17} />
                                    Refresh
                                </button>

                            </div>

                            {/* MY COURSES */}

                            {activePage === "My Courses" &&

                                renderTable(
                                    [
                                        "Course Code",
                                        "Course Name",
                                        "Batch",
                                        "Trainer",
                                        "Enrollment Status"
                                    ],

                                    filteredCourses.map(item => [
                                        item.batch?.course?.code || "-",
                                        item.batch?.course?.name || "-",
                                        item.batch?.name || "-",
                                        item.batch?.trainer?.name || "-",
                                        statusBadge(item.status)
                                    ])
                                )

                            }

                            {/* MY BATCHES */}

                            {activePage === "My Batches" &&

                                renderTable(
                                    [
                                        "Batch Code",
                                        "Batch Name",
                                        "Course",
                                        "Trainer",
                                        "Start Date",
                                        "End Date",
                                        "Timing",
                                        "Status"
                                    ],

                                    filteredBatches.map(batch => [
                                        batch.code || "-",
                                        batch.name || "-",
                                        batch.course?.name || "-",
                                        batch.trainer?.name || "-",
                                        formatDate(batch.startDate),
                                        formatDate(batch.endDate),
                                        formatTiming(batch),
                                        statusBadge(batch.status)
                                    ])
                                )

                            }

                            {/* MY ATTENDANCE */}

                            {activePage === "My Attendance" &&

                                renderTable(
                                    [
                                        "Date",
                                        "Batch",
                                        "Course",
                                        "Status",
                                        "Remarks"
                                    ],

                                    filteredAttendance.map(item => [
                                        formatDate(item.date),
                                        item.batch?.name || "-",
                                        item.batch?.course?.name || "-",
                                        statusBadge(item.status),
                                        item.remarks || "-"
                                    ])
                                )

                            }

                            {/* MY PROFILE */}

                            {activePage === "My Profile" && (

                                <div className="sd-profile-card">

                                    <div className="sd-profile-heading">

                                        <div className="sd-large-avatar">
                                            {(data.profile.name ||
                                                "Student")[0].toUpperCase()}
                                        </div>

                                        <div>
                                            <h2>
                                                {data.profile.name || "-"}
                                            </h2>
                                            <p>Registered Student</p>
                                        </div>

                                    </div>

                                    <div className="sd-profile-grid">

                                        <div>
                                            <label>Full Name</label>
                                            <strong>
                                                {data.profile.name || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <label>Email Address</label>
                                            <strong>
                                                {data.profile.email || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <label>Phone Number</label>
                                            <strong>
                                                {data.profile.phone || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <label>Account Role</label>
                                            <strong>Student</strong>
                                        </div>

                                        <div>
                                            <label>Registered On</label>
                                            <strong>
                                                {formatDate(
                                                    data.profile.createdAt
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="sd-profile-note">
                                        Contact your administrator if you
                                        need to update your personal details.
                                    </div>

                                </div>

                            )}

                        </div>

                    )}

                </div>

                <footer className="sd-footer">
                    © {new Date().getFullYear()} EduManage.
                    All rights reserved.
                </footer>

            </main>

        </div>

    );
}