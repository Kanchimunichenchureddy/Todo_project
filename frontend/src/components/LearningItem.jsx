import { useState } from "react";
import ProjectInput from "./ProjectInput";

export default function LearningItem({
    learning,
    projectSuggestions = [],
    onUpdate,
    onDelete,
    readOnly = false,
}) {
    const [editing, setEditing] = useState(false);
    const [draftContent, setDraftContent] = useState(learning.content);
    const [draftProject, setDraftProject] = useState(learning.project_name || "");
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        const cleanedContent = draftContent.trim();
        if (!cleanedContent) return;

        const cleanedProject = draftProject.trim() || null;
        if (
            cleanedContent === learning.content &&
            cleanedProject === (learning.project_name || null)
        ) {
            setEditing(false);
            return;
        }

        setSaving(true);
        try {
            const ok = await onUpdate(learning.id, {
                content: cleanedContent,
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
            await onDelete(learning.id);
        } finally {
            setSaving(false);
        }
    }

    function startEdit() {
        if (readOnly) return;
        setDraftContent(learning.content);
        setDraftProject(learning.project_name || "");
        setEditing(true);
    }

    return (
        <li className={`learning-item${editing ? " is-editing" : ""}`}>
            {editing ? (
                <div className="learning-edit-box">
                    <textarea
                        className="learning-textarea"
                        rows={2}
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        maxLength={2000}
                        disabled={saving}
                        autoFocus
                    />
                    <div className="learning-form-footer">
                        <ProjectInput
                            value={draftProject}
                            onChange={setDraftProject}
                            suggestions={projectSuggestions}
                            placeholder="Project tag"
                            className="learning-project-input"
                        />
                        <div className="todo-actions">
                            <button
                                type="button"
                                className="todo-save"
                                onClick={handleSave}
                                disabled={saving || !draftContent.trim()}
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
                </div>
            ) : (
                <>
                    <div className="learning-body" onDoubleClick={startEdit}>
                        <p className="learning-text">{learning.content}</p>
                        {learning.project_name && (
                            <span className="badge badge-project">
                                {learning.project_name}
                            </span>
                        )}
                    </div>
                    {!readOnly && (
                        <div className="todo-actions">
                            <button
                                type="button"
                                className="todo-edit"
                                onClick={startEdit}
                                disabled={saving}
                                aria-label="Edit learning note"
                                title="Edit learning note"
                            >
                                ✎
                            </button>
                            <button
                                type="button"
                                className="todo-delete"
                                onClick={handleDelete}
                                disabled={saving}
                                aria-label="Delete learning note"
                                title="Delete learning note"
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
