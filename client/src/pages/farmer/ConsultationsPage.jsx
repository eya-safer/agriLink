import { useEffect, useState } from "react";
import { CalendarDays, MessageSquareText } from "lucide-react";
import { api } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";

export default function ConsultationsPage() {
  const [consultations, setConsultations] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get("/farmer/consultations", { params: status ? { status } : {} })
      .then(({ data }) => { if (active) setConsultations(data.data); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error?.message || "Unable to load consultation requests.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status]);

  return (
    <div className="feature-page">
      <div className="page-title-row"><div><div className="section-kicker">FARMER WORKSPACE</div><h1>Consultations</h1><p>Track the requests you have sent to agricultural experts.</p></div><select aria-label="Filter consultations by status" className="filter-button" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option><option value="completed">Completed</option></select></div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {loading ? <div className="empty-state">Loading consultation requests...</div> : consultations.length ? <div className="consultation-list">{consultations.map((item) => <article key={item._id} className="consultation-card content-card"><div className="consultation-person"><div className="expert-avatar consultation-avatar"><MessageSquareText size={20} /></div><div><h3>{item.subject}</h3><p>With {[item.expertId?.firstName, item.expertId?.lastName].filter(Boolean).join(" ") || "Expert"}</p></div></div><span><CalendarDays size={14} /> {new Date(item.createdAt).toLocaleDateString()}</span><StatusBadge>{item.status}</StatusBadge>{item.problemId?.title && <span>{item.problemId.title}</span>}</article>)}</div> : <div className="empty-state"><MessageSquareText size={24} /><b>No consultation requests yet</b><span>Find an expert to send your first request.</span></div>}
    </div>
  );
}
