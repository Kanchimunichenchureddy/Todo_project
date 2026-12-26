import { apiRequest, buildQueryString } from "./client";

export function fetchProjectSuggestions() {
    return apiRequest("/dashboard/projects");
}

export function fetchDashboardSummary({ today, period = "month" } = {}) {
    const qs = buildQueryString({ today, period });
    return apiRequest(`/dashboard/summary${qs}`);
}
