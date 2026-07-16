import { useCallback, useEffect, useRef, useState } from "react";
import { Maze, CellType } from "../maze/Maze";
import { Simulation, SimState } from "../sim/Simulation";
import { Renderer } from "../render/Renderer";
import type { GAConfig } from "../genetics/GA";

/** Chế độ tương tác. */
export type Mode = "edit" | "play";

/** Loại công cụ vẽ trong Edit mode. */
export type Tool = "wall" | "erase" | "start" | "goal";

/** Dữ liệu trạng thái hiển thị lên UI (đọc từ Simulation). */
export interface UiSnapshot {
  generation: number;
  alive: number;
  population: number;
  reached: number;
  step: number;
  maxStep: number;
  bestFitness: number;
  avgFitness: number;
  history: { best: number; avg: number }[];
  state: SimState;
}

/**
 * Cấu hình mê cung mặc định.
 * - cellSize=16, 36×24 ô → canvas 576×384. Nhỏ gọn, hiệu năng tốt cho 50 vật.
 */
const COLS = 36;
const ROWS = 24;
const CELL = 16;
const POPULATION = 50;
const STEPS_PER_FRAME = 2; // chạy 2 step mỗi frame → nhanh đến đích

/**
 * ============================================================================
 *  HOOK: useSimulation  (Bước 5c)
 * ============================================================================
 * Kết nối Simulation + Renderer với React. Quản lý:
 *   - Game Loop (requestAnimationFrame): gọi step() + Renderer.draw() mỗi frame.
 *   - Auto-evolve: khi hết 100 bước → tự evolve sang thế hệ mới, lặp lại.
 *   - Edit/Play mode + công cụ vẽ tường.
 *   - Snapshot state cho UI (mỗi ~6 frame cập nhật để khỏi re-render dư).
 * ============================================================================
 */
export function useSimulation(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const mazeRef = useRef<Maze | null>(null);
  const simRef = useRef<Simulation | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);

  const [mode, setMode] = useState<Mode>("edit");
  const [tool, setTool] = useState<Tool>("wall");
  const [snapshot, setSnapshot] = useState<UiSnapshot | null>(null);
  const [gaConfig, setGaConfig] = useState<GAConfig>({
    mutationRate: 0.02,
    mutationStrength: 1.5,
  });

  // --- Khởi tạo maze mặc định (1 lần) ---
  const buildDefaultMaze = useCallback((): Maze => {
    const maze = new Maze(COLS, ROWS, CELL);
    maze.setCell(3, ROWS / 2, CellType.Start);
    maze.setCell(COLS - 4, ROWS / 2, CellType.Goal);
    return maze;
  }, []);

  // --- Vẽ (re-render) edit overlay ---
  const renderEditView = useCallback(() => {
    if (!rendererRef.current || !mazeRef.current) return;
    rendererRef.current.clear();
  }, []);

  // --- Cập nhật snapshot cho UI ---
  const pushSnapshot = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const last = sim.history[sim.history.length - 1];
    setSnapshot({
      generation: sim.generation,
      alive: sim.aliveCount(),
      population: sim.populationSize,
      reached: sim.reachedCount(),
      step: sim.stepCount,
      maxStep: 100,
      bestFitness: last?.best ?? 0,
      avgFitness: last?.avg ?? 0,
      history: sim.history.map((h) => ({ best: h.best, avg: h.avg })),
      state: sim.state,
    });
  }, []);

  // --- Game loop ---
  const loop = useCallback(() => {
    const sim = simRef.current;
    const renderer = rendererRef.current;
    if (!sim || !renderer) return;

    if (runningRef.current) {
      // Chạy N step mỗi frame để mô phỏng nhanh hơn.
      for (let i = 0; i < STEPS_PER_FRAME; i++) {
        const cont = sim.step();
        if (!cont) {
          // Hết thế hệ → evolve và tiếp tục.
          sim.evolve();
          break;
        }
      }
    }
    renderer.draw(sim.creatures);
    pushSnapshot();
    rafRef.current = requestAnimationFrame(loop);
  }, [pushSnapshot]);

  // --- Bắt đầu mô phỏng (Play) ---
  const play = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    runningRef.current = true;
    if (sim.state === SimState.Idle || sim.state === SimState.StepDone) {
      sim.resetPositions();
    }
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(loop);
    }
  }, [loop]);

  // --- Tạm dừng ---
  const pause = useCallback(() => {
    runningRef.current = false;
  }, []);

  // --- Reset về thế hệ 1 ---
  const reset = useCallback(() => {
    runningRef.current = false;
    const maze = buildDefaultMaze();
    mazeRef.current = maze;
    simRef.current = new Simulation(maze, POPULATION, gaConfig);
    if (rendererRef.current) rendererRef.current.clear();
    pushSnapshot();
  }, [buildDefaultMaze, gaConfig, pushSnapshot]);

  // --- Xoá tường (Edit mode) ---
  const clearWalls = useCallback(() => {
    mazeRef.current?.clearWalls();
    renderEditView();
  }, [renderEditView]);

  // --- Xử lý kéo thả vẽ tường trên canvas ---
  const handlePaint = useCallback(
    (clientX: number, clientY: number, eraseOverride = false) => {
      const canvas = canvasRef.current;
      const maze = mazeRef.current;
      if (!canvas || !maze) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const px = (clientX - rect.left) * scaleX;
      const py = (clientY - rect.top) * scaleY;
      const cell = maze.pixelToCell(px, py);
      if (!maze.inBounds(cell.x, cell.y)) return;

      const useTool = eraseOverride ? "erase" : tool;
      switch (useTool) {
        case "wall":
          maze.setCell(cell.x, cell.y, CellType.Wall);
          break;
        case "erase":
          maze.setCell(cell.x, cell.y, CellType.Empty);
          break;
        case "start":
          maze.setCell(cell.x, cell.y, CellType.Start);
          break;
        case "goal":
          maze.setCell(cell.x, cell.y, CellType.Goal);
          break;
      }
      renderEditView();
    },
    [canvasRef, tool, renderEditView],
  );

  // --- Khởi tạo ban đầu khi canvas sẵn sàng ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maze = buildDefaultMaze();
    mazeRef.current = maze;
    simRef.current = new Simulation(maze, POPULATION, gaConfig);
    rendererRef.current = new Renderer(canvas, maze);
    rendererRef.current.clear();
    pushSnapshot();

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      runningRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Khi đổi GA config → tạo lại simulation để áp dụng ---
  const applyGaConfig = useCallback(
    (cfg: GAConfig) => {
      setGaConfig(cfg);
      // Không rebuild ngay; rebuild khi reset hoặc khởi tạo lại.
    },
    [],
  );

  // --- Rebuild simulation khi vào Play mode lần đầu sau edit ---
  const startSim = useCallback(() => {
    const maze = mazeRef.current;
    if (!maze) return;
    const start = maze.getStart();
    const goal = maze.getGoal();
    if (!start || !goal) {
      alert("Cần đặt cả Start và Goal trước khi chạy!");
      return;
    }
    // Rebuild creature với layout hiện tại.
    simRef.current = new Simulation(maze, POPULATION, gaConfig);
    runningRef.current = false;
    pushSnapshot();
  }, [gaConfig, pushSnapshot]);

  return {
    mode,
    setMode,
    tool,
    setTool,
    snapshot,
    play,
    pause,
    reset,
    clearWalls,
    handlePaint,
    startSim,
    applyGaConfig,
    isRunning: runningRef.current,
    canvasSize: { w: COLS * CELL, h: ROWS * CELL },
  };
}
