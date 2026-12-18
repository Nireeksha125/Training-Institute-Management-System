import { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X
} from "lucide-react";

import api from "../services/api";
import "../styles/CourseManagement.css";

const initialForm = {
  name: "",
  code: "",
  description: "",
  duration: "",
  fee: "",
  status: "Active"
};

function CourseManagement() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Automatically hide notification
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess("");
        setError("");
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [success, error]);

  // Fetch courses from backend
  const fetchCourses = async (showMessage = false) => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/courses");

      setCourses(response.data.courses);

      if (showMessage) {
        setSearch("");
        setSuccess("Records refreshed successfully!");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch courses"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Open Add Course form
  const openAddModal = () => {
    setForm({ ...initialForm });
    setEditingId(null);
    setError("");
    setShowModal(true);
  };

  // Open Edit Course form
  const openEditModal = (course) => {
    setForm({
      name: course.name,
      code: course.code,
      description: course.description,
      duration: course.duration,
      fee: course.fee,
      status: course.status
    });

    setEditingId(course.id);
    setError("");
    setShowModal(true);
  };

  // Close form
  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm({ ...initialForm });
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "code"
        ? value.toUpperCase()
        : value
    }));
  };

  // Add or update course
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.name.trim() ||
      !form.code.trim() ||
      !form.description.trim()
    ) {
      setError("Please fill all required fields");
      return;
    }

    if (
      !Number.isInteger(Number(form.duration)) ||
      Number(form.duration) < 1
    ) {
      setError("Enter a valid course duration");
      return;
    }

    if (
      form.fee === "" ||
      !Number.isFinite(Number(form.fee)) ||
      Number(form.fee) < 0
    ) {
      setError("Enter a valid course fee");
      return;
    }

    setSaving(true);

    const courseData = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim(),
      duration: Number(form.duration),
      fee: Number(form.fee),
      status: form.status
    };

    try {
      if (editingId) {
        await api.put(
          `/courses/${editingId}`,
          courseData
        );

        setSuccess("Course updated successfully!");
      } else {
        await api.post("/courses", courseData);

        setSuccess("Course added successfully!");
      }

      closeModal();
      await fetchCourses();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save course"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete course
  const handleDelete = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${course.name}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/courses/${course.id}`);

      setSuccess("Course deleted successfully!");

      await fetchCourses();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete course"
      );
    }
  };

  // Search courses
  const filteredCourses = courses.filter((course) => {
    const keyword = search.toLowerCase().trim();

    return (
      course.name.toLowerCase().includes(keyword) ||
      course.code.toLowerCase().includes(keyword) ||
      course.status.toLowerCase().includes(keyword)
    );
  });

  return (
    <div className="cm-container">

      {/* Notifications */}

      {success && (
        <div className="cm-toast cm-success">
          {success}
        </div>
      )}

      {error && (
        <div className="cm-toast cm-error">
          {error}
        </div>
      )}

      {/* Page Header */}

      <div className="cm-header">
        <div>
          <h2>Course Management</h2>
          <p>Manage institute courses and details.</p>
        </div>

        <button
          className="cm-primary-btn"
          onClick={openAddModal}
        >
          <Plus size={19} />
          Add Course
        </button>
      </div>

      {/* Course Statistics */}

      <div className="cm-stats">

        <div className="cm-stat-card">
          <div className="cm-stat-icon">
            <BookOpen size={26} />
          </div>

          <div>
            <p>Total Courses</p>
            <h2>{courses.length}</h2>
          </div>
        </div>

        <div className="cm-stat-card">
          <div className="cm-stat-icon cm-active-icon">
            <BookOpen size={26} />
          </div>

          <div>
            <p>Active Courses</p>
            <h2>
              {
                courses.filter(
                  (course) => course.status === "Active"
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="cm-stat-card">
          <div className="cm-stat-icon cm-inactive-icon">
            <BookOpen size={26} />
          </div>

          <div>
            <p>Inactive Courses</p>
            <h2>
              {
                courses.filter(
                  (course) => course.status === "Inactive"
                ).length
              }
            </h2>
          </div>
        </div>

      </div>

      {/* Course Table */}

      <div className="cm-table-card">

        <div className="cm-toolbar">

          <div className="cm-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="cm-refresh-btn"
            onClick={() => fetchCourses(true)}
            disabled={loading}
          >
            <RefreshCw
              size={18}
              className={loading ? "cm-spinning" : ""}
            />

            {loading ? "Refreshing..." : "Refresh"}
          </button>

        </div>

        <div className="cm-table-wrapper">

          <table className="cm-table">

            <thead>
              <tr>
                <th>Sl. No.</th>
                <th>Course Code</th>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7">
                    Loading courses...
                  </td>
                </tr>
              ) : filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    No courses found
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course, index) => (
                  <tr key={course.id}>

                    <td>{index + 1}</td>

                    <td>{course.code}</td>

                    <td>{course.name}</td>

                    <td>{course.duration} Months</td>

                    <td>
                      ₹{Number(course.fee).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <span
                        className={
                          course.status === "Active"
                            ? "cm-status cm-active"
                            : "cm-status cm-inactive"
                        }
                      >
                        {course.status}
                      </span>
                    </td>

                    <td>
                      <div className="cm-actions">

                        <button
                          className="cm-edit-btn"
                          title="Edit course"
                          onClick={() => openEditModal(course)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="cm-delete-btn"
                          title="Delete course"
                          onClick={() => handleDelete(course)}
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

        <div className="cm-table-footer">
          Showing {filteredCourses.length} of {courses.length} records
        </div>

      </div>

      {/* Add and Edit Course Modal */}

      {showModal && (
        <div className="cm-modal-overlay">

          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cm-modal-title"
          >

            <div className="cm-modal-header">

              <h2 id="cm-modal-title">
                {editingId ? "Edit Course" : "Add Course"}
              </h2>

              <button
                type="button"
                className="cm-close-btn"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={22} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="cm-form-group">

                <label>
                  Course Name
                  <span className="cm-required"> *</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter course name"
                  required
                />

              </div>

              <div className="cm-form-group">

                <label>
                  Course Code
                  <span className="cm-required"> *</span>
                </label>

                <input
                  type="text"
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  placeholder="Example: PY101"
                  required
                />

              </div>

              <div className="cm-form-group">

                <label>
                  Description
                  <span className="cm-required"> *</span>
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter course description"
                  rows={3}
                  required
                />

              </div>

              <div className="cm-form-row">

                <div className="cm-form-group">

                  <label>
                    Duration (Months)
                    <span className="cm-required"> *</span>
                  </label>

                  <input
                    type="number"
                    name="duration"
                    value={form.duration}
                    onChange={handleChange}
                    placeholder="Example: 3"
                    min="1"
                    step="1"
                    required
                  />

                </div>

                <div className="cm-form-group">

                  <label>
                    Course Fee (₹)
                    <span className="cm-required"> *</span>
                  </label>

                  <input
                    type="number"
                    name="fee"
                    value={form.fee}
                    onChange={handleChange}
                    placeholder="Example: 5000"
                    min="0"
                    step="0.01"
                    required
                  />

                </div>

              </div>

              <div className="cm-form-group">

                <label>
                  Status
                  <span className="cm-required"> *</span>
                </label>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>

              </div>

              <div className="cm-modal-actions">

                <button
                  type="button"
                  className="cm-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="cm-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Course"
                      : "Add Course"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

export default CourseManagement;