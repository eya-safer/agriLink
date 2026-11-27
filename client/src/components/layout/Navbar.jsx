import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Search, Bell, ChevronDown, Menu, Check, Sprout, Settings, LogOut } from "lucide-react";
import { clearCredentials } from "../../redux/slices/authSlice";
import { agrilinkImages } from "../../constants/images";
import { api } from "../../services/api";

export default function Navbar({ role, user }) {
  const [menu, setMenu] = useState("");
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get("/common/notifications", { params: { limit: 100 } })
      .then(({ data }) => { if (active) setNotifications(data.data); })
      .catch(() => { if (active) setNotificationError("Notifications could not be loaded."); });
    return () => { active = false; };
  }, []);

  const signOut = () => {
    localStorage.removeItem("agrilink_token");
    dispatch(clearCredentials());
    setMenu("");
    navigate("/welcome", { replace: true });
  };
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "AgriLink user";
  const avatar = user?.avatar || agrilinkImages.expert;
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;
  const submitSearch = (event) => {
    event.preventDefault();
    if (search.trim()) navigate(`/${role}/knowledge?q=${encodeURIComponent(search.trim())}`);
  };
  const markRead = async (notification) => {
    try {
      await api.patch(`/common/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) =>
        item._id === notification._id ? { ...item, isRead: true } : item
      ));
      setNotificationError("");
    } catch {
      setNotificationError("Unable to update this notification.");
    }
  };
  const markAllRead = async () => {
    const unread = notifications.filter((item) => !item.isRead);
    try {
      await Promise.all(unread.map((item) => api.patch(`/common/notifications/${item._id}/read`)));
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setNotificationError("");
    } catch {
      setNotificationError("Unable to update all notifications.");
    }
  };

  return (
    <header className="topbar">
      <form className="searchbox" onSubmit={submitSearch}>
        <Search size={18} />
        <input aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search crops, diseases, or ask anything..." />
        <kbd>⌘ K</kbd>
      </form>
      <div className="topbar-actions">
        <div className="dropdown-wrap">
          <button className={`icon-button ${menu === "notifications" ? "selected" : ""}`} onClick={() => setMenu(menu === "notifications" ? "" : "notifications")} aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}>
            <Bell size={19} />{unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>
          {menu === "notifications" && (
            <div className="dropdown notification-menu">
              <div className="dropdown-heading">Notifications <span>{unreadCount} unread</span></div>
              {notificationError && <div className="auth-form-error" role="alert">{notificationError}</div>}
              {notifications.length ? notifications.map((notification) => <button className="notification-item" key={notification._id} onClick={() => !notification.isRead && markRead(notification)}><span className={`notification-icon ${notification.isRead ? "" : "green"}`}><Bell size={16} /></span><div><b>{notification.title}</b><small>{notification.content}</small></div></button>) : !notificationError ? <div className="empty-state">No notifications yet.</div> : null}
              {unreadCount > 0 && <button className="dropdown-footer" onClick={markAllRead}>Mark all as read <Check size={14} /></button>}
            </div>
          )}
        </div>
        <div className="dropdown-wrap">
          <button className="profile-trigger" onClick={() => setMenu(menu === "profile" ? "" : "profile")}>
            <img src={avatar} alt="" />
            <span className="profile-text"><strong>{fullName}</strong><small>{role === "farmer" ? "Farmer" : "Agricultural expert"}</small></span>
            <ChevronDown size={16} />
          </button>
          {menu === "profile" && (
            <div className="dropdown profile-menu">
              <div className="profile-menu-head"><img src={avatar} alt="" /><span><b>{fullName}</b><small>{user?.email}</small></span></div>
              <button onClick={() => { navigate(`/${role}/profile`); setMenu(""); }}><Settings size={16} /> Account settings</button>
              <button onClick={signOut}><LogOut size={16} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
