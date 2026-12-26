import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginPage() {
    const { user, checkingSession, login } = useAuth();
    const { showToast, clearToast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState(location.state?.email || "");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);

    if (!checkingSession && user) {
        return <Navigate to="/today" replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        clearToast();

        const cleanedEmail = email.trim().toLowerCase();
        if (!cleanedEmail || !password) {
            showToast("Email and password are required.");
            return;
        }
        if (!isValidEmail(cleanedEmail)) {
            showToast("Please enter a valid email address.");
            return;
        }

        setBusy(true);
        try {
            await login(cleanedEmail, password);
            showToast("Welcome back!", "success");
            navigate("/today", { replace: true });
        } catch (error) {
            showToast("Login failed: " + error.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="auth-layout">
            <section className="auth-card">
                <div className="brand-link">
                    <span className="brand-mark">✓</span>
                    <span>Taskly</span>
                </div>

                <h1>Welcome back</h1>
                <p className="subtitle">
                    Log in to track your daily tasks, learnings, and projects.
                </p>

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="field">
                        <label htmlFor="login-email">Email</label>
                        <input
                            id="login-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={busy}
                    >
                        {busy ? "Logging in…" : "Log in"}
                    </button>
                </form>

                <p className="switch">
                    Don&apos;t have an account? <Link to="/signup">Sign up</Link>
                </p>
            </section>
        </main>
    );
}
