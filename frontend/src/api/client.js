const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:8001"
).replace(/\/+$/, "");

export function buildQueryString(params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            search.append(key, String(value));
        }
    });
    const text = search.toString();
    return text ? `?${text}` : "";
}

export async function apiRequest(path, options = {}) {
    let response;

    try {
        response = await fetch(`${API_BASE}${path}`, {
            credentials: "include",
            ...options,
        });
    } catch {
        const networkError = new Error(
            "Could not reach the server. Is the backend running?"
        );
        networkError.status = 0;
        throw networkError;
    }

    let data = null;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
        try {
            data = await response.json();
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        let message = "Something went wrong";
        if (data && typeof data.detail === "string") {
            message = data.detail;
        } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
            message = data.detail[0].msg;
        }
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return data;
}
