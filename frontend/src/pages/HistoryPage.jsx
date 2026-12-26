import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProjectSuggestions } from "../api/dashboard";
import {
    deleteLearning,
    fetchLearnings,
    updateLearning,
} from "../api/learnings";
import { deleteTodo, fetchTodos, updateTodo } from "../api/todos";
import LearningItem from "../components/LearningItem";
import StatCard from "../components/StatCard";
import TaskItem from "../components/TaskItem";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
    formatDisplayDate,
    formatMonthTitle,
    formatShortDate,
    getLocalToday,
    getMonthRange,
    getWeekRange,
    shiftDate,
    shiftMonth,
} from "../utils/date";

export default function HistoryPage() {
    const { handleUnauthorized } = useAuth();
    const { showToast } = useToast();

    const todayStr = getLocalToday();
    const [mode, setMode] = useState("week"); // day | week | month
    const [anchorDate, setAnchorDate] = useState(todayStr);
    const [projectFilter, setProjectFilter] = useState("");
    const [todos, setTodos] = useState([]);
    const [learnings, setLearnings] = useState([]);
    const [projectSuggestions, setProjectSuggestions] = useState([]);
    const [loading, setLoading] = useState(true);

    const range = useMemo(() => {
        if (mode === "day") {
            return { start: anchorDate, end: anchorDate };
        }
        if (mode === "week") {
            return getWeekRange(anchorDate);
        }
        return getMonthRange(anchorDate);
    }, [mode, anchorDate]);

    const loadHistory = useCallback(async () => {
        setLoading(true);
        try {
            const filters = {
                start_date: range.start,
                end_date: range.end,
                project_name: projectFilter || undefined,
            };
            const [todosData, learningsData, projectsData] = await Promise.all([
                fetchTodos(filters),
                fetchLearnings(filters),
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
            showToast("Could not load history: " + error.message);
        } finally {
            setLoading(false);
        }
    }, [range.start, range.end, projectFilter, handleUnauthorized, showToast]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    function handleStep(direction) {
        if (mode === "day") {
            setAnchorDate((d) => shiftDate(d, direction));
        } else if (mode === "week") {
            setAnchorDate((d) => shiftDate(d, direction * 7));
        } else {
            setAnchorDate((d) => shiftMonth(d, direction));
        }
    }

    const periodTitle = useMemo(() => {
        if (mode === "day") return formatDisplayDate(anchorDate);
        if (mode === "week") {
            return `${formatShortDate(range.start)} – ${formatShortDate(range.end)}`;
        }
        return formatMonthTitle(anchorDate);
    }, [mode, anchorDate, range.start, range.end]);

    // Group tasks and learnings by date (newest first)
    const groupedByDate = useMemo(() => {
        const map = new Map();

        function ensureDay(dateStr) {
            if (!map.has(dateStr)) {
                map.set(dateStr, { date: dateStr, todos: [], learnings: [] });
            }
            return map.get(dateStr);
        }

        todos.forEach((t) => ensureDay(t.task_date).todos.push(t));
        learnings.forEach((l) => ensureDay(l.learning_date).learnings.push(l));

        return Array.from(map.values()).sort((a, b) =>
            b.date.localeCompare(a.date)
        );
    }, [todos, learnings]);

    // In month mode, group those day buckets into calendar weeks (Mon..Sun)
    const groupedByWeek = useMemo(() => {
        if (mode !== "month") return [];
        const weekMap = new Map();
        groupedByDate.forEach((dayBucket) => {
            const wk = getWeekRange(dayBucket.date);
            const key = `${wk.start}_${wk.end}`;
            if (!weekMap.has(key)) {
                weekMap.set(key, {
                    key,
                    start: wk.start,
                    end: wk.end,
                    days: [],
                    totalTasks: 0,
                    completedTasks: 0,
                    learningsCount: 0,
                });
            }
            const bucket = weekMap.get(key);
            bucket.days.push(dayBucket);
            bucket.totalTasks += dayBucket.todos.length;
            bucket.completedTasks += dayBucket.todos.filter(
                (t) => t.completed
            ).length;
            bucket.learningsCount += dayBucket.learnings.length;
        });

        return Array.from(weekMap.values()).sort((a, b) =>
            b.start.localeCompare(a.start)
        );
    }, [mode, groupedByDate]);

    async function handleToggleTask(todo) {
        try {
            await updateTodo(todo.id, { completed: !todo.completed });
            await loadHistory();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not update task: " + error.message);
        }
    }

    async function handleUpdateTask(id, changes) {
        try {
            await updateTodo(id, changes);
            await loadHistory();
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

    async function handleDeleteTask(id) {
        try {
            await deleteTodo(id);
            await loadHistory();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not delete task: " + error.message);
        }
    }

    async function handleUpdateLearning(id, changes) {
        try {
            await updateLearning(id, changes);
            await loadHistory();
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

    async function handleDeleteLearning(id) {
        try {
            await deleteLearning(id);
            await loadHistory();
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return false;
            }
            showToast("Could not delete learning: " + error.message);
        }
    }

    const completedCount = todos.filter((t) => t.completed).length;
    const pendingCount = todos.length - completedCount;
    const projectCount = useMemo(() => {
        const set = new Set();
        todos.forEach((t) => t.project_name && set.add(t.project_name.toLowerCase()));
        learnings.forEach(
            (l) => l.project_name && set.add(l.project_name.toLowerCase())
        );
        return set.size;
    }, [todos, learnings]);

    function renderDayCard(dayBucket) {
        const done = dayBucket.todos.filter((t) => t.completed).length;
        return (
            <article key={dayBucket.date} className="history-day-card">
                <div className="history-day-header">
                    <div>
                        <h3>{formatDisplayDate(dayBucket.date)}</h3>
                        <span className="history-day-meta">
                            {done}/{dayBucket.todos.length} tasks done ·{" "}
                            {dayBucket.learnings.length} learning
                            {dayBucket.learnings.length === 1 ? "" : "s"}
                        </span>
                    </div>
                    <Link
                        to={`/date/${dayBucket.date}`}
                        className="btn btn-ghost btn-sm"
                    >
                        Open day →
                    </Link>
                </div>

                {dayBucket.todos.length > 0 && (
                    <div className="history-subsection">
                        <h4>Tasks</h4>
                        <ul className="item-list">
                            {dayBucket.todos.map((todo) => (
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
                    </div>
                )}

                {dayBucket.learnings.length > 0 && (
                    <div className="history-subsection">
                        <h4>What I Learned</h4>
                        <ul className="item-list">
                            {dayBucket.learnings.map((entry) => (
                                <LearningItem
                                    key={entry.id}
                                    learning={entry}
                                    projectSuggestions={projectSuggestions}
                                    onUpdate={handleUpdateLearning}
                                    onDelete={handleDeleteLearning}
                                />
                            ))}
                        </ul>
                    </div>
                )}
            </article>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header-row">
                <div>
                    <div className="eyebrow">Review &amp; Timeline</div>
                    <h1>{periodTitle}</h1>
                </div>

                <div className="history-controls">
                    <div className="segmented" role="tablist" aria-label="Time view">
                        {["day", "week", "month"].map((item) => (
                            <button
                                key={item}
                                type="button"
                                role="tab"
                                aria-selected={mode === item}
                                className={`segmented-btn${
                                    mode === item ? " is-active" : ""
                                }`}
                                onClick={() => setMode(item)}
                            >
                                {item.charAt(0).toUpperCase() + item.slice(1)}
                            </button>
                        ))}
                    </div>

                    <div className="date-controls">
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleStep(-1)}
                        >
                            ← Prev
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setAnchorDate(todayStr)}
                        >
                            Current
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleStep(1)}
                        >
                            Next →
                        </button>
                    </div>
                </div>
            </div>

            <div className="stats-grid stats-grid--4">
                <StatCard
                    label="Completed"
                    value={completedCount}
                    subtext={`of ${todos.length} total tasks`}
                    tone="success"
                />
                <StatCard
                    label="Pending"
                    value={pendingCount}
                    subtext="Unfinished in period"
                    tone="accent"
                />
                <StatCard
                    label="Learnings"
                    value={learnings.length}
                    subtext="Notes recorded"
                    tone="teal"
                />
                <StatCard
                    label="Projects"
                    value={projectCount}
                    subtext="Involved in period"
                />
            </div>

            <div className="filter-bar">
                <label className="filter-label" htmlFor="history-project-filter">
                    Project filter:
                </label>
                <select
                    id="history-project-filter"
                    className="select-input"
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(e.target.value)}
                >
                    <option value="">All projects</option>
                    {projectSuggestions.map((proj) => (
                        <option key={proj} value={proj}>
                            {proj}
                        </option>
                    ))}
                </select>
            </div>

            {loading ? (
                <p className="muted-empty">Loading {mode} history…</p>
            ) : groupedByDate.length === 0 ? (
                <div className="empty-state">
                    No tasks or learnings recorded for this {mode}
                    {projectFilter ? ` under "${projectFilter}"` : ""}.
                </div>
            ) : mode === "month" ? (
                <div className="week-groups">
                    {groupedByWeek.map((week) => (
                        <section key={week.key} className="week-group">
                            <div className="week-group-header">
                                <h2>
                                    Week of {formatShortDate(week.start)} –{" "}
                                    {formatShortDate(week.end)}
                                </h2>
                                <span className="week-group-meta">
                                    {week.completedTasks}/{week.totalTasks} tasks done ·{" "}
                                    {week.learningsCount} learning
                                    {week.learningsCount === 1 ? "" : "s"}
                                </span>
                            </div>
                            <div className="history-days">
                                {week.days.map(renderDayCard)}
                            </div>
                        </section>
                    ))}
                </div>
            ) : (
                <div className="history-days">
                    {groupedByDate.map(renderDayCard)}
                </div>
            )}
        </div>
    );
}
