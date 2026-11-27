import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CircleCheck, Leaf, MessageSquareText, Sprout, TriangleAlert, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import FeatureCard from "../../components/cards/FeatureCard";
import StatCard from "../../components/cards/StatCard";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import { agrilinkImages } from "../../constants/images";
import { expertCards, farmerCards } from "../../data/mockData";
import { api } from "../../services/api";

function HeroBanner({ role }) {
  return (
    <section className="hero-banner">
      <ImageWithFallback src={agrilinkImages.hero} alt="Sunrise over green agricultural fields" className="hero-image" />
      <div className="hero-overlay" />
      <div className="hero-decoration">✳</div>
      <div className="hero-content">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR FARMING COMPANION</div>
        <h1>{role === "farmer" ? <>Grow Smarter.<br /><span>Farm Better.</span></> : <>Welcome Back,<br /><span>Expert.</span></>}</h1>
        <p>{role === "farmer" ? "Your intelligent agricultural companion powered by AI and expert knowledge." : "Your knowledge helps farmers grow better."}</p>
        <div className="hero-actions">
          <Link className="button button-primary" to={`/${role}/crops`}><Sprout size={17} /> Manage crops <ArrowRight size={16} /></Link>
          <Link className="button button-glass" to={`/${role}/knowledge`}>Explore Knowledge <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div className="hero-caption"><span className="caption-line" /> A healthier harvest starts here <span className="caption-location">Algeria · 2025</span></div>
    </section>
  );
}

function Overview({ role }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/${role}/dashboard`)
      .then(({ data: response }) => { if (active) setData(response.data); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error?.message || "Dashboard data could not be loaded.");
      });
    return () => { active = false; };
  }, [role]);

  const stats = data && (role === "farmer"
    ? [
      { label: "Total crops", value: data.totalCrops, Icon: Leaf, note: `${data.needsAttentionCrops} need attention` },
      { label: "Active problems", value: data.activeProblems, Icon: TriangleAlert, tone: "amber", note: "From your problem reports" },
      { label: "Consultations", value: data.pendingConsultations + data.activeConsultations, Icon: MessageSquareText, tone: "violet", note: `${data.pendingConsultations} pending` }
    ]
    : [
      { label: "Pending requests", value: data.pendingRequests, Icon: UsersRound, note: "Awaiting your response" },
      { label: "Active consultations", value: data.activeConsultations, Icon: MessageSquareText, tone: "violet", note: `${data.helpedFarmers} farmers helped` },
      { label: "Problems to analyze", value: data.problemsToAnalyze, Icon: TriangleAlert, tone: "amber", note: "Assigned to your account" },
      { label: "Recommendations", value: data.recommendationsCreated, Icon: Leaf, note: "Created by you" }
    ]);

  return (
    <section className="overview-panel">
      <div className="overview-top">
        <div><div className="section-kicker"><span className="tiny-leaf"><Sprout size={14} /></span> YOUR OVERVIEW</div><h2>{role === "farmer" ? "A little progress, every day." : "Your impact at a glance."}</h2></div>
        <Link to={`/${role}/${role === "farmer" ? "crops" : "requests"}`} className="text-link">View overview <ArrowUpRight size={15} /></Link>
      </div>
      <div className="overview-grid">
        {error && <div className="auth-form-error" role="alert">{error}</div>}
        {!data && !error && <div className="empty-state">Loading your account metrics...</div>}
        {data && role === "farmer" && <div className="health-score"><div className="progress-ring" style={{ "--progress": `${(data.cropHealthPercent || 0) * 3.6}deg` }}><div>{data.cropHealthPercent ?? "—"}<small>{data.cropHealthPercent === null ? "" : "%"}</small></div></div><div><b>Crop health</b><span><CircleCheck size={14} />{data.cropHealthPercent === null ? "Add crops to see a score" : `${data.needsAttentionCrops} need attention`}</span></div></div>}
        {stats?.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>
    </section>
  );
}

export default function HomePage({ role, user }) {
  const [greeting] = useState(new Date().getHours() < 12 ? "Good morning" : "Good afternoon");
  const cards = role === "farmer" ? farmerCards : expertCards;
  const firstName = user?.firstName || (role === "farmer" ? "Farmer" : "Expert");
  return (
    <div className="home-page">
      <div className="welcome-line"><div><span>{greeting}, {firstName} <span className="wave">✦</span></span><small>Here’s what’s happening in your workspace today.</small></div></div>
      <HeroBanner role={role} />
      <section className="features-section">
        <div className="section-heading"><div><div className="section-kicker">MADE FOR YOUR GROWTH</div><h2>{role === "farmer" ? "What would you like to do?" : "Your expert workspace"}</h2></div><Link to={`/${role}/knowledge`} className="section-more">Explore all <ArrowUpRight size={15} /></Link></div>
        <div className="feature-grid">{cards.map((card) => <FeatureCard key={card.title} card={card} />)}</div>
      </section>
      <Overview role={role} />
      <footer className="page-footer"><span><span className="footer-leaf"><Sprout size={14} /></span> AgriLink <i>·</i> Grow well, together.</span><span>Built for a better growing season <span className="footer-sun">✳</span></span></footer>
    </div>
  );
}
