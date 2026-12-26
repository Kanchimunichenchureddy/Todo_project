import { apiRequest, buildQueryString } from "./client";

export function fetchLearnings(filters = {}) {
    const qs = buildQueryString(filters);
    return apiRequest(`/learnings${qs}`);
}

export function createLearning({ content, learning_date, project_name }) {
    return apiRequest("/learnings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            content,
            learning_date,
            project_name: project_name || null,
        }),
    });
}

export function updateLearning(id, changes) {
    return apiRequest(`/learnings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
    });
}

export function deleteLearning(id) {
    return apiRequest(`/learnings/${id}`, {
        method: "DELETE",
    });
}
