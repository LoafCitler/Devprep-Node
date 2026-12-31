import { useApp } from "../context/AppContext";

export default function PwaGuideModal() {
  const { pwaGuideOpen, setPwaGuideOpen, deferredPwaPrompt, isPwaStandalone, triggerPwaInstall } =
    useApp();

  if (!pwaGuideOpen) return null;

  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div
      className="opp-modal-backdrop"
      id="pwa-guide-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setPwaGuideOpen(false);
      }}
    >
      <div className="opp-modal-card pwa-guide-card">
        <div className="opp-modal-head">
          <div>
            <span className="opp-status-pill">Mobile &amp; Desktop App</span>
            <h2 id="pwa-guide-title">Install DevPrep App</h2>
            <p>Add DevPrep to your Home Screen for a full-screen native app experience.</p>
          </div>
          <button
            type="button"
            className="opp-modal-close"
            id="pwa-guide-close"
            aria-label="Close install guide"
            onClick={() => setPwaGuideOpen(false)}
          >
            &times;
          </button>
        </div>
        <div className="opp-modal-body" id="pwa-guide-body">
          <div className="pwa-guide-steps">
            {isIOS ? (
              <>
                <div className="pwa-guide-step">
                  <strong>1. Open in Safari</strong>Make sure you opened <code>{origin}</code> in Safari
                  (not inside WhatsApp/Instagram).
                </div>
                <div className="pwa-guide-step">
                  <strong>2. Tap Share &uarr;</strong>Tap the <strong>Share</strong> icon at the bottom of
                  Safari.
                </div>
                <div className="pwa-guide-step">
                  <strong>3. Add to Home Screen</strong>Scroll down and tap{" "}
                  <strong>Add to Home Screen</strong> &rarr; <strong>Add</strong>.
                </div>
              </>
            ) : isAndroid ? (
              <>
                <div className="pwa-guide-step">
                  <strong>1. Open in Google Chrome</strong>If you opened this link inside
                  WhatsApp/Telegram, tap <strong>&#8942;</strong> &rarr; <strong>Open in Chrome</strong>{" "}
                  first.
                </div>
                <div className="pwa-guide-step">
                  <strong>2. Tap Chrome Menu (&#8942;)</strong>Tap the 3-dot menu at the top-right of
                  Chrome.
                </div>
                <div className="pwa-guide-step">
                  <strong>3. Tap Add to Home screen &rarr; Install</strong>Select{" "}
                  <strong>Add to Home screen</strong> (or <strong>Install app</strong>) &rarr; tap{" "}
                  <strong>Install</strong>.
                </div>
              </>
            ) : (
              <>
                <div className="pwa-guide-step">
                  <strong>Desktop Chrome / Edge</strong>Click the <strong>Install</strong> icon inside the
                  browser address bar (right side) or open{" "}
                  <strong>Menu &#8942; &rarr; Cast, save, and share &rarr; Install DevPrep</strong>.
                </div>
                <div className="pwa-guide-step">
                  <strong>Android / iPhone</strong>Open <code>{origin}</code> in Android Chrome (
                  <strong>&#8942; &rarr; Add to Home screen / Install app</strong>) or iPhone Safari (
                  <strong>Share &rarr; Add to Home Screen</strong>).
                </div>
              </>
            )}
          </div>
        </div>
        <div className="opp-modal-foot">
          <button
            type="button"
            className="btn-opp-sec"
            id="pwa-guide-dismiss"
            onClick={() => setPwaGuideOpen(false)}
          >
            Close
          </button>
          {deferredPwaPrompt && !isPwaStandalone && (
            <button
              type="button"
              className="btn-opp-pri"
              id="pwa-guide-native-btn"
              onClick={triggerPwaInstall}
            >
              Install Now &darr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
