import { useMemo, useState } from "react";
import SearchInput from "../components/SearchInput";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { STORAGE_KEYS } from "../lib/constants";
import { safeHttpUrl } from "../lib/format";

export default function OpportunitiesView() {
  const {
    activeHackathons,
    activeJobs,
    oppLiveData,
    oppSavedMap,
    syncLiveOpportunities,
    toggleSavedOpportunity,
    openOppModal,
    setOppCustomData,
    hasAuthSession,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const s = sessionStorage.getItem(STORAGE_KEYS.OPP_TAB);
      return s === "jobs" ? "jobs" : "hackathons";
    } catch {
      return "hackathons";
    }
  });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    kind: "hackathon",
    mode: "Online",
    title: "",
    org: "",
    timeline: "Open",
    prizeOrComp: "",
    url: "",
    tags: "AI / ML, Web",
    summary: "",
  });

  const switchTab = (tab) => {
    setActiveTab(tab);
    setCategory("all");
    try {
      sessionStorage.setItem(STORAGE_KEYS.OPP_TAB, tab);
    } catch {
      // ignore
    }
  };

  const isHack = activeTab === "hackathons";
  const source = isHack ? activeHackathons : activeJobs;
  const cats = isHack
    ? ["all", "AI / ML", "Web / Full Stack", "India"]
    : ["all", "Internship", "Full-Time", "India", "Remote"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return source.filter((item) => {
      const tags = Array.isArray(item.tags) ? item.tags : [];
      const matchCat =
        category === "all" ||
        String(item.category || "").toLowerCase() === category.toLowerCase() ||
        tags.some((t) => String(t).toLowerCase().includes(category.toLowerCase()));
      const org = isHack ? item.organizer : item.company;
      const hay = `${item.title || ""} ${org || ""} ${item.summary || ""} ${tags.join(" ")}`.toLowerCase();
      return matchCat && (!q || hay.includes(q));
    });
  }, [source, category, search, isHack]);

  const handlePublishCustom = async (e) => {
    e.preventDefault();
    if (!hasAuthSession) {
      showToast("Please sign in to post an opportunity.");
      return;
    }
    const payload = {
      kind: customForm.kind,
      mode: customForm.mode.trim() || "Online",
      title: customForm.title.trim(),
      org: customForm.org.trim(),
      timeline: customForm.timeline.trim() || "Open",
      prizeOrComp: customForm.prizeOrComp.trim(),
      url: customForm.url.trim(),
      tags: customForm.tags || "Custom",
      summary: customForm.summary.trim(),
    };
    const res = await apiRequest("/api/opportunities/custom", { method: "POST", body: payload });
    if (res.ok && res.data?.opportunity) {
      const created = res.data.opportunity;
      setOppCustomData((prev) => ({
        hackathons: customForm.kind === "job" ? prev.hackathons : [created, ...prev.hackathons],
        jobs: customForm.kind === "job" ? [created, ...prev.jobs] : prev.jobs,
      }));
      switchTab(customForm.kind === "job" ? "jobs" : "hackathons");
      setCustomModalOpen(false);
      setCustomForm({
        kind: "hackathon",
        mode: "Online",
        title: "",
        org: "",
        timeline: "Open",
        prizeOrComp: "",
        url: "",
        tags: "AI / ML, Web",
        summary: "",
      });
      showToast(`Published "${created.title}" ✓`);
    } else {
      showToast(res.data?.error || "Could not publish opportunity.");
    }
  };

  const handleDeleteCustom = async (item) => {
    if (hasAuthSession) {
      await apiRequest(`/api/opportunities/custom/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
    }
    setOppCustomData((prev) => ({
      hackathons: prev.hackathons.filter((x) => x.id !== item.id),
      jobs: prev.jobs.filter((x) => x.id !== item.id),
    }));
    showToast("Custom opportunity deleted.");
  };

  const statusText =
    oppLiveData.status === "loading"
      ? "Syncing live feeds..."
      : oppLiveData.status === "live"
        ? `Live synced ${oppLiveData.syncedAt ? new Date(oppLiveData.syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}`
        : "Curated feed ready";

  return (
    <div className="dash-panel active-dash-panel" id="view-opportunities">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">Opportunities &bull; Live Hackathons &amp; Jobs</span>
            <h1>Live Hackathons &amp; Tech Jobs Portal</h1>
            <p>
              Switch cleanly between active December 2026 hackathons and open software engineering jobs &amp;
              internships — complete with details and direct official links.
            </p>
          </div>
        </div>

        <div className="tf-tabs-row">
          <div className="opp-section-tabs" role="tablist" aria-label="Opportunities sections" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`opp-tab-btn${isHack ? " active" : ""}`}
              id="opp-tab-hackathons"
              role="tab"
              aria-selected={isHack}
              onClick={() => switchTab("hackathons")}
            >
              <span className="opp-tab-ico">&#127942;</span>
              <span>Hackathons</span>
              <span className="opp-tab-count" id="opp-count-hackathons">
                {activeHackathons.length} Live
              </span>
            </button>
            <button
              type="button"
              className={`opp-tab-btn${!isHack ? " active" : ""}`}
              id="opp-tab-jobs"
              role="tab"
              aria-selected={!isHack}
              onClick={() => switchTab("jobs")}
            >
              <span className="opp-tab-ico">&#128188;</span>
              <span>Jobs &amp; Internships</span>
              <span className="opp-tab-count" id="opp-count-jobs">
                {activeJobs.length} Open
              </span>
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <span className="opp-result-label" id="opp-live-status" style={{ marginLeft: 0 }}>
              {statusText}
            </span>
            <button
              type="button"
              className="btn-opp-sec"
              id="opp-sync-btn"
              style={{ flex: "0 0 auto" }}
              onClick={() => syncLiveOpportunities(true)}
            >
              &#8635; Sync Live Feed
            </button>
            <button
              type="button"
              className="btn-opp-pri"
              id="opp-add-custom-btn"
              style={{ flex: "0 0 auto" }}
              onClick={() => setCustomModalOpen(true)}
            >
              + Post Opportunity
            </button>
          </div>
        </div>

        <div className="opp-toolbar">
          <div className="opp-search-box" role="search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <SearchInput
              id="opp-search-input"
              name="devprep-opportunities-search"
              placeholder="Search hackathons, companies, skills, or locations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="opp-cat-pills" id="opp-cat-pills">
            {cats.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`opp-cat-pill${category === cat ? " active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {cat === "all" ? "All" : cat}
              </button>
            ))}
          </div>
          <span className="opp-result-label" id="opp-result-label">
            Showing {filtered.length} {isHack ? "Hackathons" : "Jobs & Internships"}
          </span>
        </div>

        <div className="opp-grid" id="opp-cards-grid">
          {filtered.length === 0 ? (
            <div className="dash-widget" style={{ gridColumn: "1 / -1", textAlign: "center", padding: 28 }}>
              No matching {isHack ? "hackathons" : "jobs"} found. Try clearing your filter or search term.
            </div>
          ) : (
            filtered.map((item) => {
              const savedKey = `${isHack ? "hack" : "job"}:${item.id}`;
              const isSaved = Boolean(oppSavedMap[savedKey]);
              const url = safeHttpUrl(item.url);
              return (
                <article key={item.id} className="opp-card-rich">
                  <div className="opp-card-top">
                    <span className="opp-org-name">{isHack ? item.organizer : item.company || item.organizer}</span>
                    <span className={`opp-status-pill${isHack ? "" : " job"}`}>
                      {isHack ? `${item.status || "Live Now"} • ${item.mode || "Online"}` : item.type || "Open"}
                    </span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="opp-card-desc">{item.summary}</p>
                  <div className="hack-tags">
                    {(item.tags || []).map((t, i) => (
                      <span key={i}>{t}</span>
                    ))}
                  </div>
                  <div className="opp-specs-grid">
                    <div className="opp-spec-item">
                      <span>{isHack ? "Timeline" : "Location"}</span>
                      <strong>{isHack ? item.timeline || "Open" : item.location || item.mode || "Remote"}</strong>
                    </div>
                    <div className="opp-spec-item">
                      <span>{isHack ? "Prize Pool" : "Pay / Stipend"}</span>
                      <strong>{isHack ? item.prize || "Prizes" : item.compensation || item.prize || "See link"}</strong>
                    </div>
                  </div>
                  <div className="opp-card-actions">
                    <button
                      type="button"
                      className={`opp-save-btn${isSaved ? " saved" : ""}`}
                      title="Save bookmark"
                      onClick={() => toggleSavedOpportunity(savedKey, item.title)}
                    >
                      {isSaved ? "★ Saved" : "☆ Save"}
                    </button>
                    <button type="button" className="btn-opp-sec" onClick={() => openOppModal(item, isHack)}>
                      Full Details
                    </button>
                    {item.isMine && (
                      <button
                        type="button"
                        className="btn-opp-sec opp-del-custom-btn"
                        style={{ flex: "0 0 auto" }}
                        onClick={() => handleDeleteCustom(item)}
                      >
                        Delete
                      </button>
                    )}
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer" className="btn-opp-pri">
                        {item.linkLabel || "Apply"} &#8599;
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {customModalOpen && (
        <div
          className="opp-modal-backdrop"
          id="opp-custom-modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setCustomModalOpen(false)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Opportunities</span>
                <h2>Post Custom Hackathon / Job</h2>
                <p>Add any campus hackathon, internship, or job opening you want to track or share.</p>
              </div>
              <button
                type="button"
                className="opp-modal-close"
                aria-label="Close"
                onClick={() => setCustomModalOpen(false)}
              >
                &times;
              </button>
            </div>
            <form id="opp-custom-form" className="opp-modal-body" onSubmit={handlePublishCustom}>
              <div className="tf-form-grid">
                <div className="tf-field">
                  <label htmlFor="oco-kind">Type</label>
                  <select
                    id="oco-kind"
                    value={customForm.kind}
                    onChange={(e) => setCustomForm((f) => ({ ...f, kind: e.target.value }))}
                  >
                    <option value="hackathon">Hackathon</option>
                    <option value="job">Job / Internship</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-mode">Mode / Location</label>
                  <input
                    type="text"
                    id="oco-mode"
                    value={customForm.mode}
                    onChange={(e) => setCustomForm((f) => ({ ...f, mode: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-title">Title *</label>
                  <input
                    type="text"
                    id="oco-title"
                    required
                    placeholder="e.g. Campus AI Builders Hack"
                    value={customForm.title}
                    onChange={(e) => setCustomForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-org">Organizer / Company *</label>
                  <input
                    type="text"
                    id="oco-org"
                    required
                    placeholder="e.g. Tech Club / Acme"
                    value={customForm.org}
                    onChange={(e) => setCustomForm((f) => ({ ...f, org: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-timeline">Deadline / Timeline</label>
                  <input
                    type="text"
                    id="oco-timeline"
                    value={customForm.timeline}
                    onChange={(e) => setCustomForm((f) => ({ ...f, timeline: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-prize">Prize / Stipend</label>
                  <input
                    type="text"
                    id="oco-prize"
                    placeholder="e.g. $5,000 or 30k/mo"
                    value={customForm.prizeOrComp}
                    onChange={(e) => setCustomForm((f) => ({ ...f, prizeOrComp: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-url">Official URL</label>
                  <input
                    type="url"
                    id="oco-url"
                    placeholder="https://..."
                    value={customForm.url}
                    onChange={(e) => setCustomForm((f) => ({ ...f, url: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label htmlFor="oco-tags">Tags (comma-separated)</label>
                  <input
                    type="text"
                    id="oco-tags"
                    value={customForm.tags}
                    onChange={(e) => setCustomForm((f) => ({ ...f, tags: e.target.value }))}
                  />
                </div>
              </div>
              <div className="tf-field">
                <label htmlFor="oco-summary">Summary</label>
                <textarea
                  id="oco-summary"
                  rows={2}
                  placeholder="Key eligibility & details..."
                  value={customForm.summary}
                  onChange={(e) => setCustomForm((f) => ({ ...f, summary: e.target.value }))}
                />
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setCustomModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Publish Opportunity &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
