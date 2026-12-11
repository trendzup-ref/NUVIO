export const ConfirmDialog = ({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  const confirmBtnStyle =
    variant === "danger"
      ? "bg-red-700 hover:bg-red-800 text-white"
      : "bg-nuvio-obsidian hover:bg-nuvio-charcoal text-nuvio-ivory";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-nuvio-border shadow-2xl overflow-hidden">
        <div className="p-6">
          <h3 className="font-serif text-xl font-semibold text-nuvio-obsidian">
            {title}
          </h3>
          <p className="mt-2 text-sm text-nuvio-taupe leading-relaxed">
            {message}
          </p>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-nuvio-ivory border-t border-nuvio-border">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-nuvio-border bg-white text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${confirmBtnStyle}`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
