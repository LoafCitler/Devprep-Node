import { useApp } from "../context/AppContext";

export default function TopLoginPopup() {
  const { loginPopup, hideTopLoginPopup, openLoginPage } = useApp();
  return (
    <div
      className={`top-popup-wrap${loginPopup.visible ? "" : " hidden"}`}
      id="top-login-popup"
      role="alert"
      aria-live="polite"
    >
      <div className="top-popup-card">
        <div className="top-popup-left">
          <span className="top-popup-icon" aria-hidden="true">
            &#128274;
          </span>
          <div className="top-popup-text">
            <strong id="top-popup-title">{loginPopup.title}</strong>
            <p id="top-popup-desc">{loginPopup.desc}</p>
          </div>
        </div>
        <div className="top-popup-actions">
          <button
            type="button"
            className="btn-popup-login"
            id="popup-login-btn"
            onClick={() => openLoginPage({ gatedFromSection: loginPopup.sectionKey, defaultMode: "login" })}
          >
            Log in
          </button>
          <button
            type="button"
            className="btn-popup-free"
            id="popup-free-btn"
            onClick={() => openLoginPage({ gatedFromSection: loginPopup.sectionKey, defaultMode: "signup" })}
          >
            Get Started Free
          </button>
          <button
            type="button"
            className="btn-popup-close"
            id="popup-close-btn"
            aria-label="Close message"
            onClick={hideTopLoginPopup}
          >
            &times;
          </button>
        </div>
      </div>
    </div>
  );
}
