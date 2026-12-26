export default function StatCard({ label, value, subtext, tone = "default" }) {
    return (
        <div className={`stat-card stat-card--${tone}`}>
            <span className="stat-label">{label}</span>
            <strong className="stat-value">{value}</strong>
            {subtext && <span className="stat-subtext">{subtext}</span>}
        </div>
    );
}
