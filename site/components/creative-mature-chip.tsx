export function CreativeMatureChip({
  className = "",
}: {
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center border border-white/20 bg-black/70 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[#f5f5f5] ${className}`}
    >
      Mature
    </span>
  );
}
