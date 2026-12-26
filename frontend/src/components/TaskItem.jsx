import { useState } from "react";
import ProjectInput from "./ProjectInput";
import { formatShortDate } from "../utils/date";

export default function TaskItem({
    todo,
    projectSuggestions = [],
    onToggle,
    onUpdate,
    onDelete,
    readOnly = false,
}) {
    const [editing, setEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState(todo.title);
    const [draftProject, setDraftProject] = useState(todo.project_name || "");
    const [saving, setSaving] = useState(false);

    async function handleToggle() {
        setSaving(true);
        try {
            await onToggle(todo);
        } finally {
            setSaving(false);
        }
    }

    async function handleSave() {
        const cleanedTitle = draftTitle.trim();
        if (!cleanedTitle) return;

        const cleanedProject = draftProject.trim() || null;
        if (
            cleanedTitle === todo.title &&
            cleanedProject === (todo.project_name || null)
        ) {
            setEditing(false);
            return;
        }

        setSaving(true);
        try {
            const ok = await onUpdate(todo.id, {
                title: cleanedTitle,
                project_name: cleanedProject,
            });
            if (ok) setEditing(false);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        setSaving(true);
        try {
            await onDelete(todo.id);
        } finally {
            setSaving(false);
        }
    }

    function startEdit() {
        if (readOnly) return;
        setDraftTitle(todo.title);
        setDraftProject(todo.project_name || "");
        setEditing(true);
    }

    return (
        <li
            className={`todo-item${todo.completed ? " is-done" : ""}${
                editing ? " is-editing" : ""
            }`}
        >
            <button
                type="button"
                className={`todo-check${todo.completed ? " is-done" : ""}`}
                onClick={handleToggle}
                disabled={editing || saving}
                aria-label={
                    todo.completed ? "Mark as not completed" : "Mark as completed"
                }
            >
                {todo.completed ? "✓" : ""}
            </button>

            {editing ? (
                <div className="todo-edit-row">
                    <input
                        type="text"
                        className="todo-edit-input"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleSave();
                            } else if (e.key === "Escape") {
                                e.preventDefault();
                                setEditing(false);
                            }
                        }}
                        maxLength={255}
                        disabled={saving}
                        autoFocus
                    />
                    <ProjectInput
                        value={draftProject}
                        onChange={setDraftProject}
                        suggestions={projectSuggestions}
                        placeholder="Project"
                        className="todo-edit-project"
                    />
                    <div className="todo-actions">
                        <button
                            type="button"
                            className="todo-save"
                            onClick={handleSave}
                            disabled={saving || !draftTitle.trim()}
                        >
                            Save
                        </button>
                        <button
                            type="button"
                            className="todo-cancel"
                            onClick={() => setEditing(false)}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div className="todo-content" onDoubleClick={startEdit}>
                        <span className="todo-title">{todo.title}</span>
                        <div className="todo-badges">
                            {todo.project_name && (
                                <span className="badge badge-project">
                                    {todo.project_name}
                                </span>
                            )}
                            {todo.is_carried_over && (
                                <span
                                    className="badge badge-carry"
                                    title={`Originally created on ${todo.original_date}`}
                                >
                                    Carried over · {formatShortDate(todo.original_date)}
                                </span>
                            )}
                        </div>
                    </div>

                    {!readOnly && (
                        <div className="todo-actions">
                            <button
                                type="button"
                                className="todo-edit"
                                onClick={startEdit}
                                disabled={saving}
                                aria-label="Edit task"
                                title="Edit task"
                            >
                                ✎
                            </button>
                            <button
                                type="button"
                                className="todo-delete"
                                onClick={handleDelete}
                                disabled={saving}
                                aria-label="Delete task"
                                title="Delete task"
                            >
                                ✕
                            </button>
                        </div>
                    )}
                </>
            )}
        </li>
    );
}
