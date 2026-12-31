import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { apiRequest, saveAuthToken, saveSessionHint } from "../lib/api";
import { VIEW_TO_ROUTE } from "../lib/constants";

export default function LoginView() {
  const navigate = useNavigate();
  const {
    loginGateInfo,
    loginDefaultMode,
    pendingSection,
    setPendingSection,
    oauthBanner,
    setOauthBanner,
    applyBootstrapData,
    unlockFreeWebsite,
    showToast,
  } = useApp();

  const [mode, setMode] = useState(loginDefaultMode || "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [college, setCollege] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [providersCache, setProvidersCache] = useState(null);

  useEffect(() => {
    setMode(loginDefaultMode || "login");
  }, [loginDefaultMode]);

  const fetchProviders = async (force = false) => {
    if (providersCache && !force) return providersCache;
    const res = await apiRequest("/api/auth/providers", { method: "GET" });
    const data = res.ok && res.data ? res.data : { ok: false, google: false, github: false, redirectUris: {} };
    setProvidersCache(data);
    return data;
  };

  useEffect(() => {
    fetchProviders(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithProvider = async (providerName) => {
    const key = providerName.toLowerCase();
    const providers = await fetchProviders(true);
    const origin = window.location.origin;

    if (providers && providers[key] === true) {
      setOauthBanner(null);
      const nextDest = encodeURIComponent(pendingSection || "dashboard");
      window.location.href = `${origin}/api/auth/${key}?next=${nextDest}`;
      return;
    }

    const callbackUrl = providers?.redirectUris?.[key] || `${origin}/api/auth/${key}/callback`;
    const envLines =
      key === "google"
        ? `GOOGLE_CLIENT_ID=your_google_client_id\nGOOGLE_CLIENT_SECRET=your_google_client_secret\nAuthorized redirect URI:\n${callbackUrl}`
        : `GITHUB_CLIENT_ID=your_github_client_id\nGITHUB_CLIENT_SECRET=your_github_client_secret\nAuthorization callback URL:\n${callbackUrl}`;

    setOauthBanner({
      title: `${providerName} OAuth Not Configured Yet`,
      desc: `To sign in with your real ${providerName} account, add these keys in your .env file and restart the DevPrep server (see .env.example).`,
      codeText: envLines,
    });
    showToast(`${providerName} OAuth requires client keys in .env — see setup details below.`);
  };

  const handleDemoFallback = async () => {
    setOauthBanner(null);
    const res = await apiRequest("/api/auth/demo", { method: "POST", body: { rememberMe: true } });
    if (res.ok && res.data?.bootstrap) {
      saveAuthToken("");
      saveSessionHint(true);
      applyBootstrapData(res.data.bootstrap);
      const dest = pendingSection || "dashboard";
      setPendingSection(null);
      showToast("Signed in with Demo Account (real OAuth keys not configured yet).");
      navigate(VIEW_TO_ROUTE[dest] || "/dashboard");
    } else {
      showToast("Could not connect to DevPrep backend for Demo sign-in.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const displayName = name.trim() || (cleanEmail.includes("@") ? cleanEmail.split("@")[0] : "Developer");

    setSubmitting(true);
    const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
    const payload =
      mode === "signup"
        ? { name: displayName, email: cleanEmail, password, college: college.trim(), rememberMe }
        : { email: cleanEmail, password, rememberMe };
    const res = await apiRequest(endpoint, { method: "POST", body: payload });
    setSubmitting(false);

    if (res.status >= 400 || !res.ok) {
      showToast(res.data?.error || "Authentication failed — check your credentials.");
      return;
    }

    if (res.data?.bootstrap) {
      saveAuthToken("");
      saveSessionHint(res.data.persistent !== false);
      applyBootstrapData(res.data.bootstrap);
      const dest = pendingSection || "dashboard";
      setPendingSection(null);
      showToast(
        mode === "signup"
          ? `Account created! Welcome to DevPrep, ${res.data.bootstrap?.user?.name || displayName}.`
          : `Welcome back, ${res.data.bootstrap?.user?.name || displayName}!`
      );
      navigate(VIEW_TO_ROUTE[dest] || "/dashboard");
    }
  };

  const isSignup = mode === "signup";

  return (
    <section className="view-section active-view" id="view-login">
      <div className="login-split">
        <div className="login-left-panel">
          <div className="bg-code-win bg-code-win-1" aria-hidden="true">
            <div className="bg-win-dots"><span /><span /><span /></div>
            <div className="bg-code-lines">
              <span className="cl w40" />
              <span className="cl w75" />
              <span className="cl w55" />
              <span className="cl w85" />
              <span className="cl w45" />
            </div>
          </div>
          <div className="bg-code-win bg-code-win-2" aria-hidden="true">
            <div className="bg-win-dots"><span /><span /><span /></div>
            <div className="bg-code-lines">
              <span className="cl w65" />
              <span className="cl w40" />
              <span className="cl w80" />
            </div>
          </div>
          <div className="bg-code-win bg-code-win-3" aria-hidden="true">
            <div className="bg-win-dots"><span /><span /><span /></div>
            <div className="bg-code-lines">
              <span className="cl w60" />
              <span className="cl w80" />
            </div>
          </div>

          <div className="login-left-inner">
            <button
              type="button"
              className="login-left-brand"
              id="login-brand-home"
              aria-label="Back to DevPrep Home"
              onClick={() => navigate("/")}
            >
              <span className="brand-icon dark-badge" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              </span>
              <span className="login-brand-text">DevPrep</span>
            </button>

            <div className="login-left-copy">
              <h2>
                Level Up Your
                <br />
                Developer Journey.
              </h2>
              <p>Code. Compete. Build. Together.</p>
            </div>

            <div className="login-feature-map">
              <div className="login-feature-row">
                <div className="login-glass-card">
                  <span className="lgc-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="6" cy="6" r="3" />
                      <circle cx="18" cy="18" r="3" />
                      <path d="M6 9v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3" />
                    </svg>
                  </span>
                  <h3>SkillPath AI</h3>
                  <p>AI-personalized roadmaps tailored to your career goals.</p>
                </div>

                <div className="login-glass-card">
                  <span className="lgc-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                  </span>
                  <h3>Coding Arena</h3>
                  <p>Solve challenges, master DSA, and compete in speed battles.</p>
                </div>
              </div>

              <div className="login-circuit-connector" aria-hidden="true">
                <span className="circuit-branch left" />
                <span className="circuit-branch right" />
              </div>

              <div className="login-feature-center">
                <div className="login-glass-card center-card">
                  <span className="lgc-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </span>
                  <h3>TeamForge</h3>
                  <p>Form hackathon teams and build real-world projects.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-right-panel">
          <div className="auth-card-clean">
            {loginGateInfo && (
              <div className="gate-alert" id="gate-alert" role="alert">
                <div className="gate-alert-icon" aria-hidden="true">&#128274;</div>
                <div>
                  <strong id="gate-alert-title">{loginGateInfo.title}</strong>
                  <p id="gate-alert-desc">{loginGateInfo.desc}</p>
                </div>
              </div>
            )}

            <div className="auth-top-badge" aria-hidden="true">
              <span className="brand-icon auth-logo-lg">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              </span>
            </div>

            <div className="auth-header centered">
              <h2 id="auth-heading">
                {isSignup ? "Create your account" : "Welcome back, Developer! 👋"}
              </h2>
              <p id="auth-subheading">
                {isSignup
                  ? "Sign up free to access roadmaps, coding battles, and hackathon squads."
                  : "Enter your credentials to continue your dev journey."}
              </p>
            </div>

            <div className="social-auth-stack">
              <button
                type="button"
                className="btn-social-github"
                id="social-github-btn"
                onClick={() => signInWithProvider("GitHub")}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Continue with GitHub</span>
              </button>

              <button
                type="button"
                className="btn-social-google"
                id="social-google-btn"
                onClick={() => signInWithProvider("Google")}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            {oauthBanner && (
              <div className="oauth-setup-banner" id="oauth-setup-banner" role="status">
                <div className="oauth-setup-head">
                  <strong id="oauth-setup-title">{oauthBanner.title}</strong>
                  <button
                    type="button"
                    className="oauth-setup-close"
                    id="oauth-setup-close"
                    aria-label="Dismiss"
                    onClick={() => setOauthBanner(null)}
                  >
                    &times;
                  </button>
                </div>
                <p className="oauth-setup-desc" id="oauth-setup-desc">
                  {oauthBanner.desc}
                </p>
                {oauthBanner.codeText && (
                  <pre className="oauth-setup-code" id="oauth-setup-code">
                    {oauthBanner.codeText}
                  </pre>
                )}
                <div className="oauth-setup-actions">
                  <button
                    type="button"
                    className="btn-oauth-demo-fallback"
                    id="oauth-demo-fallback-btn"
                    onClick={handleDemoFallback}
                  >
                    Continue with Demo Account Instead &rarr;
                  </button>
                </div>
              </div>
            )}

            <div className="auth-divider">
              <span>or sign in with email</span>
            </div>

            <form id="auth-form" className="auth-form" onSubmit={handleSubmit}>
              {isSignup && (
                <div className="form-field" id="signup-name-field">
                  <label htmlFor="auth-name">Full Name</label>
                  <div className="input-icon-wrap">
                    <span className="input-left-ico" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      id="auth-name"
                      placeholder="Rohan Sharma"
                      autoComplete="name"
                      required={isSignup}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="auth-email">Email Address</label>
                <div className="input-icon-wrap">
                  <span className="input-left-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    id="auth-email"
                    placeholder="you@university.edu"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <div className="label-row">
                  <label htmlFor="auth-password">Password</label>
                  <button
                    type="button"
                    className="forgot-link"
                    id="forgot-password-btn"
                    onClick={() =>
                      showToast(
                        "No email service configured — sign in with Google/GitHub or update password in Settings once logged in."
                      )
                    }
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="input-icon-wrap">
                  <span className="input-left-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="auth-password"
                    placeholder="••••••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-eye-btn"
                    id="toggle-password-btn"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
              </div>

              {isSignup && (
                <div className="form-field" id="signup-college-field">
                  <label htmlFor="auth-college">College / Campus (Optional)</label>
                  <div className="input-icon-wrap">
                    <span className="input-left-ico" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                        <path d="M6 12v5c3 3 9 3 12 0v-5" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      id="auth-college"
                      placeholder="IIT Delhi / NIT Trichy"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <label className="remember-row">
                <input
                  type="checkbox"
                  id="remember-me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me for 30 days</span>
              </label>

              <button type="submit" className="btn-auth-submit" id="auth-submit-btn" disabled={submitting}>
                {submitting
                  ? "Please wait..."
                  : isSignup
                    ? "Create Free Account →"
                    : "Sign In to DevPrep →"}
              </button>
            </form>

            <div className="auth-switch-line">
              <span id="auth-switch-prompt">
                {isSignup ? "Already have an account?" : "New to DevPrep?"}
              </span>
              <button
                type="button"
                className="auth-switch-btn"
                id="toggle-auth-mode-btn"
                onClick={() => setMode(isSignup ? "login" : "signup")}
              >
                {isSignup ? "Sign in" : "Create an account"}
              </button>
            </div>

            <p className="auth-legal-note">
              By signing in, you agree to our{" "}
              <a
                href="#terms"
                id="terms-link"
                onClick={(e) => {
                  e.preventDefault();
                  showToast("Terms of Service: DevPrep is free for student learning and collaboration.");
                }}
              >
                Terms of Service
              </a>{" "}
              and{" "}
              <a
                href="#privacy"
                id="privacy-link"
                onClick={(e) => {
                  e.preventDefault();
                  showToast("Privacy Policy: Your workspace data is stored locally and securely on this server.");
                }}
              >
                Privacy Policy
              </a>
              .
            </p>

            <div className="auth-footer-links">
              <button
                type="button"
                className="link-muted"
                id="auth-free-explore-btn"
                onClick={() => {
                  const dest = pendingSection || "dashboard";
                  setPendingSection(null);
                  unlockFreeWebsite(dest);
                }}
              >
                Continue free without account &rarr;
              </button>
              <span className="dot-sep">&bull;</span>
              <button
                type="button"
                className="link-muted"
                id="back-to-home-from-login"
                onClick={() => navigate("/")}
              >
                &larr; Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
