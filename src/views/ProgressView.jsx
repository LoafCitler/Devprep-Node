import { useApp } from "../context/AppContext";

const DEFAULT_DAYS = [
  { d: "Mon", val: 0 },
  { d: "Tue", val: 0 },
  { d: "Wed", val: 0 },
  { d: "Thu", val: 0 },
  { d: "Fri", val: 0 },
  { d: "Sat", val: 0 },
  { d: "Sun", val: 0 },
];

export default function ProgressView() {
  const {
    arenaProblems,
    arenaStars,
    oppSavedMap,
    skillpath,
    tfListings,
    tfAppliedMap,
    playgroundData,
    activityAnalytics,
    navigateTo,
  } = useApp();

  const solvedProbs = arenaProblems.filter((p) => p.solved);
  const totalProbs = arenaProblems.length || 100;
  const myTeams = tfListings.filter((x) => x.isMine).length;
  const appliedTeams = Object.values(tfAppliedMap || {}).filter(Boolean).length;
  const savedTotal =
    Object.values(arenaStars || {}).filter(Boolean).length +
    Object.values(oppSavedMap || {}).filter(Boolean).length;

  const realStreak = Number(activityAnalytics?.streakDays || 0);
  const totalActions = Number(activityAnalytics?.totalActionsLast7Days || 0);
  const mocksCompleted = Number(activityAnalytics?.interviewsCompleted || 0);
  const pgSolved = Array.isArray(playgroundData?.solvedChallengeIds)
    ? playgroundData.solvedChallengeIds.length
    : 0;

  const topics = ["Array", "String", "Hash Table", "Two Pointers", "Tree", "Graph", "DP"];
  const days =
    Array.isArray(activityAnalytics?.weeklyCounts) && activityAnalytics.weeklyCounts.length === 7
      ? activityAnalytics.weeklyCounts
      : DEFAULT_DAYS;
  const maxV = Math.max(...days.map((x) => Number(x.val || 0)), 1);

  const spDone = skillpath.hasGenerated ? (skillpath.modules || []).filter((m) => m.done).length : 0;
  const spTotal = skillpath.hasGenerated ? (skillpath.modules || []).length : 0;

  return (
    <div className="dash-panel active-dash-panel" id="view-progress">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">My Progress &bull; Real-Time Analytics</span>
            <h1>Developer Growth &amp; Learning Analytics</h1>
            <p>
              Track solved DSA problems, active SkillPath roadmaps, hackathon squad participation, and weekly
              consistency.
            </p>
          </div>
        </div>

        <div className="prog-kpi-grid" id="prog-kpi-grid">
          <div className="prog-kpi-card">
            <span>Problems Solved</span>
            <strong>
              {solvedProbs.length} / {totalProbs}
            </strong>
            <small>
              {Math.round((solvedProbs.length / totalProbs) * 100)}% Arena Mastery &bull; {pgSolved} Playground
            </small>
          </div>
          <div className="prog-kpi-card">
            <span>Active Coding Streak</span>
            <strong>
              {realStreak} {realStreak === 1 ? "Day" : "Days"}
            </strong>
            <small>{totalActions} logged actions in last 7 days</small>
          </div>
          <div className="prog-kpi-card">
            <span>Teams &amp; Interviews</span>
            <strong>
              {myTeams + appliedTeams} / {mocksCompleted}
            </strong>
            <small>
              {myTeams} Created &bull; {appliedTeams} Joined &bull; {mocksCompleted} Mocks
            </small>
          </div>
          <div className="prog-kpi-card">
            <span>Saved Bookmarks</span>
            <strong>{savedTotal}</strong>
            <small>Problems, Hackathons &amp; Jobs</small>
          </div>
        </div>

        <div className="prog-split-grid">
          <div className="dash-widget">
            <div className="panel-top">
              <h3>Coding Arena Topic Mastery</h3>
              <button
                type="button"
                className="btn-opp-sec"
                style={{ flex: "0 0 auto", padding: "6px 12px" }}
                onClick={() => navigateTo("arena")}
              >
                Solve Problems &rarr;
              </button>
            </div>
            <div className="prog-bars-list" id="prog-topic-bars">
              {topics.map((topic) => {
                const allT = arenaProblems.filter((p) => (p.topics || []).includes(topic));
                const doneT = allT.filter((p) => p.solved).length;
                const pct = Math.max(doneT ? Math.round((doneT / Math.max(1, allT.length)) * 100) : 0, doneT ? 8 : 0);
                return (
                  <div key={topic} className="prog-bar-row">
                    <div className="prog-bar-meta">
                      <span>{topic}</span>
                      <span>
                        {doneT} / {allT.length} Solved
                      </span>
                    </div>
                    <div className="prog-bar-bg">
                      <div className="prog-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="dash-widget">
            <div className="panel-top">
              <h3>Weekly Activity &amp; Streak</h3>
              <span className="opp-status-pill">&#128293; {realStreak} Day Streak</span>
            </div>
            <div className="prog-week-chart" id="prog-week-chart">
              {days.map((x, idx) => {
                const val = Number(x.val || 0);
                return (
                  <div
                    key={idx}
                    className="prog-day-col"
                    title={`${val} logged activities${x.date ? ` on ${x.date}` : ""}`}
                  >
                    <div
                      className="prog-day-bar"
                      style={{ height: `${val > 0 ? Math.max(10, Math.round((val / maxV) * 100)) : 4}%` }}
                    />
                    <span>
                      {x.d} ({val})
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="prog-roadmap-box" id="prog-roadmap-summary">
              <div>
                <strong style={{ fontSize: 13.5 }}>
                  {skillpath.hasGenerated ? skillpath.title : "SkillPath AI Learning Track"}
                </strong>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {skillpath.hasGenerated
                    ? `${spDone}/${spTotal} modules completed (${skillpath.level})`
                    : "Chat with SkillPath AI to design your custom roadmap"}
                </div>
              </div>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ flex: "0 0 auto", padding: "7px 14px" }}
                onClick={() => navigateTo("skillpath")}
              >
                Open SkillPath AI &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
