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
    api.get("/expert/consultations", { params: status ? { status } : {} })
      .then(({ data }) => { if (active) setConsultations(data.data); })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.error?.message || "Unable to load consultations.");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status]);

  return (
    <div className="feature-page">
      <div className="page-title-row">
        <div>
          <div className="section-kicker">EXPERT WORKSPACE</div>
          <h1>My Consultations</h1>
          <p>Review consultation requests and follow-ups from farmers.</p>
        </div>
        <select
          aria-label="Filter consultations by status"
          className="filter-button"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state">Loading consultations...</div>
      ) : consultations.length ? (
        <div className="consultation-list">
          {consultations.map((consultation) => {
            const farmerName = [
              consultation.farmerId?.firstName,
              consultation.farmerId?.lastName
            ].filter(Boolean).join(" ") || "Farmer";
            return (
              <article key={consultation._id} className="consultation-card content-card">
                <div className="consultation-person">
                  <div className="expert-avatar consultation-avatar"><MessageSquareText size={20} /></div>
                  <div>
                    <h3>{consultation.subject}</h3>
                    <p>From {farmerName}</p>
                    {consultation.description && (
                      <p className="consultation-description">{consultation.description}</p>
                    )}
                  </div>
                </div>
                <span><CalendarDays size={14} /> {new Date(consultation.createdAt).toLocaleDateString()}</span>
                <StatusBadge>{consultation.status}</StatusBadge>
                {consultation.problemId?.title && <span>{consultation.problemId.title}</span>}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <MessageSquareText size={24} />
          <b>No consultations yet</b>
          <span>Farmer requests sent to your account will appear here.</span>
        </div>
      )}
    </div>
  );
}
