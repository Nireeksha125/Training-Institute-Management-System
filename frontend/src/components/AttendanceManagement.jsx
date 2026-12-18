import { useState, useEffect } from "react";
import api from "../services/api";
import "../styles/AttendanceManagement.css";

import {
    ClipboardList,
    CheckCircle,
    XCircle,
    Clock,
    Search,
    RefreshCw
} from "lucide-react";

const statuses = ["Present", "Absent"];

const getId = (item) => item?._id || item?.id;

export default function AttendanceManagement() {

    const [attendance, setAttendance] = useState([]);
    const [batches, setBatches] = useState([]);

    const [search, setSearch] = useState("");
    const [filterBatch, setFilterBatch] = useState("");
    const [filterDate, setFilterDate] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);


    // FETCH ATTENDANCE

    const fetchAttendance = async () => {
        try {
            setLoading(true);

            const res = await api.get("/attendance");

            setAttendance(res.data.attendance || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load attendance"
            );
        } finally {
            setLoading(false);
        }
    };


    // FETCH BATCHES

    const fetchBatches = async () => {
        try {
            const res = await api.get("/batches");

            setBatches(res.data.batches || []);

        } catch (err) {
            setError("Failed to load batches");
        }
    };


    // INITIAL DATA LOADING

    useEffect(() => {
        fetchAttendance();
        fetchBatches();
    }, []);


    // AUTO HIDE ERROR MESSAGE

    useEffect(() => {

        if (!error) return;

        const timer = setTimeout(() => {
            setError("");
        }, 3000);

        return () => clearTimeout(timer);

    }, [error]);


    // REFRESH ATTENDANCE

    const handleRefresh = async () => {

        setSearch("");
        setFilterBatch("");
        setFilterDate("");
        setFilterStatus("");
        setError("");

        await fetchAttendance();
        await fetchBatches();
    };


    // FILTER ATTENDANCE RECORDS

    const filteredAttendance = attendance.filter(record => {

        const query = search.toLowerCase();

        const matchesSearch = [
            record.student?.name,
            record.student?.email,
            record.batch?.name,
            record.batch?.course?.name,
            record.status
        ].some(value =>
            String(value || "")
                .toLowerCase()
                .includes(query)
        );

        const matchesBatch =
            !filterBatch ||
            getId(record.batch) === filterBatch;

        const matchesDate =
            !filterDate ||
            record.date?.slice(0, 10) === filterDate;

        const matchesStatus =
            !filterStatus ||
            record.status === filterStatus;

        return matchesSearch &&
            matchesBatch &&
            matchesDate &&
            matchesStatus;
    });


    // ATTENDANCE STATISTICS

    const present = attendance.filter(
        item => item.status === "Present"
    ).length;

    const absent = attendance.filter(
        item => item.status === "Absent"
    ).length;
    
    const percentage = attendance.length
    ? (present / attendance.length * 100).toFixed(1)
    : "0";

    const stats = [
        {
            title: "Total Records",
            value: attendance.length,
            icon: ClipboardList,
            color: "purple"
        },
        {
            title: "Present",
            value: present,
            icon: CheckCircle,
            color: "green"
        },
        {
            title: "Absent",
            value: absent,
            icon: XCircle,
            color: "red"
        }
    ];


    // FORMAT DATE

    const formatDate = (value) =>
        value
            ? new Date(value).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC"
            })
            : "-";


    return (
        <div className="at-container">

            {/* PAGE HEADER */}

            <div className="at-header">

                <div>
                    <h2>Attendance Overview</h2>

                    <p>
                        View and monitor batch-wise student attendance.
                    </p>
                </div>

            </div>


            {/* ERROR MESSAGE */}

            {error && (
                <div className="at-error">
                    {error}
                </div>
            )}


            {/* STATISTICS CARDS */}

            <div className="at-stats">

                {stats.map(item => (

                    <div
                        className="at-stat-card"
                        key={item.title}
                    >

                        <div className={`at-icon ${item.color}`}>
                            <item.icon size={25} />
                        </div>

                        <div>
                            <p>{item.title}</p>
                            <h3>{item.value}</h3>
                        </div>

                    </div>

                ))}

            </div>


            {/* ATTENDANCE PERCENTAGE */}

            <div className="at-percentage">

                <span>
                    Overall Attendance Percentage
                </span>

                <strong>{percentage}%</strong>

            </div>


            {/* ATTENDANCE TABLE */}

            <div className="at-table-card">

                {/* SEARCH AND FILTERS */}

                <div className="at-toolbar">

                    <div className="at-search">

                        <Search size={18} />

                        <input
                            placeholder="Search attendance..."
                            value={search}
                            onChange={e =>
                                setSearch(e.target.value)
                            }
                        />

                    </div>


                    {/* BATCH FILTER */}

                    <select
                        value={filterBatch}
                        onChange={e =>
                            setFilterBatch(e.target.value)
                        }
                    >

                        <option value="">
                            All Batches
                        </option>

                        {batches.map(item => (

                            <option
                                key={getId(item)}
                                value={getId(item)}
                            >
                                {item.name}
                            </option>

                        ))}

                    </select>


                    {/* DATE FILTER */}

                    <input
                        type="date"
                        value={filterDate}
                        onChange={e =>
                            setFilterDate(e.target.value)
                        }
                    />


                    {/* STATUS FILTER */}

                    <select
                        value={filterStatus}
                        onChange={e =>
                            setFilterStatus(e.target.value)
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


                    {/* REFRESH BUTTON */}

                    <button
                        className="at-secondary"
                        onClick={handleRefresh}
                        disabled={loading}
                    >

                        <RefreshCw size={17} />
                        Refresh

                    </button>

                </div>


                {/* READ-ONLY ATTENDANCE TABLE */}

                <div className="at-table-wrapper">

                    <table className="at-table">

                        <thead>

                            <tr>
                                <th>Sl. No.</th>
                                <th>Student Name</th>
                                <th>Batch</th>
                                <th>Course</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Remarks</th>
                            </tr>

                        </thead>

                        <tbody>

                            {loading ? (

                                <tr>
                                    <td colSpan="7">
                                        Loading attendance...
                                    </td>
                                </tr>

                            ) : filteredAttendance.length === 0 ? (

                                <tr>
                                    <td colSpan="7">
                                        No attendance records found
                                    </td>
                                </tr>

                            ) : (

                                filteredAttendance.map(
                                    (record, index) => (

                                        <tr key={getId(record)}>

                                            <td>{index + 1}</td>

                                            <td>

                                                <strong>
                                                    {record.student?.name || "-"}
                                                </strong>

                                                <small>
                                                    {record.student?.email}
                                                </small>

                                            </td>

                                            <td>
                                                {record.batch?.name || "-"}
                                            </td>

                                            <td>
                                                {record.batch?.course?.name || "-"}
                                            </td>

                                            <td>
                                                {formatDate(record.date)}
                                            </td>

                                            <td>

                                                <span className={
                                                    `at-badge ${record.status.toLowerCase()}`
                                                }>

                                                    {record.status}

                                                </span>

                                            </td>

                                            <td>
                                                {record.remarks || "-"}
                                            </td>

                                        </tr>

                                    )
                                )

                            )}

                        </tbody>

                    </table>

                </div>


                {/* TABLE FOOTER */}

                <div className="at-footer">

                    Showing {filteredAttendance.length} of{" "}
                    {attendance.length} records

                </div>

            </div>

        </div>
    );
}