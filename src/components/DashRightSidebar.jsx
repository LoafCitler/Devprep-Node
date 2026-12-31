import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { buildGeneralAgentReply, callDevPrepAI } from "../lib/aiClient";
import AiChatBubble from "./AiChatBubble";

const MENTOR_CHIPS = [
  "Explain this concept",
  "Help with my code",
  "Suggest a learning path",
  "Give me a practice problem",
];

export default function DashRightSidebar() {
  const {
    user,
    userProfile,
    currentView,
    activityAnalytics,
    arenaProblems,
    skillpath,
    savedCount,
    contestsBundle,
    activeHackathons,
    tfListings,
    tfAppliedMap,
    openOppModal,
    navigateTo,
  } = useApp();

  const fullName = user?.name || userProfile?.name || "Developer";
  const firstName = fullName.split(" ")[0] || "Developer";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, busy]);

  const sendMentor = async (promptText) => {
    const clean = String(promptText || "").trim();
    if (!clean) return;
    if (clean === "Open SkillPath AI") {
      navigateTo("skillpath");
      return;
    }
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setMessages((prev) => [...prev, { role: "user", text: clean }]);
    setBusy(true);

    const live = await callDevPrepAI({
      chatInput: clean,
      section: "mentor",
      userName: fullName,
      context: { currentView },
      signal: ctrl.signal,
    });

    if (ctrl.signal.aborted) return;
    setBusy(false);

    if (live.ok) {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: live.data.reply,
          replies: Array.isArray(live.data.quickReplies) ? live.data.quickReplies : [],
        },
      ]);
      return;
    }

    const fallback = buildGeneralAgentReply(clean, fullName);
    setMessages((prev) => [...prev, { role: "ai", text: fallback.text, replies: fallback.replies || [] }]);
  };

  const stopMentor = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBusy(false);
    setMessages((prev) => [...prev, { role: "ai", text: "⏹ Stopped.", replies: [] }]);
  };

  const solvedCount = arenaProblems.filter((p) => p.solved).length;
  const modulesDone = (skillpath.modules || []).filter((m) => m.done).length;
  const interviewsDone = activityAnalytics?.interviewsCompleted || 0;
  const joinedContests =
    Number(contestsBundle?.performance?.totalJoined || 0) +
    Number(contestsBundle?.performance?.totalCompleted || 0);
  const myListings = tfListings.filter((item) => item.isMine);
  const myTeamCount =
    myListings.length + Object.values(tfAppliedMap || {}).filter(Boolean).length;
  const deadlines = [
    ...(contestsBundle?.contests || [])
      .filter((c) => c.status === "upcoming" || c.status === "live")
      .slice(0, 2)
      .map((c) => ({
        id: `c-${c.id || c.name}`,
        title: c.name,
        sub: new Date(c.startTimeMs).toLocaleDateString([], { day: "numeric", month: "short" }),
        pill: c.status === "live" ? "Live Now" : "Contest",
        onClick: () => navigateTo("arena-contests"),
      })),
    ...activeHackathons.slice(0, 2).map((h) => ({
      id: `h-${h.id}`,
      title: h.title,
      sub: h.timeline || h.status || "Live Now",
      pill: h.status || "Open",
      onClick: () => openOppModal(h, true),
    })),
  ];

  return (
    <aside className="dash-right-col" id="dash-right-sidebar" aria-label="Dashboard Status Sidebar">
      <div className="dash-widget">
        <div className="dw-head">
          <h3>Your Progress</h3>
          <span className="streak-pill" id="dw-streak-pill">
            {activityAnalytics?.streakDays || 0} Day Streak
          </span>
        </div>
        <div className="dw-stats-grid">
          <div className="dw-stat">
            <strong id="dw-courses-val">{modulesDone + interviewsDone}</strong>
            <span>Modules &amp; Mocks</span>
          </div>
          <div className="dw-stat">
            <strong id="dw-solved-val">{solvedCount}</strong>
            <span>Problems Solved</span>
          </div>
          <div className="dw-stat">
            <strong id="dw-hacks-val">{savedCount + joinedContests}</strong>
            <span>Saved / Contests</span>
          </div>
          <div className="dw-stat">
            <strong id="dw-teams-val">{myTeamCount}</strong>
            <span>Team Activity</span>
          </div>
        </div>
      </div>

      <div className="dash-widget">
        <div className="dw-head">
          <h3>Upcoming Deadlines</h3>
          <button type="button" className="dash-view-all" onClick={() => navigateTo("opportunities")}>
            View All &rarr;
          </button>
        </div>
        <div className="dw-deadlines" id="dw-deadlines-list">
          {deadlines.length === 0 ? (
            <div className="dl-row">
              <div>
                <strong>No live deadlines yet</strong>
                <span>Live sync</span>
              </div>
            </div>
          ) : (
            deadlines.map((d) => (
              <div
                key={d.id}
                className="dl-row"
                style={{ cursor: "pointer" }}
                onClick={d.onClick}
              >
                <div>
                  <strong>{d.title}</strong>
                  <span>{d.sub}</span>
                </div>
                <span className={`dl-pill${/live/i.test(d.pill) ? " red" : /closing/i.test(d.pill) ? " orange" : " green"}`}>
                  {d.pill}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="dash-widget">
        <div className="dw-head">
          <h3>My TeamForge</h3>
          <button type="button" className="dash-view-all" onClick={() => navigateTo("teamforge")}>
            Manage &rarr;
          </button>
        </div>
        <div className="dash-tf-status-list" id="dash-tf-status-list">
          {myListings.length === 0 ? (
            <div className="dash-tf-empty">
              <span>No team listings yet.</span>
              <button
                type="button"
                className="dash-tf-create-link"
                onClick={() => navigateTo("teamforge:teams")}
              >
                + Add Listing
              </button>
            </div>
          ) : (
            myListings.slice(0, 2).map((item) => {
              const joined = Math.max(1, Number(item.currentMembers || 1));
              const max = Math.max(joined, Number(item.maxMembers || 4));
              const remaining = Math.max(0, max - joined);
              const pct = Math.min(100, Math.round((joined / max) * 100));
              const pillCls = remaining === 0 ? "dl-pill" : remaining === 1 ? "dl-pill orange" : "dl-pill green";
              const slotCount = Math.min(max, 8);
              return (
                <div
                  key={item.id}
                  className="dash-tf-row"
                  onClick={() => navigateTo("teamforge:teams")}
                >
                  <div className="dash-tf-row-top">
                    <div className="dash-tf-title-group">
                      <strong title={item.project}>{item.project}</strong>
                      <span className="dash-tf-hack" title={item.hackathon}>{item.hackathon}</span>
                    </div>
                    <span className={pillCls}>{remaining === 0 ? "Full" : `${remaining} left`}</span>
                  </div>
                  <div className="tf-progress-track">
                    <div className={`tf-progress-fill${remaining === 0 ? " full" : ""}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="dash-tf-meta">
                    <span className="dash-tf-slots">
                      {Array.from({ length: slotCount }, (_, i) => (
                        <span key={i} className={`dash-tf-dot${i < joined ? "" : " empty"}`} />
                      ))}
                      <span>
                        {joined}/{max} joined &bull; {remaining} left
                      </span>
                    </span>
                    <span>{Number(item.applicants || 0)} req</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="dash-widget mentor-widget-compact">
        <div className="dw-head">
          <div className="mentor-title-wrap">
            <span className="mentor-bot-ico" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="10" rx="2" />
                <circle cx="12" cy="5" r="2" />
                <path d="M12 7v4" />
              </svg>
            </span>
            <div>
              <h3>DevPrep AI Mentor</h3>
              <span className="online-status">
                <i className="online-dot" /> Online
              </span>
            </div>
          </div>
        </div>

        <div className="mentor-chat-log" id="mentor-chat-log" ref={logRef}>
          <div className="mentor-bubble" id="mentor-greeting-bubble">
            Hey {firstName}! &#128075; What would you like to learn today?
          </div>
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="mentor-bubble user">
                {m.text}
              </div>
            ) : (
              <AiChatBubble
                key={i}
                className="mentor-bubble"
                text={m.text}
                quickReplies={m.replies || []}
                onReplyClick={sendMentor}
              />
            )
          )}
          {busy && <AiChatBubble className="mentor-bubble" typing />}
        </div>

        <div className="mentor-chips">
          {MENTOR_CHIPS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="mentor-chip"
              onClick={() => sendMentor(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          className="mentor-input-row"
          id="mentor-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!input.trim()) return;
            const text = input.trim();
            setInput("");
            sendMentor(text);
          }}
        >
          <input
            type="text"
            id="mentor-input"
            placeholder="Ask me anything..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          {busy ? (
            <button type="button" className="ai-stop-btn" id="mentor-stop-btn" title="Stop generating" onClick={stopMentor}>
              &#9632; Stop
            </button>
          ) : (
            <button type="submit" className="mentor-send-btn" id="mentor-send-btn" aria-label="Send message">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          )}
        </form>
      </div>
    </aside>
  );
}
