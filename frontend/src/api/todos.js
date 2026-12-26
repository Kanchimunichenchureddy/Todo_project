import { apiRequest, buildQueryString } from "./client";

export function fetchTodos(filters = {}) {
    const qs = buildQueryString(filters);
    return apiRequest(`/todos${qs}`);
}

export function rolloverTodos(today) {
    return apiRequest("/todos/rollover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ today }),
    });
}

export function createTodo({ title, task_date, project_name }) {
    return apiRequest("/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            title,
            task_date,
            project_name: project_name || null,
        }),
    });
}

export function updateTodo(id, changes) {
    return apiRequest(`/todos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
    });
}

export function deleteTodo(id) {
    return apiRequest(`/todos/${id}`, {
        method: "DELETE",
    });
}
