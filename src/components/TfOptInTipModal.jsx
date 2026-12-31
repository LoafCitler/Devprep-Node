import { useState } from "react";
import { useApp } from "../context/AppContext";

export default function TfOptInTipModal() {
  const {
    tfOptInTipOpen,
    setTfOptInTipOpen,
    persistQuickSetting,
    setProfileEditRequested,
    navigateTo,
    showToast,
  } = useApp();
  const [showEmail, setShowEmail] = useState(false);

  if (!tfOptInTipOpen) return null;

  const decide = async ({ enable, openProfile }) => {
    setTfOptInTipOpen(false);
    await persistQuickSetting({
      teamforgeRecommendTipSeen: true,
      ...(enable ? { teamforgeRecommendOptIn: true, teamforgeShowEmailOnRecommend: showEmail } : {}),
    });
    if (enable) {
      showToast("TeamForge recommendations enabled! You can update sharing anytime.");
    }
    if (openProfile) {
      setProfileEditRequested(true);
      navigateTo("profile");
    }
  };

  return (
    <div
      className="opp-modal-backdrop"
      id="tf-optin-tip-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tf-optin-tip-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) decide({ enable: false, openProfile: false });
      }}
    >
      <div className="opp-modal-card tf-optin-tip-card">
        <div className="opp-modal-head">
          <div>
            <span className="opp-status-pill">TeamForge Tip</span>
            <h2 id="tf-optin-tip-title">Want Hackathon Teams to Discover You?</h2>
            <p>
              TeamForge recommendations are <strong>off by default</strong> to protect your privacy.
            </p>
          </div>
          <button
            type="button"
            className="opp-modal-close"
            id="tf-optin-tip-close"
            aria-label="Dismiss tip"
            onClick={() => decide({ enable: false, openProfile: false })}
          >
            &times;
          </button>
        </div>
        <div className="opp-modal-body">
          <p className="tf-optin-tip-copy">
            Opt in to let hackathon squad leads find you when your skills or preferred roles match their
            listing. They can send you a personalized invite with their project pitch and contact info &mdash;
            and you can accept, decline, or opt out anytime in <strong>Profile</strong> or{" "}
            <strong>Settings</strong>.
          </p>
          <label className="tf-optin-tip-check">
            <input
              type="checkbox"
              id="tf-optin-tip-email"
              checked={showEmail}
              onChange={(e) => setShowEmail(e.target.checked)}
            />
            <span>Also show my email address on recommendation cards (optional)</span>
          </label>
        </div>
        <div className="opp-modal-foot tf-optin-tip-foot">
          <button
            type="button"
            className="btn-opp-sec"
            id="tf-optin-tip-later"
            style={{ flex: "0 0 auto", padding: "8px 14px" }}
            onClick={() => decide({ enable: false, openProfile: false })}
          >
            Maybe Later
          </button>
          <button
            type="button"
            className="btn-opp-sec"
            id="tf-optin-tip-profile"
            style={{ flex: "0 0 auto", padding: "8px 14px" }}
            onClick={() => decide({ enable: true, openProfile: true })}
          >
            Enable &amp; Add Skills
          </button>
          <button
            type="button"
            className="btn-opp-pri"
            id="tf-optin-tip-enable"
            style={{ flex: "0 0 auto", padding: "8px 16px" }}
            onClick={() => decide({ enable: true, openProfile: false })}
          >
            Enable Recommendations &#10003;
          </button>
        </div>
      </div>
    </div>
  );
}
