export default function Loading() {
  return (
    <div role="status" className="flex min-h-[50vh] items-center justify-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-outline-variant border-t-ink" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
