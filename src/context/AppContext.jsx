import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiRequest, clearSessionHint, hasSessionHint, saveAuthToken, saveSessionHint } from "../lib/api";
import {
  DEFAULT_ACTIVITY,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  PUBLIC_SECTIONS,
  ROUTE_TO_VIEW,
  SECTION_LABELS,
  STORAGE_KEYS,
  VIEW_TO_ROUTE,
} from "../lib/constants";
import { loadArenaProblems, loadFallbackOpportunities } from "../lib/data";

const CACHED_USER_KEY = "devprep_cached_user_v1";

const AppContext = createContext(null);

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function mergeOppLists(customArr, liveArr, fallbackArr) {
  const seen = new Set();
  const out = [];
  const push = (item) => {
    if (!item || !item.title) return;
    const k = `${String(item.title).toLowerCase().trim()}|${String(item.organizer || "").toLowerCase().trim()}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push(item);
  };
  (customArr || []).forEach(push);
  (liveArr || []).forEach(push);
  (fallbackArr || []).forEach(push);
  return out;
}

export function AppProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const currentView = useMemo(() => {
    const clean = (location.pathname || "/").replace(/\/+$/, "") || "/";
    return ROUTE_TO_VIEW[clean] || "home";
  }, [location.pathname]);

  const cachedUser = useMemo(() => {
    if (!hasSessionHint()) return null;
    const saved = readJsonStorage(CACHED_USER_KEY, null);
    return saved && saved.id ? saved : null;
  }, []);

  const [authReady, setAuthReady] = useState(() => Boolean(cachedUser));
  const [user, setUser] = useState(() => cachedUser);
  const [isFreeUnlocked, setIsFreeUnlocked] = useState(() => Boolean(cachedUser));
  const [pendingSection, setPendingSection] = useState(null);
  const [loginGateInfo, setLoginGateInfo] = useState(null);
  const [loginDefaultMode, setLoginDefaultMode] = useState("login");
  const [oauthBanner, setOauthBanner] = useState(null);

  const [userProfile, setUserProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    ...readJsonStorage(STORAGE_KEYS.PROFILE, {}),
  }));
  const [appSettings, setAppSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readJsonStorage(STORAGE_KEYS.SETTINGS, {}),
  }));
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === "dark";
    } catch {
      return false;
    }
  });

  // Core Workspace Data (datasets lazy-loaded after access is granted)
  const solvedIdsRef = useRef(new Set());
  const arenaBaseRef = useRef([]);
  const [arenaProblems, setArenaProblems] = useState([]);
  const [arenaStars, setArenaStars] = useState(() => readJsonStorage(STORAGE_KEYS.ARENA_STARS, {}));
  const [arenaSubmissions, setArenaSubmissions] = useState({});
  const [arenaNotes, setArenaNotes] = useState({});
  const [arenaCodeDrafts, setArenaCodeDrafts] = useState({});
  const [trackedQuestions, setTrackedQuestions] = useState([]);
  const [activeArenaProblemId, setActiveArenaProblemId] = useState(null);

  const [fallbackOpps, setFallbackOpps] = useState({ hackathons: [], jobs: [] });
  const [oppCustomData, setOppCustomData] = useState({ hackathons: [], jobs: [] });
  const [oppLiveData, setOppLiveData] = useState({
    hackathons: [],
    jobs: [],
    syncedAt: null,
    sources: [],
    status: "idle",
  });
  const [oppSavedMap, setOppSavedMap] = useState(() => readJsonStorage(STORAGE_KEYS.SAVED_OPP, {}));
  const [oppModal, setOppModal] = useState(null); // { item, isHack }

  const [tfListings, setTfListings] = useState(() => readJsonStorage(STORAGE_KEYS.TF_STORAGE, []));
  const [tfInvites, setTfInvites] = useState({ received: [], sent: [] });
  const [tfAppliedMap, setTfAppliedMap] = useState(() => readJsonStorage(STORAGE_KEYS.TF_APPLIED, {}));
  const [tfOptInTipOpen, setTfOptInTipOpen] = useState(false);
  const [tfPrefillHackathon, setTfPrefillHackathon] = useState("");
  const [tfRequestedTab, setTfRequestedTab] = useState("");

  const [contestsBundle, setContestsBundle] = useState({
    contests: [],
    myJoinedIds: [],
    results: [],
    ratingHistory: [],
    performance: {},
  });
  const [playgroundData, setPlaygroundData] = useState({ programs: [], solvedChallengeIds: [] });
  const [interviewDashboard, setInterviewDashboard] = useState(null);
  const [activityAnalytics, setActivityAnalytics] = useState(DEFAULT_ACTIVITY);
  const [notifications, setNotifications] = useState(() => readJsonStorage(STORAGE_KEYS.NOTIFS, []));

  const [skillpath, setSkillpath] = useState({
    hasGenerated: false,
    title: "",
    level: "Beginner",
    timeline: "4 Weeks",
    modules: [],
    activeId: null,
    roadmaps: [],
  });

  // UI Chrome State
  const [toast, setToast] = useState({ visible: false, message: "" });
  const toastTimerRef = useRef(null);

  const [loginPopup, setLoginPopup] = useState({
    visible: false,
    sectionKey: null,
    title: "Login first",
    desc: "",
  });
  const popupTimerRef = useRef(null);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [dashSidebarOpen, setDashSidebarOpen] = useState(false);
  const [profileEditRequested, setProfileEditRequested] = useState(false);

  // PWA State
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState(null);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [isPwaStandalone, setIsPwaStandalone] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      Boolean(window.matchMedia?.("(display-mode: standalone)")?.matches) ||
      window.navigator.standalone === true
    );
  });

  const hasAccess = isFreeUnlocked || user !== null;
  const hasAuthSession = Boolean(user?.id);

  const showToast = useCallback((message) => {
    setToast({ visible: true, message: String(message || "") });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3600);
  }, []);

  const hideTopLoginPopup = useCallback(() => {
    setLoginPopup((prev) => ({ ...prev, visible: false }));
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  }, []);

  const showTopLoginPopup = useCallback((sectionKey) => {
    const sectionName = SECTION_LABELS[sectionKey] || "this section";
    setPendingSection(sectionKey);
    setLoginPopup({
      visible: true,
      sectionKey,
      title: "Login first",
      desc: `Please login first to open ${sectionName}, or click Get Started Free to create your account.`,
    });
    if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    popupTimerRef.current = setTimeout(() => {
      setLoginPopup((prev) => ({ ...prev, visible: false }));
    }, 6000);
  }, []);

  const applyDarkMode = useCallback(
    (enabled, persist = false) => {
      const next = Boolean(enabled);
      setDarkMode(next);
      document.documentElement.classList.toggle("dark-mode", next);
      document.body.classList.toggle("dark-mode", next);
      try {
        localStorage.setItem(STORAGE_KEYS.THEME, next ? "dark" : "light");
      } catch {
        // ignore
      }
      if (persist) {
        setAppSettings((prev) => {
          const updated = { ...prev, darkMode: next };
          try {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
        if (hasAuthSession) {
          apiRequest("/api/settings", { method: "PUT", body: { darkMode: next } });
        }
      }
    },
    [hasAuthSession]
  );

  // Sync dark mode class on initial mount
  useEffect(() => {
    document.documentElement.classList.toggle("dark-mode", darkMode);
    document.body.classList.toggle("dark-mode", darkMode);
  }, [darkMode]);

  // Sync body.in-dashboard class with route
  useEffect(() => {
    const inDash = !["home", "login"].includes(currentView);
    document.body.classList.toggle("in-dashboard", inDash);
    try {
      if (currentView !== "login") sessionStorage.setItem(STORAGE_KEYS.LAST_VIEW, currentView);
    } catch {
      // ignore
    }
  }, [currentView]);

  const applyBootstrapData = useCallback(
    (boot) => {
      if (!boot || !boot.user) return;
      const nextProfile = {
        ...DEFAULT_PROFILE,
        name: boot.user.name || "Developer",
        sub: boot.user.sub || "",
        email: boot.user.email || "",
        track: boot.user.track || "",
        skills: boot.user.skills || "",
        github: boot.user.github || "",
        xUrl: boot.user.xUrl || "",
        linkedin: boot.user.linkedin || "",
        portfolio: boot.user.portfolio || "",
        bio: boot.user.bio || "",
        avatarUrl: boot.user.avatarUrl || "",
        authProvider: boot.user.authProvider || "email",
        codingPlatforms: Array.isArray(boot.user.codingPlatforms) ? boot.user.codingPlatforms : [],
      };
      const nextSettings = {
        ...DEFAULT_SETTINGS,
        ...(boot.user.settings || {}),
      };
      setUserProfile(nextProfile);
      setAppSettings(nextSettings);
      if (typeof nextSettings.darkMode === "boolean") {
        applyDarkMode(nextSettings.darkMode, false);
      }
      setUser({ id: boot.user.id, name: nextProfile.name, email: nextProfile.email });
      setIsFreeUnlocked(true);

      const stars = boot.arena?.stars && typeof boot.arena.stars === "object" ? boot.arena.stars : {};
      const subs = boot.arena?.submissions && typeof boot.arena.submissions === "object" ? boot.arena.submissions : {};
      const notes = boot.arena?.notes && typeof boot.arena.notes === "object" ? boot.arena.notes : {};
      const solvedSet = new Set(
        (Array.isArray(boot.arena?.solvedIds) ? boot.arena.solvedIds : []).map((x) => String(x))
      );
      solvedIdsRef.current = solvedSet;
      setArenaStars(stars);
      setArenaSubmissions(subs);
      setArenaNotes(notes);
      if (arenaBaseRef.current.length > 0) {
        setArenaProblems(arenaBaseRef.current.map((p) => ({ ...p, solved: solvedSet.has(String(p.id)) })));
      }
      setTrackedQuestions(Array.isArray(boot.trackedQuestions) ? boot.trackedQuestions : []);

      const customOpps = Array.isArray(boot.customOpportunities) ? boot.customOpportunities : [];
      setOppCustomData({
        hackathons: customOpps.filter((o) => o.kind !== "job"),
        jobs: customOpps.filter((o) => o.kind === "job"),
      });
      const savedOpps = boot.savedOpps && typeof boot.savedOpps === "object" ? boot.savedOpps : {};
      setOppSavedMap(savedOpps);

      const nextTf = Array.isArray(boot.teamforge) ? boot.teamforge : [];
      setTfListings(nextTf);
      setTfInvites({
        received: Array.isArray(boot.teamInvites?.received) ? boot.teamInvites.received : [],
        sent: Array.isArray(boot.teamInvites?.sent) ? boot.teamInvites.sent : [],
      });
      const nextApplied = boot.appliedMap && typeof boot.appliedMap === "object" ? boot.appliedMap : {};
      setTfAppliedMap(nextApplied);

      if (boot.contestsBundle && typeof boot.contestsBundle === "object") {
        setContestsBundle((prev) => ({ ...prev, ...boot.contestsBundle }));
      }
      if (boot.playgroundData && typeof boot.playgroundData === "object") {
        setPlaygroundData({
          programs: Array.isArray(boot.playgroundData.programs) ? boot.playgroundData.programs : [],
          solvedChallengeIds: Array.isArray(boot.playgroundData.solvedChallengeIds)
            ? boot.playgroundData.solvedChallengeIds
            : [],
        });
      }
      if (boot.interviewDashboard) {
        setInterviewDashboard(boot.interviewDashboard);
      }
      if (boot.activityAnalytics && typeof boot.activityAnalytics === "object") {
        setActivityAnalytics(boot.activityAnalytics);
      }
      const nextNotifs = Array.isArray(boot.notifications) ? boot.notifications : [];
      setNotifications(nextNotifs);

      if (boot.skillpath && (boot.skillpath.hasGenerated || (Array.isArray(boot.skillpath.roadmaps) && boot.skillpath.roadmaps.length > 0))) {
        const roadmaps = Array.isArray(boot.skillpath.roadmaps) && boot.skillpath.roadmaps.length > 0
          ? boot.skillpath.roadmaps
          : [
              {
                id: boot.skillpath.activeId || "rm-legacy",
                title: boot.skillpath.title || "Custom Learning Path",
                level: boot.skillpath.level || "Beginner",
                timeline: boot.skillpath.timeline || "4 Weeks",
                source: /custom|manual/i.test(boot.skillpath.level || "") ? "custom" : "ai",
                modules: Array.isArray(boot.skillpath.modules) ? boot.skillpath.modules : [],
              },
            ];
        const active = roadmaps.find((r) => r.id === boot.skillpath.activeId) || roadmaps[0];
        setSkillpath({
          hasGenerated: Boolean(active),
          title: active?.title || "",
          level: active?.level || "Beginner",
          timeline: active?.timeline || "4 Weeks",
          modules: Array.isArray(active?.modules) ? active.modules : [],
          activeId: active?.id || null,
          roadmaps,
        });
      } else {
        setSkillpath({
          hasGenerated: false,
          title: "",
          level: "Beginner",
          timeline: "4 Weeks",
          modules: [],
          activeId: null,
          roadmaps: [],
        });
      }

      try {
        localStorage.setItem(CACHED_USER_KEY, JSON.stringify({ id: boot.user.id, name: nextProfile.name, email: nextProfile.email }));
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(nextSettings));
        localStorage.setItem(STORAGE_KEYS.TF_APPLIED, JSON.stringify(nextApplied));
        localStorage.setItem(STORAGE_KEYS.ARENA_STARS, JSON.stringify(stars));
        localStorage.setItem(STORAGE_KEYS.SAVED_OPP, JSON.stringify(savedOpps));
        localStorage.setItem(STORAGE_KEYS.TF_STORAGE, JSON.stringify(nextTf));
        localStorage.setItem(STORAGE_KEYS.NOTIFS, JSON.stringify(nextNotifs));
      } catch {
        // ignore
      }

      if (!nextSettings.teamforgeRecommendTipSeen && !nextSettings.teamforgeRecommendOptIn) {
        setTimeout(() => {
          setTfOptInTipOpen(true);
        }, 600);
      }
    },
    [applyDarkMode]
  );

  const openLoginPage = useCallback(
    ({ gatedFromSection = null, defaultMode = "login" } = {}) => {
      setMobileDrawerOpen(false);
      hideTopLoginPopup();
      setLoginDefaultMode(defaultMode);
      setOauthBanner(null);
      if (gatedFromSection) {
        const sectionName = SECTION_LABELS[gatedFromSection] || "this feature";
        setPendingSection(gatedFromSection);
        setLoginGateInfo({
          title: "Login first",
          desc: `Please log in or create an account to access ${sectionName} — or click "Get Started Free" below to explore the entire website for free.`,
        });
      } else {
        setPendingSection(null);
        setLoginGateInfo(null);
      }
      navigate("/login");
    },
    [hideTopLoginPopup, navigate]
  );

  const navigateTo = useCallback(
    (sectionKey) => {
      setMobileDrawerOpen(false);
      setDashSidebarOpen(false);

      let targetView = String(sectionKey || "");
      let tfTab = "";
      if (targetView.startsWith("teamforge:")) {
        tfTab = targetView.slice("teamforge:".length).trim();
        targetView = "teamforge";
      }

      if (targetView === "home" && hasAccess) {
        hideTopLoginPopup();
        navigate("/dashboard");
        return;
      }

      if (PUBLIC_SECTIONS.has(targetView)) {
        hideTopLoginPopup();
        navigate(VIEW_TO_ROUTE[targetView] || "/");
        return;
      }

      if (!hasAccess) {
        showTopLoginPopup(targetView);
        return;
      }

      hideTopLoginPopup();
      const route = VIEW_TO_ROUTE[targetView];
      if (route) {
        if (targetView === "teamforge" && tfTab) {
          setTfRequestedTab(tfTab);
        }
        navigate(route);
      }
    },
    [hasAccess, hideTopLoginPopup, navigate, showTopLoginPopup]
  );

  const scrollToLandingSection = useCallback(
    (sectionId) => {
      setMobileDrawerOpen(false);
      setDashSidebarOpen(false);
      hideTopLoginPopup();
      const doScroll = () => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      if (currentView !== "home") {
        navigate("/");
        requestAnimationFrame(() => requestAnimationFrame(doScroll));
      } else {
        doScroll();
      }
    },
    [currentView, hideTopLoginPopup, navigate]
  );

  const unlockFreeWebsite = useCallback(
    async (destination = "dashboard") => {
      setMobileDrawerOpen(false);
      hideTopLoginPopup();
      if (!hasAuthSession) {
        const res = await apiRequest("/api/auth/demo", { method: "POST", body: { rememberMe: true } });
        if (res.ok && res.data?.bootstrap) {
          saveAuthToken("");
          saveSessionHint(true);
          applyBootstrapData(res.data.bootstrap);
          showToast("Free Access Activated! Welcome to your DevPrep Home.");
          navigate(VIEW_TO_ROUTE[destination] || "/dashboard");
          return;
        }
      }
      setIsFreeUnlocked(true);
      showToast("Free Access Activated! Welcome to your DevPrep Home.");
      navigate(VIEW_TO_ROUTE[destination] || "/dashboard");
    },
    [applyBootstrapData, hasAuthSession, hideTopLoginPopup, navigate, showToast]
  );

  const lockOrSignOut = useCallback(() => {
    setMobileDrawerOpen(false);
    setDashSidebarOpen(false);
    if (hasAuthSession || hasSessionHint()) {
      apiRequest("/api/auth/logout", { method: "POST" });
    }
    saveAuthToken("");
    clearSessionHint();
    try {
      sessionStorage.removeItem(STORAGE_KEYS.LAST_VIEW);
      sessionStorage.removeItem(STORAGE_KEYS.TF_DRAFT);
      sessionStorage.removeItem(STORAGE_KEYS.TF_CREATE_OPEN);
      sessionStorage.removeItem(STORAGE_KEYS.TF_TAB);
      sessionStorage.removeItem(STORAGE_KEYS.OPP_TAB);
      sessionStorage.removeItem(STORAGE_KEYS.ARENA_MODE);
      [
        CACHED_USER_KEY,
        STORAGE_KEYS.PROFILE,
        STORAGE_KEYS.SAVED_OPP,
        STORAGE_KEYS.NOTIFS,
        STORAGE_KEYS.TF_STORAGE,
        STORAGE_KEYS.TF_APPLIED,
        STORAGE_KEYS.ARENA_STARS,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    solvedIdsRef.current = new Set();
    setIsFreeUnlocked(false);
    setUser(null);
    setPendingSection(null);
    setArenaProblems(arenaBaseRef.current.map((p) => ({ ...p, solved: false })));
    setArenaStars({});
    setArenaSubmissions({});
    setArenaNotes({});
    setArenaCodeDrafts({});
    setOppSavedMap({});
    setOppCustomData({ hackathons: [], jobs: [] });
    setTrackedQuestions([]);
    setTfListings([]);
    setTfInvites({ received: [], sent: [] });
    setTfAppliedMap({});
    setNotifications([]);
    setActivityAnalytics(DEFAULT_ACTIVITY);
    setUserProfile(DEFAULT_PROFILE);
    setInterviewDashboard(null);
    setPlaygroundData({ programs: [], solvedChallengeIds: [] });
    setContestsBundle({
      contests: [],
      myJoinedIds: [],
      results: [],
      ratingHistory: [],
      performance: {},
    });
    setSkillpath({
      hasGenerated: false,
      title: "",
      level: "Beginner",
      timeline: "4 Weeks",
      modules: [],
      activeId: null,
      roadmaps: [],
    });
    navigate("/");
    showToast("Signed out — visitor view restored.");
  }, [hasAuthSession, navigate, showToast]);

  // Restore session & consume OAuth URL params once on initial mount
  useEffect(() => {
    let active = true;
    const init = async () => {
      const url = new URL(window.location.href);
      const oauthToken = url.searchParams.get("oauth_token");
      const oauthProvider = url.searchParams.get("oauth_provider") || "";
      const oauthNext = url.searchParams.get("oauth_next") || "dashboard";
      const oauthError = url.searchParams.get("oauth_error");
      let oauthResult = null;

      if (oauthToken || oauthProvider || oauthError) {
        url.searchParams.delete("oauth_token");
        url.searchParams.delete("oauth_provider");
        url.searchParams.delete("oauth_next");
        url.searchParams.delete("oauth_error");
        const remaining = url.searchParams.toString();
        window.history.replaceState(null, "", url.pathname + (remaining ? `?${remaining}` : "") + url.hash);
        if (oauthError) oauthResult = { ok: false, error: oauthError };
        else {
          if (oauthToken) saveAuthToken(oauthToken);
          oauthResult = { ok: true, provider: oauthProvider || "OAuth", next: oauthNext };
        }
      }

      if (oauthResult && !oauthResult.ok) {
        const errMap = {
          google_not_configured: "Google OAuth keys are missing in .env.",
          github_not_configured: "GitHub OAuth keys are missing in .env.",
          invalid_state: "Login session expired or state check failed. Please try again.",
          google_cancelled: "Google sign-in was cancelled.",
          github_cancelled: "GitHub sign-in was cancelled.",
          google_email_unverified: "Your Google email address must be verified to sign in.",
          google_auth_failed: "Google sign-in failed. Please try again.",
          github_email_unverified: "Your GitHub account must have a verified email address to sign in.",
          github_email_missing: "No email was returned from GitHub. Enable a primary verified email.",
          github_auth_failed: "GitHub sign-in failed. Please try again.",
        };
        const msg = errMap[oauthResult.error] || `OAuth sign-in error: ${oauthResult.error}`;
        setOauthBanner({ title: "Social Sign-In Could Not Complete", desc: msg, codeText: "" });
        showToast(msg);
        navigate("/login", { replace: true });
        if (active) setAuthReady(true);
        return;
      }

      const cleanPath = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
      const requestedView = oauthResult?.ok && oauthResult.next ? oauthResult.next : ROUTE_TO_VIEW[cleanPath];

      const res = await apiRequest("/api/auth/session");
      if (!active) return;

      if (res.ok && res.data?.authenticated && res.data?.bootstrap) {
        saveAuthToken("");
        saveSessionHint(res.data.persistent !== false);
        applyBootstrapData(res.data.bootstrap);
        if (oauthResult?.ok) {
          showToast(`Signed in with ${oauthResult.provider}! Welcome to DevPrep.`);
        }
        if (requestedView && requestedView !== "login" && requestedView !== "home" && VIEW_TO_ROUTE[requestedView]) {
          if (cleanPath !== VIEW_TO_ROUTE[requestedView]) {
            navigate(VIEW_TO_ROUTE[requestedView], { replace: true });
          }
        } else if (cleanPath === "/" || cleanPath === "/login") {
          navigate("/dashboard", { replace: true });
        }
      } else {
        saveAuthToken("");
        clearSessionHint();
        try {
          localStorage.removeItem(CACHED_USER_KEY);
        } catch {
          // ignore
        }
        setUser(null);
        setIsFreeUnlocked(false);
        if (requestedView && requestedView !== "home" && requestedView !== "login") {
          navigate("/", { replace: true });
          showTopLoginPopup(requestedView);
        }
      }
      setAuthReady(true);
    };

    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // PWA listeners & online/offline status
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    const onInstalled = () => {
      setDeferredPwaPrompt(null);
      setPwaGuideOpen(false);
      setIsPwaStandalone(true);
      showToast("DevPrep app installed!");
    };
    const onOffline = () => showToast("You are offline — cached pages remain available.");
    const onOnline = () => showToast("Back online.");

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [showToast]);

  const triggerPwaInstall = useCallback(async () => {
    if (deferredPwaPrompt) {
      deferredPwaPrompt.prompt();
      try {
        const choice = await deferredPwaPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          setDeferredPwaPrompt(null);
          setPwaGuideOpen(false);
          return;
        }
      } catch {
        // ignore
      }
      setDeferredPwaPrompt(null);
      return;
    }
    setPwaGuideOpen(true);
  }, [deferredPwaPrompt]);

  // Lazy-load large static datasets only once user enters the workspace
  useEffect(() => {
    if (!hasAccess) return;
    let alive = true;
    if (arenaBaseRef.current.length === 0) {
      loadArenaProblems().then((list) => {
        if (!alive || !list.length) return;
        arenaBaseRef.current = list;
        const solvedSet = solvedIdsRef.current;
        setArenaProblems(list.map((p) => ({ ...p, solved: solvedSet.has(String(p.id)) })));
      });
    }
    if (fallbackOpps.hackathons.length === 0 && fallbackOpps.jobs.length === 0) {
      loadFallbackOpportunities().then((data) => {
        if (!alive) return;
        setFallbackOpps(data);
      });
    }
    return () => {
      alive = false;
    };
  }, [hasAccess, fallbackOpps.hackathons.length, fallbackOpps.jobs.length]);

  // Derived Opportunities Lists
  const activeHackathons = useMemo(
    () => mergeOppLists(oppCustomData.hackathons, oppLiveData.hackathons, fallbackOpps.hackathons),
    [oppCustomData.hackathons, oppLiveData.hackathons, fallbackOpps.hackathons]
  );
  const activeJobs = useMemo(
    () => mergeOppLists(oppCustomData.jobs, oppLiveData.jobs, fallbackOpps.jobs),
    [oppCustomData.jobs, oppLiveData.jobs, fallbackOpps.jobs]
  );

  // Actions
  const syncLiveOpportunities = useCallback(
    async (forceRefresh = false) => {
      setOppLiveData((prev) => ({ ...prev, status: "loading" }));
      const url = `/api/opportunities/live${forceRefresh ? "?refresh=1" : ""}`;
      const res = await apiRequest(url);
      if (res.ok && res.data) {
        setOppLiveData({
          hackathons: Array.isArray(res.data.hackathons) ? res.data.hackathons : [],
          jobs: Array.isArray(res.data.jobs) ? res.data.jobs : [],
          syncedAt: res.data.syncedAt || new Date().toISOString(),
          sources: Array.isArray(res.data.sources) ? res.data.sources : [],
          status: res.data.offline ? "offline" : "live",
        });
        if (forceRefresh) showToast("Live opportunities refreshed.");
      } else {
        setOppLiveData((prev) => ({ ...prev, status: "offline" }));
      }
    },
    [showToast]
  );

  // Fetch live opportunities once authenticated
  useEffect(() => {
    if (hasAccess && oppLiveData.status === "idle") {
      syncLiveOpportunities(false);
    }
  }, [hasAccess, oppLiveData.status, syncLiveOpportunities]);

  const toggleSavedOpportunity = useCallback(
    async (key, title) => {
      let nextVal = false;
      setOppSavedMap((prev) => {
        const next = { ...prev };
        if (next[key]) {
          delete next[key];
          nextVal = false;
        } else {
          next[key] = true;
          nextVal = true;
        }
        try {
          localStorage.setItem(STORAGE_KEYS.SAVED_OPP, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      showToast(nextVal ? `Saved "${title}" ★` : `Removed "${title}" from Saved.`);
      if (hasAuthSession) {
        await apiRequest("/api/saved/toggle", { method: "POST", body: { key, title } });
      }
    },
    [hasAuthSession, showToast]
  );

  const toggleArenaStar = useCallback(
    async (probId, probTitle) => {
      const k = String(probId);
      let nextStar = false;
      setArenaStars((prev) => {
        const next = { ...prev };
        if (next[k]) {
          delete next[k];
          nextStar = false;
        } else {
          next[k] = true;
          nextStar = true;
        }
        try {
          localStorage.setItem(STORAGE_KEYS.ARENA_STARS, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      showToast(nextStar ? `Bookmarked "${probTitle}" ★` : `Removed bookmark for "${probTitle}".`);
      if (hasAuthSession) {
        await apiRequest("/api/arena/star", { method: "POST", body: { problemId: probId, title: probTitle } });
      }
    },
    [hasAuthSession, showToast]
  );

  const persistQuickSetting = useCallback(
    async (patch) => {
      setAppSettings((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (hasAuthSession) {
        return apiRequest("/api/settings", { method: "PUT", body: patch });
      }
      return { ok: true };
    },
    [hasAuthSession]
  );

  const persistProfile = useCallback(
    async (nextProfile) => {
      const prevProfile = userProfile;
      const prevUser = user;
      setUserProfile(nextProfile);
      setUser((prev) => (prev ? { ...prev, name: nextProfile.name, email: nextProfile.email } : prev));
      try {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
      } catch {
        // ignore
      }
      if (hasAuthSession) {
        const res = await apiRequest("/api/profile", { method: "PUT", body: nextProfile });
        if (!res.ok) {
          setUserProfile(prevProfile);
          setUser(prevUser);
          try {
            localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(prevProfile));
          } catch {
            // ignore
          }
          showToast(res.data?.error || "Could not save profile to server.");
          return res;
        }
      }
      return { ok: true };
    },
    [hasAuthSession, showToast, userProfile, user]
  );

  const persistSkillPath = useCallback(
    async (nextSp) => {
      const roadmaps = Array.isArray(nextSp?.roadmaps) ? nextSp.roadmaps : [];
      const active = roadmaps.find((r) => r.id === nextSp?.activeId) || roadmaps[0] || null;
      const normalized = {
        hasGenerated: Boolean(active),
        title: active?.title || "",
        level: active?.level || "Beginner",
        timeline: active?.timeline || "4 Weeks",
        modules: Array.isArray(active?.modules) ? active.modules : [],
        activeId: active?.id || null,
        roadmaps,
      };
      setSkillpath(normalized);
      if (hasAuthSession) {
        await apiRequest("/api/skillpath", { method: "PUT", body: normalized });
      }
    },
    [hasAuthSession]
  );

  const refreshTeamForgeData = useCallback(async () => {
    const res = await apiRequest("/api/teamforge");
    if (res.ok && res.data) {
      const nextListings = Array.isArray(res.data.teamforge)
        ? res.data.teamforge
        : Array.isArray(res.data.listings)
          ? res.data.listings
          : null;
      if (nextListings) {
        setTfListings(nextListings);
        try {
          localStorage.setItem(STORAGE_KEYS.TF_STORAGE, JSON.stringify(nextListings));
        } catch {
          // ignore
        }
      }
      if (res.data.appliedMap && typeof res.data.appliedMap === "object") {
        setTfAppliedMap(res.data.appliedMap);
        try {
          localStorage.setItem(STORAGE_KEYS.TF_APPLIED, JSON.stringify(res.data.appliedMap));
        } catch {
          // ignore
        }
      }
      const nextInvites = res.data.teamInvites || res.data.invites;
      if (nextInvites && typeof nextInvites === "object") {
        setTfInvites({
          received: Array.isArray(nextInvites.received) ? nextInvites.received : [],
          sent: Array.isArray(nextInvites.sent) ? nextInvites.sent : [],
        });
      }
    }
    return res;
  }, []);

  const refreshTeamForgeInvites = useCallback(async () => {
    const res = await apiRequest("/api/teamforge/invites");
    if (res.ok && res.data) {
      const nextInvites = res.data.invites && typeof res.data.invites === "object" ? res.data.invites : res.data;
      setTfInvites({
        received: Array.isArray(nextInvites.received) ? nextInvites.received : [],
        sent: Array.isArray(nextInvites.sent) ? nextInvites.sent : [],
      });
    }
    return res;
  }, []);

  const fetchContestsFromServer = useCallback(
    async (forceRefresh = false) => {
      const endpoint = forceRefresh ? "/api/contests/sync" : "/api/contests";
      const res = await apiRequest(endpoint, { method: forceRefresh ? "POST" : "GET" });
      if (res.ok && res.data) {
        const nextBundle = res.data.bundle || (Array.isArray(res.data.contests) ? res.data : null);
        if (nextBundle) {
          setContestsBundle((prev) => ({
            ...prev,
            contests: Array.isArray(nextBundle.contests) ? nextBundle.contests : prev.contests,
            myJoinedIds: Array.isArray(nextBundle.myJoinedIds) ? nextBundle.myJoinedIds : prev.myJoinedIds,
            results: Array.isArray(nextBundle.results) ? nextBundle.results : prev.results,
            ratingHistory: Array.isArray(nextBundle.ratingHistory) ? nextBundle.ratingHistory : prev.ratingHistory,
            performance: nextBundle.performance || prev.performance,
            sourceInfo: nextBundle.sourceInfo || prev.sourceInfo,
          }));
        }
        if (Array.isArray(res.data.notifications)) {
          setNotifications(res.data.notifications);
          try {
            localStorage.setItem(STORAGE_KEYS.NOTIFS, JSON.stringify(res.data.notifications));
          } catch {
            // ignore
          }
        }
      }
      return res;
    },
    []
  );

  const openOppModal = useCallback((item, isHack = true) => {
    setOppModal({ item, isHack });
  }, []);
  const closeOppModal = useCallback(() => setOppModal(null), []);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => Boolean(n.unread)).length,
    [notifications]
  );

  const savedCount = useMemo(() => {
    const oppKeys = Object.keys(oppSavedMap).filter((k) => oppSavedMap[k]);
    const probKeys = Object.keys(arenaStars).filter((k) => arenaStars[k]);
    return oppKeys.length + probKeys.length;
  }, [oppSavedMap, arenaStars]);

  const pendingTfInvitesCount = useMemo(
    () => (tfInvites.received || []).filter((i) => i.status === "pending").length,
    [tfInvites.received]
  );

  const openProblemInArena = useCallback(
    (probId) => {
      setActiveArenaProblemId(String(probId));
      navigateTo("arena");
    },
    [navigateTo]
  );

  const value = {
    currentView,
    authReady,
    user,
    isFreeUnlocked,
    hasAccess,
    hasAuthSession,
    pendingSection,
    setPendingSection,
    loginGateInfo,
    loginDefaultMode,
    oauthBanner,
    setOauthBanner,
    userProfile,
    setUserProfile,
    appSettings,
    setAppSettings,
    darkMode,
    applyDarkMode,
    arenaProblems,
    setArenaProblems,
    arenaStars,
    setArenaStars,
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
    openProblemInArena,
    oppCustomData,
    setOppCustomData,
    oppLiveData,
    activeHackathons,
    activeJobs,
    syncLiveOpportunities,
    oppSavedMap,
    toggleSavedOpportunity,
    oppModal,
    openOppModal,
    closeOppModal,
    tfListings,
    setTfListings,
    tfInvites,
    setTfInvites,
    tfAppliedMap,
    setTfAppliedMap,
    tfOptInTipOpen,
    setTfOptInTipOpen,
    tfPrefillHackathon,
    setTfPrefillHackathon,
    tfRequestedTab,
    setTfRequestedTab,
    pendingTfInvitesCount,
    refreshTeamForgeData,
    refreshTeamForgeInvites,
    contestsBundle,
    setContestsBundle,
    fetchContestsFromServer,
    playgroundData,
    setPlaygroundData,
    interviewDashboard,
    setInterviewDashboard,
    activityAnalytics,
    setActivityAnalytics,
    notifications,
    setNotifications,
    unreadNotifCount,
    savedCount,
    skillpath,
    setSkillpath,
    persistSkillPath,
    persistQuickSetting,
    persistProfile,
    toggleArenaStar,
    toast,
    showToast,
    loginPopup,
    showTopLoginPopup,
    hideTopLoginPopup,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    dashSidebarOpen,
    setDashSidebarOpen,
    profileEditRequested,
    setProfileEditRequested,
    deferredPwaPrompt,
    pwaGuideOpen,
    setPwaGuideOpen,
    isPwaStandalone,
    triggerPwaInstall,
    applyBootstrapData,
    openLoginPage,
    navigateTo,
    scrollToLandingSection,
    unlockFreeWebsite,
    lockOrSignOut,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
