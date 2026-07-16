import type { Vec2 } from "../types";
import { Creature, CREATURE_CONSTANTS } from "../genetics/Creature";
import {
  evolvePopulation,
  DEFAULT_GA_CONFIG,
  type GAConfig,
} from "../genetics/GA";
import { Maze } from "../maze/Maze";

/**
 * Trạng thái chạy của simulation. Dùng cho UI để biết đang ở giai đoạn nào.
 *
 * - IDLE     : chưa bắt đầu / đã reset.
 * - RUNNING  : đang chạy Game Loop từng bước.
 * - STEP_DONE: đã chạy hết 100 bước của thế hệ này (chờ evolve).
 * - FINISHED : đã có ≥1 con tới đích và người dùng dừng (tuỳ chọn).
 */
export enum SimState {
  Idle = "IDLE",
  Running = "RUNNING",
  StepDone = "STEP_DONE",
  Finished = "FINISHED",
}

/**
 * Snapshot thống kê mỗi thế hệ — để UI vẽ biểu đồ fitness.
 */
export interface GenerationStats {
  generation: number;
  best: number;
  avg: number;
  alive: number;
  reachedCount: number;
}

/**
 * ============================================================================
 *  CLASS: Simulation  (Bước 4)
 * ============================================================================
 * "Bộ điều phối" — kết nối Creature + GA + Maze. Không phụ thuộc Canvas/React,
 * nên dễ test bằng headless (xác minh thuật toán thực sự tiến hoá).
 *
 * Vòng đời 1 thế hệ:
 *   reset()     → đặt mọi creature về Start, alive=true.
 *   step() × 100 → mỗi lần: cho mỗi creature sống, lấy nextMove() → check va
 *                  chạm → cập nhật vị trí / trạng thái.
 *   evolve()    → tính fitness toàn quần, tạo thế hệ mới bằng GA.
 * ============================================================================
 */
export class Simulation {
  readonly maze: Maze;
  readonly populationSize: number;
  /** Quần thể hiện tại. */
  creatures: Creature[] = [];
  /** Bước thời gian hiện tại trong thế hệ (0..DNA_LENGTH-1). */
  stepCount = 0;
  /** Thế hệ hiện tại. */
  generation = 1;
  /** Trạng thái. */
  state: SimState = SimState.Idle;
  /** Cấu hình GA. */
  gaConfig: GAConfig;
  /** Lịch sử fitness để vẽ biểu đồ. */
  history: GenerationStats[] = [];
  /** Số cá thể elite giữ lại mỗi thế hệ. */
  elitismCount: number;

  private readonly goal: Vec2;
  private readonly origin: Vec2;
  /** Trail fade cho UI (mỗi creature để lại dấu vết). */
  private currentStats: GenerationStats | null = null;

  constructor(
    maze: Maze,
    populationSize = 50,
    gaConfig: GAConfig = DEFAULT_GA_CONFIG,
    elitismCount = 2,
  ) {
    this.maze = maze;
    this.populationSize = populationSize;
    this.gaConfig = gaConfig;
    this.elitismCount = elitismCount;

    const goal = maze.getGoal();
    const start = maze.getStart();
    if (!goal || !start) {
      throw new Error("Simulation cần Maze đã đặt Start và Goal.");
    }
    this.goal = goal;
    this.origin = start;
    this.spawnGeneration();
  }

  /** Tạo thế hệ đầu tiên (DNA ngẫu nhiên). */
  private spawnGeneration(): void {
    this.creatures = Array.from(
      { length: this.populationSize },
      () => new Creature(this.origin, this.goal),
    );
    this.stepCount = 0;
  }

  /** Đặt lại mọi creature về Start (giữ DNA). */
  resetPositions(): void {
    for (const c of this.creatures) c.reset();
    this.stepCount = 0;
    this.state = SimState.Running;
  }

  /**
   * Tiến 1 bước thời gian. Trả về false khi đã hết DNA_LENGTH bước (thế hệ kết thúc).
   *
   * Với mỗi creature đang sống + chưa tới đích:
   *   1. Lấy vector di chuyển kế tiếp.
   *   2. Tính vị trí dự kiến.
   *   3. Check va chạm tường: nếu đâm → creature chết (alive=false), KHÔNG áp dụng vị trí.
   *      (Vẫn cho phép keep closest point đã đạt được trước khi chết.)
   *   4. Nếu an toàn → áp dụng vị trí + observe() để cập nhật closest/reached.
   */
  step(): boolean {
    if (this.stepCount >= CREATURE_CONSTANTS.DNA_LENGTH) {
      this.state = SimState.StepDone;
      return false;
    }
    let anyAlive = false;
    for (const c of this.creatures) {
      if (!c.alive || c.reachedGoal) continue;
      anyAlive = true;
      const move = c.nextMove();
      if (!move) continue;

      const next: Vec2 = { x: c.position.x + move.x, y: c.position.y + move.y };
      // Va chạm? → creature "chết" (dừng lại), giữ vị trí cuối an toàn.
      if (this.maze.hitsWall(next, CREATURE_RADIUS)) {
        c.alive = false;
        continue;
      }
      c.position = next;
      c.observe(next);
    }
    this.stepCount++;
    if (this.stepCount >= CREATURE_CONSTANTS.DNA_LENGTH || !anyAlive) {
      this.state = SimState.StepDone;
    }
    return true;
  }

  /** Số creature còn sống. */
  aliveCount(): number {
    return this.creatures.reduce((n, c) => n + (c.alive ? 1 : 0), 0);
  }

  /** Số creature đã tới đích. */
  reachedCount(): number {
    return this.creatures.reduce((n, c) => n + (c.reachedGoal ? 1 : 0), 0);
  }

  /**
   * Tiến hoá sang thế hệ tiếp theo:
   *   1. Tính fitness mọi creature.
   *   2. evolvePopulation() → DNA mới.
   *   3. Tạo creature mới từ DNA, reset vị trí.
   *   4. Ghi stats vào history.
   */
  evolve(): void {
    // 1) Fitness + capture stats của thế hệ VỪA CHẠY (trước khi spawn mới).
    const fitnesses = this.creatures.map((c) => c.calculateFitness());
    const alive = this.aliveCount();
    const reachedCount = this.reachedCount();
    // 2) GA
    const { newDnas, bestFitness, avgFitness } = evolvePopulation(
      this.creatures.map((c) => c.dna),
      fitnesses,
      this.gaConfig,
      this.elitismCount,
    );
    // 3) Thế hệ mới
    this.creatures = newDnas.map((dna) => new Creature(this.origin, this.goal, dna));
    this.stepCount = 0;
    this.generation++;
    this.state = SimState.Running;
    // 4) Stats của thế hệ vừa kết thúc (= generation - 1 sau khi đã ++).
    this.currentStats = {
      generation: this.generation - 1,
      best: bestFitness,
      avg: avgFitness,
      alive,
      reachedCount,
    };
    this.history.push(this.currentStats);
  }

  /** Chạy trọn một thế hệ: step() cho đến khi kết thúc. Trả về stats. */
  runGeneration(): GenerationStats {
    while (this.step()) {
      /* step cho đến khi false */
    }
    this.evolve();
    return this.currentStats!;
  }

  /** Lấy stats hiện tại (cho UI real-time). */
  getStats(): GenerationStats {
    return {
      generation: this.generation,
      best: 0,
      avg: 0,
      alive: this.aliveCount(),
      reachedCount: this.reachedCount(),
    };
  }
}

/** Bán kính creature (pixel) — dùng cho cả render & va chạm. */
export const CREATURE_RADIUS = 3;
