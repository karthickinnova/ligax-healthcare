import { clsx } from "clsx";
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={clsx("animate-pulse rounded-md bg-muted/60", className)}
      role="status"
      aria-label="Loading"
    />
  );
}
