import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "./Navbar";

export default function ProtectedRoute({ children }) {
    const { user, checkingSession } = useAuth();

    if (checkingSession) {
        return (
            <div className="loading-screen">
                <div className="spinner" aria-hidden="true" />
                <p>Loading your workspace…</p>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="app-shell">
            <Navbar />
            <main className="app-main">{children}</main>
        </div>
    );
}
