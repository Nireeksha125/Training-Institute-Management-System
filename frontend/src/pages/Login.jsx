import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    GraduationCap,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    Users,
    BookOpen,
    LoaderCircle
} from "lucide-react";

import api from "../services/api";
import "../styles/Login.css";

function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email,
                password
            });

            const { token, user } = response.data;

            // Validate login response
            if (!token || !user) {
                setError("Invalid login response.");
                return;
            }

            // Identify dashboard based on user role
            const dashboardRoutes = {
                admin: "/admin",
                trainer: "/trainer",
                student: "/student"
            };

            const dashboard = dashboardRoutes[user.role];

            if (!dashboard) {
                setError("Invalid user role.");
                return;
            }

            // Store login information
            localStorage.setItem("token", token);
            localStorage.setItem("user", JSON.stringify(user));

            // Redirect to respective dashboard
            navigate(dashboard, { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to connect to the server. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            {/* Left Section */}
            <section className="login-banner">

                <div className="brand">
                    <GraduationCap size={38} />
                    <span>EduManage</span>
                </div>

                <div className="banner-content">

                    <span className="banner-tag">
                        TRAINING INSTITUTE MANAGEMENT
                    </span>

                    <h1>
                        Empowering Education.
                        <br />
                        Simplifying Management.
                    </h1>

                    <p>
                        A unified platform for administrators,
                        trainers and students to manage their
                        educational journey.
                    </p>

                    <div className="feature">
                        <ShieldCheck />
                        <span>Centralized Administration</span>
                    </div>

                    <div className="feature">
                        <Users />
                        <span>Dedicated Trainer Workspace</span>
                    </div>

                    <div className="feature">
                        <BookOpen />
                        <span>Student Learning Portal</span>
                    </div>

                </div>

                <div className="banner-footer">
                    One platform. Connected learning.
                </div>

            </section>

            {/* Right Section */}
            <section className="login-section">

                <div className="login-card">

                    <div className="login-icon">
                        <GraduationCap size={32} />
                    </div>

                    <h2>Welcome back!</h2>

                    <p className="subtitle">
                        Sign in to access your workspace.
                    </p>

                    <form onSubmit={handleLogin}>

                        <label htmlFor="email">
                            Email address
                        </label>

                        <div className="input-group">
                            <Mail size={20} />

                            <input
                                id="email"
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) =>
                                    setEmail(e.target.value)
                                }
                                required
                            />
                        </div>

                        <label htmlFor="password">
                            Password
                        </label>

                        <div className="input-group">
                            <LockKeyhole size={20} />

                            <input
                                id="password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                onClick={() =>
                                    setShowPassword(!showPassword)
                                }
                            >
                                {showPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }
                            </button>
                        </div>

                        {error && (
                            <div
                                className="error-message"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <LoaderCircle
                                        className="spinner"
                                        size={20}
                                    />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign in
                                    <ArrowRight size={20} />
                                </>
                            )}
                        </button>

                    </form>

                    <div className="role-section">
                        <p>Access for all institute members</p>

                        <div className="role-list">
                            <span>Admin</span>
                            <span>Trainer</span>
                            <span>Student</span>
                        </div>
                    </div>

                    <div className="login-footer">
                        © {new Date().getFullYear()} EduManage
                    </div>

                </div>

            </section>

        </div>
    );
}

export default Login;