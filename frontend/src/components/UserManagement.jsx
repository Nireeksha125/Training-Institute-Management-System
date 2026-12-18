import { useState, useEffect } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Users,
    X,
    RefreshCw
} from "lucide-react";

import api from "../services/api";
import "../styles/UserManagement.css";

const emptyForm = {
    name: "",
    email: "",
    phone: "",
    password: ""
};

function UserManagement({ role }) {

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ ...emptyForm });
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Automatically clear error messages
useEffect(() => {
    if (!error) return;

    const timer = setTimeout(() => {
        setError("");
    }, 3000);

    return () => clearTimeout(timer);
}, [error]);

// Automatically clear success messages
useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
        setSuccess("");
    }, 3000);

    return () => clearTimeout(timer);
}, [success]);

    const title = role === "student" ? "Student" : "Trainer";

    // Retrieve users from MongoDB
    const fetchUsers = async (showMessage = false) => {

    setLoading(true);
    setError("");

    if (showMessage) {
        setSearch("");
        setSuccess("");
    }

    try {
        const response = await api.get(`/users?role=${role}`);

        setUsers(response.data.users);

        if (showMessage) {
            setSuccess("Records refreshed successfully!");
        }

    } catch (err) {
        setError(
            err.response?.data?.message ||
            "Unable to retrieve users."
        );
    } finally {
        setLoading(false);
    }
};

    useEffect(() => {
        fetchUsers();
    }, [role]);

    useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
        setSuccess("");
    }, 1000);

    return () => clearTimeout(timer);
}, [success]);

    // Handle input changes
    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // Open add user form
    const openAddForm = () => {
        setForm({ ...emptyForm });
        setEditingId(null);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Open edit user form
    const openEditForm = (user) => {
        setForm({
            name: user.name,
            email: user.email,
            phone: user.phone,
            password: ""
        });

        setEditingId(user.id);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Create or update user
    const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!/^[0-9]{10}$/.test(form.phone)) {
        setError("Phone number must contain exactly 10 digits.");
        return;
    }

    setSaving(true);

        try {
            if (editingId) {

                const updatedData = {
    name: form.name,
    email: form.email,
    phone: form.phone
};

// Update password only when a new password is entered
if (form.password !== "") {
    updatedData.password = form.password;
}

                await api.put(`/users/${editingId}`, updatedData);

                setSuccess(`${title} updated successfully!`);

            } else {

                await api.post("/users", {
                    ...form,
                    role
                });

                setSuccess(`${title} added successfully!`);
            }

            setShowForm(false);
            setForm({ ...emptyForm });
            setEditingId(null);

            await fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Operation failed. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete user
    const handleDelete = async (user) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete ${user.name}?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            await api.delete(`/users/${user.id}`);

            setSuccess(`${title} deleted successfully!`);

            await fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete user."
            );
        }
    };

    // Search users
    const filteredUsers = users.filter((user) => {

        const query = search.toLowerCase().trim();

        return (
            user.name.toLowerCase().includes(query) ||
            user.email.toLowerCase().includes(query) ||
            user.phone.includes(query)
        );
    });

    return (
        <div className="um-container">

            <div className="um-header">

                <div>
                    <h2>{title} Management</h2>
                    <p>Manage institute {role} records.</p>
                </div>

                <button
                    className="um-primary"
                    onClick={openAddForm}
                >
                    <Plus size={20} />
                    Add {title}
                </button>

            </div>

            {/* Total users */}

            <div className="um-summary">
                <div className="um-summary-icon">
                    <Users size={26} />
                </div>

                <div>
                    <p>Total {title}s</p>
                    <h2>{loading ? "—" : users.length}</h2>
                </div>
            </div>

            {success && (
                <div className="um-success" role="status">
                    {success}
                </div>
            )}

            {error && !showForm && (
                <div className="um-error" role="alert">
                    {error}
                </div>
            )}

            {/* Search bar */}

            <div className="um-table-card">

                <div className="um-toolbar">

                    <div className="um-search">
                        <Search size={20} />

                        <input
                            type="text"
                            placeholder={`Search ${role}s...`}
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                        />
                    </div>

                    <button
    className="um-refresh"
    onClick={() => fetchUsers(true)}
    disabled={loading}
    title="Refresh records"
>
    <RefreshCw
        size={18}
        className={loading ? "um-spinning" : ""}
    />

    {loading ? "Refreshing..." : "Refresh"}
</button>

                </div>

                {/* User table */}

                <div className="um-table-wrapper">

                    <table className="um-table">

                        <thead>
                            <tr>
                                <th>Sl. No.</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="6">
                                        Loading records...
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="6">
                                        No matching records found.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user, index) => (

                                    <tr key={user.id}>

                                        <td>{index + 1}</td>

                                        <td>{user.name}</td>

                                        <td>{user.email}</td>

                                        <td>{user.phone}</td>

                                        <td>
                                            <span className="um-role">
                                                {user.role}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="um-actions">

                                                <button
                                                    className="um-edit"
                                                    title="Edit user"
                                                    onClick={() =>
                                                        openEditForm(user)
                                                    }
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    className="um-delete"
                                                    title="Delete user"
                                                    onClick={() =>
                                                        handleDelete(user)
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

                <div className="um-table-footer">
                    Showing {filteredUsers.length} of {users.length} records
                </div>

            </div>

            {/* Add and edit form */}

            {showForm && (

                <div className="um-modal-overlay">

                    <div
                        className="um-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="um-modal-title"
                    >

                        <div className="um-modal-header">

                            <h2 id="um-modal-title">
                                {editingId ? "Edit" : "Add New"} {title}
                            </h2>

                            <button
                                className="um-close"
                                disabled={saving}
                                onClick={() => setShowForm(false)}
                                aria-label="Close form"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit}>

                            <label>
                                Full Name <span className="um-required">*</span>
                            </label>

                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="Enter full name"
                                required
                            />

                            <label>
                                Email Address <span className="um-required">*</span>
                            </label>

                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Enter email address"
                                required
                            />

                            <label>
                                Phone Number <span className="um-required">*</span>
                            </label>

                            <input
    type="tel"
    name="phone"
    value={form.phone}
    onChange={(e) =>
        setForm({
            ...form,
            phone: e.target.value
                .replace(/[^0-9]/g, "")
                .slice(0, 10)
        })
    }
    placeholder="Enter 10-digit phone number"
    inputMode="numeric"
    maxLength={10}
    minLength={10}
    pattern="[0-9]{10}"
    title="Phone number must contain exactly 10 digits"
    required
/>

                            <label>
    {editingId ? "New Password (Optional)" : "Password"}

    {!editingId && (
        <span className="um-required"> *</span>
    )}
</label>

<input
    type="password"
    name="password"
    value={form.password}
    onChange={handleChange}
    placeholder={
        editingId
            ? "Leave empty to keep existing password"
            : "Minimum 8 characters"
    }
    minLength={8}
    autoComplete="new-password"
    required={!editingId}
/>

{editingId && (
    <small
        style={{
            color: "#64748b",
            display: "block",
            fontSize: "12px",
            marginBottom: "15px"
        }}
    >
        Enter a new password only if you want to reset
        the existing password.
    </small>
)}

                            <label>Role</label>

                            <input
                                value={title}
                                readOnly
                            />

                            {error && (
                                <div className="um-error" role="alert">
                                    {error}
                                </div>
                            )}

                            <div className="um-form-actions">

                                <button
                                    type="button"
                                    className="um-cancel"
                                    disabled={saving}
                                    onClick={() =>
                                        setShowForm(false)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="um-primary"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update"
                                            : `Add ${title}`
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

export default UserManagement;