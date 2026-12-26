import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);

    const clearToast = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setToast(null);
    }, []);

    const showToast = useCallback((text, type = "error") => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        setToast({ text, type });
        timerRef.current = setTimeout(() => {
            setToast(null);
            timerRef.current = null;
        }, 4000);
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, clearToast }}>
            {children}
            {toast && (
                <p
                    id="message"
                    role="status"
                    aria-live="polite"
                    className={`is-visible is-${toast.type}`}
                >
                    {toast.text}
                </p>
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error("useToast must be used inside ToastProvider");
    }
    return ctx;
}
