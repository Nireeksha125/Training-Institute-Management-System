import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRole }) {

    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user"));
    } catch {
        return <Navigate to="/" replace />;
    }

    // Check whether the user is logged in
    if (!token || !user) {
        return <Navigate to="/" replace />;
    }

    // Check whether the user has the correct role
    if (user.role !== allowedRole) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default ProtectedRoute;