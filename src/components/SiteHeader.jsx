import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";

const NAV_LINKS = [
  { id: "landing-skillpath", label: "SkillPath AI" },
  { id: "landing-arena", label: "Coding Arena" },
  { id: "landing-opportunities", label: "Opportunities" },
  { id: "landing-teamforge", label: "TeamForge" },
];

export default function SiteHeader() {
  const {
    currentView,
    hasAccess,
    user,
    darkMode,
    applyDarkMode,
    showToast,
    scrollToLandingSection,
    navigateTo,
    openLoginPage,
    lockOrSignOut,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    isPwaStandalone,
    triggerPwaInstall,
  } = useApp();

  const [activeLandingId, setActiveLandingId] = useState(null);

  useEffect(() => {
    if (currentView !== "home") {
      setActiveLandingId(null);
      return;
    }
    const onScroll = () => {
      const sections = NAV_LINKS.map((n) => document.getElementById(n.id)).filter(Boolean);
      const offset = 140;
      let current = null;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= offset && rect.bottom > offset) {
          current = sec.id;
          break;
        }
      }
      if (!current && window.scrollY < 260) setActiveLandingId(null);
      else if (current) setActiveLandingId(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [currentView]);

  const statusLabel = user ? `Signed in: ${user.name}` : "Free Access Unlocked";

  const handleThemeToggle = () => {
    const next = !darkMode;
    applyDarkMode(next, true);
    showToast(next ? "Dark mode enabled" : "Light mode enabled");
  };

  const handleScrollClick = (id) => {
    setActiveLandingId(id);
    scrollToLandingSection(id);
  };

  return (
    <header className="site-header" id="site-header">
      <div className="container header-inner">
        <a
          href="#home"
          className="brand"
          id="brand-home"
          aria-label="DevPrep Home"
          onClick={(e) => {
            e.preventDefault();
            setActiveLandingId(null);
            navigateTo("home");
          }}
        >
          <span className="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
          </span>
          <span className="brand-name">DevPrep</span>
        </a>

        <nav className="desktop-nav" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link${activeLandingId === item.id ? " active" : ""}`}
              onClick={() => handleScrollClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions" id="header-actions">
          {hasAccess && (
            <span className="free-status-pill" id="free-status-pill">
              <span className="status-dot" />
              <span id="status-pill-text">{statusLabel}</span>
            </span>
          )}
          {!isPwaStandalone && (
            <button
              type="button"
              className="btn-pwa-install"
              id="pwa-install-btn"
              aria-label="Install DevPrep App"
              title="Install DevPrep App"
              onClick={triggerPwaInstall}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            className="dash-icon-pill nav-theme-btn"
            id="nav-theme-toggle"
            aria-label="Toggle dark mode"
            aria-pressed={darkMode}
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            onClick={handleThemeToggle}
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
          {!hasAccess ? (
            <>
              <button
                type="button"
                className="btn-login-link"
                id="nav-login-btn"
                onClick={() => openLoginPage({ defaultMode: "login" })}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn-primary-nav"
                id="nav-get-started-btn"
                onClick={() => openLoginPage({ defaultMode: "signup" })}
              >
                Get Started Free <span aria-hidden="true">&rarr;</span>
              </button>
            </>
          ) : (
            <button type="button" className="btn-outline-sm" id="nav-logout-btn" onClick={lockOrSignOut}>
              Reset / Lock
            </button>
          )}
        </div>

        <div className="mobile-header-actions">
          {!isPwaStandalone && (
            <button
              type="button"
              className="btn-pwa-install mobile-header-pwa-btn"
              id="mobile-header-pwa-btn"
              aria-label="Install DevPrep App"
              title="Install DevPrep App"
              onClick={triggerPwaInstall}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Install</span>
            </button>
          )}
          <button
            type="button"
            className="mobile-menu-toggle"
            id="mobile-menu-toggle"
            aria-label={mobileDrawerOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileDrawerOpen}
            onClick={() => setMobileDrawerOpen((v) => !v)}
          >
            {mobileDrawerOpen ? (
              <svg className="icon-close" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg className="icon-menu" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className={`mobile-drawer${mobileDrawerOpen ? "" : " hidden"}`} id="mobile-drawer">
        <div className="container mobile-drawer-inner">
          {hasAccess && (
            <div className="mobile-free-banner" id="mobile-free-banner">
              <span className="status-dot" />
              <span id="mobile-status-text">{statusLabel}</span>
            </div>
          )}
          <nav className="mobile-nav-list" aria-label="Mobile Navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-link${activeLandingId === item.id ? " active" : ""}`}
                onClick={() => handleScrollClick(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mobile-drawer-actions">
            {!isPwaStandalone && (
              <button
                type="button"
                className="btn-mobile-login mobile-pwa-install"
                id="mobile-pwa-install-btn"
                onClick={triggerPwaInstall}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Install App</span>
              </button>
            )}
            <button
              type="button"
              className="btn-mobile-login mobile-theme-btn"
              id="mobile-theme-toggle"
              aria-label="Toggle dark mode"
              aria-pressed={darkMode}
              onClick={handleThemeToggle}
            >
              {darkMode ? (
                <svg className="theme-ico-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                </svg>
              ) : (
                <svg className="theme-ico-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
              <span id="mobile-theme-label">{darkMode ? "Light Mode" : "Dark Mode"}</span>
            </button>
            {!hasAccess ? (
              <>
                <button
                  type="button"
                  className="btn-mobile-login"
                  id="mobile-login-btn"
                  onClick={() => openLoginPage({ defaultMode: "login" })}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="btn-primary-nav btn-mobile-cta"
                  id="mobile-get-started-btn"
                  onClick={() => openLoginPage({ defaultMode: "signup" })}
                >
                  Get Started Free <span aria-hidden="true">&rarr;</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-outline-sm btn-mobile-logout"
                id="mobile-logout-btn"
                onClick={lockOrSignOut}
              >
                Lock / Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
