import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, MapPin, Search, Star, UsersRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { agrilinkImages } from "../../constants/images";
import ImageWithFallback from "../../components/common/ImageWithFallback";

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "Unable to load experts. Please try again.";
}

export default function ExpertsPage() {
  const [experts, setExperts] = useState([]);
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [selectedExpert, setSelectedExpert] = useState(null);
  const [form, setForm] = useState({ subject: "", description: "", problemId: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadExperts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/farmer/experts", {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(specialty ? { specialty } : {})
        }
      });
      setExperts(data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [search, specialty]);

  useEffect(() => { loadExperts(); }, [loadExperts]);

  const specialties = useMemo(
    () => [...new Set(experts.flatMap((expert) => expert.expertProfile?.specialties || []))].sort(),
    [experts]
  );

  const openRequest = async (expert) => {
    setError("");
    setNotice("");
    try {
      const { data } = await api.get("/farmer/problems");
      setProblems(data.data);
      setForm({ subject: "", description: "", problemId: "" });
      setSelectedExpert(expert);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    if (!selectedExpert) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.post("/farmer/consultations", {
        expertId: selectedExpert._id,
        subject: form.subject,
        description: form.description,
        problemId: form.problemId || undefined
      });
      setSelectedExpert(null);
      setNotice("Your consultation request has been sent to the expert.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="feature-page">
      <div className="breadcrumbs"><Link to="/farmer">Home</Link><span>/</span><span>Find an Expert</span></div>
      <div className="page-title-row"><div><div className="section-kicker">FARMER WORKSPACE</div><h1>Find an Expert</h1><p>Connect with active specialists registered on AgriLink.</p></div></div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {notice && <div className="toast" role="status"><span>✓</span>{notice}<Link to="/farmer/consultations">View requests</Link></div>}
      <div className="list-toolbar">
        <div className="list-search"><Search size={16} /><input aria-label="Search experts" placeholder="Search by name, location or specialty..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <select aria-label="Filter by specialty" className="filter-button" value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
          <option value="">All specialties</option>
          {specialties.map((item) => <option value={item} key={item}>{item}</option>)}
        </select>
      </div>
      {loading ? <div className="empty-state">Loading registered experts...</div> : experts.length ? (
        <div className="expert-list">{experts.map((expert) => {
          const fullName = [expert.firstName, expert.lastName].filter(Boolean).join(" ");
          const tags = expert.expertProfile?.specialties || [];
          return (
            <article className="expert-card content-card" key={expert._id}>
              <ImageWithFallback src={expert.avatar || agrilinkImages.expert} alt={fullName} className="expert-avatar" />
              <div className="expert-details">
                <div className="expert-title"><h3>{fullName}</h3><span><Star size={14} fill="currentColor" /> {Number.isFinite(expert.expertProfile?.rating) ? expert.expertProfile.rating.toFixed(1) : "New"}</span></div>
                <p>{tags.length ? tags.join(" · ") : "Specialties not provided"}</p>
                <div className="expert-tags">
                  {expert.expertProfile?.experienceYears !== undefined && <span>{expert.expertProfile.experienceYears} years’ experience</span>}
                  {expert.location && <span><MapPin size={13} /> {expert.location}</span>}
                  {expert.expertProfile?.availability && <span>{expert.expertProfile.availability}</span>}
                </div>
                {expert.bio && <p>{expert.bio}</p>}
              </div>
              <button className="button button-outline small" onClick={() => openRequest(expert)}>Request a consultation <ArrowRight size={14} /></button>
            </article>
          );
        })}</div>
      ) : <div className="empty-state"><UsersRound size={24} /><b>No expert accounts found</b><span>Experts appear here after registering an Expert account and completing their profile.</span></div>}

      {selectedExpert && <div className="form-panel content-card">
        <div className="form-panel-heading"><div><span className="section-kicker">CONSULTATION REQUEST</span><h2>Contact {[selectedExpert.firstName, selectedExpert.lastName].filter(Boolean).join(" ")}</h2></div><button onClick={() => setSelectedExpert(null)} aria-label="Close form"><X size={18} /></button></div>
        <form className="report-form" onSubmit={submitRequest}>
          <label>Subject<input value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} required maxLength={150} /></label>
          <label>Related problem (optional)<select value={form.problemId} onChange={(event) => setForm((current) => ({ ...current, problemId: event.target.value }))}><option value="">No specific problem</option>{problems.map((problem) => <option key={problem._id} value={problem._id}>{problem.title}</option>)}</select></label>
          <label>Description<textarea rows="4" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></label>
          <div className="form-actions"><button type="button" className="button button-outline small" onClick={() => setSelectedExpert(null)}>Cancel</button><button type="submit" className="button button-primary small" disabled={saving}>{saving ? "Sending..." : "Send request"}</button></div>
        </form>
      </div>}
    </div>
  );
}
