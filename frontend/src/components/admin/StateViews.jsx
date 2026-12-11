import { IconAlert } from "./Icons";

export const LoadingState = ({ label = "Loading data..." }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="h-8 w-8 rounded-full border-2 border-nuvio-border border-t-nuvio-gold animate-spin" />
    <p className="mt-3 text-sm text-nuvio-taupe">{label}</p>
  </div>
);

export const EmptyState = ({
  title = "No records found",
  description = "There are no items matching your current criteria.",
  action,
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border border-dashed border-nuvio-border bg-white/60">
    <p className="font-serif text-lg font-medium text-nuvio-obsidian">{title}</p>
    <p className="mt-1 text-sm text-nuvio-taupe max-w-md">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({
  message = "Failed to load data.",
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center py-14 px-4 text-center rounded-2xl border border-red-200 bg-red-50/60">
    <IconAlert className="w-7 h-7 text-red-700" />
    <p className="mt-2 text-sm font-medium text-red-900">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-red-700 text-white hover:bg-red-800 transition-colors cursor-pointer"
      >
        Try Again
      </button>
    )}
  </div>
);
