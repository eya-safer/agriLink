import { Link } from "react-router-dom";
import { Sprout } from "lucide-react";
import { agrilinkImages } from "../../constants/images";
import "./auth.css";

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <aside
        className="auth-visual"
        style={{ backgroundImage: `linear-gradient(180deg, rgba(20, 54, 35, .18), rgba(20, 54, 35, .86)), url("${agrilinkImages.hero}")` }}
      >
        <Link className="auth-brand" to="/welcome">
          <Sprout size={24} />
          <span>Agri<span>Link</span></span>
        </Link>
        <div className="auth-visual-copy">
          <span className="auth-eyebrow">GROW WELL, TOGETHER</span>
          <h1>Better growing starts with the right support.</h1>
          <p>Connect farmers and agricultural experts in one shared workspace.</p>
        </div>
        <span className="auth-visual-foot">AgriLink · Agriculture for everyone</span>
      </aside>
      <main className="auth-main">
        <div className="auth-content">{children}</div>
      </main>
    </div>
  );
}
