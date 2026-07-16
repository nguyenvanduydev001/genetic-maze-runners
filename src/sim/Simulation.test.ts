import { describe, it, expect } from "vitest";
import { Simulation, SimState } from "./Simulation";
import { Maze, CellType } from "../maze/Maze";

/**
 * Mê cung 30x20 KHÔNG tường. Start góc trên trái, Goal cách ~8 ô (≈160px).
 *
 * Lưu ý về đặc tính thuật toán: DNA là các vector di chuyển ngẫu nhiên (random
 * walk), nên kỳ vọng dịch chuyển sau 100 bước chỉ ~60px. Quãng đường quá dài
 * (ví dụ 500px) sẽ hiếm khi đạt được trong ít thế hệ. Mê cung test dùng khoảng
 * ~160px — vừa đủ thử thách, vừa đủ để GA hội tụ đáng tin cậy trong ~15 thế hệ.
 * → Khi làm UI (Bước 5), nên giữ Start–Goal ở khoảng tương tự và không vẽ
 *   mê cung quá rộng ngay từ đầu.
 */
function makeOpenSim(pop = 100): Simulation {
  const maze = new Maze(30, 20, 20);
  maze.setCell(2, 2, CellType.Start);
  maze.setCell(10, 2, CellType.Goal); // ≈160px theo trục X
  return new Simulation(maze, pop);
}

describe("Simulation — vòng đời cơ bản (Bước 4)", () => {
  it("khởi tạo đúng số creature & trạng thái", () => {
    const sim = makeOpenSim(50);
    expect(sim.creatures.length).toBe(50);
    expect(sim.stepCount).toBe(0);
    expect(sim.generation).toBe(1);
  });

  it("throw khi Maze chưa đặt Start/Goal", () => {
    const maze = new Maze(10, 10, 20);
    expect(() => new Simulation(maze)).toThrow();
  });

  it("step() chạy đủ 100 bước rồi trả về false", () => {
    const sim = makeOpenSim(10);
    let last = true;
    let count = 0;
    while (last) {
      last = sim.step();
      if (last) count++;
    }
    expect(count).toBe(100);
    expect(sim.state).toBe(SimState.StepDone);
  });

  it("aliveCount giảm khi creature chạm tường", () => {
    const maze = new Maze(30, 20, 20);
    maze.setCell(2, 2, CellType.Start);
    maze.setCell(27, 2, CellType.Goal);
    // Tạo bức tường dày chắn ngang giữa → nhiều creature sẽ đâm.
    for (let x = 0; x < 30; x++) maze.setCell(x, 10, CellType.Wall);
    const sim = new Simulation(maze, 40);
    const before = sim.aliveCount();
    for (let i = 0; i < 100; i++) sim.step();
    const after = sim.aliveCount();
    expect(after).toBeLessThanOrEqual(before);
    expect(after).toBeLessThan(40); // ít nhất một số đâm tường
  });
});

describe("Simulation — tiến hoá thực sự học (integration quan trọng)", () => {
  /**
   * Kịch bản vàng: mê cung mở (không tường). GA PHẢI tìm được đường thẳng
   * Start→Goal. Kiểm tra:
   *   1. Sau vài thế hệ, số con tới đích > 0.
   *   2. Fitness trung bình TĂNG theo thời gian (bằng chứng học).
   *   3. History có đúng số entry.
   */
  it("GA hội tụ: avg-fitness thế hệ sau > thế hệ đầu", () => {
    const sim = makeOpenSim(100);
    sim.runGeneration();
    const firstAvg = sim.history[0].avg;
    for (let g = 0; g < 8; g++) sim.runGeneration();
    const lastAvg = sim.history[sim.history.length - 1].avg;
    expect(sim.history.length).toBe(9);
    expect(lastAvg).toBeGreaterThan(firstAvg);
  }, 30000);

  it("trong ~20 thế hệ đầu, có ≥1 con tới đích", () => {
    const sim = makeOpenSim(100);
    let everReached = false;
    for (let g = 0; g < 20; g++) {
      sim.runGeneration();
      if (sim.history[sim.history.length - 1].reachedCount > 0) {
        everReached = true;
        break;
      }
    }
    expect(everReached).toBe(true);
  }, 30000);
});
