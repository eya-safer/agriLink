import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Sprout, House, Leaf, TriangleAlert, Bot, UsersRound, MessageSquareText,
  Lightbulb, BookOpen, UserRound, Settings, Menu, X, ArrowUpRight, ChevronRight
} from "lucide-react";
import { agrilinkImages } from "../../constants/images";
import { api } from "../../services/api";

const farmerLinks = [
  { label: "Home", to: "/farmer", Icon: House, end: true },
  { label: "My Crops", to: "/farmer/crops", Icon: Leaf },
  { label: "Problems", to: "/farmer/problems", Icon: TriangleAlert },
  { label: "AI Assistant", to: "/farmer/ai", Icon: Bot },
  { label: "Find Experts", to: "/farmer/experts", Icon: UsersRound },
  { label: "Consultations", to: "/farmer/consultations", Icon: MessageSquareText },
  { label: "Recommendations", to: "/farmer/recommendations", Icon: Lightbulb },
  { label: "Knowledge Center", to: "/farmer/knowledge", Icon: BookOpen }
];

const expertLinks = [
  { label: "Home", to: "/expert", Icon: House, end: true },
  { label: "Requests", to: "/expert/requests", Icon: ClipboardIcon },
  { label: "Problems", to: "/expert/problems", Icon: TriangleAlert },
  { label: "Consultations", to: "/expert/consultations", Icon: MessageSquareText },
  { label: "AI Assistant", to: "/expert/ai", Icon: Bot },
  { label: "Recommendations", to: "/expert/recommendations", Icon: Lightbulb },
  { label: "Knowledge Center", to: "/expert/knowledge", Icon: BookOpen }
];

function ClipboardIcon(props) {
  return <MessageSquareText {...props} />;
}

export default function Sidebar({ role }) {
  const [open, setOpen] = useState(false);
  const [problemCount, setProblemCount] = useState(null);
  const [countError, setCountError] = useState(false);
  const links = role === "farmer" ? farmerLinks : expertLinks;
  const base = `/${role}`;

  useEffect(() => {
    if (role !== "farmer") {
      setProblemCount(null);
      setCountError(false);
      return undefined;
    }
    let active = true;
    api.get("/farmer/dashboard")
      .then(({ data }) => {
        if (!active) return;
        setProblemCount(data.data.activeProblems);
        setCountError(false);
      })
      .catch(() => {
        if (!active) return;
        setProblemCount(null);
        setCountError(true);
      });
    return () => { active = false; };
  }, [role]);

  return (
    <>
      <button className="mobile-menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
        {open ? <X size={21} /> : <Menu size={21} />}
      </button>
      {open && <button className="sidebar-backdrop" onClick={() => setOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <NavLink to={base} className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Sprout size={28} strokeWidth={2.5} /></span>
          <span>Agri<span>Link</span></span>
        </NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ label, to, Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={19} strokeWidth={2.1} /><span>{label}</span>
              {label === "Problems" && problemCount > 0 && <span className="nav-count">{problemCount}</span>}
              {label === "Problems" && countError && <span className="nav-count" title="Problem count unavailable">!</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-divider" />
          <NavLink to={`${base}/profile`} onClick={() => setOpen(false)} className="nav-link"><UserRound size={19} /><span>Profile</span></NavLink>
          <NavLink to={`${base}/settings`} onClick={() => setOpen(false)} className="nav-link"><Settings size={19} /><span>Settings</span></NavLink>
          <div className="sidebar-promo">
            <img src={agrilinkImages.wheat} alt="" />
            <div className="promo-shade" />
            <div className="promo-copy">
              <span>Grow smarter with AgriLink</span>
              <NavLink to={`${base}/knowledge`} onClick={() => setOpen(false)}>Explore guides <ArrowUpRight size={14} /></NavLink>
            </div>
            <ChevronRight className="promo-arrow" size={16} />
          </div>
          <div className="sidebar-footer"><span className="online-dot" /> Made for better harvests</div>
        </div>
      </aside>
    </>
  );
}
