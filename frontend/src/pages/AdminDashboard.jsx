import { useState, useEffect } from "react";
import api from "../services/api";

import {
    GraduationCap,
    LayoutDashboard,
    Users,
    BookOpen,
    Layers,
    ClipboardList,
    CalendarCheck,
    PlusCircle,
    Menu,
    X,
    ArrowRight
} from "lucide-react";

import LogoutButton from "../components/LogoutButton";
import UserManagement from "../components/UserManagement";
import CourseManagement from "../components/CourseManagement";
import BatchManagement from "../components/BatchManagement";
import EnrollmentManagement from "../components/EnrollmentManagement";
import AttendanceManagement from "../components/AttendanceManagement";
import "../styles/Dashboard.css";

const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Students", icon: GraduationCap },
    { name: "Trainers", icon: Users },
    { name: "Courses", icon: BookOpen },
    { name: "Batches", icon: Layers },
    { name: "Enrollments", icon: ClipboardList },
    { name: "Attendance", icon: CalendarCheck }
];

const stats = [
    {
        title: "Total Students",
        icon: GraduationCap,
        color: "purple",
        page: "Students"
    },
    {
        title: "Total Trainers",
        icon: Users,
        color: "green",
        page: "Trainers"
    },
    {
        title: "Total Courses",
        icon: BookOpen,
        color: "orange",
        page: "Courses"
    },
    {
        title: "Total Batches",
        icon: Layers,
        color: "blue",
        page: "Batches"
    }
];

function AdminDashboard() {

    const [activePage, setActivePage] = useState("Dashboard");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [counts, setCounts] = useState({
    Students: null,
    Trainers: null,
    Courses: null,
    Batches: null
});

const [statsError, setStatsError] = useState("");
useEffect(() => {

    if (activePage !== "Dashboard") return;

    const fetchDashboardCounts = async () => {
        setStatsError("");

        try {
            const [students, trainers, courses, batches] = await Promise.all([
    api.get("/users?role=student"),
    api.get("/users?role=trainer"),
    api.get("/courses"),
    api.get("/batches")
]);

            setCounts((prev) => ({
    ...prev,
    Students: students.data.count,
    Trainers: trainers.data.count,
    Courses: courses.data.count,
    Batches: batches.data.count
}));

        } catch (error) {
            setCounts((previous) => ({
                ...previous,
                Students: null,
                Trainers: null,
                Courses: null
            }));

            setStatsError("Unable to load dashboard counts.");
        }
    };

    fetchDashboardCounts();

}, [activePage]);

    const user = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    const name = user?.name || "Administrator";

    const changePage = (page) => {
        setActivePage(page);
        setSidebarOpen(false);
    };

    return (
        <div className="admin-layout">

            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}

            <aside className={
                `admin-sidebar ${sidebarOpen ? "sidebar-open" : ""}`
            }>

                <div className="sidebar-brand">
                    <GraduationCap size={32} />
                    <span>EduManage</span>

                    <button
                        className="sidebar-close"
                        aria-label="Close menu"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="workspace-label">
                    ADMIN WORKSPACE
                </div>

                <nav className="sidebar-navigation">

                    {menuItems.map(({ name, icon: Icon }) => (
                        <button
                            key={name}
                            className={
                                `sidebar-link ${
                                    activePage === name ? "active" : ""
                                }`
                            }
                            onClick={() => changePage(name)}
                        >
                            <Icon size={21} />
                            <span>{name}</span>
                        </button>
                    ))}

                </nav>

                <div className="sidebar-bottom">
                    <LogoutButton />
                </div>

            </aside>

            {/* Main Content */}

            <main className="admin-main">

                <header className="dashboard-header">

                    <div className="header-left">

                        <button
                            className="mobile-menu"
                            aria-label="Open menu"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu />
                        </button>

                        <div>
                            <h2>{activePage}</h2>
                            <p>Training Institute Management</p>
                        </div>

                    </div>

                    <div className="profile-section">

                        <div className="profile-avatar">
                            {name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <strong>{name}</strong>
                            <p>Administrator</p>
                        </div>

                    </div>

                </header>

                <div className="dashboard-content">

                    {activePage === "Dashboard" ? (
                        <>

                            {/* Welcome Banner */}

                            <section className="welcome-banner">

                                <div>
                                    <span>INSTITUTE MANAGEMENT</span>

                                    <h1>Welcome, {name}!</h1>

                                    <p>
                                        Manage your students, trainers,
                                        courses and batches from one place.
                                    </p>
                                </div>

                                <GraduationCap
                                    className="welcome-icon"
                                    size={110}
                                    strokeWidth={1}
                                />

                            </section>

                            {/* Statistics */}

                            <h2 className="section-heading">
                                Institute Overview
                            </h2>
                            {statsError && (
    <div className="um-error" role="alert">
        {statsError}
    </div>
)}

                            <div className="stats-grid">

                                {stats.map(({
                                    title,
                                    icon: Icon,
                                    color,
                                    page
                                }) => (

                                    <button
                                        className="stat-card"
                                        key={title}
                                        onClick={() => changePage(page)}
                                    >

                                        <div className={
                                            `stat-icon ${color}`
                                        }>
                                            <Icon size={25} />
                                        </div>

                                        <p>{title}</p>

                                        <h2>{counts[page] ?? "—"}</h2>

                                        <span className="stat-link">
                                            View details
                                            <ArrowRight size={15} />
                                        </span>

                                    </button>

                                ))}

                            </div>

                            {/* Quick Actions */}

                            <section className="quick-actions">

                                <h2>Quick Actions</h2>

                                <p>
                                    Access institute management modules.
                                </p>

                                <div className="actions-grid">

                                    {[
                                        ["Manage Students", "Students"],
                                        ["Manage Trainers", "Trainers"],
                                        ["Manage Courses", "Courses"],
                                        ["Manage Batches", "Batches"]
                                    ].map(([label, page]) => (

                                        <button
                                            key={page}
                                            className="action-button"
                                            onClick={() => changePage(page)}
                                        >
                                            <PlusCircle size={22} />
                                            {label}
                                        </button>

                                    ))}

                                </div>

                            </section>

                        </>
                    ) : activePage === "Students" ? (
                    <UserManagement key="student" role="student" />

                     ) : activePage === "Trainers" ? (
                    <UserManagement key="trainer" role="trainer" />

                    ) : activePage === "Courses" ? (
                    <CourseManagement />

                    ) : activePage === "Batches" ? (
                    <BatchManagement />

                    ) : activePage === "Enrollments" ? (
                    <EnrollmentManagement />

                    ) : activePage === "Attendance" ? (
                    <AttendanceManagement />
                    ) : (

                        <section className="module-panel">

                            <h2>{activePage} Management</h2>

                            <p>
                                This module will be connected to
                                the backend in the upcoming steps.
                            </p>

                            <button
                                className="back-button"
                                onClick={() => changePage("Dashboard")}
                            >
                                Back to Dashboard
                            </button>

                        </section>

                    )}

                </div>

                <footer className="dashboard-footer">
                    © {new Date().getFullYear()} EduManage.
                    Training Institute Management System.
                </footer>

            </main>

        </div>
    );
}

export default AdminDashboard;