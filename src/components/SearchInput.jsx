import { useId, useState } from "react";
import { useApp } from "../context/AppContext";

// Reusable search input with multi-layer browser & password-manager autofill protection.
export default function SearchInput({
  value,
  onChange,
  onFocus,
  onBlur,
  name,
  autoComplete = "new-password",
  ...rest
}) {
  const { user, userProfile } = useApp();
  const uid = useId();
  const [unlocked, setUnlocked] = useState(false);

  const isLeakedEmail = (val) => {
    const clean = String(val || "").trim().toLowerCase();
    if (!clean) return false;
    const authEmail = String(user?.email || "").trim().toLowerCase();
    const profEmail = String(userProfile?.email || "").trim().toLowerCase();
    return (authEmail && clean === authEmail) || (profEmail && clean === profEmail);
  };

  const unlock = () => {
    if (!unlocked) setUnlocked(true);
  };

  const handleChange = (e) => {
    const nextVal = e.target.value;
    // Block silent browser/password-manager autofill of the user's login email.
    if (!unlocked && isLeakedEmail(nextVal)) {
      e.target.value = "";
      onChange?.({ ...e, target: { ...e.target, value: "" } });
      return;
    }
    onChange?.(e);
  };

  const handleFocus = (e) => {
    unlock();
    if (isLeakedEmail(e.target.value)) {
      e.target.value = "";
      onChange?.({ ...e, target: { ...e.target, value: "" } });
    }
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    if (!e.target.value) setUnlocked(false);
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="search"
      role="searchbox"
      name={name || `dp-search-${uid}`}
      value={value}
      readOnly={!unlocked && !value}
      autoComplete={autoComplete}
      aria-autocomplete="none"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      data-lpignore="true"
      data-1p-ignore="true"
      data-bwignore="true"
      data-form-type="other"
      onPointerDown={unlock}
      onTouchStart={unlock}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
    />
  );
}
