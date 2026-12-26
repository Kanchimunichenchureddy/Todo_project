import { useRef, useState } from "react";
import ProjectInput from "./ProjectInput";

export default function TaskForm({ onAdd, projectSuggestions = [], busy = false }) {
    const [title, setTitle] = useState("");
    const [projectName, setProjectName] = useState("");
    const titleRef = useRef(null);

    async function handleSubmit(event) {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) {
            titleRef.current?.focus();
            return;
        }

        const ok = await onAdd({
            title: trimmed,
            project_name: projectName.trim() || null,
        });

        if (ok) {
            setTitle("");
            titleRef.current?.focus();
        }
    }

    return (
        <form className="quick-form" onSubmit={handleSubmit} noValidate>
            <input
                ref={titleRef}
                type="text"
                className="quick-form-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Morning task — type and press Enter…"
                maxLength={255}
                autoComplete="off"
                disabled={busy}
            />
            <ProjectInput
                value={projectName}
                onChange={setProjectName}
                suggestions={projectSuggestions}
                placeholder="Project tag"
                className="quick-form-project"
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Adding…" : "Add"}
            </button>
        </form>
    );
}
