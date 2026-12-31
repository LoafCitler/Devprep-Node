import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import { ARENA_SUBVIEWS, SKILLPATH_SUBVIEWS } from "../lib/constants";
import { getInitials } from "../lib/format";
import Avatar from "./Avatar";

export default function DashSidebar() {
  const {
    currentView,
    user,
    userProfile,
    savedCount,
    unreadNotifCount,
    pendingTfInvitesCount,
    dashSidebarOpen,
    setDashSidebarOpen,
    navigateTo,
    lockOrSignOut,
  } = useApp();

  const isSkillPathChild = SKILLPATH_SUBVIEWS.has(currentView);
  const [skillPathOpen, setSkillPathOpen] = useState(isSkillPathChild);

  const isArenaChild = ARENA_SUBVIEWS.has(currentView);
  const [arenaOpen, setArenaOpen] = useState(isArenaChild);

  useEffect(() => {
    if (isSkillPathChild) setSkillPathOpen(true);
  }, [isSkillPathChild]);

  useEffect(() => {
    if (isArenaChild) setArenaOpen(true);
  }, [isArenaChild]);

  const fullName = user?.name || userProfile?.name || "Developer";
  const initials = getInitials(fullName, "D");

  return (
    <>
      <div
        className={`dash-sidebar-overlay${dashSidebarOpen ? "" : " hidden"}`}
        id="dash-sidebar-overlay"
        onClick={() => setDashSidebarOpen(false)}
      />

      <aside className={`dash-sidebar${dashSidebarOpen ? " open" : ""}`} id="dash-sidebar" aria-label="Dashboard Navigation">
        <div className="dash-sidebar-top">
          <button
            type="button"
            className="dash-brand"
            id="dash-brand-btn"
            onClick={() => navigateTo("dashboard")}
          >
            <span className="brand-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
            </span>
            <span className="brand-name">DevPrep</span>
          </button>
          <button
            type="button"
            className="dash-sidebar-close"
            id="dash-sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setDashSidebarOpen(false)}
          >
            &times;
          </button>
        </div>

        <nav className="dash-nav-group">
          <button
            type="button"
            className={`dash-nav-item${currentView === "dashboard" ? " active" : ""}`}
            onClick={() => navigateTo("dashboard")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>Home</span>
          </button>

          <div className={`dash-nav-accordion${skillPathOpen ? " open" : ""}`} id="skillpath-nav-accordion">
            <button
              type="button"
              className={`dash-nav-item dash-nav-parent${isSkillPathChild ? " parent-active" : ""}`}
              id="skillpath-menu-toggle"
              aria-expanded={skillPathOpen}
              aria-controls="skillpath-submenu"
              onClick={() => setSkillPathOpen((v) => !v)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
              </svg>
              <span>SkillPath AI</span>
              <span className="dash-ai-tag">AI</span>
              <svg className="dash-nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className="dash-submenu" id="skillpath-submenu">
              <div className="dash-submenu-inner">
                <button
                  type="button"
                  className={`dash-nav-item dash-subnav-item${currentView === "skillpath" ? " active" : ""}`}
                  onClick={() => navigateTo("skillpath")}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="6" cy="6" r="3" />
                    <circle cx="18" cy="18" r="3" />
                    <path d="M6 9v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3" />
                  </svg>
                  <span>Roadmap Builder</span>
                </button>
                <button
                  type="button"
                  className={`dash-nav-item dash-subnav-item${currentView === "arena-ai-interview" ? " active" : ""}`}
                  onClick={() => navigateTo("arena-ai-interview")}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v4" />
                    <line x1="8" y1="16" x2="8.01" y2="16" />
                    <line x1="16" y1="16" x2="16.01" y2="16" />
                  </svg>
                  <span>AI Mock Interview</span>
                </button>
              </div>
            </div>
          </div>

          <div className={`dash-nav-accordion${arenaOpen ? " open" : ""}`} id="arena-nav-accordion">
            <button
              type="button"
              className={`dash-nav-item dash-nav-parent${isArenaChild ? " parent-active" : ""}`}
              id="arena-menu-toggle"
              aria-expanded={arenaOpen}
              aria-controls="arena-submenu"
              onClick={() => setArenaOpen((v) => !v)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
              <span>Coding Arena</span>
              <svg className="dash-nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className="dash-submenu" id="arena-submenu">
              <div className="dash-submenu-inner">
                <button
                  type="button"
                  className={`dash-nav-item dash-subnav-item${currentView === "arena" ? " active" : ""}`}
                  onClick={() => navigateTo("arena")}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                  <span>Practice Problems</span>
                </button>
                <button
                  type="button"
                  className={`dash-nav-item dash-subnav-item${currentView === "arena-contests" ? " active" : ""}`}
                  onClick={() => navigateTo("arena-contests")}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M10 14.66V17c0 .55-.47.98-.97.21C7.85 18.75 7 20.24 7 22" />
                    <path d="M14 14.66V17c0 .55.47.98.97.21C16.15 18.75 17 20.24 17 22" />
                    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                  </svg>
                  <span>Contests</span>
                </button>
                <button
                  type="button"
                  className={`dash-nav-item dash-subnav-item${currentView === "arena-playground" ? " active" : ""}`}
                  onClick={() => navigateTo("arena-playground")}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="4 17 10 11 4 5" />
                    <line x1="12" y1="19" x2="20" y2="19" />
                  </svg>
                  <span>Coding Playground</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`dash-nav-item${currentView === "opportunities" ? " active" : ""}`}
            onClick={() => navigateTo("opportunities")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
            <span>Opportunities</span>
          </button>

          <button
            type="button"
            className={`dash-nav-item${currentView === "teamforge" ? " active" : ""}`}
            onClick={() => navigateTo("teamforge")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>TeamForge</span>
            {pendingTfInvitesCount > 0 && <span className="dash-notif-badge">{pendingTfInvitesCount}</span>}
          </button>
        </nav>

        <div className="dash-nav-divider" />

        <nav className="dash-nav-group secondary">
          <button
            type="button"
            className={`dash-nav-item${currentView === "progress" ? " active" : ""}`}
            onClick={() => navigateTo("progress")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>My Progress</span>
          </button>

          <button
            type="button"
            className={`dash-nav-item${currentView === "saved" ? " active" : ""}`}
            onClick={() => navigateTo("saved")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            <span>Saved</span>
            {savedCount > 0 && (
              <span className="dash-nav-chip" id="dash-saved-count">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`dash-nav-item${currentView === "notifications" ? " active" : ""}`}
            id="dash-notif-btn"
            onClick={() => navigateTo("notifications")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>Notifications</span>
            {unreadNotifCount > 0 && (
              <span className="dash-notif-badge" id="dash-notif-count">
                {unreadNotifCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`dash-nav-item${currentView === "settings" ? " active" : ""}`}
            id="dash-settings-btn"
            onClick={() => navigateTo("settings")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
            </svg>
            <span>Settings</span>
          </button>
        </nav>

        <div className="dash-promo-card">
          <div className="dash-promo-ico" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="7" />
              <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
            </svg>
          </div>
          <strong>Build Your Future &mdash;</strong>
          <p>Level up with skills, hackathons &amp; team projects</p>
          <button type="button" className="dash-promo-btn" onClick={() => navigateTo("skillpath")}>
            Learn Now &rarr;
          </button>
        </div>

        <div className="dash-user-footer">
          <button
            type="button"
            className="dash-user-trigger"
            title="Open My Profile"
            onClick={() => navigateTo("profile")}
          >
            <Avatar className="dash-avatar" initials={initials} avatarUrl={userProfile?.avatarUrl} />
            <div className="dash-user-meta">
              <strong id="dash-sidebar-name">{fullName}</strong>
              <span id="dash-sidebar-sub">{userProfile?.sub || "Personalize profile"}</span>
            </div>
          </button>
          <button
            type="button"
            className="dash-logout-ico"
            id="dash-sidebar-logout"
            title="Log out"
            aria-label="Log out"
            onClick={lockOrSignOut}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>
    </>
  );
}
