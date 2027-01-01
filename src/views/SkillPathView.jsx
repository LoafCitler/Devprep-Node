import { useEffect, useRef, useState } from "react";
import AiChatBubble from "../components/AiChatBubble";
import { useApp } from "../context/AppContext";
import {
  buildCustomModules,
  buildGeneralAgentReply,
  callDevPrepAI,
  detectLevelAndTimeline,
  extractSkillTopic,
  isHinglishText,
} from "../lib/aiClient";

const STARTER_CHIPS = [
  "I want to learn Full-Stack Web Development from scratch",
  "Prepare me for DSA and coding interviews in 6 weeks",
  "I want to learn Python and AI Machine Learning",
  "Build an Android app development roadmap with Kotlin",
];

function makeRoadmapId() {
  return `rm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function SkillPathView() {
  const { user, userProfile, skillpath, persistSkillPath, showToast } = useApp();
  const fullName = user?.name || userProfile?.name || "Developer";
  const firstName = fullName.split(" ")[0] || "Developer";

  const skillpathRef = useRef(skillpath);
  skillpathRef.current = skillpath;

  const roadmaps = Array.isArray(skillpath.roadmaps) ? skillpath.roadmaps : [];
  const activeRoadmap = roadmaps.find((r) => r.id === skillpath.activeId) || roadmaps[0] || null;
  const hasActive = Boolean(activeRoadmap);

  const makeWelcome = () => ({
    role: "ai",
    text: `Hey ${firstName}! 👋 Tell me what skill or career goal you want to learn (English or Hinglish) — e.g. Full-Stack Web Dev, DSA for placements, Python AI/ML, or Android.`,
    replies: ["Full-Stack Web Development", "DSA & Coding Interviews", "Python, AI & Machine Learning"],
  });

  const [messages, setMessages] = useState([makeWelcome()]);
  const [pendingTopic, setPendingTopic] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualDetail, setManualDetail] = useState("");
  const [showNewCustom, setShowNewCustom] = useState(false);
  const [newCustomTitle, setNewCustomTitle] = useState("");
  const streamRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [messages, busy]);

  const stageLabel = hasActive
    ? "Path Generated ✓"
    : pendingTopic
      ? "Step 2: Level & Timeline"
      : "Step 1: Chat";

  const upsertAiRoadmap = async ({ title, level, timeline, modules }) => {
    const latest = skillpathRef.current || {};
    const list = Array.isArray(latest.roadmaps) ? latest.roadmaps : [];
    const current = list.find((r) => r.id === latest.activeId) || list[0] || null;
    const cleanTitle = String(title || "Custom Learning Path").trim() || "Custom Learning Path";
    const normModules = (Array.isArray(modules) ? modules : []).map((m) => ({
      title: m.title || "Module",
      detail: m.detail || "",
      done: Boolean(m.done),
    }));
    const nowIso = new Date().toISOString();

    if (current && current.source === "ai" && current.title.trim().toLowerCase() === cleanTitle.toLowerCase()) {
      const updated = list.map((r) =>
        r.id === current.id
          ? {
              ...r,
              title: cleanTitle,
              level: level || r.level || "Beginner",
              timeline: timeline || r.timeline || "4 Weeks",
              modules: normModules,
              updatedAt: nowIso,
            }
          : r
      );
      await persistSkillPath({ roadmaps: updated, activeId: current.id });
      return cleanTitle;
    }

    const newEntry = {
      id: makeRoadmapId(),
      title: cleanTitle,
      level: level || "Beginner",
      timeline: timeline || "4 Weeks",
      source: "ai",
      modules: normModules,
      updatedAt: nowIso,
    };
    await persistSkillPath({ roadmaps: [...list, newEntry], activeId: newEntry.id });
    return cleanTitle;
  };

  const generateRoadmap = async (topicText, detailsText = "") => {
    const { level, timeline } = detectLevelAndTimeline(`${topicText} ${detailsText}`);
    const built = buildCustomModules(topicText, level, timeline);
    setPendingTopic("");
    await upsertAiRoadmap({
      title: built.title,
      level,
      timeline,
      modules: built.modules,
    });
    setMessages((prev) => [
      ...prev,
      {
        role: "ai",
        text: `Your **${built.title}** roadmap (${level} • ${timeline}) is ready on the right! Check off each module as you complete it, or add custom milestones below.`,
        replies: ["Quiz me", "Build another roadmap"],
      },
    ]);
    showToast(`Generated ${built.title} roadmap!`);
  };

  const sendMessage = async (rawText) => {
    const text = String(rawText || "").trim();
    if (!text) return;
    if (text === "Build another roadmap") {
      handleReset();
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setBusy(true);

    const live = await callDevPrepAI({
      chatInput: text,
      section: "skillpath",
      userName: fullName,
      context: {
        pendingTopic,
        hasGenerated: skillpath.hasGenerated,
        currentRoadmap: skillpath.title,
      },
      signal: ctrl.signal,
    });

    if (ctrl.signal.aborted) return;
    setBusy(false);

    if (live.ok) {
      const ai = live.data;
      if (ai.roadmap && Array.isArray(ai.roadmap.modules) && ai.roadmap.modules.length > 0) {
        setPendingTopic("");
        await upsertAiRoadmap({
          title: ai.roadmap.title || "Custom Learning Path",
          level: ai.roadmap.level || "Beginner",
          timeline: ai.roadmap.timeline || "4 Weeks",
          modules: ai.roadmap.modules,
        });
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: ai.reply,
          replies: Array.isArray(ai.quickReplies) ? ai.quickReplies : [],
        },
      ]);
      return;
    }

    // Offline conversational flow
    const hinglish = isHinglishText(text);
    if (pendingTopic) {
      await generateRoadmap(pendingTopic, text);
      return;
    }

    const topic = extractSkillTopic(text);
    if (topic) {
      if (/\d+\s*(week|month|day)|beginner|intermediate|advanced|scratch/i.test(text)) {
        await generateRoadmap(topic, text);
      } else {
        setPendingTopic(topic);
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            text: hinglish
              ? `Great choice — **${topic}**! Aapka current level kya hai (**Beginner / Intermediate / Advanced**) aur kitne time mein complete karna hai (e.g. **4 Weeks**)?`
              : `Great choice — **${topic}**! What's your current level (**Beginner / Intermediate / Advanced**) and target timeline (e.g. **4 Weeks**)?`,
            replies: ["Beginner • 4 Weeks", "Intermediate • 6 Weeks", "Beginner • 8 Weeks"],
          },
        ]);
      }
      return;
    }

    const fallback = buildGeneralAgentReply(text, fullName);
    setMessages((prev) => [...prev, { role: "ai", text: fallback.text, replies: fallback.replies || [] }]);
  };

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBusy(false);
    setMessages((prev) => [...prev, { role: "ai", text: "⏹ Stopped.", replies: [] }]);
  };

  const handleReset = () => {
    setPendingTopic("");
    setMessages([makeWelcome()]);
    if (roadmaps.length > 0) {
      showToast("Started a new chat — your saved roadmaps are kept on the right.");
    }
  };

  const handleSwitchRoadmap = async (id) => {
    if (!id || id === activeRoadmap?.id) return;
    await persistSkillPath({ roadmaps, activeId: id });
  };

  const handleRemoveRoadmap = async () => {
    if (!activeRoadmap) return;
    if (!window.confirm(`Remove "${activeRoadmap.title}" roadmap?`)) return;
    const remaining = roadmaps.filter((r) => r.id !== activeRoadmap.id);
    const nextActive = remaining[0] || null;
    await persistSkillPath({ roadmaps: remaining, activeId: nextActive?.id || null });
    showToast(
      nextActive
        ? `Removed "${activeRoadmap.title}" — switched to "${nextActive.title}".`
        : `Removed "${activeRoadmap.title}" roadmap.`
    );
  };

  const updateActiveModules = async (nextModules) => {
    if (!activeRoadmap) return;
    const nextRoadmaps = roadmaps.map((r) =>
      r.id === activeRoadmap.id
        ? { ...r, modules: nextModules, updatedAt: new Date().toISOString() }
        : r
    );
    await persistSkillPath({ roadmaps: nextRoadmaps, activeId: activeRoadmap.id });
  };

  const toggleModuleDone = async (idx) => {
    if (!activeRoadmap) return;
    const nextModules = (activeRoadmap.modules || []).map((m, i) => (i === idx ? { ...m, done: !m.done } : m));
    await updateActiveModules(nextModules);
  };

  const removeModule = async (idx) => {
    if (!activeRoadmap) return;
    const nextModules = (activeRoadmap.modules || []).filter((_, i) => i !== idx);
    await updateActiveModules(nextModules);
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    const title = manualTitle.trim();
    if (!title || !activeRoadmap) return;
    const nextModules = [
      ...(activeRoadmap.modules || []),
      { title, detail: manualDetail.trim() || "Custom milestone", done: false },
    ];
    await updateActiveModules(nextModules);
    setManualTitle("");
    setManualDetail("");
    showToast("Module added to your roadmap.");
  };

  const handleCreateCustomRoadmap = async (e) => {
    e?.preventDefault();
    const title = newCustomTitle.trim() || (roadmaps.length > 0 ? `My Custom Roadmap ${roadmaps.length + 1}` : "My Custom Roadmap");
    const newEntry = {
      id: makeRoadmapId(),
      title,
      level: "Custom",
      timeline: "Self-Paced",
      source: "custom",
      modules: [{ title: "Week 1: Core Foundations", detail: "Edit or add modules below.", done: false }],
      updatedAt: new Date().toISOString(),
    };
    await persistSkillPath({ roadmaps: [...roadmaps, newEntry], activeId: newEntry.id });
    setNewCustomTitle("");
    setShowNewCustom(false);
    showToast(`Created "${title}" roadmap.`);
  };

  const modules = activeRoadmap?.modules || [];
  const doneCount = modules.filter((m) => m.done).length;
  const pct = modules.length ? Math.round((doneCount / modules.length) * 100) : 0;

  return (
    <div className="dash-panel active-dash-panel" id="view-skillpath">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner sp-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">SkillPath AI &bull; Conversational Path Builder</span>
            <h1>Talk to SkillPath AI &amp; Build Your Custom Roadmap</h1>
            <p>Tell the AI Agent what you want to learn — no pre-made path until you chat and design yours.</p>
          </div>
          <div className="sp-banner-actions">
            <button type="button" className="dash-signout-btn" id="sp-reset-btn" onClick={handleReset}>
              New Conversation
            </button>
          </div>
        </div>

        <div className="sp-workspace-grid">
          <div className="dash-widget sp-chat-card">
            <div className="dw-head sp-chat-head">
              <div className="mentor-title-wrap">
                <span className="mentor-bot-ico" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z" />
                  </svg>
                </span>
                <div>
                  <h3>SkillPath AI Agent</h3>
                  <span className="online-status">
                    <i className="online-dot" /> Ready to plan your roadmap
                  </span>
                </div>
              </div>
              <span className="dq-badge neutral" id="sp-agent-stage">
                {stageLabel}
              </span>
            </div>

            <div className="sp-chat-stream" id="sp-chat-messages" aria-live="polite" ref={streamRef}>
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="sp-msg user">
                    {m.text}
                  </div>
                ) : (
                  <AiChatBubble
                    key={i}
                    className="sp-msg agent"
                    text={m.text}
                    quickReplies={m.replies || []}
                    onReplyClick={sendMessage}
                  />
                )
              )}
              {busy && <AiChatBubble className="sp-msg agent" typing />}
            </div>

            {(!hasActive || messages.length <= 1) && (
              <div className="sp-quick-prompts" id="sp-starter-chips">
                {STARTER_CHIPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="mentor-chip"
                    onClick={() => sendMessage(prompt)}
                  >
                    {prompt.split(" ").slice(0, 4).join(" ")}...
                  </button>
                ))}
              </div>
            )}

            <form
              className="sp-chat-input-bar"
              id="sp-chat-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim()) return;
                const val = input.trim();
                setInput("");
                sendMessage(val);
              }}
            >
              <input
                type="text"
                id="sp-chat-input"
                placeholder="Type what you want to learn (e.g. React, Python, DSA, System Design)..."
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              {busy ? (
                <button type="button" className="ai-stop-btn" id="sp-stop-btn" title="Stop generating" onClick={handleStop}>
                  &#9632; Stop
                </button>
              ) : (
                <button type="submit" className="sp-send-btn" id="sp-send-btn" aria-label="Send message to SkillPath AI">
                  <span>Send</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              )}
            </form>
          </div>

          <div className="dash-widget sp-roadmap-card">
            {hasActive && (
              <div className="sp-switcher-wrap">
                <div className="sp-switcher-head">
                  <span className="sp-switcher-label">Saved Roadmaps ({roadmaps.length})</span>
                  <button
                    type="button"
                    className="sp-new-rm-btn"
                    onClick={() => setShowNewCustom((v) => !v)}
                  >
                    {showNewCustom ? "Cancel" : "+ New Custom"}
                  </button>
                </div>

                {showNewCustom && (
                  <form className="sp-new-custom-form" onSubmit={handleCreateCustomRoadmap}>
                    <input
                      type="text"
                      className="lc-select"
                      placeholder="Roadmap name (e.g. System Design Prep)"
                      value={newCustomTitle}
                      onChange={(e) => setNewCustomTitle(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn-opp-pri" style={{ flex: "0 0 auto", padding: "6px 12px" }}>
                      Create
                    </button>
                  </form>
                )}

                <div className="sp-switcher-list" role="tablist" aria-label="Saved roadmaps">
                  {roadmaps.map((rm) => {
                    const rmMods = Array.isArray(rm.modules) ? rm.modules : [];
                    const rmDone = rmMods.filter((m) => m.done).length;
                    const isActive = rm.id === activeRoadmap?.id;
                    return (
                      <button
                        key={rm.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`sp-rm-pill${isActive ? " active" : ""}`}
                        onClick={() => handleSwitchRoadmap(rm.id)}
                        title={`${rm.title} (${rm.source === "custom" ? "Custom" : "AI"})`}
                      >
                        <span className="sp-rm-pill-title">{rm.title}</span>
                        <span className="sp-rm-pill-meta">
                          {rm.source === "custom" ? "Custom" : "AI"} &bull; {rmDone}/{rmMods.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!hasActive ? (
              <div className="sp-empty-state" id="sp-empty-state">
                <div className="sp-empty-ico" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="6" cy="6" r="3" />
                    <circle cx="18" cy="18" r="3" />
                    <path d="M6 9v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3" />
                  </svg>
                </div>
                <h3>No Learning Path Generated Yet</h3>
                <p>
                  Chat with the <strong>SkillPath AI Agent</strong> on the left to build a tailored roadmap, or
                  design your own custom roadmap manually.
                </p>
                <button
                  type="button"
                  className="btn-opp-sec"
                  id="sp-manual-start-btn"
                  style={{ marginTop: 10, flex: "0 0 auto" }}
                  onClick={handleCreateCustomRoadmap}
                >
                  + Build Custom Roadmap Manually
                </button>
              </div>
            ) : (
              <div className="sp-generated-path" id="sp-generated-path">
                <div className="sp-path-header">
                  <div>
                    <div className="sp-path-badges">
                      <span className="dq-badge neutral" id="sp-path-meta">
                        {activeRoadmap.level} &bull; {activeRoadmap.timeline}
                      </span>
                      <span className="sp-source-tag">
                        {activeRoadmap.source === "custom" ? "Custom" : "AI Generated"}
                      </span>
                    </div>
                    <h3 id="sp-path-title">{activeRoadmap.title || "Your Custom Learning Path"}</h3>
                  </div>
                  <div className="sp-path-header-actions">
                    <span className="sp-progress-pill" id="sp-progress-pct">
                      {pct}% Done
                    </span>
                    <button
                      type="button"
                      className="sp-rm-remove-btn"
                      id="sp-remove-roadmap-btn"
                      title="Remove current roadmap"
                      onClick={handleRemoveRoadmap}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="sp-progress-bar">
                  <div className="sp-progress-fill" id="sp-progress-fill" style={{ width: `${pct}%` }} />
                </div>

                <div className="sp-modules-list" id="sp-modules-list">
                  {modules.map((m, idx) => (
                    <div key={idx} className={`sp-module-item${m.done ? " done" : ""}`}>
                      <div className="sp-mod-top">
                        <strong>{m.title}</strong>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="sp-mod-btn"
                            onClick={() => toggleModuleDone(idx)}
                          >
                            {m.done ? "Completed ✓" : "Mark Done"}
                          </button>
                          <button
                            type="button"
                            className="sp-mod-btn"
                            title="Remove module"
                            style={{ padding: "4px 9px" }}
                            onClick={() => removeModule(idx)}
                          >
                            &times;
                          </button>
                        </div>
                      </div>
                      {m.detail && <p className="sp-mod-sub">{m.detail}</p>}
                    </div>
                  ))}
                </div>

                <form
                  id="sp-add-mod-form"
                  style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}
                  onSubmit={handleAddModule}
                >
                  <input
                    type="text"
                    id="sp-add-mod-title"
                    className="lc-select"
                    style={{ flex: 1, minWidth: 150 }}
                    placeholder="Add your own module (e.g. Graph DP)"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                  />
                  <input
                    type="text"
                    id="sp-add-mod-detail"
                    className="lc-select"
                    style={{ flex: 1, minWidth: 160 }}
                    placeholder="Short goal / notes (optional)"
                    value={manualDetail}
                    onChange={(e) => setManualDetail(e.target.value)}
                  />
                  <button type="submit" className="btn-opp-pri" style={{ flex: "0 0 auto", padding: "7px 14px" }}>
                    + Add Module
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
