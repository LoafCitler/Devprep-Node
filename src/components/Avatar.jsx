import { safeHttpUrl } from "../lib/format";

export default function Avatar({ initials = "RS", avatarUrl = "", className = "", alt = "" }) {
  const cleanUrl = safeHttpUrl(avatarUrl);
  return (
    <span className={className}>
      {cleanUrl ? <img src={cleanUrl} alt={alt} /> : initials}
    </span>
  );
}
