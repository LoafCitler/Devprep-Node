import { useApp } from "../context/AppContext";

export default function ToastBanner() {
  const { toast } = useApp();
  return (
    <div
      className={`toast-banner${toast.visible ? "" : " hidden"}`}
      id="toast-banner"
      role="status"
      aria-live="polite"
    >
      <span className="toast-icon" aria-hidden="true">
        &#10024;
      </span>
      <span id="toast-message">{toast.message}</span>
    </div>
  );
}
