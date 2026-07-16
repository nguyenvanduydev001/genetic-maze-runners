import type { Mode, Tool, UiSnapshot } from "../hooks/useSimulation";
import { SimState } from "../sim/Simulation";

interface Props {
  mode: Mode;
  setMode: (m: Mode) => void;
  tool: Tool;
  setTool: (t: Tool) => void;
  snap: UiSnapshot | null;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onClearWalls: () => void;
  onStartSim: () => void;
}

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: "wall", label: "🧱 Tường", hint: "Kéo để vẽ tường" },
  { id: "erase", label: "🧽 Xóa", hint: "Kéo để xóa" },
  { id: "start", label: "🟦 Start", hint: "Đặt điểm xuất phát" },
  { id: "goal", label: "🟥 Goal", hint: "Đặt điểm đích" },
];

/**
 * Bảng điều khiển (Bước 5d): Edit/Play toggle, công cụ vẽ, nút Play/Pause/Reset.
 */
export function Controls({
  mode,
  setMode,
  tool,
  setTool,
  snap,
  onPlay,
  onPause,
  onReset,
  onClearWalls,
  onStartSim,
}: Props) {
  const isRunning = snap?.state === SimState.Running;

  const switchMode = (m: Mode) => {
    if (m === "play") onStartSim();
    setMode(m);
  };

  return (
    <div className="space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-1 rounded-lg border border-slate-800 bg-petri-panel/60 p-1">
        <button
          onClick={() => switchMode("edit")}
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            mode === "edit"
              ? "bg-petri-accent/20 text-petri-accent"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          ✏️ Edit
        </button>
        <button
          onClick={() => switchMode("play")}
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            mode === "play"
              ? "bg-petri-glow/20 text-petri-glow"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          ▶ Play
        </button>
      </div>

      {/* Edit tools — chỉ hiện khi đang Edit */}
      {mode === "edit" && (
        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            Công cụ vẽ
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                title={t.hint}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  tool === t.id
                    ? "bg-petri-accent/20 text-petri-accent ring-1 ring-petri-accent/40"
                    : "bg-slate-800/40 text-slate-300 hover:bg-slate-800/70"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            onClick={onClearWalls}
            className="w-full rounded-md bg-slate-800/40 px-2 py-1.5 text-xs text-slate-400 transition hover:bg-petri-danger/20 hover:text-petri-danger"
          >
            🗑 Xóa toàn bộ tường
          </button>
        </div>
      )}

      {/* Play controls — chỉ hiện khi đang Play */}
      {mode === "play" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={isRunning ? onPause : onPlay}
              className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                isRunning
                  ? "bg-petri-danger/20 text-petri-danger"
                  : "bg-petri-glow/20 text-petri-glow"
              }`}
            >
              {isRunning ? "⏸ Pause" : "▶ Run"}
            </button>
            <button
              onClick={onReset}
              className="rounded-md bg-slate-800/40 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800/70"
            >
              ↻ Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
