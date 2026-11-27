import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import ImageWithFallback from "../common/ImageWithFallback";

export default function FeatureCard({ card }) {
  const { Icon } = card;
  return (
    <Link to={card.to} className="feature-card">
      <ImageWithFallback src={card.image} alt="" className="feature-image" />
      <div className="feature-gradient" />
      <div className="feature-content">
        <span className={`feature-icon ${card.tone || "green"}`}><Icon size={20} strokeWidth={2.2} /></span>
        <div className="feature-copy"><h3>{card.title}</h3><p>{card.description}</p></div>
        <span className="feature-cta">{card.action}<ArrowUpRight size={15} /></span>
      </div>
    </Link>
  );
}
