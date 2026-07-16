import type { UiSnapshot } from "../hooks/useSimulation";

/**
 * Thanh thống kê (Bước 5d): các chỉ số realtime của mô phỏng.
 * Bố cục dạng lưới card tối giản, dân "data dashboard".
 */
export function Stats({ snap }: { snap: UiSnapshot | null }) {
  if (!snap) return null;

  const items = [
    {
      label: "Generation",
      value: snap.generation,
      color: "text-petri-accent",
    },
    {
      label: "Còn sống",
      value: `${snap.alive}/${snap.population}`,
      color: "text-petri-glow",
    },
    {
      label: "Tới đích",
      value: snap.reached,
      color: snap.reached > 0 ? "text-petri-glow" : "text-slate-400",
    },
    {
      label: "Fitness TB",
      value: snap.avgFitness.toFixed(3),
      color: "text-petri-accent",
    },
    {
      label: "Fitness Max",
      value: snap.bestFitness.toFixed(3),
      color: "text-petri-glow",
    },
    {
      label: "Bước",
      value: `${snap.step}/${snap.maxStep}`,
      color: "text-slate-300",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-lg border border-slate-800 bg-petri-panel/60 px-3 py-2"
        >
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {it.label}
          </div>
          <div className={`font-mono text-lg font-semibold ${it.color}`}>
            {it.value}
          </div>
        </div>
      ))}
    </div>
  );
}
