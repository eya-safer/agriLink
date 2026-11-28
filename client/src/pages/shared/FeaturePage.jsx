import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, Plus, SlidersHorizontal, Sprout, CalendarDays, Clock3, BookOpen, MessageCircle, Send, X } from "lucide-react";
import { crops, problems, resources } from "../../data/mockData";
import { agrilinkImages } from "../../constants/images";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import StatusBadge from "../../components/common/StatusBadge";

const pageMeta = {
  crops: ["My Crops", "Monitor your fields and keep every growing season on track."],
  problems: ["Agricultural Problems", "Keep track of crop issues and get the right support."],
  experts: ["Find an Expert", "Connect with trusted specialists who understand your fields."],
  consultations: ["Consultations", "Your conversations and appointments, all in one place."],
  requests: ["Consultation Requests", "Review farmer requests and share your expertise."],
  ai: ["AgriLink AI Assistant", "Ask a question and get practical, research-backed guidance."],
  recommendations: ["Recommendations", "Thoughtful next steps for healthier, more productive crops."],
  knowledge: ["Knowledge Center", "Explore practical guides created for growers and experts."],
  profile: ["Your Profile", "Manage your professional and personal details."],
  settings: ["Settings", "Make AgriLink work the way you do."],
  details: ["Crop details", "A closer look at your crop and its growing conditions."]
};

function Toast({ message, onClose }) {
  if (!message) return null;
  return <div className="toast"><span><Check size={15} /></span>{message}<button onClick={onClose} aria-label="Dismiss notification"><X size={15} /></button></div>;
}

function CropList({ onSelect }) {
  return <div className="content-card-grid">{crops.map((crop) => (
    <button className="crop-card content-card" key={crop.id} onClick={() => onSelect(crop)}>
      <ImageWithFallback src={crop.image} alt={crop.name} className="content-card-image" />
      <div className="content-card-body"><div className="card-title-row"><h3>{crop.name}</h3><StatusBadge>{crop.status}</StatusBadge></div><p>{crop.variety}</p><div className="crop-progress"><span>Crop health</span><b>{crop.progress}%</b><i><span style={{ width: `${crop.progress}%` }} /></i></div><div className="card-meta"><span><CalendarDays size={14} /> Planted {crop.planted}</span><span>{crop.area}</span></div></div>
    </button>
  ))}</div>;
}

function ProblemList({ query, onSelect }) {
  const filtered = problems.filter((item) => `${item.title} ${item.crop} ${item.status}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="table-card"><table><thead><tr><th>Problem</th><th>Crop</th><th>Reported</th><th>Priority</th><th>Status</th><th /></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><button className="table-title" onClick={() => onSelect(item)}>{item.title}<small>{item.id}</small></button></td><td>{item.crop}</td><td>{item.date}</td><td><StatusBadge>{item.priority}</StatusBadge></td><td><StatusBadge>{item.status}</StatusBadge></td><td><button className="table-action" onClick={() => onSelect(item)} aria-label="View details"><ArrowUpRight size={16} /></button></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="empty-state"><Sprout size={24} /><b>No matching problems</b><span>Try another search term.</span></div>}</div>;
}

function ResourceList() {
  const [selectedResource, setSelectedResource] = useState(null);
  const items = resources;
  return (
    <>
      {selectedResource && (
        <article className="resource-detail content-card" id="resource-detail" aria-live="polite">
          <div className="resource-detail-heading">
            <div>
              <span className="resource-category"><BookOpen size={13} /> {selectedResource.category}</span>
              <h2>{selectedResource.title}</h2>
            </div>
            <button className="button button-outline small" onClick={() => setSelectedResource(null)}>
              Close guide <X size={14} />
            </button>
          </div>
          <p>{selectedResource.description}</p>
        </article>
      )}
      <div className="content-card-grid resource-grid">
        {items.map((resource) => (
          <button
            type="button"
            key={resource.title}
            className="resource-card content-card"
            aria-pressed={selectedResource?.title === resource.title}
            aria-controls={selectedResource?.title === resource.title ? "resource-detail" : undefined}
            onClick={() => setSelectedResource((current) => current?.title === resource.title ? null : resource)}
          >
            <ImageWithFallback src={resource.image} alt="" className="content-card-image" />
            <div className="content-card-body">
              <span className="resource-category"><BookOpen size={13} /> {resource.category}</span>
              <h3>{resource.title}</h3>
              <div className="card-meta">
                <span><Clock3 size={14} /> {resource.read}</span>
                <span className="text-link">Read guide <ArrowRight size={14} /></span>
              </div>
            </div>
          </button>
        ))}
        {items.length === 0 && (
          <div className="empty-state"><BookOpen size={24} /><b>No matching guides</b><span>Try another search term.</span></div>
        )}
      </div>
    </>
  );
}

function RecommendationList({ role, onAction }) {
  const items = [
    { title: "Check soil moisture before your next irrigation", tag: "Water management", text: "Warmer afternoons are increasing evaporation. A quick soil check can help avoid overwatering." },
    { title: "Inspect the lower leaves of your tomato plants", tag: "Crop health", text: "Early inspection makes it easier to spot nutrient stress or disease before it spreads." },
    { title: "Schedule a weekly olive fruit fly check", tag: "Pest prevention", text: "Use consistent monitoring to catch changes in orchard activity early." }
  ];
  return <div className="recommendation-list">{items.map((item, index) => <article className="recommendation-card content-card" key={item.title}><div className={`recommendation-index ${index === 0 ? "active" : ""}`}>0{index + 1}</div><div className="recommendation-copy"><span>{item.tag}</span><h3>{item.title}</h3><p>{item.text}</p></div><button className="button button-outline small" onClick={() => onAction(role === "expert" ? "Recommendation saved to your drafts." : "Recommendation marked as helpful.")}>{role === "expert" ? "Edit advice" : "Mark helpful"} <ArrowRight size={14} /></button></article>)}</div>;
}

function ReportForm({ onSubmit, onCancel }) {
  return <form className="report-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
    <div className="form-grid"><label>Problem title<input required placeholder="e.g. Yellow spots on tomato leaves" /></label><label>Related crop<select defaultValue=""><option value="" disabled>Select a crop</option>{crops.map((crop) => <option key={crop.id}>{crop.name}</option>)}</select></label></div>
    <label>What are you noticing?<textarea required rows="4" placeholder="Describe the symptoms and when they first appeared..." /></label>
    <div className="form-actions"><button type="button" className="button button-outline small" onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary small"><Send size={14} /> Submit report</button></div>
  </form>;
}

export default function FeaturePage({ role }) {
  const location = useLocation();
  const navigate = useNavigate();
  const segments = location.pathname.split("/").filter(Boolean);
  const slug = segments[1] || "home";
  const page = pageMeta[slug] || pageMeta.details;
  const [search, setSearch] = useState(new URLSearchParams(location.search).get("q") || "");
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState("");
  const isDetail = segments.length > 2 || slug === "details";
  const routeRecord = crops.find((crop) => crop.id === segments[2]) || problems.find((item) => item.id === segments[2]);
  const currentRecord = routeRecord;
  const displayTitle = currentRecord?.name || currentRecord?.title || page[0];
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(""), 3200); };
  const filterable = ["crops", "problems", "experts"].includes(slug);
  const actionLabel = isDetail ? "" : slug === "crops" && role === "farmer" ? "Add a crop" : slug === "problems" && role === "farmer" ? "Report a problem" : "";
  const content = useMemo(() => {
    if (slug === "crops" && !isDetail) return <CropList onSelect={(crop) => navigate(`/farmer/crops/${crop.id}`)} />;
    if (slug === "problems" && !isDetail) return <ProblemList query={search} onSelect={(problem) => navigate(`/${role}/problems/${problem.id}`)} />;
    if (slug === "knowledge") return <ResourceList />;
    if (slug === "recommendations") return <RecommendationList role={role} onAction={notify} />;
    if (slug === "ai") return <div className="ai-page-card"><div className="ai-orb"><ImageWithFallback src={agrilinkImages.robot} alt="AgriLink AI assistant" /></div><div><span className="section-kicker">YOUR FARMING COMPANION</span><h2>Good questions grow better farms.</h2><p>Ask AgriLink AI about crop health, pests, irrigation, or anything else happening in your fields.</p><button className="button button-primary" onClick={() => window.dispatchEvent(new Event("agrilink:open-chat"))}><MessageCircle size={16} /> Start a conversation <ArrowRight size={15} /></button></div></div>;
    return <div className="detail-layout"><div className="detail-main content-card"><span className="section-kicker">FIELD RECORD</span><h2>{displayTitle}</h2><p>{currentRecord?.variety || currentRecord?.crop || "This record is ready for more details when your farm data is connected."}</p><div className="detail-highlight"><Sprout size={20} /><span>Keep monitoring and add observations to build a complete history for this season.</span></div><button className="button button-outline small" onClick={() => notify("A new observation has been added.")}>Add an observation <Plus size={14} /></button></div><div className="detail-side content-card"><span className="section-kicker">QUICK ACTIONS</span><h3>Need a second opinion?</h3><p>Connect with an agricultural specialist to discuss this record.</p><button className="button button-primary small" onClick={() => notify("Opening specialist recommendations.")}>Find an expert <ArrowRight size={14} /></button></div></div>;
  }, [slug, search, role, isDetail, displayTitle, currentRecord, navigate]);

  return (
    <div className="feature-page">
      <div className="breadcrumbs"><Link to={`/${role}`}><ArrowLeft size={14} /> Home</Link><span>/</span><span>{page[0]}</span></div>
      <div className="page-title-row"><div><div className="section-kicker">{role === "farmer" ? "FARMER WORKSPACE" : "EXPERT WORKSPACE"}</div><h1>{isDetail ? displayTitle : page[0]}</h1><p>{page[1]}</p></div>{actionLabel && <button className="button button-primary small" onClick={() => slug === "problems" ? setShowForm(true) : notify("Crop form ready to add a new field.")}><Plus size={16} /> {actionLabel}</button>}</div>
      {showForm && <div className="form-panel content-card"><div className="form-panel-heading"><div><span className="section-kicker">NEW REPORT</span><h2>Tell us what’s happening</h2></div><button onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button></div><ReportForm onCancel={() => setShowForm(false)} onSubmit={() => { setShowForm(false); notify("Your problem report has been submitted."); }} /></div>}
      {filterable && !isDetail && <div className="list-toolbar"><div className="list-search"><Search size={16} /><input placeholder={`Search ${page[0].toLowerCase()}...`} value={search} onChange={(event) => setSearch(event.target.value)} /></div><button className="filter-button" onClick={() => notify("Showing all items.")}><SlidersHorizontal size={15} /> Filters</button></div>}
      {content}
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
