import { useApp } from "../context/AppContext";
import { isTfDeadlineExpired } from "../lib/format";

export default function DashboardView() {
  const {
    activeHackathons,
    arenaProblems,
    arenaStars,
    tfListings,
    tfInvites,
    tfAppliedMap,
    openOppModal,
    setTfPrefillHackathon,
    openProblemInArena,
    toggleArenaStar,
    navigateTo,
  } = useApp();

  const hacks = activeHackathons.slice(0, 4);
  const logoStyles = ["dark", "dark", "light", "ms"];

  const featuredIds = [1, 2, 4, 5];
  const featuredProbs = featuredIds
    .map((id) => arenaProblems.find((p) => Number(p.id) === id))
    .filter(Boolean);

  const acceptedInviteIds = new Set(
    (tfInvites?.received || []).filter((x) => x.status === "accepted").map((x) => x.listingId)
  );
  const openTeams = tfListings
    .filter((t) => {
      const full = Boolean(t.isFull || Number(t.currentMembers || 0) >= Math.max(1, Number(t.maxMembers || 1)));
      const expired = Boolean(t.isExpired || isTfDeadlineExpired(t.deadline));
      const joined = Boolean(t.isMember || t.isJoined || acceptedInviteIds.has(t.id));
      return !t.isMine && !joined && !expired && !full;
    })
    .slice(0, 3);

  return (
    <div className="dash-panel active-dash-panel" id="view-dashboard">
      <div className="dash-content-grid">
        <div className="dash-center-col">
          {/* Welcome Hero Banner */}
          <div className="dash-hero-banner">
            <div className="dash-hero-illus" aria-hidden="true">
              <svg width="118" height="86" viewBox="0 0 130 94" fill="none">
                <rect className="hi-card" x="6" y="10" width="32" height="22" rx="5" fill="#ffffff" stroke="#cbd5e1" />
                <text className="hi-ink-fill" x="13" y="25" fill="#000000" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="700">
                  &lt;/&gt;
                </text>
                <rect className="hi-card" x="92" y="8" width="28" height="20" rx="5" fill="#ffffff" stroke="#cbd5e1" />
                <path className="hi-ink-stroke" d="M98 18h16M98 22h10" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
                <circle className="hi-head" cx="65" cy="34" r="13" fill="#18181b" />
                <path className="hi-body" d="M44 72c0-11 9.5-18 21-18s21 7 21 18" fill="#27272a" />
                <rect className="hi-laptop" x="38" y="64" width="54" height="22" rx="4" fill="#e2e8f0" stroke="#94a3b8" />
                <rect className="hi-screen" x="42" y="68" width="46" height="14" rx="2" fill="#ffffff" />
              </svg>
            </div>

            <div className="dash-hero-text">
              <h1>
                Code. Compete. Build. <span className="black-accent">Together.</span>
              </h1>
              <strong>Your Dev Journey. Accelerated.</strong>
              <p>Everything you need to level up as a developer, in one place.</p>
            </div>

            <div className="dash-hero-note" aria-hidden="true">
              <span>
                Small steps today,
                <br />
                big dreams tomorrow!
              </span>
              <svg width="26" height="18" viewBox="0 0 30 20" fill="none" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M26 2C18 10 10 13 3 13" />
                <polyline points="8 9 3 13 8 17" />
              </svg>
            </div>
          </div>

          {/* 4 Quick Action Cards */}
          <div className="dash-quick-grid">
            <div className="dq-card dq-neutral">
              <div className="dq-top">
                <span className="dq-title">
                  <span className="dq-ico neutral">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
                    </svg>
                  </span>
                  SkillPath AI
                </span>
                <span className="dq-badge neutral">AI</span>
              </div>
              <p>Personalized learning roadmap &amp; AI mentor.</p>
              <button type="button" className="dq-btn black" onClick={() => navigateTo("skillpath")}>
                Start Learning &rarr;
              </button>
            </div>

            <div className="dq-card dq-mint">
              <div className="dq-top">
                <span className="dq-title">
                  <span className="dq-ico mint">&lt;/&gt;</span>
                  Coding Arena
                </span>
                <span className="dq-badge mint">Practice</span>
              </div>
              <p>Practice coding &amp; solve algorithmic problems.</p>
              <button type="button" className="dq-btn black" onClick={() => navigateTo("arena")}>
                Start Coding &rarr;
              </button>
            </div>

            <div className="dq-card dq-amber">
              <div className="dq-top">
                <span className="dq-title">
                  <span className="dq-ico amber">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                    </svg>
                  </span>
                  Opportunities
                </span>
                <span className="dq-badge amber">Discover</span>
              </div>
              <p>Hackathons, internships &amp; competitions.</p>
              <button type="button" className="dq-btn amber" onClick={() => navigateTo("opportunities")}>
                Explore Now &rarr;
              </button>
            </div>

            <div className="dq-card dq-rose">
              <div className="dq-top">
                <span className="dq-title">
                  <span className="dq-ico rose">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                    </svg>
                  </span>
                  TeamForge
                </span>
                <span className="dq-badge rose">Collaborate</span>
              </div>
              <p>Find teammates &amp; build projects.</p>
              <button type="button" className="dq-btn rose" onClick={() => navigateTo("teamforge")}>
                Find Teammates &rarr;
              </button>
            </div>
          </div>

          {/* Featured Hackathons */}
          <div className="dash-block">
            <div className="dash-block-head">
              <h2>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
                Featured Hackathons &amp; Opportunities
              </h2>
              <button type="button" className="dash-view-all" onClick={() => navigateTo("opportunities")}>
                View All &rarr;
              </button>
            </div>

            <div className="dash-hack-grid" id="dash-hack-grid">
              {hacks.length === 0 ? (
                <div className="dh-card">
                  <p className="dh-meta">No hackathons loaded yet. Click Sync Live Feed in Opportunities.</p>
                </div>
              ) : (
                hacks.map((h, idx) => {
                  const words = String(h.title || "HK")
                    .replace(/[^a-zA-Z0-9 ]/g, "")
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean);
                  const logoTxt =
                    words.length >= 2
                      ? (words[0][0] + words[1][0]).toUpperCase()
                      : (words[0] || "HK").slice(0, 2).toUpperCase();
                  const statusCls = /closing|last|upcoming/i.test(h.status || "") ? "amber" : "green";
                  return (
                    <article key={h.id} className="dh-card">
                      <div className="dh-top">
                        <span className={`dh-logo ${logoStyles[idx % logoStyles.length]}`}>{logoTxt}</span>
                        <span className={`dh-pill ${statusCls}`}>{h.status || "Open"}</span>
                      </div>
                      <h3 className="dh-title">{h.title}</h3>
                      <p className="dh-tags">{(h.tags || []).slice(0, 2).join(" • ") || h.mode || "Online"}</p>
                      <p className="dh-meta">{h.timeline || "Registration Open"}</p>
                      <p className="dh-prize">{h.prize || "Prizes & Certificates"}</p>
                      <div className="dh-actions">
                        <button type="button" className="btn-dh-sec" onClick={() => openOppModal(h, true)}>
                          View Details
                        </button>
                        <button
                          type="button"
                          className="btn-dh-pri"
                          onClick={() => {
                            setTfPrefillHackathon(h.title || "");
                            navigateTo("teamforge");
                          }}
                        >
                          Find Teammates
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* Popular Coding Problems */}
          <div className="dash-block">
            <div className="dash-block-head">
              <h2>
                <span>&lt;&gt;</span>
                Popular Coding Problems
              </h2>
              <button type="button" className="dash-view-all" onClick={() => navigateTo("arena")}>
                View All &rarr;
              </button>
            </div>

            <div className="dash-prob-grid" id="dash-prob-grid">
              {featuredProbs.map((p) => {
                const diffCls = String(p.difficulty || "Easy").toLowerCase();
                const saved = Boolean(arenaStars[p.id]);
                return (
                  <div key={p.id} className="dp-card">
                    <div className="dp-top">
                      <h3>{String(p.title || "").replace(/^\d+\.\s*/, "")}</h3>
                      <span className={`dp-diff ${diffCls}`}>{p.difficulty}</span>
                    </div>
                    <p>{(p.topics || []).slice(0, 2).join(" • ")}</p>
                    <div className="dp-foot">
                      <span>{p.solved ? "Solved ✓" : `Acc: ${p.acceptance || "50%"}`}</span>
                      <div className="dp-actions">
                        <button
                          type="button"
                          className={`dp-save-btn${saved ? " saved" : ""}`}
                          title="Save problem"
                          onClick={() => toggleArenaStar(p.id, p.title)}
                        >
                          {saved ? "★ Saved" : "☆ Save"}
                        </button>
                        <button type="button" className="btn-dp-solve" onClick={() => openProblemInArena(p.id)}>
                          Solve Now
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TeamForge - Find Your Team */}
          <div className="dash-block">
            <div className="dash-block-head">
              <h2>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
                TeamForge - Find Your Team
              </h2>
              <button type="button" className="dash-view-all" onClick={() => navigateTo("teamforge")}>
                View All &rarr;
              </button>
            </div>

            <div className="dash-team-grid" id="dash-team-grid">
              {openTeams.length === 0 ? (
                <div className="dt-card">
                  <p className="dt-need">
                    No open squads from other builders yet. Manage yours in TeamForge &rarr; Your Teams!
                  </p>
                </div>
              ) : (
                openTeams.map((t) => {
                  const applied = Boolean(tfAppliedMap[t.id]);
                  const badgeText = applied ? "Applied ✓" : "Open";
                  const badgeCls = applied ? "green" : "rose";
                  const roles = Array.isArray(t.openRoles)
                    ? t.openRoles
                    : Array.isArray(t.neededRoles)
                      ? t.neededRoles
                      : [];
                  return (
                    <div key={t.id} className="dt-card">
                      <div className="dt-top">
                        <h3>{t.project || t.hackathon || "Team Listing"}</h3>
                        <span className={`dt-badge ${badgeCls}`}>{badgeText}</span>
                      </div>
                      <p className="dt-stack">{(t.skills || []).slice(0, 3).join(" • ")}</p>
                      <p className="dt-need">
                        {roles.length > 0 ? `Need: ${roles.slice(0, 2).join(", ")}` : "Open to all roles"}
                      </p>
                      <div className="dt-foot">
                        <span className="dt-apps">
                          {t.currentMembers || 1}/{t.maxMembers || 4} members &bull; {t.applicants || 0} requests
                        </span>
                        <button type="button" className="btn-dt-apply" onClick={() => navigateTo("teamforge")}>
                          {applied ? "Applied ✓" : "View & Apply"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
