import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { api } from "../../services/api";
import { setCurrentUser } from "../../redux/slices/authSlice";
import ImageWithFallback from "../../components/common/ImageWithFallback";
import { agrilinkImages } from "../../constants/images";

function formFromUser(user) {
  return {
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email || "",
    phone: user.phone || "",
    avatar: user.avatar || "",
    location: user.location || "",
    bio: user.bio || "",
    farmName: user.farmerProfile?.farmName || "",
    farmSize: user.farmerProfile?.farmSize ?? "",
    farmSizeUnit: user.farmerProfile?.farmSizeUnit || "",
    farmingType: user.farmerProfile?.farmingType || "",
    specialties: (user.expertProfile?.specialties || []).join(", "),
    certifications: (user.expertProfile?.certifications || []).join(", "),
    experienceYears: user.expertProfile?.experienceYears ?? "",
    availability: user.expertProfile?.availability || ""
  };
}

export default function ProfilePage({ role }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/common/profile")
      .then(({ data }) => { if (active) setForm(formFromUser(data.data.user)); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error?.message || "Unable to load your profile.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const roleProfile = role === "farmer"
      ? {
          farmName: form.farmName,
          farmSize: form.farmSize,
          farmSizeUnit: form.farmSizeUnit,
          farmingType: form.farmingType
        }
      : {
          specialties: form.specialties,
          certifications: form.certifications,
          experienceYears: form.experienceYears,
          availability: form.availability
        };
    try {
      const { data } = await api.put("/common/profile", {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        avatar: form.avatar,
        location: form.location,
        bio: form.bio,
        [role === "farmer" ? "farmerProfile" : "expertProfile"]: roleProfile
      });
      dispatch(setCurrentUser(data.data.user));
      setForm(formFromUser(data.data.user));
      setNotice("Your profile has been updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="feature-page"><div className="empty-state">Loading your profile...</div></div>;
  if (!form) return <div className="feature-page"><div className="auth-form-error" role="alert">{error}</div></div>;

  return (
    <div className="feature-page">
      <div className="page-title-row"><div><div className="section-kicker">{role.toUpperCase()} WORKSPACE</div><h1>My Profile</h1><p>These details are saved to your AgriLink account.</p></div></div>
      {error && <div className="auth-form-error" role="alert">{error}</div>}
      {notice && <div className="toast" role="status">{notice}</div>}
      <form className="settings-card content-card" onSubmit={submit}>
        <div className="settings-profile"><ImageWithFallback src={form.avatar || agrilinkImages.expert} alt="" /><div><h3>{form.firstName} {form.lastName}</h3><p>{form.email}</p></div></div>
        <div className="form-grid">
          <label>First name<input name="firstName" value={form.firstName} onChange={updateField} required /></label>
          <label>Last name<input name="lastName" value={form.lastName} onChange={updateField} required /></label>
        </div>
        <label>Email address<input name="email" type="email" value={form.email} onChange={updateField} required /></label>
        <div className="form-grid">
          <label>Phone<input name="phone" type="tel" value={form.phone} onChange={updateField} /></label>
          <label>Location<input name="location" value={form.location} onChange={updateField} /></label>
        </div>
        <label>Avatar URL<input name="avatar" type="url" value={form.avatar} onChange={updateField} /></label>
        <label>Bio<textarea name="bio" rows="3" value={form.bio} onChange={updateField} /></label>
        {role === "farmer" ? (
          <>
            <div className="section-kicker">FARM PROFILE</div>
            <label>Farm name<input name="farmName" value={form.farmName} onChange={updateField} /></label>
            <div className="form-grid">
              <label>Farm size<input name="farmSize" type="number" min="0" step="any" value={form.farmSize} onChange={updateField} /></label>
              <label>Area unit<input name="farmSizeUnit" value={form.farmSizeUnit} onChange={updateField} /></label>
            </div>
            <label>Farming type<input name="farmingType" value={form.farmingType} onChange={updateField} /></label>
          </>
        ) : (
          <>
            <div className="section-kicker">EXPERT PROFILE</div>
            <label>Specialties<input name="specialties" value={form.specialties} onChange={updateField} /><small>Separate values with commas.</small></label>
            <label>Certifications<input name="certifications" value={form.certifications} onChange={updateField} /><small>Separate values with commas.</small></label>
            <div className="form-grid">
              <label>Years of experience<input name="experienceYears" type="number" min="0" step="1" value={form.experienceYears} onChange={updateField} /></label>
              <label>Availability<input name="availability" value={form.availability} onChange={updateField} /></label>
            </div>
          </>
        )}
        <button className="button button-primary small" type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
      </form>
    </div>
  );
}
