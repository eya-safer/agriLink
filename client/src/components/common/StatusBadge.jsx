export default function StatusBadge({ children }) {
  const value = String(children || "").toLowerCase();
  const tone = value.includes("healthy") || value.includes("resolved") ? "success" : value.includes("review") || value.includes("attention") ? "warning" : value.includes("high") || value.includes("new") ? "danger" : "neutral";
  return <span className={`status-badge ${tone}`}><span />{children}</span>;
}
