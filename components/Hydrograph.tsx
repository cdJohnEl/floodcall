"use client";
import { useMemo } from "react";
import { LEVEL_NAME, dayLabel, rawLevel } from "@/lib/alerts";
import type { Level, RiverPoint } from "@/lib/types";

const W = 920, H = 150, MONTHS = [[0, "August"], [31, "September"], [61, "October"]] as const;

/** The slider is the river itself: drag along the 2022 flow and see where it crosses each line. */
export function Hydrograph({ point, day, onDay, place }: { point: RiverPoint; day: number; onDay: (d: number) => void; place: string }) {
  const n = point.replay.length, top = Math.max(point.thresholds[2], ...point.replay) * 1.1;
  const x = (d: number) => (d / (n - 1)) * W, y = (v: number) => H - (v / top) * H;
  const path = useMemo(() => point.replay.map((v, i) => `${i ? "L" : "M"}${((i / (n - 1)) * W).toFixed(1)} ${(H - (v / top) * H).toFixed(1)}`).join(""), [point, n, top]);
  const flow = point.replay[day], pct = (day / (n - 1)) * 100;
  return (
    <div className="relative h-[150px] select-none sm:h-[158px]">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {MONTHS.slice(1).map(([d]) => <line key={d} x1={x(d)} x2={x(d)} y1="0" y2={H} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />)}
        <path d={`${path}L${W} ${H}L0 ${H}Z`} fill="var(--color-water)" opacity=".38" />
        <clipPath id="past"><rect x="0" y="0" width={x(day)} height={H} /></clipPath>
        <path d={`${path}L${W} ${H}L0 ${H}Z`} fill="var(--color-water)" clipPath="url(#past)" />
        <path d={path} fill="none" stroke="var(--color-river)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        {point.thresholds.map((t, i) => <line key={i} x1="0" x2={W} y1={y(t)} y2={y(t)} stroke="var(--color-text)" strokeOpacity={0.45 + i * 0.2} strokeWidth={1 + i * 0.5} strokeDasharray={["2 5", "7 5", "none"][i]} vectorEffect="non-scaling-stroke" />)}
        <line x1={x(day)} x2={x(day)} y1="0" y2={H} stroke="#fff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {point.thresholds.map((t, i) => <span key={i} className="pointer-events-none absolute left-1.5 -translate-y-full text-xs font-semibold text-text" style={{ top: `${(y(t) / H) * 100}%` }}>{LEVEL_NAME[i + 1]}</span>)}
      {MONTHS.map(([d, m]) => <span key={m} className="pointer-events-none absolute bottom-0.5 pl-1.5 text-xs text-soft" style={{ left: `${(d / (n - 1)) * 100}%` }}>{m}</span>)}
      <span className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-white" style={{ left: `${pct}%`, top: `${(y(flow) / H) * 100}%` }} />
      <input type="range" min={0} max={n - 1} value={day} onChange={(e) => onDay(+e.target.value)} className="range absolute inset-0 h-full w-full cursor-ew-resize"
        aria-label={`Day in 2022, river flow at ${place}`} aria-valuetext={`${dayLabel(day)}, ${flow.toLocaleString("en")} cubic metres per second, ${LEVEL_NAME[rawLevel(flow, point.thresholds)]}`} />
    </div>
  );
}

/** A staff gauge, like the striped boards bolted to bridge piers. */
export function StaffGauge({ point, day, level }: { point: RiverPoint; day: number; level: Level }) {
  const top = Math.max(point.thresholds[2], ...point.replay) * 1.1, f = point.replay[day] / top;
  return (
    <div className="flex items-stretch gap-2" role="img" aria-label={`River gauge at ${LEVEL_NAME[level]}`}>
      <div className="relative h-full w-9 overflow-hidden bg-text">
        <svg viewBox="0 0 36 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={i % 2 ? `M36 ${i * 20}h-20v5h9v5h-9v5h9v5h11z` : `M0 ${i * 20}h20v5h-9v5h9v5h-9v5h-11z`} fill="#05262c" />)}
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-full origin-bottom bg-water/85 transition-transform duration-300" style={{ transform: `scaleY(${f})` }} />
        <div className="absolute inset-x-0 h-[3px] bg-river transition-[bottom] duration-300" style={{ bottom: `${f * 100}%` }} />
      </div>
      <div className="relative w-1.5">{point.thresholds.map((t, i) => <span key={i} className="absolute h-0.5 w-full bg-text" style={{ bottom: `${(t / top) * 100}%` }} />)}</div>
    </div>
  );
}
