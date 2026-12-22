export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-on-surface py-10">
      <p className="font-display text-xl font-bold">{title}</p>
      {children && <div className="max-w-md text-on-surface-variant">{children}</div>}
      {action && <div className="mt-2 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}
