import { Component } from "react";

const RELOAD_GUARD_KEY = "devprep_chunk_reload_at";
const RELOAD_COOLDOWN_MS = 15000;

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk \d+ failed|error loading dynamically imported module/i.test(
    msg
  );
}

export function tryOneTimeChunkReload() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
    const now = Date.now();
    if (!last || now - last > RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, reloading: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error) && tryOneTimeChunkReload()) {
      this.setState({ reloading: true });
    }
  }

  handleReload = () => {
    try {
      sessionStorage.removeItem(RELOAD_GUARD_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.state.reloading) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            fontFamily: "Inter, system-ui, sans-serif",
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: "14px", color: "#64748b" }}>Updating DevPrep…</p>
        </div>
      );
    }

    const chunkErr = isChunkLoadError(this.state.error);
    return (
      <div
        role="alert"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          fontFamily: "Inter, system-ui, sans-serif",
          background: "#f8fafc",
          color: "#0f172a",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "14px",
            padding: "24px",
            textAlign: "center",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
          }}
        >
          <h2 style={{ fontSize: "18px", fontWeight: 700, margin: "0 0 8px" }}>
            {chunkErr ? "A new version is available" : "Something went wrong"}
          </h2>
          <p style={{ fontSize: "13.5px", color: "#475569", margin: "0 0 18px", lineHeight: 1.5 }}>
            {chunkErr
              ? "This page couldn't load an updated app file. Reload to fetch the latest version."
              : "An unexpected error occurred while loading this view."}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            style={{
              background: "#09090b",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "9px 18px",
              fontSize: "13.5px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
