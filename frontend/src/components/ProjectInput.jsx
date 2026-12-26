import { useId } from "react";

export default function ProjectInput({
    value,
    onChange,
    suggestions = [],
    placeholder = "Project (optional)",
    className = "",
}) {
    const listId = useId();

    return (
        <>
            <input
                type="text"
                list={listId}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                maxLength={100}
                autoComplete="off"
                className={`project-input ${className}`.trim()}
            />
            <datalist id={listId}>
                {suggestions.map((project) => (
                    <option key={project} value={project} />
                ))}
            </datalist>
        </>
    );
}
