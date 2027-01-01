import { useEffect, useMemo, useRef, useState } from "react";
import AiChatBubble from "../components/AiChatBubble";
import SearchInput from "../components/SearchInput";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { STORAGE_KEYS } from "../lib/constants";
import { callDevPrepAI } from "../lib/aiClient";
import { safeHttpUrl } from "../lib/format";
import { handleCodeEditorKeyDown } from "../lib/codeEditor";

const TOPIC_PILLS = [
  "all",
  "Array",
  "String",
  "Hash Table",
  "Two Pointers",
  "Sliding Window",
  "Stack",
  "Linked List",
  "Binary Search",
  "Tree",
  "Graph",
  "DP",
  "Backtracking",
  "Heap",
];

export default function ArenaPracticeView() {
  const {
    user,
    userProfile,
    appSettings,
    hasAuthSession,
    activityAnalytics,
    arenaProblems,
    setArenaProblems,
    arenaStars,
    arenaSubmissions,
    setArenaSubmissions,
    arenaNotes,
    setArenaNotes,
    arenaCodeDrafts,
    setArenaCodeDrafts,
    trackedQuestions,
    setTrackedQuestions,
    activeArenaProblemId,
    setActiveArenaProblemId,
    toggleArenaStar,
    showToast,
  } = useApp();

  const [mode, setMode] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEYS.ARENA_MODE);
      if (saved === "problems" || saved === "tracker") return saved;
      if (saved === "ide" && activeArenaProblemId) return "ide";
    } catch {
      // ignore
    }
    return "problems";
  }); // problems | tracker | ide

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEYS.ARENA_MODE,
        mode === "ide" && !activeArenaProblemId ? "problems" : mode
      );
    } catch {
      // ignore
    }
  }, [mode, activeArenaProblemId]);
  const [search, setSearch] = useState("");
  const [diffFilter, setDiffFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Tracker filters
  const [trkSearch, setTrkSearch] = useState("");
  const [trkPlatform, setTrkPlatform] = useState("all");
  const [trkStatus, setTrkStatus] = useState("all");

  // IDE state
  const [lang, setLang] = useState(appSettings.defaultLang || "javascript");
  useEffect(() => {
    if (appSettings.defaultLang) {
      setLang(appSettings.defaultLang);
    }
  }, [appSettings.defaultLang]);
  const [descTab, setDescTab] = useState("description");
  const [consoleTab, setConsoleTab] = useState("testcase");
  const [running, setRunning] = useState(false);
  const [judgeResult, setJudgeResult] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [timerSec, setTimerSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef(null);

  const [aiMsgs, setAiMsgs] = useState([]);
  const [aiInput, setAiInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackerForm, setTrackerForm] = useState({
    id: null,
    title: "",
    platform: "LeetCode",
    difficulty: "Medium",
    topics: "Arrays",
    problemUrl: "",
    revisionStatus: "Need Revision",
    description: "",
  });

  const activeProblem = useMemo(
    () => arenaProblems.find((p) => String(p.id) === String(activeArenaProblemId)) || null,
    [arenaProblems, activeArenaProblemId]
  );

  useEffect(() => {
    if (activeArenaProblemId && activeProblem) {
      setMode("ide");
      setNoteDraft(arenaNotes[activeProblem.id] || "");
      setJudgeResult(null);
      setTimerSec(0);
      setTimerRunning(true);
      setAiMsgs([
        {
          role: "ai",
          text: `Need a hint for **${activeProblem.title}**? Ask for intuition, edge cases, or time/space complexity!`,
          replies: ["Give me a hint", "Explain approach", "Time complexity"],
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeArenaProblemId, activeProblem?.id]);

  useEffect(() => {
    if (!timerRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [timerRunning]);

  const topicCounts = useMemo(() => {
    const out = { all: arenaProblems.length };
    TOPIC_PILLS.slice(1).forEach((t) => {
      out[t] = arenaProblems.filter((p) =>
        (p.topics || []).some((pt) => pt.toLowerCase().includes(t.toLowerCase()))
      ).length;
    });
    return out;
  }, [arenaProblems]);

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return arenaProblems.filter((p) => {
      const matchTopic =
        topicFilter === "all" ||
        (p.topics || []).some((t) => t.toLowerCase().includes(topicFilter.toLowerCase()));
      const matchDiff = diffFilter === "all" || p.difficulty === diffFilter;
      const matchStatus =
        statusFilter === "all" || (statusFilter === "solved" ? p.solved : !p.solved);
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.topics || []).some((t) => t.toLowerCase().includes(q));
      return matchTopic && matchDiff && matchStatus && matchSearch;
    });
  }, [arenaProblems, search, diffFilter, statusFilter, topicFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProblems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageItems = filteredProblems.slice(startIdx, startIdx + pageSize);

  const filteredTracker = useMemo(() => {
    const q = trkSearch.trim().toLowerCase();
    return trackedQuestions.filter((item) => {
      const matchPlat = trkPlatform === "all" || item.platform === trkPlatform;
      const matchStat = trkStatus === "all" || item.revisionStatus === trkStatus;
      const hay = `${item.title || ""} ${item.platform || ""} ${(item.topics || []).join(" ")} ${item.description || ""}`.toLowerCase();
      return matchPlat && matchStat && (!q || hay.includes(q));
    });
  }, [trackedQuestions, trkSearch, trkPlatform, trkStatus]);

  const draftKey = activeProblem ? `${activeProblem.id}:${lang}` : "";
  const currentCode = activeProblem
    ? arenaCodeDrafts[draftKey] ?? activeProblem.starter?.[lang] ?? ""
    : "";

  const openProblem = (prob) => {
    setActiveArenaProblemId(String(prob.id));
    setMode("ide");
    setDescTab("description");
    setConsoleTab("testcase");
  };

  const openRandom = () => {
    const pool = filteredProblems.length ? filteredProblems : arenaProblems;
    if (pool.length) openProblem(pool[Math.floor(Math.random() * pool.length)]);
  };

  const stepProblem = (delta) => {
    if (!activeProblem) return;
    const idx = arenaProblems.findIndex((p) => p.id === activeProblem.id);
    if (idx !== -1) openProblem(arenaProblems[(idx + delta + arenaProblems.length) % arenaProblems.length]);
  };

  const handleJudge = async (isSubmit) => {
    if (!activeProblem) return;
    setConsoleTab("result");
    setRunning(true);
    setJudgeResult(null);
    if (hasAuthSession) {
      const res = await apiRequest("/api/arena/submit", {
        method: "POST",
        body: { problemId: activeProblem.id, language: lang, code: currentCode, isSubmit },
      });
      setRunning(false);
      if (res.ok && res.data) {
        const results = Array.isArray(res.data.results) ? res.data.results : [];
        const compileErr = res.data.compileErr || null;
        const allPassed = !compileErr && results.length > 0 && results.every((r) => r.passed);
        setJudgeResult({ compileErr, results, runtimeMs: res.data.runtimeMs || 24, allPassed, isSubmit });
        if (isSubmit) {
          setArenaSubmissions((prev) => ({
            ...prev,
            [activeProblem.id]: [
              {
                verdict: compileErr ? "Error" : allPassed ? "Accepted" : "Wrong Answer",
                accepted: allPassed,
                lang,
                runtime: res.data.runtimeMs || 24,
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              },
              ...(prev[activeProblem.id] || []),
            ],
          }));
          if (allPassed) {
            setArenaProblems((prev) =>
              prev.map((p) => (p.id === activeProblem.id ? { ...p, solved: true } : p))
            );
            showToast(`Accepted! ${activeProblem.title} marked Solved ✓`);
          }
        }
        return;
      }
    }
    setRunning(false);
    setJudgeResult({
      compileErr: "Sign in to execute your solution in the secure DevPrep sandbox.",
      results: [],
      runtimeMs: 0,
      allPassed: false,
      isSubmit,
    });
  };

  const handleSaveNote = async () => {
    if (!activeProblem) return;
    setArenaNotes((prev) => ({ ...prev, [activeProblem.id]: noteDraft }));
    if (hasAuthSession) {
      await apiRequest("/api/arena/notes", {
        method: "PUT",
        body: { problemId: activeProblem.id, note: noteDraft },
      });
    }
    showToast("Notes saved ✓");
  };

  const sendAiMsg = async (rawText) => {
    const text = String(rawText || "").trim();
    if (!text || !activeProblem) return;
    setAiMsgs((prev) => [...prev, { role: "user", text }]);
    setAiBusy(true);
    const live = await callDevPrepAI({
      chatInput: text,
      section: "arena",
      userName: user?.name || userProfile?.name || "Developer",
      context: { problemTitle: activeProblem.title, difficulty: activeProblem.difficulty, language: lang, code: currentCode.slice(0, 1200) },
    });
    setAiBusy(false);
    setAiMsgs((prev) => [
      ...prev,
      {
        role: "ai",
        text: live.ok
          ? live.data.reply
          : `Think about the key constraint for **${activeProblem.title}**. Can hashing or two pointers optimize brute force?`,
        replies: live.ok ? live.data.quickReplies || [] : [],
      },
    ]);
  };

  const handleSaveTracker = async (e) => {
    e.preventDefault();
    const payload = {
      title: trackerForm.title.trim(),
      platform: trackerForm.platform,
      difficulty: trackerForm.difficulty,
      topics: String(trackerForm.topics || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      problemUrl: trackerForm.problemUrl.trim(),
      revisionStatus: trackerForm.revisionStatus,
      description: trackerForm.description.trim(),
    };
    const isEdit = Boolean(trackerForm.id);
    const res = isEdit
      ? await apiRequest(`/api/arena/tracker/${encodeURIComponent(trackerForm.id)}`, { method: "PUT", body: payload })
      : await apiRequest("/api/arena/tracker", { method: "POST", body: payload });
    if (res.ok && res.data?.question) {
      const saved = res.data.question;
      setTrackedQuestions((prev) =>
        isEdit ? prev.map((x) => (x.id === trackerForm.id ? saved : x)) : [saved, ...prev]
      );
      showToast(isEdit ? "Tracked question updated ✓" : "Question added to tracker ✓");
      setTrackerOpen(false);
    } else {
      showToast(res.data?.error || "Sign in to save tracked questions.");
    }
  };

  const toggleTrackerRevision = async (item) => {
    const nextStatus = item.revisionStatus === "Revised" ? "Need Revision" : "Revised";
    const res = await apiRequest(`/api/arena/tracker/${encodeURIComponent(item.id)}`, {
      method: "PUT",
      body: { revisionStatus: nextStatus },
    });
    if (res.ok && res.data?.question) {
      setTrackedQuestions((prev) => prev.map((x) => (x.id === item.id ? res.data.question : x)));
      showToast(nextStatus === "Revised" ? "Marked Revised ✓" : "Moved to Need Revision");
    }
  };

  const handleDeleteTracker = async (item) => {
    if (!window.confirm(`Remove "${item.title}" from Question Tracker?`)) return;
    if (hasAuthSession) {
      await apiRequest(`/api/arena/tracker/${encodeURIComponent(item.id)}`, { method: "DELETE" });
    }
    setTrackedQuestions((prev) => prev.filter((x) => x.id !== item.id));
    showToast("Removed from Question Tracker.");
  };

  const solvedAll = arenaProblems.filter((p) => p.solved).length;
  const totalAll = Math.max(1, arenaProblems.length);
  const easyProbs = arenaProblems.filter((p) => p.difficulty === "Easy");
  const medProbs = arenaProblems.filter((p) => p.difficulty === "Medium");
  const hardProbs = arenaProblems.filter((p) => p.difficulty === "Hard");
  const eDone = easyProbs.filter((p) => p.solved).length;
  const mDone = medProbs.filter((p) => p.solved).length;
  const hDone = hardProbs.filter((p) => p.solved).length;
  const ringCircumference = 201;
  const ringOffset = ringCircumference - (solvedAll / totalAll) * ringCircumference;

  const nowDt = new Date();
  const calDateLabel = nowDt.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  const firstDow = new Date(nowDt.getFullYear(), nowDt.getMonth(), 1).getDay();
  const daysInMonth = new Date(nowDt.getFullYear(), nowDt.getMonth() + 1, 0).getDate();
  const todayNum = nowDt.getDate();
  const realStreak = Number(activityAnalytics?.streakDays || 0);

  const openDailyChallenge = () => {
    if (!arenaProblems.length) return;
    const dayIdx = (nowDt.getFullYear() * 366 + nowDt.getMonth() * 31 + todayNum) % arenaProblems.length;
    openProblem(arenaProblems[dayIdx]);
  };

  const fmtTimer = `${String(Math.floor(timerSec / 60)).padStart(2, "0")}:${String(timerSec % 60).padStart(2, "0")}`;

  return (
    <div className="dash-panel active-dash-panel" id="view-arena">
      {mode !== "ide" || !activeProblem ? (
        <div className="lc-problemset-page" id="arena-problemset-view">
          <div className="lc-ps-grid">
            <div className="lc-ps-main">
              <div className="opp-section-tabs" style={{ marginBottom: 14 }} role="tablist" aria-label="Coding Arena modes">
                <button
                  type="button"
                  className={`opp-tab-btn${mode === "problems" ? " active" : ""}`}
                  onClick={() => setMode("problems")}
                >
                  <span>&lt;/&gt;</span>
                  <span>Practice Problems</span>
                  <span className="opp-tab-count">{arenaProblems.length}</span>
                </button>
                <button
                  type="button"
                  className={`opp-tab-btn${mode === "tracker" ? " active" : ""}`}
                  onClick={() => setMode("tracker")}
                >
                  <span>&#128278;</span>
                  <span>Question Tracker</span>
                  <span className="opp-tab-count">{trackedQuestions.length} Tracked</span>
                </button>
              </div>

              {mode === "problems" ? (
                <div id="arena-problems-panel">
                  <div className="lc-study-row">
                    <button
                      type="button"
                      className="lc-study-card s1"
                      onClick={() => {
                        setTopicFilter("all");
                        setPage(1);
                      }}
                    >
                      <span className="lc-study-tag">Study Plan</span>
                      <strong>Top Interview 150</strong>
                      <span>Must-do List for Interview Prep</span>
                    </button>
                    <button
                      type="button"
                      className="lc-study-card s2"
                      onClick={() => {
                        setTopicFilter("Array");
                        setPage(1);
                      }}
                    >
                      <span className="lc-study-tag">75 Questions</span>
                      <strong>LeetCode 75</strong>
                      <span>Ace Coding Interview with 75 Qs</span>
                    </button>
                    <button
                      type="button"
                      className="lc-study-card s3"
                      onClick={() => {
                        setTopicFilter("String");
                        setPage(1);
                      }}
                    >
                      <span className="lc-study-tag">JavaScript</span>
                      <strong>30 Days of JS</strong>
                      <span>Learn JS basics &amp; patterns</span>
                    </button>
                  </div>

                  <div className="lc-topic-pills" id="arena-topic-pills">
                    {TOPIC_PILLS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`lc-topic-chip${topicFilter === t ? " active" : ""}`}
                        onClick={() => {
                          setTopicFilter(t);
                          setPage(1);
                        }}
                      >
                        {t === "all" ? "All Topics" : t === "DP" ? "Dynamic Programming" : t}{" "}
                        <span>{topicCounts[t] ?? 0}</span>
                      </button>
                    ))}
                  </div>

                  <div className="lc-filter-bar">
                    <div className="lc-filter-controls">
                      <select
                        className="lc-select"
                        value={diffFilter}
                        onChange={(e) => {
                          setDiffFilter(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="all">Difficulty</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                      <select
                        className="lc-select"
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="all">Status</option>
                        <option value="solved">Solved</option>
                        <option value="todo">Todo</option>
                      </select>
                      <div className="lc-search-wrap" role="search">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <SearchInput
                          name="devprep-arena-search"
                          className="lc-search-input"
                          placeholder="Search questions"
                          value={search}
                          onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button
                        type="button"
                        className="btn-opp-sec"
                        style={{ flex: "0 0 auto", padding: "6px 12px" }}
                        onClick={() => {
                          setTrackerForm({
                            id: null,
                            title: "",
                            platform: "LeetCode",
                            difficulty: "Medium",
                            topics: "Arrays",
                            problemUrl: "",
                            revisionStatus: "Need Revision",
                            description: "",
                          });
                          setTrackerOpen(true);
                        }}
                      >
                        + Track Question
                      </button>
                      <button type="button" className="lc-pick-one-btn" onClick={openRandom}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="16 3 21 3 21 8" />
                          <line x1="4" y1="20" x2="21" y2="3" />
                          <polyline points="21 16 21 21 16 21" />
                          <line x1="15" y1="15" x2="21" y2="21" />
                          <line x1="4" y1="4" x2="9" y2="9" />
                        </svg>
                        <span>Pick One</span>
                      </button>
                    </div>
                  </div>

                  <div className="lc-table-card">
                    <div className="lc-table-wrap">
                      <table className="lc-table">
                        <thead>
                          <tr>
                            <th style={{ width: 46 }}>Status</th>
                            <th>Title</th>
                            <th>Solution</th>
                            <th>Acceptance</th>
                            <th>Difficulty</th>
                            <th>Frequency</th>
                            <th style={{ width: 86 }}>Save</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageItems.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ textAlign: "center", color: "#64748b", padding: 24 }}>
                                No questions match your current filters.
                              </td>
                            </tr>
                          ) : (
                            pageItems.map((prob) => {
                              const freqLevel = prob.difficulty === "Easy" ? 3 : prob.difficulty === "Medium" ? 2 : 1;
                              const isStarred = Boolean(arenaStars[prob.id]);
                              return (
                                <tr key={prob.id} onClick={() => openProblem(prob)} style={{ cursor: "pointer" }}>
                                  <td>
                                    {prob.solved && (
                                      <span className="lc-check-done" title="Solved">
                                        &#10003;
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    <span className="lc-prob-title">{prob.title}</span>
                                    {safeHttpUrl(prob.problemUrl) && (
                                      <a
                                        href={safeHttpUrl(prob.problemUrl)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="arena-ext-link"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        Link &#8599;
                                      </a>
                                    )}
                                  </td>
                                  <td>
                                    <span className="lc-sol-ico" title="Editorial available">
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                      </svg>
                                    </span>
                                  </td>
                                  <td>{prob.acceptance || "50%"}</td>
                                  <td>
                                    <span className={`lc-diff-badge ${prob.difficulty}`}>{prob.difficulty}</span>
                                  </td>
                                  <td>
                                    <span className="lc-freq-bars" title="Interview frequency">
                                      <i className={freqLevel >= 1 ? "on" : ""} style={{ height: 5 }} />
                                      <i className={freqLevel >= 2 ? "on" : ""} style={{ height: 8 }} />
                                      <i className={freqLevel >= 3 ? "on" : ""} style={{ height: 12 }} />
                                    </span>
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className={`lc-table-save-btn${isStarred ? " saved" : ""}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleArenaStar(prob.id, prob.title);
                                      }}
                                    >
                                      {isStarred ? "★ Saved" : "☆ Save"}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="lc-pagination">
                      <span className="lc-page-info">
                        Showing {filteredProblems.length ? startIdx + 1 : 0}-
                        {Math.min(startIdx + pageSize, filteredProblems.length)} of {filteredProblems.length}
                      </span>
                      <div className="lc-page-controls">
                        <select
                          className="lc-select lc-page-size"
                          value={pageSize}
                          onChange={(e) => {
                            setPageSize(Number(e.target.value));
                            setPage(1);
                          }}
                        >
                          <option value={25}>25 / page</option>
                          <option value={50}>50 / page</option>
                          <option value={100}>All (100)</option>
                        </select>
                        <div className="lc-page-btns">
                          <button
                            type="button"
                            className="lc-page-btn"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            &lsaquo;
                          </button>
                          <button
                            type="button"
                            className="lc-page-btn"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          >
                            &rsaquo;
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="opp-toolbar" style={{ marginBottom: 14 }}>
                    <div className="opp-search-box" role="search">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <SearchInput
                        name="devprep-tracker-search"
                        placeholder="Search tracked questions..."
                        value={trkSearch}
                        onChange={(e) => setTrkSearch(e.target.value)}
                      />
                    </div>
                    <select className="lc-select" value={trkPlatform} onChange={(e) => setTrkPlatform(e.target.value)}>
                      <option value="all">All Platforms</option>
                      <option>LeetCode</option>
                      <option>Codeforces</option>
                      <option>CodeChef</option>
                      <option>GeeksforGeeks</option>
                      <option>HackerRank</option>
                    </select>
                    <select className="lc-select" value={trkStatus} onChange={(e) => setTrkStatus(e.target.value)}>
                      <option value="all">All Status</option>
                      <option value="Need Revision">Need Revision</option>
                      <option value="Revised">Revised</option>
                    </select>
                    <button
                      type="button"
                      className="btn-opp-pri"
                      style={{ flex: "0 0 auto" }}
                      onClick={() => {
                        setTrackerForm({
                          id: null,
                          title: "",
                          platform: "LeetCode",
                          difficulty: "Medium",
                          topics: "Arrays",
                          problemUrl: "",
                          revisionStatus: "Need Revision",
                          description: "",
                        });
                        setTrackerOpen(true);
                      }}
                    >
                      + Track Question
                    </button>
                  </div>

                  <div className="opp-grid">
                    {filteredTracker.length === 0 ? (
                      <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                        <h3>
                          {trackedQuestions.length === 0
                            ? "Your Cross-Platform Question Tracker is Empty"
                            : "No Tracked Questions Match Filter"}
                        </h3>
                        <p>
                          Solved a tricky question on LeetCode, GFG, Codeforces, or HackerRank? Log it here with its
                          link &amp; key trick so you never forget how to solve it.
                        </p>
                        <div className="tf-empty-actions">
                          <button type="button" className="btn-opp-pri" onClick={() => setTrackerOpen(true)}>
                            + Track Your First Question
                          </button>
                        </div>
                      </div>
                    ) : (
                      filteredTracker.map((item) => {
                        const isRevised = item.revisionStatus === "Revised";
                        return (
                          <article key={item.id} className="tracker-card">
                            <div className="tracker-card-top">
                              <span className="tracker-platform-pill">{item.platform || "LeetCode"}</span>
                              <span className={`tracker-status-pill ${isRevised ? "revised" : "need"}`}>
                                {isRevised ? "Revised ✓" : "Need Revision 🔄"}
                              </span>
                            </div>
                            <h3>{item.title}</h3>
                            <div className="tracker-meta-row">
                              <span className={`lc-diff-badge ${item.difficulty || "Medium"}`}>
                                {item.difficulty || "Medium"}
                              </span>
                              {(item.topics || []).map((t, i) => (
                                <span key={i} className="tracker-tag">
                                  {t}
                                </span>
                              ))}
                            </div>
                            <div className="tracker-notes-box">{item.description || "No notes added."}</div>
                            <div className="tracker-actions">
                              {safeHttpUrl(item.problemUrl) && (
                                <a
                                  href={safeHttpUrl(item.problemUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-opp-sec"
                                >
                                  Link &#8599;
                                </a>
                              )}
                              <button
                                type="button"
                                className="btn-opp-pri"
                                onClick={() => toggleTrackerRevision(item)}
                              >
                                {isRevised ? "Mark Need Revision" : "Mark Revised ✓"}
                              </button>
                              <button
                                type="button"
                                className="btn-opp-sec"
                                onClick={() => {
                                  setTrackerForm({
                                    ...item,
                                    topics: Array.isArray(item.topics) ? item.topics.join(", ") : item.topics || "",
                                  });
                                  setTrackerOpen(true);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-opp-sec"
                                style={{ flex: "0 0 auto" }}
                                onClick={() => handleDeleteTracker(item)}
                              >
                                &times;
                              </button>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right LeetCode Sidebar (Calendar + Session Progress Ring) */}
            <aside className="lc-ps-sidebar">
              <div className="lc-side-card">
                <div className="lc-cal-head">
                  <div>
                    <span className="lc-cal-month" id="arena-cal-date">
                      {calDateLabel}
                    </span>
                    <h3>Daily Coding Challenge</h3>
                  </div>
                  <button
                    type="button"
                    className="lc-daily-badge"
                    id="arena-daily-btn"
                    onClick={openDailyChallenge}
                  >
                    Solve Today
                  </button>
                </div>
                <div className="lc-cal-days" id="arena-cal-days" aria-hidden="true">
                  {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                    <span key={`h-${i}`}>{d}</span>
                  ))}
                  {Array.from({ length: firstDow }, (_, i) => (
                    <i key={`b-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    return (
                      <i key={`d-${day}`} className={day === todayNum ? "today" : ""}>
                        {day}
                      </i>
                    );
                  })}
                </div>
                <div className="lc-cal-foot">
                  <span className="lc-streak-txt" id="arena-streak-txt">
                    &#128293; {realStreak} {realStreak === 1 ? "Day" : "Days"} Streak
                  </span>
                  <span>Your Progress</span>
                </div>
              </div>

              <div className="lc-side-card">
                <div className="lc-prog-head">
                  <h3>Session Progress</h3>
                  <span>Coding Arena</span>
                </div>
                <div className="lc-donut-row">
                  <div className="lc-donut-wrap">
                    <svg viewBox="0 0 80 80" className="lc-donut-svg">
                      <circle cx="40" cy="40" r="32" className="lc-ring-bg" />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        className="lc-ring-fg"
                        id="lc-ring-fg"
                        style={{ strokeDasharray: ringCircumference, strokeDashoffset: ringOffset }}
                      />
                    </svg>
                    <div className="lc-donut-center">
                      <strong id="lc-stat-solved">{solvedAll}</strong>
                      <span id="lc-stat-total">/ {arenaProblems.length} Solved</span>
                    </div>
                  </div>

                  <div className="lc-diff-bars">
                    <div className="lc-bar-item">
                      <div className="lc-bar-lbl">
                        <span className="lc-easy-txt">Easy</span>
                        <b id="lc-stat-easy">
                          {eDone}/{easyProbs.length}
                        </b>
                      </div>
                      <div className="lc-bar-track">
                        <div
                          className="lc-bar-fill easy"
                          id="lc-bar-easy"
                          style={{ width: `${Math.round((eDone / Math.max(1, easyProbs.length)) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="lc-bar-item">
                      <div className="lc-bar-lbl">
                        <span className="lc-med-txt">Medium</span>
                        <b id="lc-stat-med">
                          {mDone}/{medProbs.length}
                        </b>
                      </div>
                      <div className="lc-bar-track">
                        <div
                          className="lc-bar-fill med"
                          id="lc-bar-med"
                          style={{ width: `${Math.round((mDone / Math.max(1, medProbs.length)) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="lc-bar-item">
                      <div className="lc-bar-lbl">
                        <span className="lc-hard-txt">Hard</span>
                        <b id="lc-stat-hard">
                          {hDone}/{hardProbs.length}
                        </b>
                      </div>
                      <div className="lc-bar-track">
                        <div
                          className="lc-bar-fill hard"
                          id="lc-bar-hard"
                          style={{ width: `${Math.round((hDone / Math.max(1, hardProbs.length)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        activeProblem && (
          <div className="lc-ide-wrap" id="arena-workspace-view">
            <div className="lc-ide-topbar">
              <div className="lc-ide-left">
                <button
                  type="button"
                  className="lc-nav-btn"
                  onClick={() => {
                    setTimerRunning(false);
                    setMode("problems");
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="8" y1="6" x2="21" y2="6" />
                    <line x1="8" y1="12" x2="21" y2="12" />
                    <line x1="8" y1="18" x2="21" y2="18" />
                    <line x1="3" y1="6" x2="3.01" y2="6" />
                    <line x1="3" y1="12" x2="3.01" y2="12" />
                    <line x1="3" y1="18" x2="3.01" y2="18" />
                  </svg>
                  <span>Problem List</span>
                </button>
                <div className="lc-prev-next-group">
                  <button type="button" className="lc-icon-sq" onClick={() => stepProblem(-1)} title="Previous problem">
                    &lsaquo;
                  </button>
                  <button type="button" className="lc-icon-sq" onClick={() => stepProblem(1)} title="Next problem">
                    &rsaquo;
                  </button>
                  <button type="button" className="lc-icon-sq" onClick={openRandom} title="Random problem">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="16 3 21 3 21 8" />
                      <line x1="4" y1="20" x2="21" y2="3" />
                      <polyline points="21 16 21 21 16 21" />
                      <line x1="15" y1="15" x2="21" y2="21" />
                      <line x1="4" y1="4" x2="9" y2="9" />
                    </svg>
                  </button>
                </div>
                <span className="lc-ide-title">{activeProblem.title}</span>
              </div>

              <div className="lc-ide-center">
                <button type="button" className="lc-run-btn" disabled={running} onClick={() => handleJudge(false)}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>{running ? "Running..." : "Run"}</span>
                </button>
                <button type="button" className="lc-submit-btn" disabled={running} onClick={() => handleJudge(true)}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>Submit</span>
                </button>
              </div>

              <div className="lc-ide-right">
                <button
                  type="button"
                  className="lc-timer-pill"
                  title="Problem stopwatch (click to pause/resume)"
                  onClick={() => setTimerRunning((v) => !v)}
                >
                  {timerRunning ? "⏸" : "▶"} {fmtTimer}
                </button>
                <button type="button" className="lc-ask-ai-btn" onClick={() => setDescTab("ai")}>
                  Ask AI &#10024;
                </button>
              </div>
            </div>

            <div className="lc-split-grid">
              <div className="lc-pane lc-desc-pane">
                <div className="lc-pane-tabs" role="tablist">
                  {[
                    { k: "description", l: "Description" },
                    { k: "editorial", l: "Editorial" },
                    { k: "submissions", l: "Submissions" },
                    { k: "notes", l: "Notes" },
                    { k: "ai", l: "Ask AI ✨" },
                  ].map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      className={`lc-tab${descTab === t.k ? " active" : ""}`}
                      onClick={() => setDescTab(t.k)}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
                <div className="lc-desc-body">
                  {descTab === "description" && (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <h2>{activeProblem.title}</h2>
                        <span className={`lc-diff-badge ${activeProblem.difficulty}`}>
                          {activeProblem.difficulty}
                        </span>
                      </div>
                      <div className="hack-tags" style={{ margin: "10px 0 14px" }}>
                        {(activeProblem.topics || []).map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                      </div>
                      <p style={{ whiteSpace: "pre-wrap" }}>{activeProblem.description}</p>
                      {(activeProblem.examples || []).map((ex, i) => (
                        <pre key={i} className="lc-case-box" style={{ marginTop: 10 }}>
                          {ex}
                        </pre>
                      ))}
                    </>
                  )}
                  {descTab === "editorial" && (
                    <>
                      <h3>Approach &amp; Complexity</h3>
                      <p style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{activeProblem.editorial}</p>
                      {activeProblem.solution?.[lang] && (
                        <pre className="lc-case-box" style={{ marginTop: 12 }}>
                          {activeProblem.solution[lang]}
                        </pre>
                      )}
                    </>
                  )}
                  {descTab === "submissions" && (
                    <div>
                      {(arenaSubmissions[activeProblem.id] || []).length === 0 ? (
                        <p style={{ color: "#64748b" }}>No submissions yet for this problem.</p>
                      ) : (
                        arenaSubmissions[activeProblem.id].map((s, i) => (
                          <div key={i} className="lc-sub-row">
                            <strong style={{ color: s.accepted ? "#2cbb5d" : "#ef4743" }}>{s.verdict}</strong>
                            <span>{s.lang}</span>
                            <span>{s.runtime} ms</span>
                            <span>{s.time}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {descTab === "notes" && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <strong style={{ fontSize: 13 }}>Personal Problem Notes</strong>
                        <span style={{ fontSize: 11.5, color: "#94a3b8" }}>Saved to your account</span>
                      </div>
                      <textarea
                        className="lc-textarea lc-notes-textarea"
                        placeholder="Write your intuition, edge cases, or complexity notes..."
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                      />
                      <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
                        <button type="button" className="btn-opp-pri" style={{ flex: "0 0 auto", padding: "6px 14px" }} onClick={handleSaveNote}>
                          Save Note &#10003;
                        </button>
                      </div>
                    </div>
                  )}
                  {descTab === "ai" && (
                    <div className="lc-askai-body">
                      <div className="lc-ai-banner">AI Tutor ready for {activeProblem.title}</div>
                      <div className="lc-ai-log">
                        {aiMsgs.map((m, i) =>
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
                              onReplyClick={sendAiMsg}
                            />
                          )
                        )}
                        {aiBusy && <AiChatBubble className="sp-msg agent" typing />}
                      </div>
                      <div className="lc-ai-chips">
                        <button type="button" className="lc-ai-chip" onClick={() => sendAiMsg("Give me a step-by-step hint without spoiling full code")}>
                          Give Hint
                        </button>
                        <button type="button" className="lc-ai-chip" onClick={() => sendAiMsg("Check and debug my current code")}>
                          Debug My Code
                        </button>
                        <button type="button" className="lc-ai-chip" onClick={() => sendAiMsg("Explain optimal approach & time/space complexity in Hinglish")}>
                          Hinglish Explanation
                        </button>
                      </div>
                      <form
                        className="lc-ai-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!aiInput.trim()) return;
                          const val = aiInput.trim();
                          setAiInput("");
                          sendAiMsg(val);
                        }}
                      >
                        <input
                          type="text"
                          className="lc-ai-input"
                          placeholder="Ask doubt about this problem or your code..."
                          value={aiInput}
                          onChange={(e) => setAiInput(e.target.value)}
                        />
                        <button type="submit" className="lc-ai-send">
                          Ask
                        </button>
                      </form>
                    </div>
                  )}
                </div>

                <div className="lc-desc-footer">
                  <button
                    type="button"
                    className={`lc-react-btn${arenaStars[activeProblem.id] ? " active" : ""}`}
                    onClick={() => toggleArenaStar(activeProblem.id, activeProblem.title)}
                  >
                    <span>{arenaStars[activeProblem.id] ? "★" : "☆"}</span>
                    <span>{arenaStars[activeProblem.id] ? "Saved" : "Save"}</span>
                  </button>
                </div>
              </div>

              <div className="lc-right-stack">
                <div className="lc-pane lc-editor-pane">
                  <div className="lc-editor-head">
                    <div className="lc-ed-left">
                      <span className="lc-code-label">&lt;/&gt; Code</span>
                      <select className="lc-ide-select" value={lang} onChange={(e) => setLang(e.target.value)}>
                        <option value="javascript">JavaScript</option>
                        <option value="python">Python3</option>
                        <option value="cpp">C++</option>
                        <option value="java">Java</option>
                      </select>
                      <span className="lc-auto-pill">Auto</span>
                    </div>
                    <div className="lc-editor-tools">
                      {activeProblem.solution?.[lang] && (
                        <button
                          type="button"
                          className="lc-mini-btn"
                          onClick={() =>
                            setArenaCodeDrafts((prev) => ({
                              ...prev,
                              [draftKey]: activeProblem.solution[lang],
                            }))
                          }
                        >
                          Load Solution
                        </button>
                      )}
                      <button
                        type="button"
                        className="lc-mini-btn"
                        onClick={() =>
                          setArenaCodeDrafts((prev) => ({
                            ...prev,
                            [draftKey]: activeProblem.starter?.[lang] || "",
                          }))
                        }
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="lc-code-area">
                    <div className="lc-line-gutter" aria-hidden="true">
                      {currentCode.split("\n").map((_, idx) => idx + 1).join("\n")}
                    </div>
                    <textarea
                      className="lc-textarea"
                      style={{ fontSize: appSettings.fontSize || "13.5px" }}
                      spellCheck={false}
                      value={currentCode}
                      onKeyDown={(e) =>
                        handleCodeEditorKeyDown(
                          e,
                          currentCode,
                          (nextCode) => setArenaCodeDrafts((prev) => ({ ...prev, [draftKey]: nextCode })),
                          lang === "python" ? 4 : 2
                        )
                      }
                      onChange={(e) => setArenaCodeDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))}
                    />
                  </div>
                  <div className="lc-editor-status">
                    <span>Saved</span>
                    <span>Lines: {currentCode.split("\n").length}</span>
                  </div>
                </div>

                <div className="lc-pane lc-console-pane">
                  <div className="lc-pane-tabs" role="tablist">
                    <button
                      type="button"
                      className={`lc-tab${consoleTab === "testcase" ? " active" : ""}`}
                      onClick={() => setConsoleTab("testcase")}
                    >
                      Testcase
                    </button>
                    <button
                      type="button"
                      className={`lc-tab${consoleTab === "result" ? " active" : ""}`}
                      onClick={() => setConsoleTab("result")}
                    >
                      Test Result
                    </button>
                  </div>
                  <div className="lc-console-body">
                    {consoleTab === "testcase" ? (
                      (activeProblem.testCases || []).map((tc, i) => (
                        <div key={i} className="lc-case-box">
                          <strong>Case {i + 1}</strong>
                          <div>Input: {tc.label}</div>
                          <div>Expected: {JSON.stringify(tc.expected)}</div>
                        </div>
                      ))
                    ) : running ? (
                      <div className="lc-case-box">Running in DevPrep sandbox...</div>
                    ) : !judgeResult ? (
                      <div className="lc-result-empty">
                        You must run your code first. Click <strong>Run</strong> or <strong>Submit</strong>.
                      </div>
                    ) : judgeResult.compileErr ? (
                      <>
                        <div className="lc-verdict-banner failed">
                          <span>Runtime / Syntax Error</span>
                          <span className="lc-verdict-meta">{lang}</span>
                        </div>
                        <div className="lc-case-box">{judgeResult.compileErr}</div>
                      </>
                    ) : (
                      <>
                        <div className={`lc-verdict-banner ${judgeResult.allPassed ? "accepted" : "failed"}`}>
                          <span>
                            {judgeResult.allPassed
                              ? judgeResult.isSubmit
                                ? "Accepted"
                                : "Accepted (Sample Cases)"
                              : "Wrong Answer"}
                          </span>
                          <span className="lc-verdict-meta">
                            {judgeResult.results.filter((r) => r.passed).length}/{judgeResult.results.length} passed
                          </span>
                        </div>
                        {judgeResult.results.map((r) => (
                          <div key={r.idx} className="lc-case-box">
                            <strong style={{ color: r.passed ? "#2cbb5d" : "#ef4743" }}>
                              Case {r.idx}: {r.passed ? "Passed" : "Wrong Answer"}
                            </strong>
                            <div>Input: {r.label}</div>
                            <div>Output: {JSON.stringify(r.actual)}</div>
                            <div>Expected: {JSON.stringify(r.expected)}</div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {trackerOpen && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setTrackerOpen(false)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">Question Tracker</span>
                <h2>{trackerForm.id ? "Edit Tracked Question" : "Track External Question"}</h2>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setTrackerOpen(false)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleSaveTracker}>
              <div className="tf-form-grid">
                <div className="tf-field tf-span-2">
                  <label>Question Title *</label>
                  <input
                    type="text"
                    required
                    value={trackerForm.title}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Platform</label>
                  <select
                    value={trackerForm.platform}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, platform: e.target.value }))}
                  >
                    <option>LeetCode</option>
                    <option>Codeforces</option>
                    <option>CodeChef</option>
                    <option>GeeksforGeeks</option>
                    <option>HackerRank</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label>Difficulty</label>
                  <select
                    value={trackerForm.difficulty}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, difficulty: e.target.value }))}
                  >
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                  </select>
                </div>
                <div className="tf-field">
                  <label>Topics (comma-separated)</label>
                  <input
                    type="text"
                    value={trackerForm.topics}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, topics: e.target.value }))}
                  />
                </div>
                <div className="tf-field">
                  <label>Revision Status</label>
                  <select
                    value={trackerForm.revisionStatus}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, revisionStatus: e.target.value }))}
                  >
                    <option>Need Revision</option>
                    <option>Revised</option>
                  </select>
                </div>
                <div className="tf-field tf-span-2">
                  <label>Problem URL</label>
                  <input
                    type="url"
                    value={trackerForm.problemUrl}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, problemUrl: e.target.value }))}
                  />
                </div>
                <div className="tf-field tf-span-2">
                  <label>Key Trick / Notes</label>
                  <textarea
                    rows={3}
                    value={trackerForm.description}
                    onChange={(e) => setTrackerForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setTrackerOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Save Question &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
