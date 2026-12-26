import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import {
    fetchCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
} from "../api/auth";
import { rolloverTodos } from "../api/todos";
import { getLocalToday } from "../utils/date";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [checkingSession, setCheckingSession] = useState(true);
    const [rolloverCount, setRolloverCount] = useState(0);
    const { showToast } = useToast();

    const runRollover = useCallback(async () => {
        try {
            const result = await rolloverTodos(getLocalToday());
            if (result && result.moved_count > 0) {
                setRolloverCount(result.moved_count);
                showToast(
                    `Moved ${result.moved_count} unfinished task${
                        result.moved_count === 1 ? "" : "s"
                    } to today.`,
                    "success"
                );
            }
        } catch {
            // Non-fatal: daily tracker can still load even if rollover fails.
        }
    }, [showToast]);

    useEffect(() => {
        let active = true;

        async function init() {
            try {
                const me = await fetchCurrentUser();
                if (!active) return;
                setUser(me);
                await runRollover();
            } catch (error) {
                if (!active) return;
                setUser(null);
                if (error.status !== 401) {
                    showToast(error.message);
                }
            } finally {
                if (active) {
                    setCheckingSession(false);
                }
            }
        }

        init();
        return () => {
            active = false;
        };
    }, [runRollover, showToast]);

    const login = useCallback(
        async (email, password) => {
            const me = await loginUser(email, password);
            setUser(me);
            await runRollover();
            return me;
        },
        [runRollover]
    );

    const signup = useCallback(async (email, password) => {
        return registerUser(email, password);
    }, []);

    const logout = useCallback(async () => {
        try {
            await logoutUser();
        } finally {
            setUser(null);
            setRolloverCount(0);
        }
    }, []);

    const handleUnauthorized = useCallback(() => {
        setUser(null);
        showToast("Your session expired. Please log in again.");
    }, [showToast]);

    return (
        <AuthContext.Provider
            value={{
                user,
                checkingSession,
                rolloverCount,
                login,
                signup,
                logout,
                handleUnauthorized,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return ctx;
}
