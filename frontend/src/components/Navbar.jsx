import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [loggingOut, setLoggingOut] = useState(false);

    async function handleLogout() {
        setLoggingOut(true);
        try {
            await logout();
            showToast("You have been logged out.", "success");
            navigate("/login");
        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <header className="top-nav">
            <div className="top-nav-left">
                <NavLink to="/today" className="brand-link">
                    <span className="brand-mark">✓</span>
                    <span>Taskly</span>
                </NavLink>

                <nav className="nav-links" aria-label="Main navigation">
                    <NavLink
                        to="/today"
                        className={({ isActive }) =>
                            isActive ? "nav-link is-active" : "nav-link"
                        }
                    >
                        Daily Tracker
                    </NavLink>
                    <NavLink
                        to="/history"
                        className={({ isActive }) =>
                            isActive ? "nav-link is-active" : "nav-link"
                        }
                    >
                        Week &amp; Month
                    </NavLink>
                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) =>
                            isActive ? "nav-link is-active" : "nav-link"
                        }
                    >
                        Dashboard
                    </NavLink>
                </nav>
            </div>

            <div className="top-nav-right">
                <span className="user-pill" title={user?.email}>
                    {user?.email}
                </span>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleLogout}
                    disabled={loggingOut}
                >
                    {loggingOut ? "Logging out…" : "Log out"}
                </button>
            </div>
        </header>
    );
}
