import { useEffect } from "react";

export const Modal = ({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = "max-w-2xl",
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl bg-white border border-nuvio-border shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-nuvio-border bg-nuvio-ivory">
          <div>
            <h2 className="font-serif text-xl font-semibold text-nuvio-obsidian">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-nuvio-taupe">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-nuvio-taupe hover:text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        <div className="p-6 overflow-y-auto nuvio-scrollbar flex-1">
          {children}
        </div>
      </div>
    </div>
  );
};
