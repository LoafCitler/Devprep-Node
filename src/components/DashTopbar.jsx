import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { getInitials } from "../lib/format";
import Avatar from "./Avatar";
import SearchInput from "./SearchInput";

export default function DashTopbar() {
  const {
    user,
    userProfile,
    darkMode,
    applyDarkMode,
    showToast,
    unreadNotifCount,
    setDashSidebarOpen,
    navigateTo,
    lockOrSignOut,
    isPwaStandalone,
    triggerPwaInstall,
    activeHackathons,
    activeJobs,
    arenaProblems,
    tfListings,
    openOppModal,
    openProblemInArena,
  } = useApp();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const fullName = user?.name || userProfile?.name || "Developer";
  const initials = getInitials(fullName, "D");

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items = [];
    activeHackathons.forEach((h) => {
      const hay = `${h.title} ${h.organizer} ${h.category} ${(h.tags || []).join(" ")}`.toLowerCase();
      if (hay.includes(q)) {
        items.push({
          key: `hack-${h.id}`,
          type: "Hackathon",
          title: h.title,
          sub: `${h.organizer || ""} • ${h.prize || h.status || ""}`,
          action: () => openOppModal(h, true),
        });
      }
    });
    activeJobs.forEach((j) => {
      const hay = `${j.title} ${j.company || j.organizer || ""} ${j.location || ""} ${(j.tags || []).join(" ")}`.toLowerCase();
      if (hay.includes(q)) {
        items.push({
          key: `job-${j.id}`,
          type: "Job",
          title: j.title,
          sub: `${j.company || j.organizer || ""} • ${j.location || j.mode || ""}`,
          action: () => openOppModal(j, false),
        });
      }
    });
    arenaProblems.forEach((p) => {
      const hay = `${p.id} ${p.title} ${(p.topics || []).join(" ")} ${p.difficulty}`.toLowerCase();
      if (hay.includes(q)) {
        items.push({
          key: `prob-${p.id}`,
          type: "Problem",
          title: p.title,
          sub: `${p.difficulty} • ${(p.topics || []).slice(0, 2).join(", ")}`,
          action: () => openProblemInArena(p.id),
        });
      }
    });
    tfListings.forEach((t) => {
      const hay = `${t.project || ""} ${t.hackathon || ""} ${(Array.isArray(t.openRoles) ? t.openRoles : t.neededRoles || []).join(" ")} ${t.description || ""}`.toLowerCase();
      if (hay.includes(q)) {
        const isMineOrJoined = Boolean(t.isMine || t.isMember || t.isJoined);
        items.push({
          key: `tf-${t.id}`,
          type: "TeamForge",
          title: t.project || t.hackathon || "Team Listing",
          sub: `${t.hackathon || "Open Squad"} • Lead: ${t.lead || ""}`,
          action: () => navigateTo(isMineOrJoined ? "teamforge:teams" : "teamforge"),
        });
      }
    });
    if (/interview|mock|resume|hr\b/i.test(q)) {
      items.push({
        key: "nav-ai-interview",
        type: "SkillPath AI",
        title: "AI Mock Interview",
        sub: "Voice, text, DSA & resume-based mock interviews",
        action: () => navigateTo("arena-ai-interview"),
      });
    }
    return items.slice(0, 10);
  }, [query, activeHackathons, activeJobs, arenaProblems, tfListings, openOppModal, openProblemInArena, navigateTo]);

  const handleEnter = () => {
    const q = query.trim();
    if (!q) return;
    if (results.length > 0) {
      results[0].action();
      setOpen(false);
    } else if (/interview|mock|resume/i.test(q)) {
      navigateTo("arena-ai-interview");
      setOpen(false);
    } else if (/dsa|problem|leetcode|array|dp|graph|tree/i.test(q)) {
      navigateTo("arena");
      setOpen(false);
    } else if (/team|squad|mate|member/i.test(q)) {
      navigateTo("teamforge");
      setOpen(false);
    } else if (/roadmap|learn|skill|path/i.test(q)) {
      navigateTo("skillpath");
      setOpen(false);
    } else {
      navigateTo("opportunities");
      setOpen(false);
    }
  };

  return (
    <header className="dash-topbar">
      <div className="dash-topbar-left">
        <button
          type="button"
          className="dash-mobile-menu-btn"
          id="dash-mobile-menu-btn"
          aria-label="Open sidebar"
          onClick={() => setDashSidebarOpen(true)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="dash-search-box" id="dash-search-box" role="search" ref={boxRef}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <SearchInput
            id="dash-search-input"
            name="devprep-global-search"
            placeholder="Search for hackathons, internships, coding challenges, or teams..."
            value={query}
            onFocus={() => {
              if (query.trim()) setOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(Boolean(e.target.value.trim()));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleEnter();
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
          />
          <kbd id="dash-search-enter" title="Press Enter to search" onClick={handleEnter}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 10 4 15 9 20" />
              <path d="M20 4v7a4 4 0 0 1-4 4H4" />
            </svg>
          </kbd>

          {open && query.trim() && (
            <div className="dash-search-results" id="dash-search-results" role="listbox">
              {results.length === 0 ? (
                <div className="dash-search-empty">
                  No matching problems, hackathons, jobs, or teams for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    className="dash-search-item"
                    onClick={() => {
                      r.action();
                      setOpen(false);
                    }}
                  >
                    <div>
                      <strong>{r.title}</strong>
                      <span>{r.sub}</span>
                    </div>
                    <span className="dash-search-cat">{r.type}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="dash-topbar-right">
        <button
          type="button"
          className="dash-icon-pill"
          id="dash-top-bell"
          aria-label="Notifications"
          onClick={() => navigateTo("notifications")}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {unreadNotifCount > 0 && <span className="dash-red-dot" id="dash-top-dot" />}
        </button>

        <button
          type="button"
          className="dash-icon-pill"
          id="dash-theme-toggle"
          aria-label="Toggle dark mode"
          aria-pressed={darkMode}
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          onClick={() => {
            const next = !darkMode;
            applyDarkMode(next, true);
            showToast(next ? "Dark mode enabled" : "Light mode enabled");
          }}
        >
          {darkMode ? (
            <svg className="theme-ico-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
            </svg>
          ) : (
            <svg className="theme-ico-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className="dash-icon-pill"
          aria-label="AI Assistant"
          onClick={() => navigateTo("skillpath")}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
          </svg>
        </button>

        <button
          type="button"
          className="dash-top-profile"
          id="dash-top-profile-btn"
          title="View & Edit Profile"
          onClick={() => navigateTo("profile")}
        >
          <Avatar className="dash-avatar sm" initials={initials} avatarUrl={userProfile?.avatarUrl} />
          <span id="dash-top-name">{fullName}</span>
        </button>

        <button type="button" className="dash-signout-btn" id="dash-top-logout" onClick={lockOrSignOut}>
          Log out
        </button>

        {!isPwaStandalone && (
          <button
            type="button"
            className="btn-pwa-install"
            id="dash-pwa-install-btn"
            aria-label="Install DevPrep App"
            title="Install DevPrep App"
            onClick={triggerPwaInstall}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Install App</span>
          </button>
        )}
      </div>
    </header>
  );
}
