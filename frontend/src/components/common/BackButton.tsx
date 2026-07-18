import { useNavigate } from "react-router-dom";

/**
 * Navigates back in browser history, with a sensible fallback: if there's
 * no history to go back to (e.g. the user landed here from a direct link
 * or a fresh tab), it goes to the provided fallback path instead of doing
 * nothing.
 */
export function BackButton({ fallback = "/", label = "Back" }: { fallback?: string; label?: string }) {
  const navigate = useNavigate();

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  }

  return (
    <button
      onClick={handleBack}
      className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-on-surface transition-colors mb-4 group"
    >
      <span className="material-symbols-outlined text-lg transition-transform group-hover:-translate-x-0.5">
        arrow_back
      </span>
      {label}
    </button>
  );
}
