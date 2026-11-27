import { useCallback, useEffect, useState } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import { api } from "../../services/api";
import StatusBadge from "../../components/common/StatusBadge";

const emptyForm = { title: "", cropId: "", description: "", category: "", symptoms: "", images: "", severity: "medium" };

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "Unable to load agricultural problems. Please try again.";
}

export default function ProblemsPage() {
  const [problems, setProblems] = useState([]);
  const [crops, setCrops] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [problemResponse, cropResponse] = await Promise.all([
        api.get("/farmer/problems"),
        api.get("/farmer/crops")
      ]);
      setProblems(problemResponse.data.data);
      setCrops(cropResponse.data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.post("/farmer/problems", {
        ...form,
        cropId: form.cropId || undefined,
        symptoms: form.symptoms.split(",").map((value) => value.trim()).filter(Boolean),
        images: form.images.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)
      });
      setForm(emptyForm);
      setShowForm(false);
      await loadData();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const visibleProblems = problems.filter((problem) =>
    `${problem.title} ${problem.description} ${problem.cropId?.name || ""} ${problem.status}`
      .toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="feature-page">
      <div className="page-title-row"><div><div className="section-kicker">FARMER WORKSPACE</div><h1>Agricultural Problems</h1><p>Report crop issues and follow their status.</p></div><button className="button button-primary small" onClick={() => setShowForm((open) => !open)}><Plus size={16} /> Report a problem</button></div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {showForm && <section className="form-panel content-card"><div className="form-panel-heading"><div><span className="section-kicker">NEW REPORT</span><h2>Tell us what’s happening</h2></div></div><form className="report-form" onSubmit={submit}>
        <div className="form-grid"><label>Problem title<input name="title" value={form.title} onChange={updateField} required maxLength={150} /></label><label>Related crop<select name="cropId" value={form.cropId} onChange={updateField}><option value="">Not linked to a crop</option>{crops.map((crop) => <option value={crop._id} key={crop._id}>{crop.name}</option>)}</select></label></div>
        <div className="form-grid"><label>Category<input name="category" value={form.category} onChange={updateField} /></label><label>Severity<select name="severity" value={form.severity} onChange={updateField}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div>
        <label>Description<textarea name="description" rows="4" value={form.description} onChange={updateField} required /></label>
        <label>Symptoms <small>Separate symptoms with commas.</small><input name="symptoms" value={form.symptoms} onChange={updateField} /></label>
        <label>Image URLs <small>One URL per line.</small><textarea name="images" rows="2" value={form.images} onChange={updateField} /></label>
        <div className="form-actions"><button type="button" className="button button-outline small" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-primary small" disabled={saving}>{saving ? "Submitting..." : "Submit report"}</button></div>
      </form></section>}
      <div className="list-toolbar"><div className="list-search"><input aria-label="Search problems" placeholder="Search problems..." value={query} onChange={(event) => setQuery(event.target.value)} /></div></div>
      {loading ? <div className="empty-state">Loading your reports...</div> : <div className="table-card"><table><thead><tr><th>Problem</th><th>Crop</th><th>Reported</th><th>Severity</th><th>Status</th></tr></thead><tbody>{visibleProblems.map((problem) => <tr key={problem._id}><td><span className="table-title">{problem.title}<small>{problem.category || problem.description}</small></span></td><td>{problem.cropId?.name || "—"}</td><td>{new Date(problem.createdAt).toLocaleDateString()}</td><td><StatusBadge>{problem.severity}</StatusBadge></td><td><StatusBadge>{problem.status}</StatusBadge></td></tr>)}</tbody></table>{visibleProblems.length === 0 && <div className="empty-state"><TriangleAlert size={24} /><b>No problem reports</b><span>Submit a report when a crop needs attention.</span></div>}</div>}
    </div>
  );
}
