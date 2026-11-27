import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import AuthLayout from "../../components/auth/AuthLayout";
import { api } from "../../services/api";
import { setCredentials } from "../../redux/slices/authSlice";

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  role: "farmer",
  phone: "",
  avatar: "",
  location: "",
  bio: "",
  farmName: "",
  farmSize: "",
  farmSizeUnit: "",
  farmingType: "",
  specialties: "",
  experienceYears: "",
  certifications: "",
  availability: ""
};

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "Unable to create your account. Please try again.";
}

export default function SignupPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const profile = form.role === "farmer"
      ? {
          farmName: form.farmName,
          farmSize: form.farmSize,
          farmSizeUnit: form.farmSizeUnit,
          farmingType: form.farmingType
        }
      : {
          specialties: form.specialties,
          experienceYears: form.experienceYears,
          certifications: form.certifications,
          availability: form.availability
        };
    const payload = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      password: form.password,
      role: form.role,
      phone: form.phone,
      avatar: form.avatar,
      location: form.location,
      bio: form.bio,
      [form.role === "farmer" ? "farmerProfile" : "expertProfile"]: profile
    };

    try {
      const response = await api.post("/auth/register", payload);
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
        <span className="section-kicker">JOIN AGRILINK</span>
        <h2>Create your account</h2>
        <p>Choose your workspace and add your profile details.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && <div className="auth-form-error" role="alert">{error}</div>}
        <div className="auth-form-grid">
          <label className="auth-field">First name<input name="firstName" autoComplete="given-name" value={form.firstName} onChange={updateField} required /></label>
          <label className="auth-field">Last name<input name="lastName" autoComplete="family-name" value={form.lastName} onChange={updateField} required /></label>
        </div>
        <label className="auth-field">
          Email address
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required />
        </label>
        <label className="auth-field">
          Password
          <input name="password" type="password" autoComplete="new-password" minLength={8} value={form.password} onChange={updateField} required />
          <small>Use at least 8 characters.</small>
        </label>
        <label className="auth-field">
          Workspace
          <select name="role" value={form.role} onChange={updateField}>
            <option value="farmer">Farmer</option>
            <option value="expert">Expert</option>
          </select>
        </label>
        <div className="auth-form-grid">
          <label className="auth-field">Phone<input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} /></label>
          <label className="auth-field">Location<input name="location" autoComplete="address-level2" value={form.location} onChange={updateField} /></label>
        </div>
        <label className="auth-field">Avatar URL<input name="avatar" type="url" value={form.avatar} onChange={updateField} /></label>
        <label className="auth-field">Bio<textarea name="bio" value={form.bio} onChange={updateField} rows={2} /></label>

        {form.role === "farmer" ? (
          <>
            <div className="auth-section-label">FARM PROFILE</div>
            <label className="auth-field">Farm name<input name="farmName" value={form.farmName} onChange={updateField} /></label>
            <div className="auth-form-grid">
              <label className="auth-field">Farm size<input name="farmSize" type="number" min="0" step="any" value={form.farmSize} onChange={updateField} /></label>
              <label className="auth-field">Area unit<input name="farmSizeUnit" placeholder="e.g. acres" value={form.farmSizeUnit} onChange={updateField} /></label>
            </div>
            <label className="auth-field">Farming type<input name="farmingType" value={form.farmingType} onChange={updateField} /></label>
          </>
        ) : (
          <>
            <div className="auth-section-label">EXPERT PROFILE</div>
            <label className="auth-field">Specialties<small>Separate multiple values with commas.</small><input name="specialties" value={form.specialties} onChange={updateField} /></label>
            <div className="auth-form-grid">
              <label className="auth-field">Years of experience<input name="experienceYears" type="number" min="0" step="1" value={form.experienceYears} onChange={updateField} /></label>
              <label className="auth-field">Availability<input name="availability" value={form.availability} onChange={updateField} /></label>
            </div>
            <label className="auth-field">Certifications<small>Separate multiple values with commas.</small><input name="certifications" value={form.certifications} onChange={updateField} /></label>
          </>
        )}

        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
      <div className="auth-links">Already registered? <Link to="/login">Log in</Link></div>
    </AuthLayout>
  );
}
