import { useState } from "react";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { STORAGE_KEYS } from "../lib/constants";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "hackathon", label: "Hackathons & Jobs" },
  { key: "team", label: "TeamForge & Arena" },
];

export default function NotificationsView() {
  const { notifications, setNotifications, hasAuthSession, navigateTo, showToast } = useApp();
  const [filter, setFilter] = useState("all");

  const persistLocal = (next) => {
    setNotifications(next);
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFS, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filtered = notifications.filter((n) => {
    const isUnread = Boolean(n.unread);
    if (filter === "unread") return isUnread;
    if (filter === "hackathon") return n.type === "hackathon" || n.type === "job";
    if (filter === "team") return n.type === "team" || n.type === "contest" || n.type === "interview";
    return true;
  });

  const markRead = async (n, go = false) => {
    persistLocal(notifications.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
    if (hasAuthSession) {
      await apiRequest(`/api/notifications/${encodeURIComponent(n.id)}/read`, { method: "PATCH" });
    }
    if (go) navigateTo(n.nav || "dashboard");
  };

  const deleteOne = async (id) => {
    persistLocal(notifications.filter((n) => n.id !== id));
    if (hasAuthSession) {
      await apiRequest(`/api/notifications/${encodeURIComponent(id)}`, { method: "DELETE" });
    }
  };

  const markAllRead = async () => {
    persistLocal(notifications.map((n) => ({ ...n, unread: false })));
    if (hasAuthSession) {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
    }
    showToast("All notifications marked as read ✓");
  };

  const clearAll = async () => {
    persistLocal([]);
    if (hasAuthSession) {
      await apiRequest("/api/notifications", { method: "DELETE" });
    }
    showToast("All notifications cleared.");
  };

  return (
    <div className="dash-panel active-dash-panel" id="view-notifications">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">Notifications &bull; Activity &amp; Deadlines</span>
            <h1>Alerts, Deadlines &amp; Squad Updates</h1>
            <p>Stay on top of hackathon deadlines, coding challenge streaks, and TeamForge squad join requests.</p>
          </div>
        </div>

        <div className="opp-toolbar">
          <div className="opp-cat-pills" id="notif-filter-pills">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`opp-cat-pill${filter === f.key ? " active" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn-opp-sec" style={{ flex: "0 0 auto" }} onClick={markAllRead}>
              Mark All Read &#10003;
            </button>
            <button type="button" className="btn-opp-sec" style={{ flex: "0 0 auto" }} onClick={clearAll}>
              Clear All
            </button>
          </div>
        </div>

        <div className="notif-list-wrap" id="notif-list-wrap">
          {filtered.length === 0 ? (
            <div className="dash-widget" style={{ textAlign: "center", padding: 28 }}>
              You&apos;re all caught up! No notifications in this filter.
            </div>
          ) : (
            filtered.map((n) => (
              <div key={n.id} className={`notif-card${n.unread ? " unread" : ""}`}>
                <div className="notif-main">
                  <h4>{n.title}</h4>
                  <p>{n.desc}</p>
                  <span className="notif-time">
                    {n.time || "Recently"} {n.unread ? "• Unread" : "• Read"}
                  </span>
                </div>
                <div className="notif-actions">
                  {n.unread && (
                    <button
                      type="button"
                      className="btn-opp-sec"
                      style={{ padding: "7px 12px" }}
                      onClick={() => markRead(n, false)}
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-opp-pri"
                    style={{ padding: "7px 12px" }}
                    onClick={() => markRead(n, true)}
                  >
                    Open &rarr;
                  </button>
                  <button
                    type="button"
                    className="btn-opp-sec"
                    style={{ padding: "7px 10px" }}
                    title="Delete"
                    onClick={() => deleteOne(n.id)}
                  >
                    &times;
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
