import { useCallback, useState } from "react";
import { ToastContext } from "./contextObjects";

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "success", duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const toast = {
    success: (msg) => addToast(msg, "success"),
    error: (msg) => addToast(msg, "error", 5500),
    info: (msg) => addToast(msg, "info"),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const styles =
            item.type === "error"
              ? "bg-red-950 text-red-50 border-red-800"
              : item.type === "info"
              ? "bg-nuvio-charcoal text-nuvio-ivory border-nuvio-gold/40"
              : "bg-nuvio-obsidian text-nuvio-ivory border-nuvio-gold/50";

          const dot =
            item.type === "error"
              ? "bg-red-400"
              : item.type === "info"
              ? "bg-sky-400"
              : "bg-emerald-400";

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-xl transition-all ${styles}`}
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
              <p className="text-sm leading-snug flex-1">{item.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                className="text-xs opacity-70 hover:opacity-100 ml-1 cursor-pointer"
                aria-label="Dismiss notification"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
