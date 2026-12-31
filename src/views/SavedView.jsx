import { useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { safeHttpUrl } from "../lib/format";

const FILTERS = [
  { key: "all", label: "All Saved" },
  { key: "problem", label: "Coding Problems" },
  { key: "hackathon", label: "Hackathons" },
  { key: "job", label: "Jobs & Internships" },
];

export default function SavedView() {
  const {
    arenaProblems,
    arenaStars,
    activeHackathons,
    activeJobs,
    oppSavedMap,
    toggleArenaStar,
    toggleSavedOpportunity,
    openProblemInArena,
    navigateTo,
  } = useApp();

  const [filter, setFilter] = useState("all");

  const entries = useMemo(() => {
    const out = [];
    arenaProblems.forEach((p) => {
      if (arenaStars[p.id]) {
        out.push({
          key: `prob:${p.id}`,
          kind: "problem",
          badge: `${p.difficulty} • Coding Arena`,
          title: p.title,
          desc: `Topics: ${(p.topics || []).join(", ")} • Acceptance: ${p.acceptance || "50%"}`,
          id: p.id,
        });
      }
    });
    activeHackathons.forEach((h) => {
      const k = `hack:${h.id}`;
      if (oppSavedMap[k]) {
        out.push({
          key: k,
          kind: "hackathon",
          badge: `${h.organizer || "Hackathon"} • ${h.prize || "Prizes"}`,
          title: h.title,
          desc: `${h.timeline || "Open"} • ${h.summary || ""}`,
          url: h.url,
        });
      }
    });
    activeJobs.forEach((j) => {
      const k = `job:${j.id}`;
      if (oppSavedMap[k]) {
        out.push({
          key: k,
          kind: "job",
          badge: `${j.company || j.organizer || "Hiring"} • ${j.type || "Role"}`,
          title: j.title,
          desc: `${j.location || "Remote"} • ${j.compensation || ""}`,
          url: j.url,
        });
      }
    });
    return out;
  }, [arenaProblems, arenaStars, activeHackathons, activeJobs, oppSavedMap]);

  const filtered = filter === "all" ? entries : entries.filter((e) => e.kind === filter);

  return (
    <div className="dash-panel active-dash-panel" id="view-saved">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">Saved &bull; Bookmarks &amp; Shortlist</span>
            <h1>Your Saved Problems, Hackathons &amp; Jobs</h1>
            <p>
              Everything you star in Coding Arena or save in Opportunities appears here for fast one-click
              access.
            </p>
          </div>
        </div>

        <div className="opp-toolbar">
          <div className="opp-cat-pills" id="saved-filter-pills">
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
          <span className="opp-result-label" id="saved-count-label">
            {filtered.length} Saved {filtered.length === 1 ? "Item" : "Items"}
          </span>
        </div>

        <div className="opp-grid" id="saved-items-grid">
          {filtered.length === 0 ? (
            <div
              className="dash-widget"
              style={{ gridColumn: "1 / -1", alignItems: "center", textAlign: "center", padding: 30 }}
            >
              <h3 style={{ marginBottom: 6 }}>No Saved Items Yet</h3>
              <p style={{ marginBottom: 14 }}>
                Star problems in Coding Arena or click ☆ on any Hackathon / Job in Opportunities to save them
                here.
              </p>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ display: "inline-flex", flex: "0 0 auto", width: "fit-content", padding: "9px 18px" }}
                onClick={() => navigateTo("opportunities")}
              >
                Explore Opportunities &rarr;
              </button>
            </div>
          ) : (
            filtered.map((item) => (
              <article key={item.key} className="opp-card-rich">
                <div className="opp-card-top">
                  <span className="tf-hack-banner">{item.badge}</span>
                  <span className="opp-status-pill">
                    {item.kind === "problem" ? "Problem" : item.kind === "hackathon" ? "Hackathon" : "Job"}
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p className="opp-card-desc">{item.desc}</p>
                <div className="opp-card-actions">
                  <button
                    type="button"
                    className="btn-opp-sec"
                    onClick={() =>
                      item.kind === "problem"
                        ? toggleArenaStar(item.id, item.title)
                        : toggleSavedOpportunity(item.key, item.title)
                    }
                  >
                    Remove
                  </button>
                  {item.kind === "problem" ? (
                    <button
                      type="button"
                      className="btn-opp-pri"
                      onClick={() => openProblemInArena(item.id)}
                    >
                      Solve in IDE &rarr;
                    </button>
                  ) : (
                    safeHttpUrl(item.url) && (
                      <a
                        href={safeHttpUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-opp-pri"
                      >
                        Open Link &#8599;
                      </a>
                    )
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
