import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function SignupPage() {
    const { user, checkingSession, signup } = useAuth();
    const { showToast, clearToast } = useToast();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [busy, setBusy] = useState(false);

    if (!checkingSession && user) {
        return <Navigate to="/today" replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        clearToast();

        const cleanedEmail = email.trim().toLowerCase();
        if (!cleanedEmail || !password || !confirm) {
            showToast("Please fill in every field.");
            return;
        }
        if (!isValidEmail(cleanedEmail)) {
            showToast("Please enter a valid email address.");
            return;
        }
        if (password.length < 8) {
            showToast("Password must be at least 8 characters.");
            return;
        }
        if (password !== confirm) {
            showToast("Passwords do not match.");
            return;
        }

        setBusy(true);
        try {
            const created = await signup(cleanedEmail, password);
            showToast("Account created. Please log in.", "success");
            navigate("/login", {
                replace: true,
                state: { email: created.email },
            });
        } catch (error) {
            if (error.status === 409) {
                showToast("That email is already registered. Try logging in.");
            } else {
                showToast("Registration failed: " + error.message);
            }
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

                <h1>Create your account</h1>
                <p className="subtitle">
                    Plan your morning tasks and reflect on what you learn every night.
                </p>

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="field">
                        <label htmlFor="signup-email">Email</label>
                        <input
                            id="signup-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-password">Password</label>
                        <input
                            id="signup-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-confirm">Confirm password</label>
                        <input
                            id="signup-confirm"
                            type="password"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            placeholder="Repeat your password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={busy}
                    >
                        {busy ? "Creating account…" : "Create account"}
                    </button>
                </form>

                <p className="switch">
                    Already have an account? <Link to="/login">Log in</Link>
                </p>
            </section>
        </main>
    );
}
