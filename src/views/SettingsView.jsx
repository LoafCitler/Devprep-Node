import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";

export default function SettingsView() {
  const {
    darkMode,
    applyDarkMode,
    appSettings,
    persistQuickSetting,
    applyBootstrapData,
    hasAuthSession,
    navigateTo,
    showToast,
  } = useApp();

  const [defaultLang, setDefaultLang] = useState(appSettings.defaultLang || "javascript");
  const [fontSize, setFontSize] = useState(appSettings.fontSize || "13.5px");
  const [alertHack, setAlertHack] = useState(appSettings.alertHack !== false);
  const [alertTeam, setAlertTeam] = useState(appSettings.alertTeam !== false);
  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passMsg, setPassMsg] = useState("Update your DevPrep password (for OAuth accounts, sets a backup login password)");

  useEffect(() => {
    setDefaultLang(appSettings.defaultLang || "javascript");
    setFontSize(appSettings.fontSize || "13.5px");
    setAlertHack(appSettings.alertHack !== false);
    setAlertTeam(appSettings.alertTeam !== false);
  }, [appSettings.defaultLang, appSettings.fontSize, appSettings.alertHack, appSettings.alertTeam]);

  const handleSave = async () => {
    await persistQuickSetting({
      darkMode,
      defaultLang,
      fontSize,
      alertHack,
      alertTeam,
    });
    showToast("Preferences saved ✓");
  };

  const handleReset = async () => {
    if (!window.confirm("Reset saved bookmarks, preferences, and local workspace data?")) return;
    if (hasAuthSession) {
      const res = await apiRequest("/api/account/reset", { method: "POST" });
      if (res.ok && res.data?.bootstrap) {
        applyBootstrapData(res.data.bootstrap);
      }
    }
    showToast("Account workspace data reset.");
  };

  const handleChangePassword = async () => {
    if (newPass.length < 8) {
      setPassMsg("New password must be at least 8 characters.");
      return;
    }
    const res = await apiRequest("/api/auth/change-password", {
      method: "POST",
      body: { currentPassword: currPass, newPassword: newPass },
    });
    if (res.ok) {
      setCurrPass("");
      setNewPass("");
      setPassMsg("Password updated successfully ✓");
      showToast("Password updated!");
    } else {
      setPassMsg(res.data?.error || "Failed to update password.");
    }
  };

  return (
    <div className="dash-panel active-dash-panel" id="view-settings">
      <div className="dash-subpage-wrap">
        <div className="dash-hero-banner">
          <div className="dash-hero-text">
            <span className="sp-eyebrow">Settings &bull; Preferences &amp; Workspace</span>
            <h1>Account, Theme &amp; IDE Preferences</h1>
            <p>Customize dark mode, default Coding Arena language, editor font size, and notification alerts.</p>
          </div>
        </div>

        <div className="settings-grid">
          <div className="dash-widget settings-card">
            <h3>Appearance &amp; Coding IDE</h3>
            <div className="set-row">
              <div>
                <strong>Dark Mode Theme</strong>
                <span>Switch between clean Light mode and sleek Black Dark mode</span>
              </div>
              <label className="set-switch">
                <input
                  type="checkbox"
                  id="set-dark-toggle"
                  checked={darkMode}
                  onChange={(e) => applyDarkMode(e.target.checked, true)}
                />
                <span className="set-slider" />
              </label>
            </div>
            <div className="set-row">
              <div>
                <strong>Default IDE Language</strong>
                <span>Pre-select language when opening problems in Coding Arena</span>
              </div>
              <select
                id="set-default-lang"
                className="lc-select"
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value)}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python 3</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>
            <div className="set-row">
              <div>
                <strong>Editor Font Size</strong>
                <span>Controls code editor text size in Coding Arena</span>
              </div>
              <select
                id="set-font-size"
                className="lc-select"
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
              >
                <option value="12.5px">Compact (12.5px)</option>
                <option value="13.5px">Standard (13.5px)</option>
                <option value="15px">Large (15px)</option>
              </select>
            </div>
          </div>

          <div className="dash-widget settings-card">
            <h3>Alerts &amp; Security</h3>
            <div className="set-row">
              <div>
                <strong>Hackathon Deadline Reminders</strong>
                <span>Notify before registration closes on Devpost, Unstop &amp; Devfolio</span>
              </div>
              <label className="set-switch">
                <input
                  type="checkbox"
                  id="set-alert-hack"
                  checked={alertHack}
                  onChange={(e) => setAlertHack(e.target.checked)}
                />
                <span className="set-slider" />
              </label>
            </div>
            <div className="set-row">
              <div>
                <strong>TeamForge Join Requests</strong>
                <span>Alert immediately when someone applies to your hackathon squad</span>
              </div>
              <label className="set-switch">
                <input
                  type="checkbox"
                  id="set-alert-team"
                  checked={alertTeam}
                  onChange={(e) => setAlertTeam(e.target.checked)}
                />
                <span className="set-slider" />
              </label>
            </div>
            <div className="set-row">
              <div>
                <strong>Profile &amp; Teammate Sharing</strong>
                <span>Manage your public profile, TeamForge recommendations, and what teammates see</span>
              </div>
              <button
                type="button"
                className="btn-opp-sec"
                id="set-open-profile-sharing-btn"
                style={{ flex: "0 0 auto", padding: "7px 14px" }}
                onClick={() => navigateTo("profile")}
              >
                Manage in Profile &rarr;
              </button>
            </div>
            <div className="set-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
              <div>
                <strong>Change Account Password</strong>
                <span id="set-pass-status">{passMsg}</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="password"
                  id="set-curr-pass"
                  className="lc-select"
                  style={{ flex: 1, minWidth: 150 }}
                  placeholder="Current password (if set)"
                  autoComplete="current-password"
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                />
                <input
                  type="password"
                  id="set-new-pass"
                  className="lc-select"
                  style={{ flex: 1, minWidth: 150 }}
                  placeholder="New password (8+ chars)"
                  autoComplete="new-password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-opp-sec"
                  id="set-pass-btn"
                  style={{ flex: "0 0 auto" }}
                  onClick={handleChangePassword}
                >
                  Update Password
                </button>
              </div>
            </div>
            <div className="set-actions-bar">
              <button type="button" className="btn-opp-sec" id="set-reset-btn" onClick={handleReset}>
                Reset Saved Data
              </button>
              <button type="button" className="btn-opp-pri" id="set-save-btn" onClick={handleSave}>
                Save Preferences &#10003;
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
