import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import AuthLayout from "../../components/auth/AuthLayout";
import { api } from "../../services/api";
import { setCredentials } from "../../redux/slices/authSlice";

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "Unable to log in. Please try again.";
}

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("/auth/login", form);
      const session = response.data.data;
      localStorage.setItem("agrilink_token", session.token);
      dispatch(setCredentials(session));
      navigate(`/${session.user.role}`, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-heading">
        <span className="section-kicker">YOUR AGRILINK ACCOUNT</span>
        <h2>Welcome back</h2>
        <p>Log in to continue to your Farmer or Expert workspace.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && <div className="auth-form-error" role="alert">{error}</div>}
        <label className="auth-field">
          Email address
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required />
        </label>
        <label className="auth-field">
          Password
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={updateField} required />
        </label>
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
      <div className="auth-links">New to AgriLink? <Link to="/signup">Create an account</Link></div>
    </AuthLayout>
  );
}
