export default function StatCard({ label, value, Icon, note, tone = "green" }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon ${tone}`}>{Icon && <Icon size={18} />}</span>
      <div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong>{note && <span className="stat-note">{note}</span>}</div>
    </div>
  );
}
