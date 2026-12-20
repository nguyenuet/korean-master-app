export function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl">
      <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-ink pb-px font-ko text-lg font-extrabold text-surface">한</span>
      <span className="hidden text-[17px] font-extrabold tracking-tight min-[430px]:block">Korean Master</span>
    </button>
  );
}
