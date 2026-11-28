import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import AppShell from "./layouts/AppShell";
import HomePage from "./pages/shared/HomePage";
import FeaturePage from "./pages/shared/FeaturePage";
import WelcomePage from "./pages/auth/WelcomePage";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignupPage";
import CropsPage from "./pages/farmer/CropsPage";
import ProblemsPage from "./pages/farmer/ProblemsPage";
import ExpertsPage from "./pages/farmer/ExpertsPage";
import ConsultationsPage from "./pages/farmer/ConsultationsPage";
import FarmerRecommendationsPage from "./pages/farmer/RecommendationsPage";
import ExpertConsultationsPage from "./pages/expert/ConsultationsPage";
import ExpertRecommendationsPage from "./pages/expert/RecommendationsPage";
import ProfilePage from "./pages/shared/ProfilePage";
import AIChatWidget from "./components/ai/AIChatWidget";
import { api } from "./services/api";
import { clearCredentials, setCurrentUser } from "./redux/slices/authSlice";

function RoleHome({ role }) {
  const user = useSelector((state) => state.auth.user);
  return <HomePage role={role} user={user} />;
}

function AuthLoading() {
  return <div className="auth-loading">Checking your AgriLink session...</div>;
}

function EntryRedirect() {
  const { token, status, user } = useSelector((state) => state.auth);
  if (status === "checking") return <AuthLoading />;
  return <Navigate to={token ? `/${user?.role || "farmer"}` : "/welcome"} replace />;
}

function PublicRoute({ children }) {
  const { token, status, user } = useSelector((state) => state.auth);
  if (status === "checking") return <AuthLoading />;
  if (token) return <Navigate to={`/${user?.role || "farmer"}`} replace />;
  return children;
}

function RequireAuth() {
  const { token, status } = useSelector((state) => state.auth);
  if (status === "checking") return <AuthLoading />;
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireRole({ role }) {
  const user = useSelector((state) => state.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return <Outlet />;
}

function WorkspaceLayout({ role }) {
  const user = useSelector((state) => state.auth.user);
  return <AppShell role={role} user={user} />;
}

export default function App() {
  const { token, status } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!token || status !== "checking") return undefined;
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active) dispatch(setCurrentUser(data.data.user));
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem("agrilink_token");
        dispatch(clearCredentials());
      });
    return () => {
      active = false;
    };
  }, [dispatch, status, token]);

  return (
    <>
      <Routes>
        <Route path="/" element={<EntryRedirect />} />
        <Route path="/welcome" element={<PublicRoute><WelcomePage /></PublicRoute>} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
        <Route element={<RequireAuth />}>
          <Route element={<RequireRole role="farmer" />}>
            <Route element={<WorkspaceLayout role="farmer" />}>
              <Route path="/farmer" element={<RoleHome role="farmer" />} />
              <Route path="/farmer/crops" element={<CropsPage />} />
              <Route path="/farmer/crops/:cropId" element={<CropsPage />} />
              <Route path="/farmer/problems" element={<ProblemsPage />} />
              <Route path="/farmer/experts" element={<ExpertsPage />} />
              <Route path="/farmer/consultations" element={<ConsultationsPage />} />
              <Route path="/farmer/recommendations" element={<FarmerRecommendationsPage />} />
              <Route path="/farmer/profile" element={<ProfilePage role="farmer" />} />
              <Route path="/farmer/settings" element={<Navigate to="/farmer/profile" replace />} />
              <Route path="/farmer/*" element={<FeaturePage role="farmer" />} />
            </Route>
          </Route>
          <Route element={<RequireRole role="expert" />}>
            <Route element={<WorkspaceLayout role="expert" />}>
              <Route path="/expert" element={<RoleHome role="expert" />} />
              <Route path="/expert/consultations" element={<ExpertConsultationsPage />} />
              <Route path="/expert/recommendations" element={<ExpertRecommendationsPage />} />
              <Route path="/expert/problems" element={<Navigate to="/expert" replace />} />
              <Route path="/expert/problems/*" element={<Navigate to="/expert" replace />} />
              <Route path="/expert/profile" element={<ProfilePage role="expert" />} />
              <Route path="/expert/settings" element={<Navigate to="/expert/profile" replace />} />
              <Route path="/expert/*" element={<FeaturePage role="expert" />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<EntryRedirect />} />
      </Routes>
      {status === "authenticated" && token && <AIChatWidget />}
    </>
  );
}
