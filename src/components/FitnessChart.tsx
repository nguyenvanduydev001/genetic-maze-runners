import { useMemo } from "react";
import type { UiSnapshot } from "../hooks/useSimulation";

/**
 * Biểu đồ đường Fitness theo thế hệ (Bước 5d).
 * Vẽ bằng SVG thuần (không cần thư viện) — nhẹ, đủ đẹp cho dashboard.
 * - Đường XANH NGỌC: fitness trung bình (avg) — thể hiện "trí tuệ tập thể".
 * - Đường XANH HUỲNH QUANG: fitness cao nhất (best) — thể hiện "phiên bản tốt nhất".
 */
export function FitnessChart({ snap }: { snap: UiSnapshot | null }) {
  const W = 280;
  const H = 90;
  const PAD = 6;

  const { avgPath, bestPath } = useMemo(() => {
    if (!snap || snap.history.length < 2) {
      return { avgPath: "", bestPath: "" };
    }
    const data = snap.history;
    const maxVal = Math.max(...data.map((d) => d.best), 0.01);
    const n = data.length;
    const x = (i: number) => PAD + (i / (n - 1)) * (W - 2 * PAD);
    const y = (v: number) => H - PAD - (v / maxVal) * (H - 2 * PAD);
    const toPath = (sel: (d: (typeof data)[number]) => number) =>
      data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(sel(d)).toFixed(1)}`).join(" ");
    return { avgPath: toPath((d) => d.avg), bestPath: toPath((d) => d.best) };
  }, [snap]);

  return (
    <div className="rounded-lg border border-slate-800 bg-petri-panel/60 p-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-slate-500">
          Fitness / Thế hệ
        </span>
        <div className="flex gap-3 text-[10px]">
          <span className="flex items-center gap-1 text-petri-glow">
            <span className="inline-block h-2 w-2 rounded-full bg-petri-glow" />
            Best
          </span>
          <span className="flex items-center gap-1 text-petri-accent">
            <span className="inline-block h-2 w-2 rounded-full bg-petri-accent" />
            Avg
          </span>
        </div>
      </div>
      <svg width={W} height={H} className="w-full">
        {/* lưới ngang mờ */}
        {[0.25, 0.5, 0.75].map((t) => (
          <line
            key={t}
            x1={PAD}
            x2={W - PAD}
            y1={PAD + t * (H - 2 * PAD)}
            y2={PAD + t * (H - 2 * PAD)}
            stroke="rgba(148,163,184,0.1)"
            strokeWidth={1}
          />
        ))}
        {avgPath && (
          <path d={avgPath} fill="none" stroke="#22d3ee" strokeWidth={1.5} opacity={0.8} />
        )}
        {bestPath && (
          <path d={bestPath} fill="none" stroke="#34d399" strokeWidth={1.5} />
        )}
      </svg>
    </div>
  );
}
