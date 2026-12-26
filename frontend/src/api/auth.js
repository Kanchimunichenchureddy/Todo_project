import { apiRequest } from "./client";

export function registerUser(email, password) {
    return apiRequest("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
}

export function loginUser(email, password) {
    return apiRequest("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
}

export function logoutUser() {
    return apiRequest("/auth/logout", { method: "POST" });
}

export function fetchCurrentUser() {
    return apiRequest("/auth/me");
}
