import { describe, it, expect } from "vitest";
import { Creature, CREATURE_CONSTANTS } from "./Creature";
import {
  crossover,
  mutate,
  rouletteWheelSelection,
  evolvePopulation,
  DEFAULT_GA_CONFIG,
} from "./GA";
import type { Vec2 } from "../types";

const ORIGIN: Vec2 = { x: 0, y: 0 };
const GOAL: Vec2 = { x: 100, y: 0 };

describe("Creature (Bước 1)", () => {
  it("sinh DNA có đúng độ dài DNA_LENGTH", () => {
    const c = new Creature(ORIGIN, GOAL);
    expect(c.dna.length).toBe(CREATURE_CONSTANTS.DNA_LENGTH);
  });

  it("fitness tăng khi ở gần đích hơn", () => {
    const far = new Creature(ORIGIN, GOAL);
    far.observe({ x: 20, y: 0 }); // đi được 20/100 → còn 80
    const near = new Creature(ORIGIN, GOAL);
    near.observe({ x: 95, y: 0 }); // rất gần đích
    expect(near.calculateFitness()).toBeGreaterThan(far.calculateFitness());
  });

  it("con tới đích có fitness cao hơn con không tới (cùng khoảng cách)", () => {
    const loser = new Creature(ORIGIN, GOAL);
    loser.observe({ x: 85, y: 0 }); // cách đích 15 > GOAL_RADIUS(12) → chưa tới
    const winner = new Creature(ORIGIN, GOAL);
    winner.observe({ x: 85, y: 0 }); // cũng ở đó...
    winner.reachedGoal = true; // ...nhưng đã tới (giả lập)
    winner.finishStep = 20; // tới rất nhanh
    expect(winner.calculateFitness()).toBeGreaterThan(loser.calculateFitness());
  });

  it("fitness không bao giờ âm", () => {
    for (let i = 0; i < 50; i++) {
      const c = new Creature(ORIGIN, GOAL);
      // Đặt creature ở các vị trí ngẫu nhiên trong bán kính lớn.
      c.observe({ x: Math.random() * 500 - 250, y: Math.random() * 500 - 250 });
      expect(c.calculateFitness()).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("Crossover (Bước 2)", () => {
  it("trả về DNA có đúng độ dài", () => {
    const a = Array.from({ length: 100 }, () => ({ x: 1, y: 1 }));
    const b = Array.from({ length: 100 }, () => ({ x: 2, y: 2 }));
    const child = crossover(a, b);
    expect(child.length).toBe(100);
  });

  it("con mang gene của cha hoặc mẹ ở mỗi vị trí", () => {
    const a = Array.from({ length: 100 }, () => ({ x: 1, y: 1 }));
    const b = Array.from({ length: 100 }, () => ({ x: 2, y: 2 }));
    const child = crossover(a, b);
    child.forEach((gene) => {
      const fromA = gene.x === 1 && gene.y === 1;
      const fromB = gene.x === 2 && gene.y === 2;
      expect(fromA || fromB).toBe(true);
    });
  });

  it("không share reference với cha mẹ", () => {
    const a = Array.from({ length: 10 }, () => ({ x: 1, y: 1 }));
    const b = Array.from({ length: 10 }, () => ({ x: 2, y: 2 }));
    const child = crossover(a, b);
    child[0].x = 999;
    expect(a[0].x).toBe(1);
    expect(b[0].x).toBe(2);
  });
});

describe("Mutation (Bước 2)", () => {
  it("mutationRate = 0 → DNA không đổi", () => {
    const dna = Array.from({ length: 100 }, () => ({ x: 1, y: 1 }));
    const snapshot = dna.map((g) => ({ ...g }));
    mutate(dna, { ...DEFAULT_GA_CONFIG, mutationRate: 0 });
    expect(dna).toEqual(snapshot);
  });

  it("mutationRate = 1 → mọi gene đều bị nhiễu", () => {
    const dna = Array.from({ length: 50 }, () => ({ x: 0, y: 0 }));
    mutate(dna, { ...DEFAULT_GA_CONFIG, mutationRate: 1, mutationStrength: 1 });
    const changed = dna.filter((g) => g.x !== 0 || g.y !== 0).length;
    expect(changed).toBe(50);
  });
});

describe("Roulette wheel selection", () => {
  it("khi tổng fitness = 0 (tất cả bằng 0), trả về index đầu tiên (trường hợp suy biến)", () => {
    // total = 0 → r = 0 → ngay vòng đầu r <= 0 → return 0. Chọn ai cũng như nhau.
    const idx = rouletteWheelSelection([0, 0, 0], 0);
    expect(idx).toBe(0);
  });

  it("cá thể duy nhất có fitness > 0 luôn được chọn", () => {
    // Chạy nhiều lần vì có yếu tố ngẫu nhiên.
    for (let t = 0; t < 20; t++) {
      const idx = rouletteWheelSelection([0, 10, 0], 10);
      expect(idx).toBe(1);
    }
  });
});

describe("Evolve population (integration)", () => {
  it("trả về đúng số lượng DNA thế hệ mới", () => {
    const dnas = Array.from({ length: 20 }, (_, i) =>
      Array.from({ length: 100 }, () => ({ x: i, y: i })),
    );
    const fitnesses = Array.from({ length: 20 }, (_, i) => i + 1);
    const result = evolvePopulation(dnas, fitnesses, DEFAULT_GA_CONFIG, 2);
    expect(result.newDnas.length).toBe(20);
  });

  it("elitism giữ nguyên DNA cá thể tốt nhất", () => {
    const dnas = Array.from({ length: 20 }, (_, i) =>
      Array.from({ length: 100 }, () => ({ x: i, y: i })),
    );
    const fitnesses = Array.from({ length: 20 }, (_, i) => i + 1); // index 19 là tốt nhất
    const result = evolvePopulation(dnas, fitnesses, DEFAULT_GA_CONFIG, 1);
    // Elite đầu tiên phải là DNA của cá thể 19.
    expect(result.newDnas[0][0]).toEqual({ x: 19, y: 19 });
  });

  it("bestFitness và avgFitness được tính đúng", () => {
    const dnas = Array.from({ length: 5 }, () =>
      Array.from({ length: 10 }, () => ({ x: 0, y: 0 })),
    );
    const fitnesses = [1, 2, 3, 4, 5];
    const result = evolvePopulation(dnas, fitnesses, DEFAULT_GA_CONFIG, 1);
    expect(result.bestFitness).toBe(5);
    expect(result.avgFitness).toBe(3);
  });
});
