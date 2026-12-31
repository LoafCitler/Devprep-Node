import { STORAGE_KEYS } from "./constants";

let authToken = (() => {
  try {
    return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) || "";
  } catch {
    return "";
  }
})();

export function getAuthToken() {
  return authToken;
}

export function saveAuthToken(token) {
  authToken = token || "";
  try {
    if (authToken) localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, authToken);
    else localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    // ignore storage errors
  }
}

export function saveSessionHint(persistent = true) {
  try {
    if (persistent) {
      localStorage.setItem(STORAGE_KEYS.SESSION_HINT, "1");
      sessionStorage.removeItem(STORAGE_KEYS.SESSION_HINT);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION_HINT);
      sessionStorage.setItem(STORAGE_KEYS.SESSION_HINT, "1");
    }
  } catch {
    // ignore
  }
}

export function clearSessionHint() {
  try {
    localStorage.removeItem(STORAGE_KEYS.SESSION_HINT);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_HINT);
  } catch {
    // ignore
  }
}

export function hasSessionHint() {
  try {
    return (
      localStorage.getItem(STORAGE_KEYS.SESSION_HINT) === "1" ||
      sessionStorage.getItem(STORAGE_KEYS.SESSION_HINT) === "1"
    );
  } catch {
    return false;
  }
}

export async function apiRequest(
  path,
  { method = "GET", body = null, signal = null, headers: extraHeaders = {} } = {}
) {
  try {
    const headers = { ...extraHeaders };
    if (body !== null) headers["Content-Type"] = "application/json";
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    const res = await fetch(path, {
      method,
      headers,
      credentials: "same-origin",
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: signal || undefined,
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok && data.ok !== false,
      status: res.status,
      data,
      aborted: false,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      aborted: err?.name === "AbortError",
      data: {
        error:
          err?.name === "AbortError"
            ? "Execution cancelled by user."
            : err?.message || "Network unavailable",
      },
    };
  }
}
