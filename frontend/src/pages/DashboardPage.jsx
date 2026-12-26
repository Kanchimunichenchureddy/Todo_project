import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchDashboardSummary } from "../api/dashboard";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
    formatDisplayDate,
    formatShortDate,
    formatWeekdayShort,
    getLocalToday,
} from "../utils/date";

const PERIOD_LABELS = {
    today: "Today",
    week: "This Week",
    month: "This Month",
    all: "All Time",
};

export default function DashboardPage() {
    const { handleUnauthorized } = useAuth();
    const { showToast } = useToast();

    const todayStr = getLocalToday();
    const [period, setPeriod] = useState("month");
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadSummary = useCallback(async () => {
        setLoading(true);
        try {
            const data = await fetchDashboardSummary({
                today: todayStr,
                period,
            });
            setSummary(data);
        } catch (error) {
            if (error.status === 401) {
                handleUnauthorized();
                return;
            }
            showToast("Could not load dashboard: " + error.message);
        } finally {
            setLoading(false);
        }
    }, [todayStr, period, handleUnauthorized, showToast]);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    if (loading && !summary) {
        return (
            <div className="page-container">
                <p className="muted-empty">Loading your progress dashboard…</p>
            </div>
        );
    }

    if (!summary) {
        return null;
    }

    const {
        today_stats: todayStats,
        week_stats: weekStats,
        month_stats: monthStats,
        week_range: weekRange,
        month_range: monthRange,
        projects,
        daily_activity: dailyActivity,
        recent_learnings: recentLearnings,
    } = summary;

    return (
        <div className="page-container">
            <div className="page-header-row">
                <div>
                    <div className="eyebrow">Progress &amp; Insights</div>
                    <h1>Tracking Dashboard</h1>
                </div>
                <Link to="/today" className="btn btn-primary btn-sm">
                    Go to Today&apos;s Tasks
                </Link>
            </div>

            {/* TODAY SNAPSHOT */}
            <section className="dash-section">
                <h2 className="section-title">
                    Today ({formatShortDate(summary.today)})
                </h2>
                <div className="stats-grid stats-grid--4">
                    <StatCard
                        label="Completed Today"
                        value={todayStats.completed_tasks}
                        subtext={`of ${todayStats.total_tasks} tasks`}
                        tone="success"
                    />
                    <StatCard
                        label="Pending Today"
                        value={todayStats.pending_tasks}
                        subtext={`${todayStats.completion_rate}% completion`}
                        tone="accent"
                    />
                    <StatCard
                        label="Learned Today"
                        value={todayStats.learnings_count}
                        subtext="Reflection notes"
                        tone="teal"
                    />
                    <StatCard
                        label="Active Projects"
                        value={todayStats.projects_count}
                        subtext="Touched today"
                    />
                </div>
            </section>

            {/* WEEK vs MONTH */}
            <div className="dash-two-col">
                <section className="panel">
                    <div className="panel-header">
                        <div>
                            <h2>This Week</h2>
                            <p className="panel-subtitle">
                                {formatShortDate(weekRange.start)} –{" "}
                                {formatShortDate(weekRange.end)}
                            </p>
                        </div>
                        <span className="panel-count">
                            {weekStats.completion_rate}%
                        </span>
                    </div>

                    <div className="mini-stats">
                        <div>
                            <span>Tasks done</span>
                            <strong>
                                {weekStats.completed_tasks} / {weekStats.total_tasks}
                            </strong>
                        </div>
                        <div>
                            <span>Pending</span>
                            <strong>{weekStats.pending_tasks}</strong>
                        </div>
                        <div>
                            <span>Learnings</span>
                            <strong>{weekStats.learnings_count}</strong>
                        </div>
                        <div>
                            <span>Projects</span>
                            <strong>{weekStats.projects_count}</strong>
                        </div>
                    </div>

                    <div className="week-bars" aria-label="Weekly daily activity">
                        {dailyActivity.map((day) => {
                            const pct =
                                day.total_tasks > 0
                                    ? Math.round(
                                          (day.completed_tasks / day.total_tasks) *
                                              100
                                      )
                                    : 0;
                            const isToday = day.date === summary.today;
                            return (
                                <Link
                                    key={day.date}
                                    to={`/date/${day.date}`}
                                    className={`week-bar-col${
                                        isToday ? " is-today" : ""
                                    }`}
                                    title={`${formatDisplayDate(day.date)}: ${
                                        day.completed_tasks
                                    }/${day.total_tasks} tasks, ${
                                        day.learnings_count
                                    } learnings`}
                                >
                                    <div className="week-bar-track">
                                        <div
                                            className="week-bar-fill"
                                            style={{ height: `${pct}%` }}
                                        />
                                    </div>
                                    <span className="week-bar-day">
                                        {formatWeekdayShort(day.date)}
                                    </span>
                                    <span className="week-bar-count">
                                        {day.completed_tasks}/{day.total_tasks}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                <section className="panel">
                    <div className="panel-header">
                        <div>
                            <h2>This Month</h2>
                            <p className="panel-subtitle">
                                {formatShortDate(monthRange.start)} –{" "}
                                {formatShortDate(monthRange.end)}
                            </p>
                        </div>
                        <span className="panel-count">
                            {monthStats.completion_rate}%
                        </span>
                    </div>

                    <div className="mini-stats">
                        <div>
                            <span>Tasks done</span>
                            <strong>
                                {monthStats.completed_tasks} /{" "}
                                {monthStats.total_tasks}
                            </strong>
                        </div>
                        <div>
                            <span>Pending</span>
                            <strong>{monthStats.pending_tasks}</strong>
                        </div>
                        <div>
                            <span>Learnings</span>
                            <strong>{monthStats.learnings_count}</strong>
                        </div>
                        <div>
                            <span>Projects</span>
                            <strong>{monthStats.projects_count}</strong>
                        </div>
                    </div>

                    <div className="progress-block">
                        <div className="progress-label">
                            <span>Monthly Completion Rate</span>
                            <strong>{monthStats.completion_rate}%</strong>
                        </div>
                        <div className="progress-track">
                            <div
                                className="progress-fill"
                                style={{ width: `${monthStats.completion_rate}%` }}
                            />
                        </div>
                    </div>
                </section>
            </div>

            {/* PROJECTS + RECENT LEARNINGS */}
            <div className="dash-two-col">
                <section className="panel">
                    <div className="panel-header">
                        <div>
                            <h2>Projects Involved</h2>
                            <p className="panel-subtitle">
                                Tasks and learnings grouped by project tag (
                                {PERIOD_LABELS[period]}).
                            </p>
                        </div>
                        <div className="segmented segmented-sm">
                            {Object.entries(PERIOD_LABELS).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    className={`segmented-btn${
                                        period === key ? " is-active" : ""
                                    }`}
                                    onClick={() => setPeriod(key)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {projects.length === 0 ? (
                        <p className="empty-state">
                            No project tags recorded for {PERIOD_LABELS[period].toLowerCase()}.
                            Add a project tag when creating tasks or learnings!
                        </p>
                    ) : (
                        <ul className="project-list">
                            {projects.map((proj) => {
                                const pct =
                                    proj.total_tasks > 0
                                        ? Math.round(
                                              (proj.completed_tasks /
                                                  proj.total_tasks) *
                                                  100
                                          )
                                        : 0;
                                return (
                                    <li key={proj.project_name} className="project-row">
                                        <div className="project-row-top">
                                            <span className="badge badge-project">
                                                {proj.project_name}
                                            </span>
                                            <span className="project-row-meta">
                                                {proj.completed_tasks}/{proj.total_tasks} tasks
                                                · {proj.learnings_count} learning
                                                {proj.learnings_count === 1 ? "" : "s"}
                                            </span>
                                        </div>
                                        <div className="progress-track">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                <section className="panel panel-learning">
                    <div className="panel-header">
                        <div>
                            <h2>Recent Learnings</h2>
                            <p className="panel-subtitle">
                                Your latest daily takeaways across all projects.
                            </p>
                        </div>
                        <Link to="/history" className="btn btn-ghost btn-sm">
                            View all
                        </Link>
                    </div>

                    {recentLearnings.length === 0 ? (
                        <p className="empty-state">
                            No learning notes yet. Log tonight&apos;s takeaways in Daily
                            Tracker!
                        </p>
                    ) : (
                        <ul className="recent-learning-list">
                            {recentLearnings.map((entry) => (
                                <li key={entry.id} className="recent-learning-item">
                                    <div className="recent-learning-meta">
                                        <Link to={`/date/${entry.learning_date}`}>
                                            {formatShortDate(entry.learning_date)}
                                        </Link>
                                        {entry.project_name && (
                                            <span className="badge badge-project">
                                                {entry.project_name}
                                            </span>
                                        )}
                                    </div>
                                    <p>{entry.content}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
}
