import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

function LogoutButton() {

    const navigate = useNavigate();

    const handleLogout = () => {

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/", { replace: true });
    };

    return (
        <button
            type="button"
            onClick={handleLogout}
            style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 20px",
                backgroundColor: "#4f46e5",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                marginTop: "20px"
            }}
        >
            <LogOut size={20} />
            Logout
        </button>
    );
}

export default LogoutButton;