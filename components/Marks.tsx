import type { Level, Status } from "@/lib/types";
import { LEVEL_NAME } from "@/lib/alerts";

export const STATUS: Record<Status, { label: string; color: string }> = {
  not_called: { label: "Not called", color: "#93a9ac" }, called: { label: "Called, no answer yet", color: "#ffb72b" },
  heard: { label: "Heard it", color: "#4fd48e" }, needs_help: { label: "Needs help", color: "#ff7365" }, helped: { label: "Helped", color: "#4fd48e" },
};
/** Each state has its own shape as well as its own colour. */
export function StatusMark({ s, size = 18 }: { s: Status; size?: number }) {
  const c = STATUS[s].color, k = "#05262c";
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="shrink-0">
      {s === "not_called" && <circle cx="10" cy="10" r="6.5" fill="none" stroke={c} strokeWidth="3" />}
      {s === "called" && <path d="M10 1l9 9-9 9-9-9z" fill={c} />}
      {s === "heard" && <><circle cx="10" cy="10" r="9" fill={c} /><path d="M5.5 10.5l3 3 6-7" fill="none" stroke={k} strokeWidth="2.4" /></>}
      {s === "needs_help" && <><path d="M10 0l10 18.5H0z" fill={c} /><path d="M10 6.5v6M10 14.3v2.4" stroke={k} strokeWidth="2.4" /></>}
      {s === "helped" && <><rect x="1" y="1" width="18" height="18" rx="2" fill="none" stroke={c} strokeWidth="2.4" /><path d="M5.5 10.5l3 3 6-7" fill="none" stroke={c} strokeWidth="2.4" /></>}
    </svg>
  );
}
/** Alert level as marks on a river gauge: more bars, higher water. */
export function LevelTag({ level, big }: { level: Level; big?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap font-semibold ${big ? "text-lg" : "text-sm"} ${level === 0 ? "text-soft" : "text-text"}`}>
      <svg width={big ? 22 : 16} height={big ? 24 : 18} viewBox="0 0 16 18" aria-hidden>
        {[0, 1, 2].map((i) => <rect key={i} x="0" y={13 - i * 6} width={8 + i * 4} height="4.4" fill={level > i ? "var(--color-river)" : "var(--color-line)"} />)}
      </svg>
      {LEVEL_NAME[level]}
    </span>
  );
}
