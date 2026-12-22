export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-outline-variant border-t-accent" />
        <p className="font-display text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          Loading
        </p>
      </div>
    </div>
  );
}
