import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";

export default function AppShell({ role, user }) {
  return (
    <div className="app-shell">
      <Sidebar role={role} />
      <div className="main-column">
        <Navbar role={role} user={user} />
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  );
}
