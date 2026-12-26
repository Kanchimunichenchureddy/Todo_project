import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchProjectSuggestions } from "../api/dashboard";
import {
    createLearning,
    deleteLearning,
    fetchLearnings,
    updateLearning,
} from "../api/learnings";
import {
    createTodo,
    deleteTodo,
    fetchTodos,
    updateTodo,
} from "../api/todos";
import LearningForm from "../components/LearningForm";
import LearningItem from "../components/LearningItem";
import StatCard from "../components/StatCard";
import TaskForm from "../components/TaskForm";
import TaskItem from "../components/TaskItem";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
    formatDisplayDate,
    getLocalToday,
    shiftDate,
} from "../utils/date";

export default function DailyTrackerPage() {
    const { date: paramDate } = useParams();
    const navigate = useNavigate();
    const { handleUnauthorized } = useAuth();
    const { showToast } = useToast();

    const todayStr = getLocalToday();
    const selectedDate =
        paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)
            ? paramDate
            : todayStr;
    const isToday = selectedDate === todayStr;

    const [todos, setTodos] = useState([]);
    const [learnings, setLearnings] = useState([]);
    const [projectSuggestions, setProjectSuggestions] = useState([]);
    const [projectFilter, setProjectFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [addingTask, setAddingTask] = useState(false);
    const [addingLearning, setAddingLearning] = useState(false);

    const loadDayData = useCallback(async () => {
        setLoading(true);
        try {
            const [todosData, learningsData, projectsData] = await Promise.all([
                fetchTodos({ task_date: selectedDate }),
                fetchLearnings({ learning_date: selectedDate }),
                fetchProjectSuggestions(),
            ]);
            setTodos(todosData || []);
            setLearnings(learningsData || []);
            setProjectSuggestions(projectsData || []);
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not load daily data: " + error.message);
        } finally {
            setLoading(false);
        }
    }, [selectedDate, handleUnauthorized, showToast]);

    useEffect(() => {
        loadDayData();
    }, [loadDayData]);

    function goToDate(nextDate) {
        if (nextDate === todayStr) {
            navigate("/today");
        } else {
            navigate(`/date/${nextDate}`);
        }
    }

    async function handleAddTask({ title, project_name }) {
        setAddingTask(true);
        try {
            await createTodo({
                title,
                task_date: selectedDate,
                project_name,
            });
            await loadDayData();
            return true;
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return false;
            }
            showToast("Could not add task: " + error.message);
            return false;
        } finally {
            setAddingTask(false);
        }
    }

    async function handleToggleTask(todo) {
        try {
            await updateTodo(todo.id, { completed: !todo.completed });
            await loadDayData();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not update task: " + error.message);
        }
    }

    async function handleUpdateTask(todoId, changes) {
        try {
            await updateTodo(todoId, changes);
            await loadDayData();
            return true;
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return false;
            }
            showToast("Could not update task: " + error.message);
            return false;
        }
    }

    async function handleDeleteTask(todoId) {
        try {
            await deleteTodo(todoId);
            await loadDayData();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not delete task: " + error.message);
        }
    }

    async function handleAddLearning({ content, project_name }) {
        setAddingLearning(true);
        try {
            await createLearning({
                content,
                learning_date: selectedDate,
                project_name,
            });
            showToast("Learning note saved!", "success");
            await loadDayData();
            return true;
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return false;
            }
            showToast("Could not save learning: " + error.message);
            return false;
        } finally {
            setAddingLearning(false);
        }
    }

    async function handleUpdateLearning(learningId, changes) {
        try {
            await updateLearning(learningId, changes);
            await loadDayData();
            return true;
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return false;
            }
            showToast("Could not update learning: " + error.message);
            return false;
        }
    }

    async function handleDeleteLearning(learningId) {
        try {
            await deleteLearning(learningId);
            await loadDayData();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not delete learning: " + error.message);
        }
    }

    const dayProjects = useMemo(() => {
        const map = new Map();
        [...todos, ...learnings].forEach((item) => {
            if (item.project_name) {
                map.set(item.project_name.toLowerCase(), item.project_name);
            }
        });
        return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
    }, [todos, learnings]);

    const filteredTodos = useMemo(() => {
        if (!projectFilter) return todos;
        return todos.filter(
            (t) =>
                t.project_name &&
                t.project_name.toLowerCase() === projectFilter.toLowerCase()
        );
    }, [todos, projectFilter]);

    const filteredLearnings = useMemo(() => {
        if (!projectFilter) return learnings;
        return learnings.filter(
            (l) =>
                l.project_name &&
                l.project_name.toLowerCase() === projectFilter.toLowerCase()
        );
    }, [learnings, projectFilter]);

    const completedCount = todos.filter((t) => t.completed).length;
    const pendingCount = todos.length - completedCount;
    const completionRate =
        todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0;

    return (
        <div className="page-container">
            <div className="page-header-row">
                <div>
                    <div className="eyebrow">
                        {isToday ? "Today's Workspace" : "Daily Log"}
                    </div>
                    <h1>{formatDisplayDate(selectedDate)}</h1>
                </div>

                <div className="date-controls">
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => goToDate(shiftDate(selectedDate, -1))}
                    >
                        ← Prev
                    </button>
                    <input
                        type="date"
                        className="date-picker"
                        value={selectedDate}
                        onChange={(e) => {
                            if (e.target.value) goToDate(e.target.value);
                        }}
                        aria-label="Select date"
                    />
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => goToDate(shiftDate(selectedDate, 1))}
                    >
                        Next →
                    </button>
                    {!isToday && (
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => goToDate(todayStr)}
                        >
                            Today
                        </button>
                    )}
                </div>
            </div>

            <div className="stats-grid stats-grid--4">
                <StatCard
                    label="Completed"
                    value={completedCount}
                    subtext={`of ${todos.length} task${todos.length === 1 ? "" : "s"}`}
                    tone="success"
                />
                <StatCard
                    label="Pending"
                    value={pendingCount}
                    subtext={pendingCount === 0 && todos.length > 0 ? "All done!" : "Remaining"}
                    tone="accent"
                />
                <StatCard
                    label="Progress"
                    value={`${completionRate}%`}
                    subtext="Day completion"
                />
                <StatCard
                    label="Learnings"
                    value={learnings.length}
                    subtext={`${dayProjects.length} project${dayProjects.length === 1 ? "" : "s"}`}
                    tone="teal"
                />
            </div>

            {dayProjects.length > 0 && (
                <div className="filter-bar">
                    <span className="filter-label">Filter by project:</span>
                    <button
                        type="button"
                        className={`chip${projectFilter === "" ? " is-active" : ""}`}
                        onClick={() => setProjectFilter("")}
                    >
                        All
                    </button>
                    {dayProjects.map((proj) => (
                        <button
                            key={proj}
                            type="button"
                            className={`chip${
                                projectFilter.toLowerCase() === proj.toLowerCase()
                                    ? " is-active"
                                    : ""
                            }`}
                            onClick={() =>
                                setProjectFilter(
                                    projectFilter.toLowerCase() === proj.toLowerCase()
                                        ? ""
                                        : proj
                                )
                            }
                        >
                            {proj}
                        </button>
                    ))}
                </div>
            )}

            <div className="workspace-grid">
                <section className="panel">
                    <div className="panel-header">
                        <div>
                            <h2>Morning &amp; Daytime Tasks</h2>
                            <p className="panel-subtitle">
                                List your tasks, tag a project if needed, and tick as you finish.
                            </p>
                        </div>
                        <span className="panel-count">
                            {completedCount}/{todos.length}
                        </span>
                    </div>

                    <TaskForm
                        onAdd={handleAddTask}
                        projectSuggestions={projectSuggestions}
                        busy={addingTask}
                    />

                    {loading ? (
                        <p className="muted-empty">Loading tasks…</p>
                    ) : filteredTodos.length === 0 ? (
                        <p className="empty-state">
                            {projectFilter
                                ? `No tasks under "${projectFilter}" on this day.`
                                : "No tasks yet — add your morning plan above."}
                        </p>
                    ) : (
                        <ul className="item-list">
                            {filteredTodos.map((todo) => (
                                <TaskItem
                                    key={todo.id}
                                    todo={todo}
                                    projectSuggestions={projectSuggestions}
                                    onToggle={handleToggleTask}
                                    onUpdate={handleUpdateTask}
                                    onDelete={handleDeleteTask}
                                />
                            ))}
                        </ul>
                    )}
                </section>

                <section className="panel panel-learning">
                    <div className="panel-header">
                        <div>
                            <h2>Night Reflection — What I Learned</h2>
                            <p className="panel-subtitle">
                                Record key concepts, bugs solved, or takeaways from today.
                            </p>
                        </div>
                        <span className="panel-count">{learnings.length}</span>
                    </div>

                    <LearningForm
                        onAdd={handleAddLearning}
                        projectSuggestions={projectSuggestions}
                        busy={addingLearning}
                    />

                    {loading ? (
                        <p className="muted-empty">Loading learnings…</p>
                    ) : filteredLearnings.length === 0 ? (
                        <p className="empty-state">
                            {projectFilter
                                ? `No learning notes under "${projectFilter}" on this day.`
                                : "Nothing logged yet — write down what you learned tonight."}
                        </p>
                    ) : (
                        <ul className="item-list">
                            {filteredLearnings.map((entry) => (
                                <LearningItem
                                    key={entry.id}
                                    learning={entry}
                                    projectSuggestions={projectSuggestions}
                                    onUpdate={handleUpdateLearning}
                                    onDelete={handleDeleteLearning}
                                />
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
}
