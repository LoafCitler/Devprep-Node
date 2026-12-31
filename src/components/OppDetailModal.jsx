import { useApp } from "../context/AppContext";
import { safeHttpUrl } from "../lib/format";

export default function OppDetailModal() {
  const {
    oppModal,
    closeOppModal,
    oppSavedMap,
    toggleSavedOpportunity,
    setTfPrefillHackathon,
    navigateTo,
  } = useApp();

  if (!oppModal || !oppModal.item) return null;
  const { item, isHack } = oppModal;
  const saveKey = `${isHack ? "hack" : "job"}:${item.id}`;
  const isSaved = Boolean(oppSavedMap[saveKey]);
  const safeUrl = safeHttpUrl(item.url);

  const handleFindTeammates = () => {
    const title = item.title || "";
    closeOppModal();
    setTfPrefillHackathon(title);
    navigateTo("teamforge");
  };

  return (
    <div
      className="opp-modal-backdrop"
      id="opp-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeOppModal();
      }}
    >
      <div className="opp-modal-card">
        <div className="opp-modal-head">
          <div>
            <span className={`opp-status-pill${isHack ? "" : " job"}`} id="opp-modal-badge">
              {isHack
                ? `${item.status || "Live Now"} • ${item.mode || "Online"}`
                : `${item.type || "Role"} • ${item.status || "Open"}`}
            </span>
            <h2 id="opp-modal-title">{item.title}</h2>
            <p id="opp-modal-sub">
              {isHack ? item.organizer : `${item.company || item.organizer || ""} • ${item.location || item.mode || "Remote"}`}
            </p>
          </div>
          <button
            type="button"
            className="opp-modal-close"
            id="opp-modal-close"
            aria-label="Close details"
            onClick={closeOppModal}
          >
            &times;
          </button>
        </div>

        <div className="opp-modal-body" id="opp-modal-body">
          <p>{item.summary}</p>
          <div className="opp-specs-grid">
            <div className="opp-spec-item">
              <span>{isHack ? "Timeline" : "Location / Mode"}</span>
              <strong>{isHack ? item.timeline || "Open" : item.location || item.mode || "Remote"}</strong>
            </div>
            <div className="opp-spec-item">
              <span>{isHack ? "Prize Pool" : "Compensation / Stipend"}</span>
              <strong>{isHack ? item.prize || "Prizes" : item.compensation || item.prize || "Competitive"}</strong>
            </div>
            <div className="opp-spec-item">
              <span>{isHack ? "Team Size" : "Experience / Batch"}</span>
              <strong>{isHack ? item.teamSize || "1 – 4 Members" : item.experience || "Students / Freshers"}</strong>
            </div>
            <div className="opp-spec-item">
              <span>{isHack ? "Eligibility" : "Role Type"}</span>
              <strong>{isHack ? item.eligibility || "Open globally" : item.type || "Full-Time / Internship"}</strong>
            </div>
          </div>

          {Array.isArray(item.highlights) && item.highlights.length > 0 && (
            <div>
              <strong>Key Details &amp; Highlights:</strong>
              <ul className="opp-highlights-list" style={{ marginTop: 6 }}>
                {item.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(item.tags) && item.tags.length > 0 && (
            <div className="hack-tags">
              {item.tags.map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </div>
          )}
        </div>

        <div className="opp-modal-foot">
          <button
            type="button"
            className={`opp-save-btn${isSaved ? " saved" : ""}`}
            id="opp-modal-save-btn"
            onClick={() => toggleSavedOpportunity(saveKey, item.title)}
          >
            {isSaved ? "★ Saved" : "☆ Save"}
          </button>
          {isHack && (
            <button
              type="button"
              className="btn-opp-sec"
              id="opp-modal-teamforge"
              onClick={handleFindTeammates}
            >
              Find Teammates
            </button>
          )}
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-opp-pri"
              id="opp-modal-link"
            >
              {item.linkLabel || "Open Official Link"} &#8599;
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
