export default function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-xl bg-white/5 animate-pulse border border-white/5 ${className}`}
    />
  );
}
