import { useEffect, useMemo, useState } from "react";
import SearchInput from "../components/SearchInput";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { formatCountdownMs, safeHttpUrl } from "../lib/format";

export default function ArenaContestsView() {
  const { contestsBundle, setContestsBundle, setNotifications, fetchContestsFromServer, hasAuthSession, showToast } = useApp();
  const [tab, setTab] = useState("upcoming"); // upcoming | live | past | mine | performance
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [myFilter, setMyFilter] = useState("all");
  const [nowMs, setNowMs] = useState(Date.now());
  const [resultModal, setResultModal] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [resForm, setResForm] = useState({
    contestName: "",
    contestDate: "",
    rank: "",
    score: "",
    problemsSolved: "0",
    ratingAfter: "",
    leetcodeProfileUrl: "",
  });
  const [addForm, setAddForm] = useState({
    name: "",
    platform: "LeetCode",
    contestType: "Weekly",
    startTime: "",
    durationMinutes: "90",
    officialUrl: "",
  });

  useEffect(() => {
    if (!contestsBundle?.contests?.length && hasAuthSession) {
      fetchContestsFromServer(false);
    }
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allContests = useMemo(
    () => (Array.isArray(contestsBundle?.contests) ? contestsBundle.contests : contestsBundle?.upcoming || []),
    [contestsBundle]
  );
  const upcoming = allContests.filter((c) => c.status === "upcoming");
  const live = allContests.filter((c) => c.status === "live");
  const past = allContests.filter((c) => c.status === "past" || c.status === "ended");
  const results = Array.isArray(contestsBundle?.results) ? contestsBundle.results : [];
  const trackedAll = allContests.filter((c) => c.userTracking && (c.userTracking.joinClicked || c.userTracking.hasResult));
  const perf = contestsBundle?.performance || {};
  const ratingHistory = Array.isArray(contestsBundle?.ratingHistory) ? contestsBundle.ratingHistory : [];

  const listSource = tab === "upcoming" ? upcoming : tab === "live" ? live : past;
  const filteredList = listSource.filter((c) => {
    const matchType =
      typeFilter === "all" || String(c.contestType || "").toLowerCase().includes(typeFilter.toLowerCase());
    const q = search.trim().toLowerCase();
    const matchQ = !q || `${c.name || ""} ${c.platform || ""} ${c.contestType || ""}`.toLowerCase().includes(q);
    return matchType && matchQ;
  });

  const filteredMine = trackedAll.filter((c) => {
    if (myFilter === "joined") return Boolean(c.userTracking?.joinClicked);
    if (myFilter === "participated") return Boolean(c.userTracking?.hasResult);
    if (myFilter === "completed") return c.status === "past" && Boolean(c.userTracking?.hasResult);
    if (myFilter === "upcoming") return c.status === "upcoming";
    return true;
  });

  const handleJoin = async (contest) => {
    const url = safeHttpUrl(contest.officialUrl || contest.url);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    const res = await apiRequest("/api/contests/join", {
      method: "POST",
      body: { contestId: contest.id, contestName: contest.name },
    });
    if (res.ok) {
      showToast(`Tracked participation for ${contest.name} ✓`);
      if (res.data?.contests) setContestsBundle((prev) => ({ ...prev, ...res.data }));
      else fetchContestsFromServer(false);
      if (Array.isArray(res.data?.notifications)) setNotifications(res.data.notifications);
    } else {
      showToast(res.data?.error || "Sign in to track contest participation.");
    }
  };

  const handleLogResult = async (e) => {
    e.preventDefault();
    const res = await apiRequest("/api/contests/results", {
      method: "POST",
      body: {
        contestId: resultModal?.id || null,
        contestName: resForm.contestName.trim(),
        contestDate: resForm.contestDate || new Date().toISOString().slice(0, 10),
        rank: resForm.rank ? Number(resForm.rank) : null,
        score: resForm.score ? Number(resForm.score) : null,
        problemsSolved: Number(resForm.problemsSolved || 0),
        newRating: resForm.ratingAfter ? Number(resForm.ratingAfter) : null,
        leetcodeProfileUrl: resForm.leetcodeProfileUrl.trim(),
      },
    });
    if (res.ok) {
      showToast("Contest result logged ✓");
      setResultModal(null);
      if (res.data?.contests) setContestsBundle((prev) => ({ ...prev, ...res.data }));
      else fetchContestsFromServer(false);
      if (Array.isArray(res.data?.notifications)) setNotifications(res.data.notifications);
    } else {
      showToast(res.data?.error || "Could not log contest result.");
    }
  };

  const handleDeleteResult = async (id) => {
    const res = await apiRequest(`/api/contests/results/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (res.data?.contests) setContestsBundle((prev) => ({ ...prev, ...res.data }));
      else setContestsBundle((prev) => ({ ...prev, results: (prev.results || []).filter((r) => r.id !== id) }));
      showToast("Contest result removed.");
    } else {
      showToast(res.data?.error || "Could not delete result.");
    }
  };

  const handleAddCustom = async (e) => {
    e.preventDefault();
    const parsedMs = addForm.startTime ? new Date(addForm.startTime).getTime() : NaN;
    const startIso = Number.isFinite(parsedMs)
      ? new Date(parsedMs).toISOString()
      : new Date(Date.now() + 86400000).toISOString();
    const res = await apiRequest("/api/contests/custom", {
      method: "POST",
      body: {
        name: addForm.name.trim(),
        platform: addForm.platform,
        contestType: addForm.contestType,
        startTime: startIso,
        durationMinutes: Number(addForm.durationMinutes || 90),
        officialUrl: addForm.officialUrl.trim() || "https://leetcode.com/contest/",
      },
    });
    if (res.ok) {
      showToast("Custom contest added ✓");
      setAddModalOpen(false);
      if (res.data?.contests) setContestsBundle((prev) => ({ ...prev, ...res.data }));
      else fetchContestsFromServer(false);
    } else {
      showToast(res.data?.error || "Could not add contest.");
    }
  };

  const renderContestCard = (c) => {
    const startDt = new Date(c.startTimeMs);
    const dateStr = Number.isNaN(startDt.getTime())
      ? "Scheduled"
      : startDt.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    const timeStr = Number.isNaN(startDt.getTime())
      ? "—"
      : startDt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    const isJoined = Boolean(c.userTracking?.joinClicked);
    const hasResult = Boolean(c.userTracking?.hasResult);
    const url = safeHttpUrl(c.officialUrl || c.url);

    return (
      <article key={c.id} className="opp-card-rich">
        <div className="opp-card-top">
          <span className="opp-org-name">
            {c.platform || "LeetCode"} &bull; {c.contestType || "Contest"}
          </span>
          {c.status === "upcoming" ? (
            <span className="opp-status-pill contest-upcoming-pill">Upcoming</span>
          ) : c.status === "live" ? (
            <span className="opp-status-pill contest-live-pill">&#9679; Live Now</span>
          ) : (
            <span className="opp-status-pill">Completed</span>
          )}
        </div>
        <h3>{c.name}</h3>
        <div className="opp-specs-grid">
          <div className="opp-spec-item">
            <span>Contest Date</span>
            <strong>{dateStr}</strong>
          </div>
          <div className="opp-spec-item">
            <span>Start Time</span>
            <strong>{timeStr}</strong>
          </div>
          <div className="opp-spec-item">
            <span>Duration</span>
            <strong>{c.durationMinutes || 90} Mins</strong>
          </div>
          <div className="opp-spec-item">
            <span>Data Source</span>
            <strong>{c.source || "Official"}</strong>
          </div>
        </div>
        {c.status === "upcoming" && (
          <div style={{ margin: "2px 0" }}>
            <span className="contest-countdown-pill">
              Starts in {formatCountdownMs(Number(c.startTimeMs || 0) - nowMs)}
            </span>
          </div>
        )}
        {c.status === "live" && (
          <div style={{ margin: "2px 0" }}>
            <span className="contest-countdown-pill contest-live-pill">
              Ends in {formatCountdownMs(Number(c.endTimeMs || c.startTimeMs + (c.durationMinutes || 90) * 60000) - nowMs)}
            </span>
          </div>
        )}
        {hasResult ? (
          <div style={{ margin: "2px 0" }}>
            <span className="contest-unverified-pill">Participated &bull; Self-Reported / Unverified</span>
          </div>
        ) : isJoined ? (
          <div style={{ margin: "2px 0" }}>
            <span className="contest-joined-pill">Joined (Click Recorded &bull; Result Unsubmitted)</span>
          </div>
        ) : null}
        <div className="opp-card-actions">
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn-opp-sec">
              {c.status === "past" ? "Official Link" : "Official Page"} &#8599;
            </a>
          )}
          {c.status === "past" ? (
            <button
              type="button"
              className="btn-opp-pri"
              onClick={() => {
                setResForm({
                  contestName: c.name,
                  contestDate: Number.isNaN(startDt.getTime()) ? "" : startDt.toISOString().slice(0, 10),
                  rank: "",
                  score: "",
                  problemsSolved: "0",
                  ratingAfter: "",
                  leetcodeProfileUrl: "",
                });
                setResultModal(c);
              }}
            >
              {hasResult ? "Add Another Entry" : "Submit Result"}
            </button>
          ) : (
            <button type="button" className="btn-opp-pri" onClick={() => handleJoin(c)}>
              {isJoined ? "Joined ✓ Open Again ↗" : "Join Contest ↗"}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="dash-panel active-dash-panel" id="view-arena-contests">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner contest-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow" id="contest-source-pill">
              LeetCode Contests &bull; Official Schedule
            </span>
            <h1>LeetCode Contest Hub &amp; Tracker</h1>
            <p>
              Browse official LeetCode contests, jump directly to participate, log self-reported results, and track
              real rating progress.
            </p>
          </div>
          <div className="contest-hero-actions">
            <button
              type="button"
              className="btn-opp-sec"
              style={{ flex: "0 0 auto", padding: "8px 13px" }}
              onClick={() => fetchContestsFromServer(true)}
            >
              &#8635; Refresh
            </button>
            <button
              type="button"
              className="btn-opp-sec"
              style={{ flex: "0 0 auto", padding: "8px 13px" }}
              onClick={() => setAddModalOpen(true)}
            >
              + Add Contest
            </button>
            <button
              type="button"
              className="btn-opp-pri"
              style={{ flex: "0 0 auto", padding: "8px 14px" }}
              onClick={() => {
                setResForm({
                  contestName: "",
                  contestDate: new Date().toISOString().slice(0, 10),
                  rank: "",
                  score: "",
                  problemsSolved: "0",
                  ratingAfter: "",
                  leetcodeProfileUrl: "",
                });
                setResultModal({});
              }}
            >
              + Submit Result
            </button>
          </div>
        </div>

        <div className="opp-section-tabs" id="contest-main-tabs" role="tablist">
          {[
            { k: "upcoming", l: "Upcoming Contests", c: upcoming.length },
            { k: "live", l: "Live Contests", c: live.length },
            { k: "past", l: "Past Contests", c: past.length },
            { k: "mine", l: "My Contests", c: trackedAll.length },
            { k: "performance", l: "My Performance", c: null },
          ].map((t) => (
            <button
              key={t.k}
              type="button"
              className={`opp-tab-btn${tab === t.k ? " active" : ""}`}
              onClick={() => setTab(t.k)}
            >
              {t.l} {t.c !== null && <span className="opp-tab-count">{t.c}</span>}
            </button>
          ))}
        </div>

        {(tab === "upcoming" || tab === "live" || tab === "past") && (
          <>
            <div className="opp-toolbar" id="contest-list-toolbar">
              <div className="opp-cat-pills">
                {["all", "Weekly", "Biweekly", "Special"].map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    className={`opp-cat-pill${typeFilter === tp ? " active" : ""}`}
                    onClick={() => setTypeFilter(tp)}
                  >
                    {tp === "all" ? "All Types" : tp}
                  </button>
                ))}
              </div>
              <div className="opp-search-box" role="search">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <SearchInput
                  name="devprep-contest-search"
                  placeholder="Search LeetCode contests..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="opp-grid">
              {filteredList.length === 0 ? (
                <div className="dash-widget" style={{ gridColumn: "1 / -1", textAlign: "center", padding: 28 }}>
                  No {tab} contests match your filter. Click Refresh to sync the official schedule.
                </div>
              ) : (
                filteredList.map(renderContestCard)
              )}
            </div>
          </>
        )}

        {tab === "mine" && (
          <div>
            <div className="opp-toolbar" style={{ marginBottom: 14 }}>
              <div className="opp-cat-pills">
                {[
                  { k: "all", l: "All" },
                  { k: "joined", l: "Joined Contests" },
                  { k: "participated", l: "Participated Contests" },
                  { k: "completed", l: "Completed Contests" },
                  { k: "upcoming", l: "Upcoming Contests" },
                ].map((f) => (
                  <button
                    key={f.k}
                    type="button"
                    className={`opp-cat-pill${myFilter === f.k ? " active" : ""}`}
                    onClick={() => setMyFilter(f.k)}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ flex: "0 0 auto", padding: "8px 15px" }}
                onClick={() => {
                  setResForm({
                    contestName: "",
                    contestDate: new Date().toISOString().slice(0, 10),
                    rank: "",
                    score: "",
                    problemsSolved: "0",
                    ratingAfter: "",
                    leetcodeProfileUrl: "",
                  });
                  setResultModal({});
                }}
              >
                + Submit Contest Result
              </button>
            </div>

            <h3 className="contest-subhead">Tracked Contests</h3>
            <div className="opp-grid" style={{ marginBottom: 22 }}>
              {filteredMine.length === 0 ? (
                <div className="dash-widget" style={{ gridColumn: "1 / -1", textAlign: "center", padding: 24 }}>
                  No contests in this category yet. Click <strong>Join Contest</strong> on Upcoming/Live contests or
                  submit a past result!
                </div>
              ) : (
                filteredMine.map(renderContestCard)
              )}
            </div>

            <div className="dash-widget">
              <div className="dw-head" style={{ marginBottom: 10 }}>
                <h3>Submitted Contest History</h3>
                <span className="contest-unverified-pill">Self-Reported / Unverified</span>
              </div>
              {results.length === 0 ? (
                <p style={{ fontSize: 13, color: "#64748b", padding: "8px 0" }}>
                  No manual contest results submitted yet. Click <strong>+ Submit Contest Result</strong> to log your
                  rank, score, and rating.
                </p>
              ) : (
                results.map((r) => (
                  <div key={r.id} className="contest-res-row">
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong>{r.contestName}</strong>
                        <span className="contest-unverified-pill">{r.verificationStatus || "Self-Reported"}</span>
                      </div>
                      <div className="contest-res-meta">
                        <span>
                          Date: <strong>{r.contestDate}</strong>
                        </span>
                        <span>
                          Rank: <strong>{r.rank ? `#${r.rank}` : "—"}</strong>
                        </span>
                        <span>
                          Score: <strong>{r.score ?? "—"}</strong>
                        </span>
                        <span>
                          Solved: <strong>{r.problemsSolved ?? r.solved ?? 0}</strong>
                        </span>
                        <span>
                          Rating After: <strong>{r.ratingAfter ?? "—"}</strong>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-opp-sec"
                      style={{ flex: "0 0 auto", padding: "6px 11px" }}
                      onClick={() => handleDeleteResult(r.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "performance" && (
          <div>
            <div className="prog-kpi-grid" style={{ marginBottom: 18 }}>
              <div className="prog-kpi-card">
                <span>Contests Completed</span>
                <strong>{perf.totalCompleted || results.length}</strong>
              </div>
              <div className="prog-kpi-card">
                <span>Contests Joined</span>
                <strong>{perf.totalJoined || 0}</strong>
              </div>
              <div className="prog-kpi-card">
                <span>Best Rank</span>
                <strong>{perf.bestRank ? `#${perf.bestRank}` : "—"}</strong>
              </div>
              <div className="prog-kpi-card">
                <span>Current Rating</span>
                <strong>{perf.currentRating || "—"}</strong>
              </div>
            </div>

            <div className="dash-widget" style={{ marginBottom: 18 }}>
              <div className="dw-head" style={{ marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h3>Contest Rating Progress Graph</h3>
                  <p style={{ fontSize: 12, color: "#64748b" }}>
                    Plotted strictly from actual recorded contest ratings (never generated from fake metrics).
                  </p>
                </div>
              </div>
              {ratingHistory.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 14px", color: "#64748b", fontSize: 13 }}>
                  <strong>No Contest Rating Data Yet</strong>
                  <br />
                  Submit a contest result with your <em>Contest Rating After Contest</em> to generate your graph.
                </div>
              ) : (
                <div className="contest-chart-wrap">
                  <svg viewBox="0 0 640 200" style={{ width: "100%", height: 220 }}>
                    {(() => {
                      const vals = ratingHistory.map((h) => Number(h.newRating ?? h.ratingAfter ?? h.rating ?? 1500));
                      const min = Math.min(...vals) - 40;
                      const max = Math.max(...vals) + 40;
                      const pts = vals.map((v, i) => ({
                        x: 28 + (ratingHistory.length === 1 ? 290 : (i / (ratingHistory.length - 1)) * 584),
                        y: 172 - ((v - min) / Math.max(1, max - min)) * 144,
                        v,
                      }));
                      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                      return (
                        <>
                          <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" />
                          {pts.map((p, i) => (
                            <circle key={i} cx={p.x} cy={p.y} r="4.5" fill="currentColor">
                              <title>Rating: {p.v}</title>
                            </circle>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {resultModal && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setResultModal(null)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Log Contest</span>
                <h2>Submit Contest Result</h2>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setResultModal(null)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleLogResult}>
              <div className="tf-form-grid">
                <div className="tf-field tf-span-2">
                  <label>Contest Name *</label>
                  <input
                    type="text"
                    required
                    value={resForm.contestName}
                    onChange={(e) => setResForm((f) => ({ ...f, contestName: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Contest Date</label>
                  <input
                    type="date"
                    value={resForm.contestDate}
                    onChange={(e) => setResForm((f) => ({ ...f, contestDate: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Rank</label>
                  <input
                    type="number"
                    value={resForm.rank}
                    onChange={(e) => setResForm((f) => ({ ...f, rank: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Score</label>
                  <input
                    type="number"
                    value={resForm.score}
                    onChange={(e) => setResForm((f) => ({ ...f, score: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Problems Solved</label>
                  <input
                    type="number"
                    value={resForm.problemsSolved}
                    onChange={(e) => setResForm((f) => ({ ...f, problemsSolved: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Rating After Contest</label>
                  <input
                    type="number"
                    value={resForm.ratingAfter}
                    onChange={(e) => setResForm((f) => ({ ...f, ratingAfter: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Profile Proof URL (Optional)</label>
                  <input
                    type="url"
                    value={resForm.leetcodeProfileUrl}
                    onChange={(e) => setResForm((f) => ({ ...f, leetcodeProfileUrl: e.target.value }))}
                  />
                </div>
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setResultModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Save Result &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {addModalOpen && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setAddModalOpen(false)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Custom Contest</span>
                <h2>Add Contest to Schedule</h2>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setAddModalOpen(false)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleAddCustom}>
              <div className="tf-form-grid">
                <div className="tf-field tf-span-2">
                  <label>Contest Name *</label>
                  <input
                    type="text"
                    required
                    value={addForm.name}
                    onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Platform</label>
                  <select
                    value="LeetCode"
                    disabled
                    onChange={(e) => setAddForm((f) => ({ ...f, platform: e.target.value }))}
                  >
                    <option value="LeetCode">LeetCode</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label>Type</label>
                  <select
                    value={addForm.contestType}
                    onChange={(e) => setAddForm((f) => ({ ...f, contestType: e.target.value }))}
                  >
                    <option>Weekly</option>
                    <option>Biweekly</option>
                    <option>Special</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label>Start Date/Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={addForm.startTime}
                    onChange={(e) => setAddForm((f) => ({ ...f, startTime: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Duration (min)</label>
                  <input
                    type="number"
                    min={15}
                    max={600}
                    value={addForm.durationMinutes}
                    onChange={(e) => setAddForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                  />
                </div>
                <div className="tf-field tf-span-2">
                  <label>Official LeetCode URL</label>
                  <input
                    type="url"
                    placeholder="https://leetcode.com/contest/..."
                    value={addForm.officialUrl}
                    onChange={(e) => setAddForm((f) => ({ ...f, officialUrl: e.target.value }))}
                  />
                </div>
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Add Contest &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
