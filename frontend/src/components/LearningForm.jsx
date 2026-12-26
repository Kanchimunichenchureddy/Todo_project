import { useRef, useState } from "react";
import ProjectInput from "./ProjectInput";

export default function LearningForm({
    onAdd,
    projectSuggestions = [],
    busy = false,
}) {
    const [content, setContent] = useState("");
    const [projectName, setProjectName] = useState("");
    const textRef = useRef(null);

    async function handleSubmit(event) {
        event.preventDefault();
        const trimmed = content.trim();
        if (!trimmed) {
            textRef.current?.focus();
            return;
        }

        const ok = await onAdd({
            content: trimmed,
            project_name: projectName.trim() || null,
        });

        if (ok) {
            setContent("");
            textRef.current?.focus();
        }
    }

    return (
        <form className="learning-form" onSubmit={handleSubmit} noValidate>
            <textarea
                ref={textRef}
                className="learning-textarea"
                rows={2}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        handleSubmit(e);
                    }
                }}
                placeholder="Today I learned… (e.g., How SQLAlchemy joins work or fixed CORS cookies)"
                maxLength={2000}
                disabled={busy}
            />
            <div className="learning-form-footer">
                <ProjectInput
                    value={projectName}
                    onChange={setProjectName}
                    suggestions={projectSuggestions}
                    placeholder="Project tag (optional)"
                    className="learning-project-input"
                />
                <button
                    type="submit"
                    className="btn btn-secondary"
                    disabled={busy}
                >
                    {busy ? "Saving…" : "Save Learning"}
                </button>
            </div>
        </form>
    );
}
