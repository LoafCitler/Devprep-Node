export default function LoadingScreen({ label = "Loading DevPrep workspace...", fullPage = false }) {
  return (
    <div
      className={`dp-loading-screen${fullPage ? " full-page" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="dp-loading-card">
        <div className="dp-loading-mark" aria-hidden="true">
          <span className="dp-spinner-ring" />
          <span className="brand-icon dp-loading-logo">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
          </span>
        </div>
        {fullPage && <strong className="dp-loading-brand">DevPrep</strong>}
        <span className="dp-loading-text">{label}</span>
      </div>
    </div>
  );
}
