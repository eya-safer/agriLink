import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Pencil, Plus, Sprout, Trash2 } from "lucide-react";
import { api } from "../../services/api";
import { agrilinkImages } from "../../constants/images";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import StatusBadge from "../../components/common/StatusBadge";

const emptyCrop = {
  name: "",
  variety: "",
  image: "",
  area: "",
  areaUnit: "",
  plantingDate: "",
  harvestDate: "",
  soilType: "",
  irrigationType: "",
  healthStatus: "healthy",
  notes: ""
};

function messageFrom(error) {
  return error.response?.data?.error?.message || "Unable to load your crops. Please try again.";
}

function CropForm({ initialValue, onCancel, onSave, saving }) {
  const [form, setForm] = useState(initialValue || emptyCrop);
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      area: form.area === "" ? undefined : Number(form.area),
      plantingDate: form.plantingDate || undefined,
      harvestDate: form.harvestDate || undefined
    };
    onSave(payload);
  };
  return (
    <form className="report-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Crop name<input name="name" value={form.name} onChange={update} required maxLength={100} /></label>
        <label>Variety<input name="variety" value={form.variety} onChange={update} /></label>
      </div>
      <div className="form-grid">
        <label>Area<input name="area" type="number" min="0" step="any" value={form.area} onChange={update} /></label>
        <label>Area unit<input name="areaUnit" placeholder="e.g. hectares" value={form.areaUnit} onChange={update} /></label>
      </div>
      <div className="form-grid">
        <label>Planting date<input name="plantingDate" type="date" value={form.plantingDate} onChange={update} /></label>
        <label>Expected harvest<input name="harvestDate" type="date" value={form.harvestDate} onChange={update} /></label>
      </div>
      <div className="form-grid">
        <label>Soil type<input name="soilType" value={form.soilType} onChange={update} /></label>
        <label>Irrigation type<input name="irrigationType" value={form.irrigationType} onChange={update} /></label>
      </div>
      <div className="form-grid">
        <label>Health status<select name="healthStatus" value={form.healthStatus} onChange={update}><option value="healthy">Healthy</option><option value="needs-attention">Needs attention</option><option value="archived">Archived</option></select></label>
        <label>Image URL<input name="image" type="url" value={form.image} onChange={update} /></label>
      </div>
      <label>Notes<textarea name="notes" rows="3" value={form.notes} onChange={update} /></label>
      <div className="form-actions"><button type="button" className="button button-outline small" onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary small" disabled={saving}>{saving ? "Saving..." : "Save crop"}</button></div>
    </form>
  );
}

export default function CropsPage() {
  const { cropId } = useParams();
  const navigate = useNavigate();
  const [crops, setCrops] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState(null);

  const loadCrops = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/farmer/crops", { params: search ? { search } : {} });
      setCrops(data.data);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCrops();
  }, [loadCrops]);

  useEffect(() => {
    if (!cropId) {
      setSelectedCrop(null);
      return;
    }
    let active = true;
    api.get(`/farmer/crops/${cropId}`)
      .then(({ data }) => { if (active) setSelectedCrop(data.data); })
      .catch((requestError) => { if (active) setError(messageFrom(requestError)); });
    return () => { active = false; };
  }, [cropId]);

  const saveCrop = async (payload) => {
    setSaving(true);
    setError("");
    try {
      const response = editingCrop
        ? await api.put(`/farmer/crops/${editingCrop._id}`, payload)
        : await api.post("/farmer/crops", payload);
      if (cropId && editingCrop) setSelectedCrop(response.data.data);
      setEditingCrop(null);
      setFormOpen(false);
      await loadCrops();
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteCrop = async (crop) => {
    if (!window.confirm(`Delete ${crop.name}?`)) return;
    setError("");
    try {
      await api.delete(`/farmer/crops/${crop._id}`);
      if (cropId === crop._id) navigate("/farmer/crops");
      await loadCrops();
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  };

  const startEditing = (crop) => {
    setEditingCrop(crop);
    setFormOpen(true);
  };

  return (
    <div className="feature-page">
      <div className="page-title-row">
        <div><div className="section-kicker">FARMER WORKSPACE</div><h1>{selectedCrop?.name || "My Crops"}</h1><p>Monitor your crops and keep each growing season on track.</p></div>
        {!selectedCrop && <button className="button button-primary small" onClick={() => { setEditingCrop(null); setFormOpen(true); }}><Plus size={16} /> Add a crop</button>}
      </div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {formOpen && <section className="form-panel content-card"><div className="form-panel-heading"><div><span className="section-kicker">{editingCrop ? "EDIT CROP" : "NEW CROP"}</span><h2>{editingCrop ? "Update crop details" : "Add a crop"}</h2></div></div><CropForm key={editingCrop?._id || "new"} initialValue={editingCrop ? { ...emptyCrop, ...editingCrop, plantingDate: editingCrop.plantingDate?.slice(0, 10) || "", harvestDate: editingCrop.harvestDate?.slice(0, 10) || "" } : emptyCrop} onCancel={() => { setFormOpen(false); setEditingCrop(null); }} onSave={saveCrop} saving={saving} /></section>}
      {selectedCrop ? (
        <article className="detail-layout">
          <div className="detail-main content-card"><ImageWithFallback src={selectedCrop.image || agrilinkImages.plant} alt={selectedCrop.name} className="content-card-image" /><span className="section-kicker">CROP DETAILS</span><h2>{selectedCrop.name}</h2><p>{selectedCrop.variety || "Variety not specified"}</p><StatusBadge>{selectedCrop.healthStatus}</StatusBadge><div className="detail-highlight"><Sprout size={20} /><span>{selectedCrop.area ?? "Area not set"} {selectedCrop.areaUnit || ""} · {selectedCrop.soilType || "Soil type not set"} · {selectedCrop.irrigationType || "Irrigation not set"}</span></div><p>{selectedCrop.notes || "No notes added yet."}</p><div className="card-meta"><span><CalendarDays size={14} /> Planted {selectedCrop.plantingDate ? new Date(selectedCrop.plantingDate).toLocaleDateString() : "date not set"}</span></div><button className="button button-outline small" onClick={() => startEditing(selectedCrop)}><Pencil size={14} /> Edit crop</button> <button className="button button-outline small" onClick={() => deleteCrop(selectedCrop)}><Trash2 size={14} /> Delete crop</button></div>
        </article>
      ) : (
        <>
          <div className="list-toolbar"><div className="list-search"><input aria-label="Search crops" placeholder="Search crops..." value={search} onChange={(event) => setSearch(event.target.value)} /></div></div>
          {loading ? <div className="empty-state">Loading your crops...</div> : crops.length ? <div className="content-card-grid">{crops.map((crop) => <article className="content-card" key={crop._id}><button className="crop-card content-card" onClick={() => navigate(`/farmer/crops/${crop._id}`)}><ImageWithFallback src={crop.image || agrilinkImages.plant} alt={crop.name} className="content-card-image" /><div className="content-card-body"><div className="card-title-row"><h3>{crop.name}</h3><StatusBadge>{crop.healthStatus}</StatusBadge></div><p>{crop.variety || "Variety not specified"}</p><div className="card-meta"><span>{crop.area ?? "—"} {crop.areaUnit || ""}</span><span>{crop.plantingDate ? new Date(crop.plantingDate).toLocaleDateString() : "No planting date"}</span></div></div></button><div className="form-actions"><button className="button button-outline small" onClick={() => startEditing(crop)}><Pencil size={14} /> Edit</button><button className="button button-outline small" onClick={() => deleteCrop(crop)}><Trash2 size={14} /> Delete</button></div></article>)}</div> : <div className="empty-state"><Sprout size={24} /><b>No crops yet</b><span>Add your first crop to start tracking your fields.</span></div>}
        </>
      )}
    </div>
  );
}
