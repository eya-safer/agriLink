import { useEffect, useState } from "react";
import { Lightbulb, Plus, Send, X } from "lucide-react";
import { api } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";

const emptyForm = {
  farmerId: "",
  title: "",
  content: "",
  steps: "",
  warnings: "",
  status: "published"
};

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message || fallback;
}

function toLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function getFarmerName(farmer) {
  return [farmer?.firstName, farmer?.lastName].filter(Boolean).join(" ") || "Farmer";
}

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/expert/recommendations"),
      api.get("/expert/consultations")
    ])
      .then(([recommendationResponse, consultationResponse]) => {
        if (!active) return;
        const recommendationData = recommendationResponse.data.data;
        const consultations = consultationResponse.data.data;
        setRecommendations(recommendationData);
        const farmerMap = new Map();
        [...consultations, ...recommendationData].forEach((item) => {
          const farmer = item.farmerId;
          if (farmer?._id) farmerMap.set(farmer._id, farmer);
        });
        setFarmers([...farmerMap.values()]);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError, "Unable to load recommendations."));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const openCreateForm = () => {
    setEditingId("");
    setForm({ ...emptyForm, farmerId: farmers[0]?._id || "" });
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const openEditForm = (recommendation) => {
    setEditingId(recommendation._id);
    setForm({
      farmerId: recommendation.farmerId?._id || "",
      title: recommendation.title,
      content: recommendation.content,
      steps: (recommendation.steps || []).join("\n"),
      warnings: (recommendation.warnings || []).join("\n"),
      status: recommendation.status
    });
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId("");
    setForm(emptyForm);
    setError("");
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      title: form.title,
      content: form.content,
      steps: toLines(form.steps),
      warnings: toLines(form.warnings),
      status: form.status
    };
    try {
      if (editingId) {
        await api.put(`/expert/recommendations/${editingId}`, payload);
        setRecommendations((current) => current.map((recommendation) =>
          recommendation._id === editingId
            ? {
              ...recommendation,
              ...payload,
              steps: payload.steps,
              warnings: payload.warnings
            }
            : recommendation
        ));
        setNotice("Recommendation updated.");
      } else {
        payload.farmerId = form.farmerId;
        const { data } = await api.post("/expert/recommendations", payload);
        setRecommendations((current) => [data.data, ...current]);
        const farmer = farmers.find((item) => item._id === form.farmerId);
        if (farmer) setFarmers((current) => current.some((item) => item._id === farmer._id) ? current : [...current, farmer]);
        setNotice("Recommendation created.");
      }
      closeForm();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to save the recommendation."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="feature-page">
      <div className="page-title-row">
        <div>
          <div className="section-kicker">EXPERT WORKSPACE</div>
          <h1>Recommendations</h1>
          <p>Create advice for farmers and manage recommendations you have authored.</p>
        </div>
        <button className="button button-primary small" onClick={openCreateForm}>
          <Plus size={15} /> Add recommendation
        </button>
      </div>
      {notice && <div className="toast" role="status">{notice}</div>}
      {error && !formOpen && <div className="auth-form-error" role="alert">{error}</div>}
      {formOpen && (
        <div className="form-panel content-card">
          <div className="form-panel-heading">
            <div>
              <span className="section-kicker">{editingId ? "EDIT RECOMMENDATION" : "NEW RECOMMENDATION"}</span>
              <h2>{editingId ? "Update your advice" : "Write advice for a farmer"}</h2>
            </div>
            <button type="button" onClick={closeForm} aria-label="Close form"><X size={18} /></button>
          </div>
          {error && <div className="auth-form-error" role="alert">{error}</div>}
          {!editingId && farmers.length === 0 && (
            <div className="empty-state">A farmer must have an existing consultation with you before you can send them a recommendation.</div>
          )}
          <form className="report-form" onSubmit={submitForm}>
            <label>
              Farmer
              <select
                required
                disabled={Boolean(editingId) || farmers.length === 0}
                value={form.farmerId}
                onChange={(event) => setForm((current) => ({ ...current, farmerId: event.target.value }))}
              >
                <option value="" disabled>Select a farmer</option>
                {farmers.map((farmer) => <option key={farmer._id} value={farmer._id}>{getFarmerName(farmer)}</option>)}
              </select>
            </label>
            <label>
              Title
              <input
                required
                maxLength={150}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              />
            </label>
            <label>
              Recommendation
              <textarea
                required
                rows="5"
                maxLength={5000}
                value={form.content}
                onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              />
            </label>
            <label>
              Steps (one per line, optional)
              <textarea
                rows="3"
                value={form.steps}
                onChange={(event) => setForm((current) => ({ ...current, steps: event.target.value }))}
              />
            </label>
            <label>
              Warnings (one per line, optional)
              <textarea
                rows="3"
                value={form.warnings}
                onChange={(event) => setForm((current) => ({ ...current, warnings: event.target.value }))}
              />
            </label>
            <label>
              Visibility
              <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                <option value="published">Published — visible to farmer</option>
                <option value="draft">Draft — not visible to farmer</option>
                <option value="archived">Archived — not visible to farmer</option>
              </select>
            </label>
            <div className="form-actions">
              <button type="button" className="button button-outline small" onClick={closeForm}>Cancel</button>
              <button type="submit" className="button button-primary small" disabled={saving || (!editingId && farmers.length === 0)}>
                <Send size={14} /> {saving ? "Saving..." : editingId ? "Save changes" : "Publish recommendation"}
              </button>
            </div>
          </form>
        </div>
      )}
      {loading ? (
        <div className="empty-state">Loading your recommendations...</div>
      ) : error ? null : recommendations.length ? (
        <div className="recommendation-list">
          {recommendations.map((recommendation) => (
            <article className="recommendation-card content-card" key={recommendation._id}>
              <div className="recommendation-index"><Lightbulb size={16} /></div>
              <div className="recommendation-copy">
                <span>For {getFarmerName(recommendation.farmerId)} · {new Date(recommendation.createdAt).toLocaleDateString()}</span>
                <h3>{recommendation.title}</h3>
                <p>{recommendation.content}</p>
                <StatusBadge>{recommendation.status}</StatusBadge>
              </div>
              <button className="button button-outline small" onClick={() => openEditForm(recommendation)}>Edit recommendation</button>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">You have not created any recommendations yet.</div>
      )}
    </div>
  );
}
