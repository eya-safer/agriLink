import { Link } from "react-router-dom";
import AuthLayout from "../../components/auth/AuthLayout";

export default function WelcomePage() {
  return (
    <AuthLayout>
      <div className="auth-heading">
        <span className="section-kicker">WELCOME TO AGRILINK</span>
        <h2>Grow smarter, together.</h2>
        <p>Choose your path to connect with practical agricultural support.</p>
      </div>
      <div className="auth-role-cards">
        <article className="auth-role-card">
          <strong>Farmer</strong>
          <p>Keep track of crops, report field problems and connect with experts.</p>
        </article>
        <article className="auth-role-card">
          <strong>Expert</strong>
          <p>Review consultation requests and share practical recommendations.</p>
        </article>
      </div>
      <div className="auth-welcome-actions">
        <Link className="button button-primary" to="/signup">Create an account</Link>
        <Link className="button button-outline" to="/login">Log in</Link>
      </div>
    </AuthLayout>
  );
}
