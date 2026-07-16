import { useEffect, useRef, useState } from "react";
import { useSimulation } from "./hooks/useSimulation";
import { Stats } from "./components/Stats";
import { FitnessChart } from "./components/FitnessChart";
import { Controls } from "./components/Controls";

/**
 * App tổng hợp (Bước 5e): bố cục 2 cột.
 *   - Trái : đĩa Petri (Canvas) — nơi mô phỏng diễn ra.
 *   - Phải : dashboard (stats, biểu đồ, controls).
 *
 * Tương tác Canvas:
 *   - Edit mode: click/drag để vẽ tường, đặt Start/Goal.
 *   - Play mode: chỉ xem, không vẽ.
 *   - Phải chuột (Edit) = xóa nhanh bất kể tool nào.
 */
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sim = useSimulation(canvasRef);

  // State cục bộ cho kéo thả.
  const [painting, setPainting] = useState(false);

  // Đồng bộ class CSS cho canvas theo mode (đổi con trỏ chuột).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.classList.toggle("play-mode", sim.mode === "play");
  }, [sim.mode, sim.snapshot]);

  // Vô hiệu hoá menu ngữ cảnh trên canvas để phải-chuột = xóa.
  const onContextMenu = (e: React.MouseEvent) => e.preventDefault();

  const onPointerDown = (e: React.MouseEvent) => {
    if (sim.mode !== "edit") return;
    setPainting(true);
    sim.handlePaint(e.clientX, e.clientY, e.button === 2);
  };
  const onPointerMove = (e: React.MouseEvent) => {
    if (!painting || sim.mode !== "edit") return;
    sim.handlePaint(e.clientX, e.clientY, e.buttons === 2);
  };
  const onPointerUp = () => setPainting(false);
  const onPointerLeave = () => setPainting(false);

  return (
    <div className="flex h-screen w-screen flex-col bg-petri-bg text-slate-200">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-petri-glow shadow-glow" />
          <h1 className="font-mono text-lg font-semibold tracking-tight text-slate-100">
            Genetic Maze Runners
          </h1>
          <span className="rounded-full bg-slate-800/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
            vibecoding
          </span>
        </div>
        <div className="font-mono text-xs text-slate-500">
          50 creatures · DNA 100 · GA live
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Cột trái: Canvas đĩa Petri */}
        <div className="flex flex-1 items-center justify-center overflow-auto">
          <div className="relative">
            <canvas
              ref={canvasRef}
              onMouseDown={onPointerDown}
              onMouseMove={onPointerMove}
              onMouseUp={onPointerUp}
              onMouseLeave={onPointerLeave}
              onContextMenu={onContextMenu}
              className="petri-canvas touch-none"
              style={{ maxWidth: "100%", imageRendering: "auto" }}
            />
            {/* Overlay hướng dẫn khi Edit mode trống */}
            {sim.mode === "edit" && (
              <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/40 px-2 py-1 text-[10px] text-slate-400">
                Kéo để vẽ · Phải-chuột để xóa
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Dashboard */}
        <aside className="flex w-80 flex-col gap-3 overflow-y-auto">
          <Stats snap={sim.snapshot} />
          <FitnessChart snap={sim.snapshot} />
          <Controls
            mode={sim.mode}
            setMode={sim.setMode}
            tool={sim.tool}
            setTool={sim.setTool}
            snap={sim.snapshot}
            onPlay={sim.play}
            onPause={sim.pause}
            onReset={sim.reset}
            onClearWalls={sim.clearWalls}
            onStartSim={sim.startSim}
          />

          {/* Chú thích trạng thái cell */}
          <div className="rounded-lg border border-slate-800 bg-petri-panel/60 p-3 text-[11px] text-slate-400">
            <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
              Chú thích
            </div>
            <LegendRow color="#22d3ee" label="Start (xuất phát)" />
            <LegendRow color="#f43f5e" label="Goal (đích)" />
            <LegendRow color="#1e293b" label="Tường" border />
            <LegendRow color="#34d399" label="Creature sống" />
          </div>
        </aside>
      </div>
    </div>
  );
}

function LegendRow({
  color,
  label,
  border = false,
}: {
  color: string;
  label: string;
  border?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span
        className="inline-block h-3 w-3 rounded-sm"
        style={{
          background: color,
          boxShadow: border ? "0 0 0 1px rgba(34,211,238,0.3)" : `0 0 6px ${color}80`,
        }}
      />
      <span>{label}</span>
    </div>
  );
}
