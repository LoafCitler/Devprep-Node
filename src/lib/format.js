export function safeHttpUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return "";
}

export function getInitials(name, fallback = "RS") {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || fallback
  );
}

export function formatCountdownMs(diffMs) {
  const totalSec = Math.max(0, Math.floor(Number(diffMs || 0) / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hrs)}h ${pad(mins)}m`;
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function formatLocalIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayIsoDate() {
  return formatLocalIsoDate(new Date());
}

export function parseTfDeadlineDate(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

export function toTfDateInputValue(raw) {
  const s = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dt = parseTfDeadlineDate(s);
  return dt ? formatLocalIsoDate(dt) : "";
}

export function formatTfDeadline(raw) {
  const dt = parseTfDeadlineDate(raw);
  if (!dt) return String(raw || "").trim();
  return dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function isTfDeadlineExpired(raw) {
  const dt = parseTfDeadlineDate(raw);
  if (!dt) return false;
  return dt.getTime() < Date.now();
}

export function formatTfDate(raw) {
  if (!raw) return "Recently";
  const normalized = String(raw).includes("T")
    ? String(raw)
    : `${String(raw).replace(" ", "T")}Z`;
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return String(raw).slice(0, 10);
  return dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function isValidEmail(str) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(str || "").trim());
}

export function getDaysLabel(rawDate) {
  if (!rawDate) return "";
  const dt = parseTfDeadlineDate(rawDate);
  if (!dt) return "";
  const diff = Math.ceil((dt.getTime() - Date.now()) / 86400000);
  if (diff < 0) return "Expired";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${diff}d left`;
}
