import { useEffect, useRef, useState } from "react";
import SearchInput from "../components/SearchInput";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { handleCodeEditorKeyDown } from "../lib/codeEditor";

const TABS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "companies", label: "Company Prep" },
  { key: "config", label: "Configure & Start" },
  { key: "resume", label: "Resume Upload" },
  { key: "room", label: "Interview Room" },
  { key: "report", label: "Report" },
  { key: "plan", label: "Study Plan" },
  { key: "history", label: "History" },
];

const SKILL_CHIPS = ["DSA", "JavaScript", "React", "Node.js", "Python", "SQL", "System Design", "OOP"];

export default function ArenaInterviewView() {
  const { interviewDashboard, setInterviewDashboard, hasAuthSession, darkMode, showToast } = useApp();
  const [tab, setTab] = useState("dashboard");
  const [companySearch, setCompanySearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sessionPayload, setSessionPayload] = useState(null);
  const [reportPayload, setReportPayload] = useState(null);

  const [cfg, setCfg] = useState({
    jobRole: "Software Engineer",
    experienceLevel: "Fresher",
    interviewType: "Technical Interview",
    difficulty: "Intermediate",
    interviewerStyle: "Professional",
    mode: "Text",
    durationMinutes: 30,
    numQuestions: 5,
    language: "English",
    skills: ["DSA"],
    customTopics: "",
    companyId: "",
    resumeId: "",
  });

  const [answerText, setAnswerText] = useState("");
  const [dsaCode, setDsaCode] = useState("");
  const [dsaLang, setDsaLang] = useState("javascript");
  const [dsaExecOut, setDsaExecOut] = useState(null);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micActive, setMicActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const recRef = useRef(null);

  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const loadDashboard = async () => {
    if (!hasAuthSession) return;
    setLoading(true);
    const res = await apiRequest("/api/interview/dashboard");
    setLoading(false);
    if (res.ok && res.data?.dashboard) {
      setInterviewDashboard(res.data.dashboard);
    } else if (res.ok && res.data?.stats) {
      setInterviewDashboard(res.data);
    }
  };

  useEffect(() => {
    if (!interviewDashboard && hasAuthSession) {
      loadDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAuthSession]);

  useEffect(() => {
    if (!sessionPayload || paused || sessionPayload.session?.status !== "in_progress") return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [sessionPayload, paused]);

  const d = interviewDashboard || {
    stats: {},
    gamification: {},
    history: [],
    companies: [],
    companyProgress: {},
    resumes: [],
    prepPlan: null,
    leaderboard: [],
  };
  const st = d.stats || {};
  const gm = d.gamification || {};
  const mins = Math.round(Number(st.totalPracticeSeconds || 0) / 60);
  const companies = Array.isArray(d.companies) ? d.companies : [];
  const selectedCompany = companies.find((c) => c.id === selectedCompanyId) || null;

  const startSession = async (e) => {
    e.preventDefault();
    if (!hasAuthSession) {
      showToast("Sign in to start an AI mock interview.");
      return;
    }
    setSubmitting(true);
    const payload = {
      jobRole: cfg.jobRole,
      interviewType: cfg.interviewType,
      difficulty: cfg.difficulty,
      durationMinutes: Number(cfg.durationMinutes || 30),
      experienceLevel: cfg.experienceLevel,
      skills: cfg.skills.length ? cfg.skills : ["DSA"],
      numQuestions: Number(cfg.numQuestions || 5),
      language: cfg.language || "English",
      mode: cfg.mode || "Text",
      companyId: cfg.companyId || "",
      customTopics: cfg.customTopics.trim(),
      interviewerStyle: cfg.interviewerStyle || "Professional",
      resumeId: cfg.resumeId || null,
    };
    const res = await apiRequest("/api/interview/sessions", { method: "POST", body: payload });
    setSubmitting(false);
    if (res.ok && res.data) {
      if (res.data.dashboard) setInterviewDashboard(res.data.dashboard);
      setSessionPayload(res.data.payload || res.data);
      setElapsedSec(0);
      setPaused(false);
      setAnswerText("");
      setDsaExecOut(null);
      setTab("room");
      showToast("Mock interview started!");
    } else {
      showToast(res.data?.error || "Could not start interview session.");
    }
  };

  const activeItem =
    sessionPayload?.items?.find((i) => i.question?.status === "active") ||
    sessionPayload?.items?.[sessionPayload.items.length - 1];
  const activeQ = activeItem?.question;

  useEffect(() => {
    if (activeQ?.codingProblem?.starters) {
      setDsaCode(activeQ.codingProblem.starters[dsaLang] || "");
    }
  }, [activeQ?.id, dsaLang, activeQ?.codingProblem?.starters]);

  const submitAnswer = async (e) => {
    if (e) e.preventDefault();
    if (!sessionPayload?.session?.id || !activeQ) return;
    if (!answerText.trim() && !activeQ.codingProblem) {
      showToast("Please type or speak your answer first.");
      return;
    }
    setSubmitting(true);
    const res = await apiRequest(
      `/api/interview/sessions/${encodeURIComponent(sessionPayload.session.id)}/answer`,
      {
        method: "POST",
        body: {
          questionId: activeQ.id,
          answerText: answerText.trim(),
          codeText: activeQ.codingProblem ? dsaCode : "",
          codeLanguage: activeQ.codingProblem ? dsaLang : "",
          executionResult: activeQ.codingProblem ? dsaExecOut : null,
          inputMode: micActive ? "Voice" : "Text",
          elapsedSeconds: elapsedSec,
        },
      }
    );
    setSubmitting(false);
    if (res.ok && res.data) {
      setAnswerText("");
      const nextPayload = res.data.payload || res.data;
      if (res.data.dashboard) setInterviewDashboard(res.data.dashboard);
      setSessionPayload(nextPayload);
      if (nextPayload.session?.status === "completed") {
        setReportPayload(nextPayload);
        setSessionPayload(null);
        setTab("report");
        loadDashboard();
        showToast("Interview completed! View your detailed report.");
      }
    } else {
      showToast(res.data?.error || "Failed to evaluate answer.");
    }
  };

  const skipQuestion = async () => {
    if (!sessionPayload?.session?.id) return;
    const res = await apiRequest(
      `/api/interview/sessions/${encodeURIComponent(sessionPayload.session.id)}/skip`,
      { method: "POST", body: { questionId: activeQ?.id || "" } }
    );
    if (res.ok && res.data) {
      const nextPayload = res.data.payload || res.data;
      setSessionPayload(nextPayload);
      if (nextPayload.session?.status === "completed") {
        setReportPayload(nextPayload);
        setSessionPayload(null);
        setTab("report");
        loadDashboard();
      }
    }
  };

  const togglePause = async () => {
    if (!sessionPayload?.session?.id) return;
    const next = !paused;
    setPaused(next);
    await apiRequest(
      `/api/interview/sessions/${encodeURIComponent(sessionPayload.session.id)}/pause`,
      { method: "PATCH", body: { status: next ? "paused" : "in_progress", elapsedSeconds: elapsedSec } }
    );
  };

  const finishInterview = async () => {
    if (!sessionPayload?.session?.id) return;
    setSubmitting(true);
    const res = await apiRequest(
      `/api/interview/sessions/${encodeURIComponent(sessionPayload.session.id)}/finish`,
      { method: "POST", body: { elapsedSeconds: elapsedSec } }
    );
    setSubmitting(false);
    if (res.ok && res.data) {
      if (res.data.dashboard) setInterviewDashboard(res.data.dashboard);
      setReportPayload(res.data.payload || res.data.report || res.data);
      setSessionPayload(null);
      setTab("report");
      loadDashboard();
      showToast("Interview finished — report generated ✓");
    }
  };

  const runDsaCode = async () => {
    if (!sessionPayload?.session?.id || !activeQ?.codingProblem) return;
    const res = await apiRequest(
      `/api/interview/sessions/${encodeURIComponent(sessionPayload.session.id)}/code-run`,
      {
        method: "POST",
        body: { problemId: activeQ.codingProblem.id, language: dsaLang, code: dsaCode },
      }
    );
    if (res.ok) setDsaExecOut(res.data);
    else showToast(res.data?.error || "Code execution failed.");
  };

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice dictation is not supported in this browser.");
      return;
    }
    if (micActive && recRef.current) {
      recRef.current.stop();
      setMicActive(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = Array.from(ev.results)
        .slice(ev.resultIndex)
        .map((r) => r[0].transcript)
        .join(" ");
      setAnswerText((prev) => `${prev}${prev ? " " : ""}${transcript}`);
    };
    rec.onend = () => setMicActive(false);
    rec.onerror = () => setMicActive(false);
    recRef.current = rec;
    rec.start();
    setMicActive(true);
  };

  // Fixed payload: server.js expects { fileName, base64Data }
  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!resumeFile) return;
    if (!hasAuthSession) {
      showToast("Sign in to upload a resume.");
      return;
    }
    setUploadingResume(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = String(reader.result || "");
      const base64Data = raw.includes(",") ? raw.split(",")[1] : raw;
      const res = await apiRequest("/api/interview/resumes", {
        method: "POST",
        body: {
          fileName: resumeFile.name,
          base64Data,
        },
      });
      setUploadingResume(false);
      if (res.ok) {
        if (res.data?.dashboard) setInterviewDashboard(res.data.dashboard);
        else loadDashboard();
        setResumeFile(null);
        showToast("Resume uploaded & parsed ✓");
      } else {
        showToast(res.data?.error || "Could not upload resume.");
      }
    };
    reader.onerror = () => {
      setUploadingResume(false);
      showToast("Could not read resume file.");
    };
    reader.readAsDataURL(resumeFile);
  };

  const handleDeleteResume = async (id) => {
    const res = await apiRequest(`/api/interview/resumes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (res.data?.dashboard) setInterviewDashboard(res.data.dashboard);
      else loadDashboard();
      if (cfg.resumeId === id) setCfg((c) => ({ ...c, resumeId: "" }));
      showToast("Private resume deleted permanently.");
    }
  };

  const toggleCompanyChecklist = async (company, item) => {
    const existing = new Set(d.companyProgress?.[company.id] || []);
    if (existing.has(item)) existing.delete(item);
    else existing.add(item);
    const res = await apiRequest("/api/interview/company/progress", {
      method: "PUT",
      body: { companyId: company.id, checkedItems: Array.from(existing) },
    });
    if (res.ok && res.data?.dashboard) {
      setInterviewDashboard(res.data.dashboard);
    }
  };

  const togglePlanTask = async (kind, idx) => {
    const plan = d.prepPlan;
    if (!plan || !Array.isArray(plan[kind])) return;
    const nextPlan = {
      ...plan,
      [kind]: plan[kind].map((it, i) => (i === idx ? { ...it, done: !it.done } : it)),
    };
    setInterviewDashboard((prev) => (prev ? { ...prev, prepPlan: nextPlan } : prev));
    await apiRequest("/api/interview/prep-plan", {
      method: "PUT",
      body: {
        dailyTasks: nextPlan.dailyTasks || [],
        weeklyGoals: nextPlan.weeklyGoals || [],
        revisionChecklist: nextPlan.revisionChecklist || [],
      },
    });
  };

  const updatePref = async (patch) => {
    const res = await apiRequest("/api/interview/preferences", { method: "PUT", body: patch });
    if (res.ok) {
      if (res.data?.dashboard) setInterviewDashboard(res.data.dashboard);
      else loadDashboard();
      showToast("Preferences updated.");
    }
  };

  const viewPastSession = async (sid) => {
    if (!sid) return;
    const res = await apiRequest(`/api/interview/sessions/${encodeURIComponent(sid)}`);
    if (res.ok && res.data) {
      const payload = res.data.payload || res.data;
      if (payload.session?.status === "completed" || payload.report) {
        setReportPayload(payload);
        setTab("report");
      } else {
        setElapsedSec(Number(payload.session?.elapsedSeconds || 0));
        setPaused(payload.session?.status === "paused");
        setSessionPayload(payload);
        setTab("room");
      }
    }
  };

  const totalLimit = Number(sessionPayload?.config?.durationMinutes || cfg.durationMinutes || 30) * 60;
  const rem = Math.max(0, totalLimit - elapsedSec);
  const timerTxt = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}`;

  const rep = reportPayload?.report || null;
  const repCfg = reportPayload?.config || {};
  const repCats = rep ? Object.entries(rep.categoryScores || {}).filter(([, v]) => typeof v === "number") : [];
  const trackBg = darkMode ? "#27272a" : "#e2e8f0";
  const barFill = darkMode ? "#fafafa" : "#09090b";

  const completedHist = (d.history || [])
    .filter((h) => h.status === "completed" && h.overallScore !== null && h.overallScore !== undefined)
    .slice()
    .reverse();

  return (
    <div className="dash-panel active-dash-panel" id="view-arena-ai-interview">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner contest-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">AI Interview &bull; Text, Voice &amp; Resume Prep</span>
            <h1>AI Mock Interview &amp; Career Readiness Studio</h1>
            <p>
              Practice company-oriented technical, DSA coding, System Design, HR STAR &amp; resume-based mock
              interviews (Text + Voice) with evidence-based reports.
            </p>
          </div>
          <div className="contest-hero-actions">
            <button type="button" className="btn-opp-sec" style={{ flex: "0 0 auto", padding: "8px 13px" }} onClick={() => setTab("companies")}>
              Company Prep
            </button>
            <button type="button" className="btn-opp-sec" style={{ flex: "0 0 auto", padding: "8px 13px" }} onClick={() => setTab("resume")}>
              Resume Interview
            </button>
            <button type="button" className="btn-opp-pri" style={{ flex: "0 0 auto", padding: "8px 15px" }} onClick={() => setTab("config")}>
              + Start New Interview
            </button>
          </div>
        </div>

        <div className="opp-section-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`opp-tab-btn${tab === t.key ? " active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.key === "companies" && <span className="opp-tab-count">{companies.length || 10}</span>}
            </button>
          ))}
        </div>

        {/* 1. DASHBOARD */}
        {tab === "dashboard" && (
          <div>
            <div className="prog-kpi-grid" style={{ marginBottom: 18 }}>
              <div className="prog-kpi-card">
                <span>Interviews Completed</span>
                <strong>{st.totalCompleted || 0}</strong>
                <small>{st.totalCompleted ? "Verified Saved Sessions" : "Complete a mock to track"}</small>
              </div>
              <div className="prog-kpi-card">
                <span>Average Performance</span>
                <strong>{st.averagePerformance != null ? `${st.averagePerformance}%` : "—"}</strong>
                <small>{st.averagePerformance != null ? "Across completed mocks" : "No scores yet"}</small>
              </div>
              <div className="prog-kpi-card">
                <span>Best Performance</span>
                <strong>{st.bestPerformance != null ? `${st.bestPerformance}%` : "—"}</strong>
                <small>Highest session score</small>
              </div>
              <div className="prog-kpi-card">
                <span>Total Practice Time</span>
                <strong>{st.totalCompleted ? `${mins} min` : "0 min"}</strong>
                <small>{gm.streakDays || 0} Day Practice Streak</small>
              </div>
            </div>

            <div className="iv-dash-split">
              <div className="dash-widget">
                <div className="dw-head" style={{ marginBottom: 12 }}>
                  <h3>Interview Practice Modes</h3>
                  <span className="opp-status-pill">Unofficial Practice</span>
                </div>
                <div className="iv-quick-grid">
                  <button type="button" className="iv-quick-card" onClick={() => { setCfg((c) => ({ ...c, interviewType: "Technical Interview" })); setTab("config"); }}>
                    <strong>Technical Round</strong>
                    <span>CS core, Web, Backend &amp; APIs</span>
                  </button>
                  <button type="button" className="iv-quick-card" onClick={() => { setCfg((c) => ({ ...c, interviewType: "DSA Interview" })); setTab("config"); }}>
                    <strong>DSA Coding Round</strong>
                    <span>Live IDE + Sandbox Tests</span>
                  </button>
                  <button type="button" className="iv-quick-card" onClick={() => { setCfg((c) => ({ ...c, interviewType: "System Design Interview" })); setTab("config"); }}>
                    <strong>System Design</strong>
                    <span>Scalability, Caching &amp; Architecture</span>
                  </button>
                  <button type="button" className="iv-quick-card" onClick={() => { setCfg((c) => ({ ...c, interviewType: "HR Interview" })); setTab("config"); }}>
                    <strong>HR &amp; Behavioral</strong>
                    <span>STAR Method Clarity &amp; Structure</span>
                  </button>
                  <button type="button" className="iv-quick-card" onClick={() => setTab("companies")}>
                    <strong>Company Prep ({companies.length || 10})</strong>
                    <span>Google, Amazon, TCS, Infosys &amp; more</span>
                  </button>
                  <button type="button" className="iv-quick-card" onClick={() => setTab("resume")}>
                    <strong>Resume Interview</strong>
                    <span>Upload PDF for Project Deep-Dive</span>
                  </button>
                </div>
              </div>

              <div className="dash-widget">
                <div className="dw-head" style={{ marginBottom: 10 }}>
                  <h3>Gamification &amp; Skill Progress</h3>
                  <span className="contest-joined-pill">{gm.streakDays || 0} Day Streak</span>
                </div>
                <div style={{ marginTop: 10 }}>
                  {Object.entries(st.skillScores || {}).length === 0 ? (
                    <p style={{ fontSize: 12.5, color: "#64748b" }}>
                      Skill-wise accuracy bars appear after your first completed interview.
                    </p>
                  ) : (
                    Object.entries(st.skillScores).slice(0, 6).map(([skill, val]) => (
                      <div key={skill} className="prog-bar-row" style={{ marginBottom: 8 }}>
                        <div className="prog-bar-meta">
                          <span>{skill}</span>
                          <span>{val}%</span>
                        </div>
                        <div className="prog-bar-bg">
                          <div className="prog-bar-fill" style={{ width: `${Math.min(100, Math.max(4, val))}%` }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                  {(gm.badges || []).length > 0 ? (
                    gm.badges.map((b, i) => (
                      <span key={i} className="opp-status-pill">
                        {b}
                      </span>
                    ))
                  ) : (
                    <span className="contest-joined-pill">Finish 1 mock interview to earn your first badge!</span>
                  )}
                </div>
                <div className="iv-prefs-bar">
                  <label className="iv-check-inline">
                    <input
                      type="checkbox"
                      checked={Boolean(gm.leaderboardOptIn)}
                      onChange={(e) => updatePref({ leaderboardOptIn: e.target.checked })}
                    />
                    Join Opt-in Leaderboard (Counts &amp; Streak only)
                  </label>
                  <label className="iv-check-inline">
                    <input
                      type="checkbox"
                      checked={d.notifPrefs?.reminders !== false}
                      onChange={(e) => updatePref({ notifPrefs: { reminders: e.target.checked } })}
                    />
                    Enable Prep &amp; Weak-Topic Notifications
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. COMPANY PREP + DETAIL VIEW WITH CHECKLIST */}
        {tab === "companies" && (
          selectedCompany ? (
            <div className="dash-widget">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                <button
                  type="button"
                  className="btn-opp-sec"
                  style={{ flex: "0 0 auto", padding: "7px 13px" }}
                  onClick={() => setSelectedCompanyId(null)}
                >
                  &larr; All Companies
                </button>
                <button
                  type="button"
                  className="btn-opp-pri"
                  style={{ flex: "0 0 auto", padding: "8px 16px" }}
                  onClick={() => {
                    setCfg((c) => ({
                      ...c,
                      companyId: selectedCompany.id,
                      jobRole: selectedCompany.defaultRole || c.jobRole,
                      skills: Array.isArray(selectedCompany.defaultSkills) && selectedCompany.defaultSkills.length
                        ? selectedCompany.defaultSkills
                        : c.skills,
                    }));
                    setTab("config");
                  }}
                >
                  Start {selectedCompany.name} Mock Interview &rarr;
                </button>
              </div>

              <div style={{ marginBottom: 12 }}>
                <span className="contest-unverified-pill">{selectedCompany.disclaimer || "Unofficial Practice Simulation"}</span>
                <h2 style={{ marginTop: 8 }}>
                  {selectedCompany.name} &mdash; {selectedCompany.tagline}
                </h2>
                <p style={{ fontSize: 13.5, color: "#64748b", marginTop: 4 }}>{selectedCompany.intro}</p>
              </div>

              <div className="opp-specs-grid" style={{ marginBottom: 14 }}>
                <div className="opp-spec-item">
                  <span>Common Job Roles</span>
                  <strong>{(selectedCompany.roles || []).join(", ")}</strong>
                </div>
                <div className="opp-spec-item">
                  <span>Common Topics</span>
                  <strong>{(selectedCompany.commonTopics || []).join(", ")}</strong>
                </div>
                <div className="opp-spec-item">
                  <span>Technical &amp; Coding Focus</span>
                  <strong>{selectedCompany.techFocus || "Core CS & DSA"}</strong>
                </div>
                <div className="opp-spec-item">
                  <span>HR &amp; DSA Pattern</span>
                  <strong>
                    {selectedCompany.hrFocus || "Behavioral"} | {selectedCompany.dsaFocus || "Problem Solving"}
                  </strong>
                </div>
              </div>

              {Array.isArray(selectedCompany.concepts) && selectedCompany.concepts.length > 0 && (
                <>
                  <h3 style={{ margin: "12px 0 8px" }}>Frequently Discussed Interview Concepts</h3>
                  <div className="pg-chal-grid" style={{ marginBottom: 16 }}>
                    {selectedCompany.concepts.map((con, idx) => (
                      <div key={idx} className="pg-chal-card">
                        <strong style={{ fontSize: 13 }}>{con.title}</strong>
                        <p>{con.detail}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {Array.isArray(selectedCompany.checklist) && selectedCompany.checklist.length > 0 && (() => {
                const checked = new Set(d.companyProgress?.[selectedCompany.id] || []);
                const doneCount = selectedCompany.checklist.filter((it) => checked.has(it)).length;
                const pct = Math.round((doneCount / Math.max(1, selectedCompany.checklist.length)) * 100);
                return (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <h3>Preparation Checklist</h3>
                      <span className="opp-status-pill">
                        {pct}% Complete ({doneCount}/{selectedCompany.checklist.length})
                      </span>
                    </div>
                    <div className="iv-prefs-bar">
                      {selectedCompany.checklist.map((item, idx) => (
                        <label key={idx} className="iv-check-inline">
                          <input
                            type="checkbox"
                            checked={checked.has(item)}
                            onChange={() => toggleCompanyChecklist(selectedCompany, item)}
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            <>
              <div className="opp-toolbar" style={{ marginBottom: 14 }}>
                <div className="opp-search-box" role="search">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <SearchInput
                    name="devprep-interview-search"
                    placeholder="Search companies (Google, Amazon, TCS...)"
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                  />
                </div>
                <span className="contest-unverified-pill">Unofficial Practice Simulations Only</span>
              </div>
              <div className="opp-grid">
                {companies.length === 0 ? (
                  <div className="tf-empty-card" style={{ gridColumn: "1 / -1" }}>
                    <h3>Company prep packs load when signed in</h3>
                    <p>Practice FAANG &amp; product company style interviews.</p>
                  </div>
                ) : (
                  companies
                    .filter((c) => {
                      const q = companySearch.trim().toLowerCase();
                      return (
                        !q ||
                        `${c.name} ${c.tagline || ""} ${(c.commonTopics || []).join(" ")}`.toLowerCase().includes(q)
                      );
                    })
                    .map((c) => {
                      const checkedCount = (d.companyProgress?.[c.id] || []).length;
                      const pct = Math.round((checkedCount / Math.max(1, (c.checklist || []).length)) * 100);
                      return (
                        <article key={c.id} className="opp-card-rich">
                          <div className="opp-card-top">
                            <span className="opp-org-name">{c.name}</span>
                            <span className="opp-status-pill">{pct}% Prepared</span>
                          </div>
                          <h3>{c.tagline || c.name}</h3>
                          <p className="opp-card-desc">{c.intro || ""}</p>
                          <div className="opp-specs-grid">
                            <div className="opp-spec-item">
                              <span>Roles</span>
                              <strong>{(c.roles || []).slice(0, 2).join(", ") || "SDE"}</strong>
                            </div>
                            <div className="opp-spec-item">
                              <span>Key Topics</span>
                              <strong>{(c.commonTopics || []).slice(0, 2).join(", ") || "DSA"}</strong>
                            </div>
                          </div>
                          <div className="opp-card-actions">
                            <button
                              type="button"
                              className="btn-opp-sec"
                              onClick={() => setSelectedCompanyId(c.id)}
                            >
                              Preparation Guide &rarr;
                            </button>
                            <button
                              type="button"
                              className="btn-opp-pri"
                              onClick={() => {
                                setCfg((prev) => ({
                                  ...prev,
                                  companyId: c.id,
                                  jobRole: c.defaultRole || prev.jobRole,
                                }));
                                setTab("config");
                              }}
                            >
                              Mock Interview
                            </button>
                          </div>
                        </article>
                      );
                    })
                )}
              </div>
            </>
          )
        )}

        {/* 3. CONFIGURE & START (Fixed server payload keys!) */}
        {tab === "config" && (
          <div className="dash-widget">
            <h2 style={{ marginBottom: 12 }}>Configure Your AI Mock Interview</h2>
            <form className="tf-form-grid" onSubmit={startSession}>
              <div className="tf-field">
                <label>Job Role</label>
                <select
                  className="lc-select"
                  value={cfg.jobRole}
                  onChange={(e) => setCfg((c) => ({ ...c, jobRole: e.target.value }))}
                >
                  {[
                    "Frontend Developer",
                    "Backend Developer",
                    "Full Stack Developer",
                    "Software Engineer",
                    "Java Developer",
                    "Python Developer",
                    "Data Analyst",
                    "AI/ML Engineer",
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-field">
                <label>Interview Type</label>
                <select
                  className="lc-select"
                  value={cfg.interviewType}
                  onChange={(e) => setCfg((c) => ({ ...c, interviewType: e.target.value }))}
                >
                  <option value="Technical Interview">Technical Interview</option>
                  <option value="DSA Interview">DSA Interview (Coding)</option>
                  <option value="System Design Interview">System Design Interview</option>
                  <option value="HR Interview">HR Interview (STAR Method)</option>
                  <option value="Behavioral Interview">Behavioral Interview</option>
                  <option value="Mixed Interview">Mixed Interview</option>
                </select>
              </div>
              <div className="tf-field">
                <label>Difficulty Level</label>
                <select
                  className="lc-select"
                  value={cfg.difficulty}
                  onChange={(e) => setCfg((c) => ({ ...c, difficulty: e.target.value }))}
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div className="tf-field">
                <label>Experience Level</label>
                <select
                  className="lc-select"
                  value={cfg.experienceLevel}
                  onChange={(e) => setCfg((c) => ({ ...c, experienceLevel: e.target.value }))}
                >
                  <option>Fresher</option>
                  <option>Internship</option>
                  <option>Entry Level</option>
                  <option>Experienced</option>
                </select>
              </div>
              <div className="tf-field">
                <label>Duration (minutes)</label>
                <select
                  className="lc-select"
                  value={cfg.durationMinutes}
                  onChange={(e) => setCfg((c) => ({ ...c, durationMinutes: Number(e.target.value) }))}
                >
                  {[10, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} Minutes
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-field">
                <label>Number of Questions</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={cfg.numQuestions}
                  onChange={(e) => setCfg((c) => ({ ...c, numQuestions: Number(e.target.value) }))}
                />
              </div>
              <div className="tf-field">
                <label>Mode</label>
                <select
                  className="lc-select"
                  value={cfg.mode}
                  onChange={(e) => setCfg((c) => ({ ...c, mode: e.target.value }))}
                >
                  <option value="Text">Text Mode</option>
                  <option value="Voice">Voice Mode (Speech)</option>
                </select>
              </div>
              <div className="tf-field">
                <label>Company Pattern (Optional)</label>
                <select
                  className="lc-select"
                  value={cfg.companyId}
                  onChange={(e) => setCfg((c) => ({ ...c, companyId: e.target.value }))}
                >
                  <option value="">General Industry Standard</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-field tf-span-2">
                <label>Target Skills</label>
                <div className="tf-role-picker">
                  {SKILL_CHIPS.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      className={`tf-pick-chip${cfg.skills.includes(sk) ? " selected active" : ""}`}
                      onClick={() =>
                        setCfg((c) => ({
                          ...c,
                          skills: c.skills.includes(sk)
                            ? c.skills.filter((x) => x !== sk)
                            : [...c.skills, sk],
                        }))
                      }
                    >
                      {sk}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tf-field">
                <label>Focus Topics (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Redis caching, React Hooks, SQL Joins"
                  value={cfg.customTopics}
                  onChange={(e) => setCfg((c) => ({ ...c, customTopics: e.target.value }))}
                />
              </div>
              <div className="tf-field">
                <label>Attach Resume (Optional)</label>
                <select
                  className="lc-select"
                  value={cfg.resumeId}
                  onChange={(e) => setCfg((c) => ({ ...c, resumeId: e.target.value }))}
                >
                  <option value="">No Resume Attached</option>
                  {(d.resumes || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fileName} ({(r.parsed?.skills || []).slice(0, 3).join(", ") || "Uploaded"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="tf-form-actions tf-span-2">
                <button type="submit" className="btn-opp-pri" disabled={submitting}>
                  {submitting ? "Starting..." : "Begin Mock Interview →"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 4. RESUME UPLOAD (Fixed base64Data + Parsed Skills Summary!) */}
        {tab === "resume" && (
          <div className="dash-widget">
            <div className="dw-head" style={{ marginBottom: 10 }}>
              <div>
                <h3>Private Resumes (Parsed for Skills &amp; Projects)</h3>
                <p style={{ fontSize: 12.5, color: "#64748b" }}>
                  Upload a text-based PDF resume to unlock project &amp; skill-specific interview questions.
                </p>
              </div>
            </div>
            <form onSubmit={handleUploadResume} className="iv-upload-form">
              <input
                type="file"
                className="iv-file-input"
                accept=".pdf,.txt"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />
              <button type="submit" className="btn-opp-pri" style={{ flex: "0 0 auto" }} disabled={!resumeFile || uploadingResume}>
                {uploadingResume ? "Uploading..." : "Upload Resume"}
              </button>
            </form>
            <div>
              {(d.resumes || []).length === 0 ? (
                <p style={{ fontSize: 13, color: "#64748b" }}>
                  No resumes uploaded yet. Upload a PDF resume above to unlock personalized resume-based
                  interviews.
                </p>
              ) : (
                d.resumes.map((r) => {
                  const p = r.parsed || {};
                  return (
                    <div key={r.id} className="contest-res-row">
                      <div style={{ flex: 1, minWidth: 220 }}>
                        <strong>{r.fileName}</strong>{" "}
                        <span className="contest-joined-pill">
                          {Math.max(1, Math.round(Number(r.fileSize || 1024) / 1024))} KB
                        </span>
                        <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                          <strong>Skills:</strong>{" "}
                          {(p.skills || []).slice(0, 8).join(", ") || "None detected (try text-based PDF)"}
                          <br />
                          <strong>Projects:</strong> {p.projects?.length || 0} identified &bull;{" "}
                          <strong>Status:</strong> {p.extractionStatus || "parsed"}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn-opp-pri"
                          style={{ flex: "0 0 auto", padding: "6px 11px" }}
                          onClick={() => {
                            setCfg((c) => ({ ...c, resumeId: r.id }));
                            setTab("config");
                            showToast(`Attached "${r.fileName}" to Interview Config ✓`);
                          }}
                        >
                          Interview From Resume
                        </button>
                        <button
                          type="button"
                          className="btn-opp-sec btn-text-danger"
                          style={{ flex: "0 0 auto", padding: "6px 10px" }}
                          onClick={() => handleDeleteResume(r.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 5. INTERVIEW ROOM */}
        {tab === "room" && (
          <div className="dash-widget">
            {!sessionPayload || !activeQ ? (
              <div className="tf-empty-card">
                <h3>No active interview session</h3>
                <p>Configure and start a new mock interview to enter the interview room.</p>
                <div className="tf-empty-actions">
                  <button type="button" className="btn-opp-pri" onClick={() => setTab("config")}>
                    Configure Interview
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span className="opp-status-pill">
                      {sessionPayload.config?.jobRole} &bull; {sessionPayload.config?.interviewType}
                    </span>
                    <span className="contest-joined-pill">Q{activeQ.order || 1}</span>
                    <span className="contest-joined-pill">{timerTxt}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" className="btn-opp-sec" onClick={togglePause}>
                      {paused ? "Resume" : "Pause"}
                    </button>
                    <button type="button" className="btn-opp-sec" onClick={skipQuestion}>
                      Skip
                    </button>
                    <button type="button" className="btn-opp-pri" onClick={finishInterview}>
                      Finish &amp; Report
                    </button>
                  </div>
                </div>

                <div className="sp-chat-stream" style={{ maxHeight: 280, marginBottom: 14 }}>
                  {(sessionPayload.items || []).map((it, i) => (
                    <div key={i}>
                      <div className="sp-msg agent">
                        <strong>
                          Q{it.question?.order} ({it.question?.category}):
                        </strong>{" "}
                        {it.question?.text}
                      </div>
                      {it.answer && <div className="sp-msg user">{it.answer.text || "[Code Solution]"}</div>}
                      {it.evaluation && (
                        <div className="sp-msg agent">
                          Score: <strong>{it.evaluation.overallScore}%</strong> — {it.evaluation.whatCorrect} Tip:{" "}
                          {it.evaluation.howToImprove}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {activeQ.codingProblem && (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <strong>{activeQ.codingProblem.title}</strong>
                      <div style={{ display: "flex", gap: 6 }}>
                        <select className="lc-select" value={dsaLang} onChange={(e) => setDsaLang(e.target.value)}>
                          <option value="javascript">JavaScript</option>
                          <option value="python">Python</option>
                          <option value="cpp">C++</option>
                        </select>
                        <button type="button" className="btn-opp-sec" onClick={runDsaCode}>
                          Run Code
                        </button>
                      </div>
                    </div>
                    <textarea
                      className="pg-textarea"
                      style={{ minHeight: 200, borderRadius: 8 }}
                      spellCheck={false}
                      value={dsaCode}
                      onKeyDown={(e) =>
                        handleCodeEditorKeyDown(e, dsaCode, setDsaCode, dsaLang === "python" ? 4 : 2)
                      }
                      onChange={(e) => setDsaCode(e.target.value)}
                    />
                    {dsaExecOut && (
                      <pre className="lc-case-box" style={{ marginTop: 8 }}>
                        {JSON.stringify(dsaExecOut, null, 2)}
                      </pre>
                    )}
                  </div>
                )}

                <form onSubmit={submitAnswer}>
                  <textarea
                    rows={4}
                    className="pg-stdin-textarea"
                    style={{ width: "100%", marginBottom: 8 }}
                    placeholder="Type your response here or use voice dictation..."
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="btn-opp-sec" onClick={toggleMic}>
                      {micActive ? "⏹ Stop Mic" : "🎤 Voice Input"}
                    </button>
                    <button type="submit" className="btn-opp-pri" disabled={submitting}>
                      {submitting ? "Evaluating..." : "Submit Answer →"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 6. FULL EVIDENCE-BASED REPORT */}
        {tab === "report" && (
          !rep ? (
            <div className="dash-widget" style={{ alignItems: "center", textAlign: "center", padding: 32 }}>
              <h3>No Interview Report Selected</h3>
              <p style={{ color: "#64748b", margin: "6px 0 14px" }}>
                Complete an interview or select one from History to inspect detailed question-wise feedback.
              </p>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ flex: "0 0 auto", width: "fit-content", padding: "9px 18px" }}
                onClick={() => setTab("history")}
              >
                View Interview History &rarr;
              </button>
            </div>
          ) : (
            <div id="iv-report-container">
              <div className="dash-widget" style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <span className="opp-status-pill">Evidence-Based AI Interview Report</span>
                    <h2 style={{ marginTop: 6 }}>
                      {repCfg.jobRole} &bull; {repCfg.interviewType}
                    </h2>
                    <p style={{ fontSize: 12.5, color: "#64748b" }}>
                      Difficulty: {repCfg.difficulty} &bull; Style: {repCfg.interviewerStyle} &bull; Duration:{" "}
                      {Math.round(Number(reportPayload?.session?.elapsedSeconds || 0) / 60)} min
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} className="iv-no-print">
                    <button type="button" className="btn-opp-sec" style={{ flex: "0 0 auto", padding: "8px 13px" }} onClick={() => window.print()}>
                      Download PDF &#8595;
                    </button>
                    <button
                      type="button"
                      className="btn-opp-sec"
                      style={{ flex: "0 0 auto", padding: "8px 13px" }}
                      onClick={() => {
                        setCfg((c) => ({ ...c, customTopics: (rep.weakTopics || []).join(", ") }));
                        setTab("config");
                        showToast("Loaded weak topics into Interview Configuration ✓");
                      }}
                    >
                      Retry Weak Topics
                    </button>
                    <button type="button" className="btn-opp-pri" style={{ flex: "0 0 auto", padding: "8px 14px" }} onClick={() => setTab("plan")}>
                      Start Recommended Practice &rarr;
                    </button>
                  </div>
                </div>

                <div className="prog-kpi-grid" style={{ marginTop: 16 }}>
                  <div className="prog-kpi-card">
                    <span>Overall Score</span>
                    <strong>{rep.overallScore}%</strong>
                    <small>Transcript &amp; code verified</small>
                  </div>
                  <div className="prog-kpi-card">
                    <span>Technical</span>
                    <strong>{rep.categoryScores?.technical ?? "—"}%</strong>
                    <small>Conceptual depth</small>
                  </div>
                  <div className="prog-kpi-card">
                    <span>Coding</span>
                    <strong>
                      {rep.categoryScores?.coding != null ? `${rep.categoryScores.coding}%` : "N/A"}
                    </strong>
                    <small>Sandbox test evidence</small>
                  </div>
                  <div className="prog-kpi-card">
                    <span>Communication</span>
                    <strong>{rep.categoryScores?.communication ?? "—"}%</strong>
                    <small>Clarity &amp; STAR structure</small>
                  </div>
                </div>

                {repCats.length > 0 && (
                  <>
                    <h3 style={{ margin: "18px 0 8px" }}>Category Performance Chart</h3>
                    <svg viewBox={`0 0 540 ${Math.max(120, repCats.length * 36 + 20)}`} style={{ width: "100%", maxWidth: 640, display: "block" }}>
                      {repCats.map(([k, val], idx) => {
                        const y = 18 + idx * 36;
                        const w = Math.max(8, Math.round((val / 100) * 320));
                        return (
                          <g key={k}>
                            <text x="8" y={y + 16} fontSize="12" fontWeight="600" fill="currentColor">
                              {k}
                            </text>
                            <rect x="145" y={y} width="320" height="20" rx="6" fill={trackBg} />
                            <rect x="145" y={y} width={w} height="20" rx="6" fill={barFill} />
                            <text x="475" y={y + 15} fontSize="12" fontWeight="700" fill="currentColor">
                              {val}%
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </>
                )}
              </div>

              <div className="iv-dash-split" style={{ marginBottom: 16 }}>
                <div className="dash-widget">
                  <h3>Verified Strengths</h3>
                  <ul style={{ margin: "8px 0 0 18px", fontSize: 13 }}>
                    {(rep.strengths?.length ? rep.strengths : ["Completed session and answered prompts."]).map(
                      (s, i) => (
                        <li key={i}>{s}</li>
                      )
                    )}
                  </ul>
                </div>
                <div className="dash-widget">
                  <h3>Improvement Areas &amp; Weak Topics</h3>
                  <ul style={{ margin: "8px 0 0 18px", fontSize: 13 }}>
                    {(rep.improvements?.length
                      ? rep.improvements
                      : ["Review deeper edge cases and optimal Big-O."]
                    ).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="dash-widget">
                <h3 style={{ marginBottom: 12 }}>Question-by-Question Evaluation</h3>
                {(reportPayload?.items || []).map((it, idx) => (
                  <div key={idx} className="iv-q-accordion">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong>
                        Q{it.question?.order} ({it.question?.category})
                      </strong>
                      <span className="opp-status-pill">
                        {it.evaluation ? `${it.evaluation.overallScore}%` : it.question?.status}
                      </span>
                    </div>
                    <p style={{ margin: "6px 0", fontSize: 13.5 }}>{it.question?.text}</p>
                    <p style={{ fontSize: 12.5, color: "#64748b" }}>
                      <strong>Your Answer:</strong> {it.answer?.text || it.answer?.code || "Skipped / No text"}
                    </p>
                    {it.evaluation && (
                      <>
                        <div className="iv-eval-grid">
                          <div>
                            <strong>What Was Correct:</strong>
                            <br />
                            {it.evaluation.whatCorrect}
                          </div>
                          <div>
                            <strong>What Was Missing:</strong>
                            <br />
                            {it.evaluation.whatMissing}
                          </div>
                          <div>
                            <strong>What Was Incorrect:</strong>
                            <br />
                            {it.evaluation.whatIncorrect}
                          </div>
                          <div>
                            <strong>How To Improve:</strong>
                            <br />
                            {it.evaluation.howToImprove}
                          </div>
                        </div>
                        {it.evaluation.strongerExample && (
                          <div className="iv-helper-box" style={{ marginTop: 8 }}>
                            <strong>Example Stronger Approach:</strong> {it.evaluation.strongerExample}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        {/* 7. INTERACTIVE STUDY / PREP PLAN */}
        {tab === "plan" && (
          !d.prepPlan ? (
            <div className="dash-widget" style={{ alignItems: "center", textAlign: "center", padding: 32 }}>
              <h3>No Personalized Study Plan Yet</h3>
              <p style={{ color: "#64748b", margin: "6px 0 14px" }}>
                Complete an AI Mock Interview and we will build daily tasks, weekly goals, and a revision checklist
                targeting your weak areas.
              </p>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ flex: "0 0 auto", width: "fit-content", padding: "9px 18px" }}
                onClick={() => setTab("config")}
              >
                Start Interview &rarr;
              </button>
            </div>
          ) : (
            <div className="dash-widget">
              <div className="dw-head" style={{ marginBottom: 10 }}>
                <h3>Personalized AI Preparation Plan</h3>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(d.prepPlan.focusTopics || []).map((t, i) => (
                    <span key={i} className="contest-unverified-pill">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="iv-dash-split">
                <div>
                  <h4 style={{ marginBottom: 8 }}>Daily Preparation Tasks</h4>
                  {(d.prepPlan.dailyTasks || []).map((it, idx) => (
                    <label key={idx} className="iv-check-inline" style={{ marginBottom: 6 }}>
                      <input type="checkbox" checked={Boolean(it.done)} onChange={() => togglePlanTask("dailyTasks", idx)} />
                      <span style={it.done ? { textDecoration: "line-through", opacity: 0.65 } : undefined}>{it.title}</span>
                    </label>
                  ))}
                </div>
                <div>
                  <h4 style={{ marginBottom: 8 }}>Weekly Learning Goals</h4>
                  {(d.prepPlan.weeklyGoals || []).map((it, idx) => (
                    <label key={idx} className="iv-check-inline" style={{ marginBottom: 6 }}>
                      <input type="checkbox" checked={Boolean(it.done)} onChange={() => togglePlanTask("weeklyGoals", idx)} />
                      <span style={it.done ? { textDecoration: "line-through", opacity: 0.65 } : undefined}>{it.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <h4 style={{ marginBottom: 8 }}>Revision Checklist</h4>
                {(d.prepPlan.revisionChecklist || []).map((it, idx) => (
                  <label key={idx} className="iv-check-inline" style={{ marginBottom: 6 }}>
                    <input type="checkbox" checked={Boolean(it.done)} onChange={() => togglePlanTask("revisionChecklist", idx)} />
                    <span style={it.done ? { textDecoration: "line-through", opacity: 0.65 } : undefined}>{it.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )
        )}

        {/* 8. HISTORY + PERFORMANCE TREND GRAPH */}
        {tab === "history" && (
          <div>
            {(d.history || []).length === 0 ? (
              <div className="tf-empty-card">
                <h3>No Interview Sessions Recorded Yet</h3>
                <p>Your completed mock interviews, performance scores, and reports will appear here privately.</p>
                <div className="tf-empty-actions">
                  <button type="button" className="btn-opp-pri" onClick={() => setTab("config")}>
                    Start First Interview &rarr;
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="dash-widget" style={{ marginBottom: 16 }}>
                  <h3 style={{ marginBottom: 10 }}>Performance Improvement Graph</h3>
                  {completedHist.length >= 2 ? (
                    <svg viewBox="0 0 620 170" style={{ width: "100%", maxHeight: 175, display: "block" }}>
                      <polyline
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        points={completedHist
                          .map((h, i) => {
                            const x = Math.round(40 + (i / (completedHist.length - 1)) * 540);
                            const y = Math.round(140 - (Number(h.overallScore) / 100) * 110);
                            return `${x},${y}`;
                          })
                          .join(" ")}
                      />
                      {completedHist.map((h, i) => {
                        const x = Math.round(40 + (i / (completedHist.length - 1)) * 540);
                        const y = Math.round(140 - (Number(h.overallScore) / 100) * 110);
                        return (
                          <g key={h.sessionId || h.id || i}>
                            <circle cx={x} cy={y} r="4.5" fill="currentColor" />
                            <text x={x} y={y - 9} textAnchor="middle" fontSize="11" fill="currentColor">
                              {h.overallScore}%
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  ) : (
                    <p style={{ fontSize: 12.5, color: "#64748b" }}>
                      Complete 2 or more mock interviews to visualize your Performance Improvement Graph.
                    </p>
                  )}
                </div>

                <div className="opp-grid">
                  {d.history.map((h) => (
                    <article key={h.sessionId || h.id} className="opp-card-rich">
                      <div className="opp-card-top">
                        <span className="opp-org-name">{h.interviewType || "Mock Interview"}</span>
                        <span className="opp-status-pill">{h.status}</span>
                      </div>
                      <h3>{h.jobRole || "Mock Interview"}</h3>
                      <p className="opp-card-desc">
                        Score: <strong>{h.overallScore != null ? `${h.overallScore}%` : "—"}</strong>
                      </p>
                      <div className="opp-card-actions">
                        <button type="button" className="btn-opp-sec" onClick={() => viewPastSession(h.sessionId || h.id)}>
                          {h.status === "completed" ? "View Report" : "Resume"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
