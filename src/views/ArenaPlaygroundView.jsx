import { useEffect, useRef, useState } from "react";
import AiChatBubble from "../components/AiChatBubble";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { callDevPrepAI } from "../lib/aiClient";
import { PG_CHALLENGES, PG_LANG_CONFIG } from "../lib/constants";
import { handleCodeEditorKeyDown } from "../lib/codeEditor";

export default function ArenaPlaygroundView() {
  const {
    user,
    userProfile,
    hasAuthSession,
    playgroundData,
    setPlaygroundData,
    darkMode,
    navigateTo,
    showToast,
  } = useApp();

  const [language, setLanguage] = useState("javascript");
  const [files, setFiles] = useState([
    {
      name: PG_LANG_CONFIG.javascript.defaultFile,
      language: "javascript",
      code: PG_LANG_CONFIG.javascript.starter,
    },
  ]);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [activeProgramId, setActiveProgramId] = useState(null);
  const [activeTitle, setActiveTitle] = useState("Untitled Scratchpad");
  const [isDarkEditor, setIsDarkEditor] = useState(darkMode);

  useEffect(() => {
    setIsDarkEditor(darkMode);
  }, [darkMode]);
  const [showWs, setShowWs] = useState(false);
  const [wsTab, setWsTab] = useState("saved");
  const [showAi, setShowAi] = useState(true);
  const [bottomTab, setBottomTab] = useState("output");
  const [stdin, setStdin] = useState("");
  const [execState, setExecState] = useState({
    status: "Ready",
    kind: "",
    provider: "",
    stdout:
      'Write code above and click "Run Code" — executes securely in an isolated sandbox (C, C++, Java, Python, JavaScript).',
    compileError: "",
    runtimeError: "",
    timeMs: null,
    memoryKb: null,
  });
  const [running, setRunning] = useState(false);
  const abortRef = useRef(null);

  const [chalDiff, setChalDiff] = useState("all");
  const [chalTopic, setChalTopic] = useState("all");
  const [activeChalId, setActiveChalId] = useState(PG_CHALLENGES[0].id);
  const [testResults, setTestResults] = useState(null);

  const [aiLog, setAiLog] = useState([
    {
      role: "ai",
      text: "Hi! I can explain your code, fix compiler/runtime errors, or optimize time complexity.",
    },
  ]);
  const [aiInput, setAiInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const aiAbortRef = useRef(null);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveMode, setSaveMode] = useState("save");
  const [saveName, setSaveName] = useState("Untitled Scratchpad");
  const [saveLabel, setSaveLabel] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);

  const activeFile = files[activeFileIdx] || files[0];
  const activeChallenge = PG_CHALLENGES.find((c) => c.id === activeChalId) || PG_CHALLENGES[0];
  const filteredChallenges = PG_CHALLENGES.filter(
    (c) =>
      (chalDiff === "all" || c.difficulty === chalDiff) &&
      (chalTopic === "all" || c.topic === chalTopic)
  );
  const savedPrograms = Array.isArray(playgroundData.programs) ? playgroundData.programs : [];
  const filteredWsPrograms =
    wsTab === "recent" ? savedPrograms.slice(0, 8) : savedPrograms.filter((p) => p.isSaved !== false);
  const solvedIds = Array.isArray(playgroundData.solvedChallengeIds)
    ? playgroundData.solvedChallengeIds
    : [];

  useEffect(() => {
    if (!showWs || wsTab !== "history" || !activeProgramId || !hasAuthSession) return;
    let alive = true;
    setVersionsLoading(true);
    apiRequest(`/api/playground/programs/${encodeURIComponent(activeProgramId)}/versions`).then((res) => {
      if (!alive) return;
      setVersionsLoading(false);
      setVersions(res.ok && Array.isArray(res.data?.versions) ? res.data.versions : []);
    });
    return () => {
      alive = false;
    };
  }, [showWs, wsTab, activeProgramId, hasAuthSession]);

  const updateActiveCode = (code) => {
    setFiles((prev) => prev.map((f, i) => (i === activeFileIdx ? { ...f, code } : f)));
  };

  const handleLangChange = (nextLang) => {
    setLanguage(nextLang);
    const cfg = PG_LANG_CONFIG[nextLang];
    if (!cfg) return;
    setFiles((prev) =>
      prev.map((f, i) =>
        i === activeFileIdx ? { name: cfg.defaultFile, language: nextLang, code: cfg.starter } : f
      )
    );
  };

  const handleAddFile = () => {
    const cfg = PG_LANG_CONFIG[language];
    const name = window.prompt("New filename:", `helper_${files.length + 1}.${cfg.ext}`);
    if (!name?.trim()) return;
    const next = [...files, { name: name.trim(), language, code: "" }];
    setFiles(next);
    setActiveFileIdx(next.length - 1);
  };

  const handleCloseFile = (delIdx) => {
    if (files.length <= 1) return;
    const next = files.filter((_, i) => i !== delIdx);
    const nextActive = Math.max(0, Math.min(activeFileIdx, next.length - 1));
    setFiles(next);
    setActiveFileIdx(nextActive);
    setLanguage(next[nextActive].language || "javascript");
  };

  const handleFormat = () => {
    const raw = activeFile?.code || "";
    const formatted = raw
      .split("\n")
      .map((line) => line.replace(/\s+$/, ""))
      .join("\n");
    updateActiveCode(formatted);
    showToast("Code trimmed & formatted.");
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile?.code || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile?.name || "code.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRun = async () => {
    if (!hasAuthSession) {
      showToast("Please login first to execute code in the isolated sandbox.");
      return;
    }
    setBottomTab("output");
    setRunning(true);
    setExecState({
      status: "Running in Sandbox...",
      kind: "running",
      provider: "",
      stdout: "Executing securely on isolated container...",
      compileError: "",
      runtimeError: "",
      timeMs: null,
      memoryKb: null,
    });
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const res = await apiRequest("/api/playground/execute", {
      method: "POST",
      body: { language, code: activeFile?.code || "", stdin },
      signal: ctrl.signal,
    });
    abortRef.current = null;
    setRunning(false);
    if (res.aborted) {
      setExecState({
        status: "Stopped",
        kind: "err",
        provider: "",
        stdout: "",
        compileError: "",
        runtimeError: "Execution cancelled by user.",
        timeMs: null,
        memoryKb: null,
      });
      return;
    }
    const d = res.data || {};
    setExecState({
      status: d.status || (d.ok ? "Accepted / Finished" : "Error"),
      kind: d.ok ? "ok" : "err",
      provider: d.provider || "Isolated Sandbox",
      stdout: d.stdout || "",
      compileError: d.compileError || "",
      runtimeError: d.runtimeError || (!res.ok ? d.error || "Execution failed" : ""),
      timeMs: d.executionTimeMs ?? null,
      memoryKb: d.memoryKb ?? null,
    });
  };

  const handleRunTests = async (markSolvedOnPass) => {
    if (!hasAuthSession) {
      showToast("Please login first to run challenge test cases.");
      return;
    }
    setBottomTab("testcases");
    setRunning(true);
    const res = await apiRequest("/api/playground/run-tests", {
      method: "POST",
      body: {
        language,
        code: activeFile?.code || "",
        challengeId: activeChallenge.id,
        markSolvedOnPass,
        testCases: activeChallenge.testCases,
      },
    });
    setRunning(false);
    if (!res.ok) {
      setTestResults({ runtimeError: res.data?.error || "Test runner error" });
      return;
    }
    setTestResults(res.data);
    if (Array.isArray(res.data?.solvedChallengeIds)) {
      setPlaygroundData((prev) => ({
        ...prev,
        solvedChallengeIds: res.data.solvedChallengeIds,
      }));
    }
    if (res.data?.allPassed) {
      showToast(
        markSolvedOnPass
          ? `Submitted! "${activeChallenge.title}" marked Solved ✓`
          : `All ${activeChallenge.testCases.length} test cases passed ✓`
      );
    } else {
      showToast("Some test cases failed — check Test Cases tab.");
    }
  };

  const openSaveModal = (mode = "save") => {
    setSaveMode(mode);
    setSaveName(activeTitle);
    setSaveLabel("");
    setSaveModalOpen(true);
  };

  const handleSaveProgram = async (e) => {
    e.preventDefault();
    const titleVal = saveName.trim() || "Untitled Scratchpad";
    const payload = {
      title: titleVal,
      language,
      files,
      versionLabel: saveLabel.trim(),
      saveVersion: saveMode !== "rename",
      isSaved: true,
    };
    const res = activeProgramId
      ? await apiRequest(`/api/playground/programs/${encodeURIComponent(activeProgramId)}`, {
          method: "PUT",
          body: payload,
        })
      : await apiRequest("/api/playground/programs", { method: "POST", body: payload });
    if (res.ok && res.data?.program) {
      const prog = res.data.program;
      setActiveProgramId(prog.id);
      setActiveTitle(prog.title || titleVal);
      setPlaygroundData((prev) => ({
        ...prev,
        programs: Array.isArray(res.data.programs)
          ? res.data.programs
          : activeProgramId
            ? (prev.programs || []).map((p) => (p.id === prog.id ? prog : p))
            : [prog, ...(prev.programs || [])],
      }));
      showToast(`Saved "${prog.title || titleVal}" ✓`);
      setSaveModalOpen(false);
    } else {
      showToast(res.data?.error || "Could not save program.");
    }
  };

  const handleDeleteProgram = async () => {
    if (!deleteTarget) return;
    const res = await apiRequest(`/api/playground/programs/${encodeURIComponent(deleteTarget.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPlaygroundData((prev) => ({
        ...prev,
        programs: (prev.programs || []).filter((p) => p.id !== deleteTarget.id),
      }));
      if (activeProgramId === deleteTarget.id) setActiveProgramId(null);
      showToast("Program deleted.");
    }
    setDeleteTarget(null);
  };

  const askAi = async (e) => {
    e.preventDefault();
    const prompt = aiInput.trim();
    if (!prompt) return;
    setAiInput("");
    setAiLog((prev) => [...prev, { role: "user", text: prompt }]);
    setAiBusy(true);
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    const live = await callDevPrepAI({
      chatInput: prompt,
      section: "playground",
      userName: user?.name || userProfile?.name || "Developer",
      context: {
        language,
        code: (activeFile?.code || "").slice(0, 1500),
        compileError: execState.compileError,
        runtimeError: execState.runtimeError,
        stdout: execState.stdout,
      },
      signal: ctrl.signal,
    });
    aiAbortRef.current = null;
    if (ctrl.signal.aborted) return;
    setAiBusy(false);
    setAiLog((prev) => [
      ...prev,
      {
        role: "ai",
        text: live.ok
          ? live.data.reply
          : "Could not reach AI assistant right now. Try checking syntax or edge cases.",
      },
    ]);
  };

  const metricParts = [];
  if (execState.timeMs !== null && execState.timeMs !== undefined) metricParts.push(`Time: ${execState.timeMs} ms`);
  if (execState.memoryKb !== null && execState.memoryKb !== undefined) metricParts.push(`Memory: ${execState.memoryKb} KB`);

  return (
    <div className="dash-panel active-dash-panel" id="view-arena-playground">
      <div className="pg-ide-shell">
        {/* Compact IDE Top Toolbar */}
        <div className="pg-ide-topbar">
          <div className="pg-toolbar-left">
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Open Saved & Recent Programs"
              onClick={() => setShowWs((v) => !v)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              <span>My Workspace</span>
            </button>
            <div className="pg-prog-badge">
              <span>{activeTitle}</span>
              <button
                type="button"
                className="pg-icon-tiny"
                title="Rename Program"
                onClick={() => openSaveModal("rename")}
              >
                &#9998;
              </button>
            </div>
            <select
              className="lc-select"
              aria-label="Programming Language"
              value={language}
              onChange={(e) => handleLangChange(e.target.value)}
            >
              <option value="javascript">JavaScript (Node 20)</option>
              <option value="python">Python 3</option>
              <option value="cpp">C++ (GCC 13)</option>
              <option value="c">C (GCC 13)</option>
              <option value="java">Java (JDK 22)</option>
            </select>
          </div>

          <div className="pg-toolbar-right">
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Toggle Editor Dark/Light Theme"
              onClick={() => setIsDarkEditor((v) => !v)}
            >
              Theme: {isDarkEditor ? "Dark" : "Light"}
            </button>
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Format Code"
              onClick={handleFormat}
            >
              Format
            </button>
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Download Active File"
              onClick={handleDownload}
            >
              Download
            </button>
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Save Program Version"
              onClick={() => openSaveModal("save")}
            >
              Save
            </button>
            <button
              type="button"
              className="btn-opp-sec pg-tool-btn"
              title="Toggle AI Coding Assistant"
              onClick={() => setShowAi((v) => !v)}
            >
              AI Assistant
            </button>
            {running && (
              <button
                type="button"
                className="ai-stop-btn"
                onClick={() => abortRef.current && abortRef.current.abort()}
              >
                &#9632; Stop
              </button>
            )}
            <button
              type="button"
              className="btn-opp-pri pg-run-btn"
              disabled={running}
              onClick={handleRun}
            >
              &#9654; Run Code
            </button>
          </div>
        </div>

        {/* Multi-File Tabs Row */}
        <div className="pg-filetabs-bar">
          <div className="pg-filetabs-list">
            {files.map((f, idx) => (
              <button
                key={idx}
                type="button"
                className={`pg-file-tab${idx === activeFileIdx ? " active" : ""}`}
                onClick={() => {
                  setActiveFileIdx(idx);
                  if (f.language) setLanguage(f.language);
                }}
              >
                <span>{f.name}</span>
                {files.length > 1 && (
                  <span
                    className="pg-file-tab-close"
                    title="Close file"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseFile(idx);
                    }}
                  >
                    &times;
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="pg-filetabs-actions">
            <button type="button" className="pg-mini-btn" onClick={handleAddFile}>
              + New File
            </button>
            <button
              type="button"
              className="pg-mini-btn"
              onClick={() => updateActiveCode(PG_LANG_CONFIG[language]?.starter || "")}
            >
              Reset Starter
            </button>
          </div>
        </div>

        {/* Main Responsive IDE Workbench */}
        <div className="pg-workbench">
          {showWs && (
            <aside className="pg-ws-drawer" aria-label="My Workspace">
              <div className="pg-ws-head">
                <strong>My Workspace</strong>
                <button
                  type="button"
                  className="pg-icon-tiny"
                  aria-label="Close workspace"
                  onClick={() => setShowWs(false)}
                >
                  &times;
                </button>
              </div>
              <div className="pg-ws-tabs">
                {["saved", "recent", "history"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`pg-ws-tab${wsTab === t ? " active" : ""}`}
                    onClick={() => setWsTab(t)}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              <div className="pg-ws-list">
                {wsTab === "history" ? (
                  !activeProgramId ? (
                    <p style={{ fontSize: 12, color: "#64748b", padding: 10 }}>
                      Save or open a program from Workspace first to view &amp; restore its version history.
                    </p>
                  ) : versionsLoading ? (
                    <p style={{ fontSize: 12, color: "#64748b", padding: 10 }}>Loading version history...</p>
                  ) : versions.length === 0 ? (
                    <p style={{ fontSize: 12, color: "#64748b", padding: 10 }}>No saved snapshots yet.</p>
                  ) : (
                    versions.map((v) => (
                      <div key={v.id} className="pg-ws-item">
                        <div className="pg-ws-item-top">
                          <strong>{v.versionLabel}</strong>
                          <span className="pg-status-chip">{String(v.language || "js").toUpperCase()}</span>
                        </div>
                        <div className="pg-ws-item-meta">
                          {String(v.createdAt || "").replace("T", " ").slice(0, 16)}
                        </div>
                        <div className="pg-ws-item-acts">
                          <button
                            type="button"
                            className="pg-mini-btn"
                            onClick={() => {
                              if (Array.isArray(v.files) && v.files.length) {
                                setFiles(v.files.map((x) => ({ ...x })));
                                setActiveFileIdx(0);
                                setLanguage(v.files[0].language || v.language || "javascript");
                                showToast(`Restored ${v.versionLabel} into editor ✓`);
                              }
                            }}
                          >
                            Restore Version
                          </button>
                        </div>
                      </div>
                    ))
                  )
                ) : filteredWsPrograms.length === 0 ? (
                  <p style={{ fontSize: 12, color: "#64748b", padding: 10 }}>
                    No saved programs yet. Click <strong>Save</strong> in the toolbar to save your code privately.
                  </p>
                ) : (
                  filteredWsPrograms.map((p) => {
                    const pTitle = p.title || p.name || "Untitled Program";
                    return (
                      <div key={p.id} className={`pg-ws-item${p.id === activeProgramId ? " active" : ""}`}>
                        <div className="pg-ws-item-top">
                          <strong>{pTitle}</strong>
                          <span className="pg-status-chip">{String(p.language || "js").toUpperCase()}</span>
                        </div>
                        <div className="pg-ws-item-meta">
                          {p.versionCount || 1} version(s) &bull; {String(p.updatedAt || "").slice(0, 10)}
                        </div>
                        <div className="pg-ws-item-acts">
                          <button
                            type="button"
                            className="pg-mini-btn"
                            onClick={() => {
                              setActiveProgramId(p.id);
                              setActiveTitle(pTitle);
                              setLanguage(p.language || "javascript");
                              if (Array.isArray(p.files) && p.files.length) setFiles(p.files);
                              setActiveFileIdx(0);
                              showToast(`Loaded "${pTitle}" ✓`);
                            }}
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            className="pg-mini-btn"
                            onClick={() => {
                              setActiveProgramId(p.id);
                              setActiveTitle(pTitle);
                              openSaveModal("rename");
                            }}
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            className="pg-mini-btn btn-text-danger"
                            onClick={() => setDeleteTarget(p)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          <div className="pg-center-pane">
            <div className="pg-editor-surface">
              <textarea
                className="pg-textarea"
                style={{
                  background: isDarkEditor ? "#1e1e1e" : "#ffffff",
                  color: isDarkEditor ? "#f4f4f5" : "#09090b",
                }}
                spellCheck={false}
                aria-label="Code editor"
                value={activeFile?.code || ""}
                onKeyDown={(e) =>
                  handleCodeEditorKeyDown(
                    e,
                    activeFile?.code || "",
                    updateActiveCode,
                    language === "python" ? 4 : 2
                  )
                }
                onChange={(e) => updateActiveCode(e.target.value)}
              />
            </div>

            <div className="pg-bottom-console">
              <div className="pg-console-header">
                <div className="pg-console-tabs" role="tablist">
                  {[
                    { k: "output", l: "Output" },
                    { k: "input", l: "Input (stdin)" },
                    { k: "problems", l: "Problems" },
                    { k: "testcases", l: "Test Cases" },
                  ].map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      className={`lc-tab${bottomTab === t.k ? " active" : ""}`}
                      onClick={() => setBottomTab(t.k)}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
                <div className="pg-console-meta">
                  <span className={`pg-status-chip${execState.kind ? ` ${execState.kind}` : ""}`}>
                    {execState.provider ? `${execState.status} • ${execState.provider}` : execState.status}
                  </span>
                  {metricParts.length > 0 && (
                    <span className="pg-metrics-chip">{metricParts.join(" • ")}</span>
                  )}
                  <button
                    type="button"
                    className="pg-mini-btn"
                    onClick={() =>
                      setExecState({
                        status: "Ready",
                        kind: "",
                        provider: "",
                        stdout: "",
                        compileError: "",
                        runtimeError: "",
                        timeMs: null,
                        memoryKb: null,
                      })
                    }
                  >
                    Clear
                  </button>
                </div>
              </div>

              {bottomTab === "output" && (
                <div className="pg-console-body">
                  {execState.compileError && (
                    <div className="pg-error-box compile">
                      <strong>Compilation Error</strong>
                      <pre>{execState.compileError}</pre>
                    </div>
                  )}
                  {execState.runtimeError && (
                    <div className="pg-error-box runtime">
                      <strong>Runtime Error</strong>
                      <pre>{execState.runtimeError}</pre>
                    </div>
                  )}
                  <pre className="pg-stdout-box">
                    {execState.stdout ||
                      (execState.compileError || execState.runtimeError
                        ? ""
                        : "(Program finished with no stdout output)")}
                  </pre>
                </div>
              )}

              {bottomTab === "input" && (
                <div className="pg-console-body">
                  <label
                    htmlFor="pg-stdin-input"
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#64748b",
                      display: "block",
                      marginBottom: 6,
                    }}
                  >
                    Custom Standard Input (stdin) — passed directly to your program during execution:
                  </label>
                  <textarea
                    id="pg-stdin-input"
                    className="pg-stdin-textarea"
                    placeholder={"Example:\n5\n10 20 30 40 50"}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                  />
                </div>
              )}

              {bottomTab === "problems" && (
                <div className="pg-console-body">
                  <div className="pg-chal-toolbar">
                    <div className="pg-chal-filters">
                      <select
                        className="lc-select"
                        value={chalDiff}
                        onChange={(e) => setChalDiff(e.target.value)}
                      >
                        <option value="all">All Levels</option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <select
                        className="lc-select"
                        value={chalTopic}
                        onChange={(e) => setChalTopic(e.target.value)}
                      >
                        <option value="all">All Topics</option>
                        <option value="Arrays">Arrays</option>
                        <option value="Strings">Strings</option>
                        <option value="Math">Math &amp; Logic</option>
                        <option value="DP">DP &amp; Graphs</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      className="btn-opp-sec"
                      style={{ flex: "0 0 auto", padding: "5px 11px", fontSize: 12 }}
                      onClick={() => navigateTo("arena")}
                    >
                      Open 100 Practice Problems &rarr;
                    </button>
                  </div>
                  <div className="pg-chal-grid">
                    {filteredChallenges.length === 0 ? (
                      <p style={{ fontSize: 12.5, color: "#64748b" }}>
                        No challenges match the selected filters.
                      </p>
                    ) : (
                      filteredChallenges.map((c) => {
                        const solved = solvedIds.includes(c.id);
                        return (
                          <div key={c.id} className="pg-chal-card">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 6,
                                flexWrap: "wrap",
                              }}
                            >
                              <strong style={{ fontSize: 13 }}>
                                {c.isDaily ? "★ Daily: " : ""}
                                {c.title}
                              </strong>
                              <span className={`pg-status-chip${solved ? " ok" : ""}`}>
                                {solved ? "Solved ✓" : `${c.difficulty} • ${c.topic}`}
                              </span>
                            </div>
                            <p>{c.desc}</p>
                            <div style={{ display: "flex", gap: 6, marginTop: "auto" }}>
                              <button
                                type="button"
                                className="pg-mini-btn"
                                onClick={() => {
                                  setActiveChalId(c.id);
                                  setTestResults(null);
                                  setBottomTab("testcases");
                                }}
                              >
                                Load &amp; Test
                              </button>
                              <button
                                type="button"
                                className="pg-mini-btn"
                                onClick={() => {
                                  setActiveChalId(c.id);
                                  setStdin(c.sampleInput || "");
                                  setBottomTab("input");
                                  showToast(`Loaded sample stdin for "${c.title}" ✓`);
                                }}
                              >
                                Load Sample Input
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {bottomTab === "testcases" && (
                <div className="pg-console-body">
                  <div className="pg-tc-head">
                    <div>
                      <strong>
                        {activeChallenge.title} ({activeChallenge.difficulty} • {activeChallenge.topic})
                        {solvedIds.includes(activeChallenge.id) ? " — Solved ✓" : ""}
                      </strong>
                      <p style={{ fontSize: 12, color: "#64748b" }}>{activeChallenge.desc}</p>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn-opp-sec"
                        style={{ flex: "0 0 auto", padding: "6px 12px" }}
                        disabled={running}
                        onClick={() => handleRunTests(false)}
                      >
                        Run Sample Tests
                      </button>
                      <button
                        type="button"
                        className="btn-opp-pri"
                        style={{ flex: "0 0 auto", padding: "6px 13px" }}
                        disabled={running}
                        onClick={() => handleRunTests(true)}
                      >
                        Submit Solution &#10003;
                      </button>
                    </div>
                  </div>
                  <div className="pg-tc-results">
                    {!testResults ? (
                      activeChallenge.testCases.map((tc, idx) => (
                        <div key={idx} className="lc-case-box" style={{ fontSize: 12 }}>
                          <strong>Sample Case {idx + 1}</strong> &bull; Input: <code>{tc.input}</code>{" "}
                          &rarr; Expected Output: <code>{tc.expected}</code>
                        </div>
                      ))
                    ) : testResults.compileError ? (
                      <div className="pg-error-box compile">
                        <strong>Compilation Error ({testResults.provider || "Sandbox"})</strong>
                        <pre>{testResults.compileError}</pre>
                      </div>
                    ) : testResults.runtimeError ? (
                      <div className="pg-error-box runtime">{testResults.runtimeError}</div>
                    ) : (
                      (testResults.results || []).map((r, i) => (
                        <div key={i} className="lc-case-box" style={{ fontSize: 12 }}>
                          <strong style={{ color: r.passed ? "#16a34a" : "#dc2626" }}>
                            Case {r.idx ?? i + 1}: {r.passed ? "Passed ✓" : "Wrong Answer"}
                          </strong>{" "}
                          Input: <code>{r.input}</code> | Expected: <code>{r.expected}</code> | Actual:{" "}
                          <code>{r.actual}</code>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {showAi && (
            <aside className="pg-ai-sidebar" aria-label="AI Coding Assistant">
              <div className="pg-ai-head">
                <div>
                  <strong>AI Coding Assistant</strong>
                  <span>Reads active editor &amp; errors</span>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button type="button" className="pg-mini-btn" onClick={() => setAiLog([])}>
                    Clear
                  </button>
                  <button
                    type="button"
                    className="pg-icon-tiny"
                    aria-label="Collapse AI assistant"
                    onClick={() => setShowAi(false)}
                  >
                    &times;
                  </button>
                </div>
              </div>

              <div className="pg-ai-chat-log">
                {aiLog.map((m, i) =>
                  m.role === "user" ? (
                    <div key={i} className="sp-msg user">
                      {m.text}
                    </div>
                  ) : (
                    <AiChatBubble key={i} className="sp-msg agent" text={m.text} />
                  )
                )}
                {aiBusy && <AiChatBubble className="sp-msg agent" typing />}
              </div>

              <form className="sp-chat-input-bar" onSubmit={askAi}>
                <input
                  type="text"
                  placeholder="Ask AI about your code or errors..."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                />
                {aiBusy ? (
                  <button
                    type="button"
                    className="ai-stop-btn"
                    onClick={() => {
                      aiAbortRef.current?.abort();
                      setAiBusy(false);
                    }}
                  >
                    &#9632; Stop
                  </button>
                ) : (
                  <button type="submit" className="sp-send-btn">
                    Ask &rarr;
                  </button>
                )}
              </form>
            </aside>
          )}
        </div>
      </div>

      {saveModalOpen && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setSaveModalOpen(false)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="opp-status-pill">My Workspace</span>
                <h2 style={{ marginTop: 6 }}>
                  {saveMode === "rename" ? "Rename Program" : "Save Program to Workspace"}
                </h2>
                <p>Saved privately under your account with automatic version history.</p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setSaveModalOpen(false)}>
                &times;
              </button>
            </div>
            <form className="opp-modal-body" onSubmit={handleSaveProgram}>
              <div className="tf-field">
                <label>Program Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Binary Search Template"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                />
              </div>
              {saveMode !== "rename" && (
                <div className="tf-field">
                  <label>Version Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Optimized O(log n) solution"
                    value={saveLabel}
                    onChange={(e) => setSaveLabel(e.target.value)}
                  />
                </div>
              )}
              <div className="opp-modal-foot">
                <button type="button" className="btn-opp-sec" onClick={() => setSaveModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-opp-pri">
                  Save Program &#10003;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="opp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}
        >
          <div className="opp-modal-card">
            <div className="opp-modal-head">
              <div>
                <span className="contest-live-pill opp-status-pill">Confirm Delete</span>
                <h2 style={{ marginTop: 6 }}>Delete Saved Program?</h2>
                <p>
                  This will permanently remove &ldquo;{deleteTarget.title || deleteTarget.name}&rdquo; and all
                  saved versions from your workspace.
                </p>
              </div>
              <button type="button" className="opp-modal-close" onClick={() => setDeleteTarget(null)}>
                &times;
              </button>
            </div>
            <div className="opp-modal-foot">
              <button type="button" className="btn-opp-sec" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-opp-pri"
                style={{ background: "#dc2626", borderColor: "#dc2626", color: "#ffffff" }}
                onClick={handleDeleteProgram}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
