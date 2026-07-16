import type { DNA } from "../types";
import { randomGene, cloneVec } from "./vector";

/** Tham số của thuật toán di truyền (dễ "tune vibe"). */
export interface GAConfig {
  /** Xác suất mỗi gene bị đột biến (0..1). */
  mutationRate: number;
  /** Độ lớn dao động khi mutate một gene (nhân vào vector ngẫu nhiên). */
  mutationStrength: number;
}

export const DEFAULT_GA_CONFIG: GAConfig = {
  mutationRate: 0.02, // 2% gene bị nhiễu mỗi thế hệ — đủ đa dạng, không quá nhiễu.
  mutationStrength: 1.5, // nhiễu ≈ 25% độ lớn gene (magnitude ~6) — đủ để khám phá.
};

/**
 * ============================================================================
 *  SELECTION — Roulette Wheel (Bước 2)
 * ============================================================================
 * Chọn 1 cha mẹ sao cho xác suất được chọn ∝ fitness (fitter = cơ hội cao hơn,
 * nhưng cá thể yếu vẫn có chút may mắn → giữ đa dạng gene).
 *
 * Công thức: sinh r ∈ [0, totalFitness), duyệt qua quần thể cộng dồn fitness,
 *            trả về cá thể đầu tiên mà phần bùcumulative ≥ r.
 * ============================================================================
 */
export function rouletteWheelSelection(
  fitnesses: number[],
  totalFitness: number,
): number {
  let r = Math.random() * totalFitness;
  for (let i = 0; i < fitnesses.length; i++) {
    r -= fitnesses[i];
    if (r <= 0) return i;
  }
  return fitnesses.length - 1; // fallback an toàn (sai số float).
}

/**
 * ============================================================================
 *  CROSSOVER — Uniform theo từng gene (Bước 2)
 * ============================================================================
 * Kết hợp DNA của 2 cha mẹ để tạo DNA con.
 *
 * Tại mỗi gene i: chọn ngẫu nhiên gene của cha HOẶC mẹ (50/50).
 *   → Cách này PRESERVE thứ tự gene (gene i luôn ở vị trí i), rất hợp lý vì
 *     gene i = "bước đi tại thời điểm i" — không nên xáo trộn vị trí.
 *   → Đa dạng hơn so với single-point crossover (vốn chỉ chọn 1 điểm cắt).
 *
 * Trả về DNA con mới (đã clone, không share reference với cha mẹ).
 */
export function crossover(parentA: DNA, parentB: DNA): DNA {
  const length = Math.min(parentA.length, parentB.length);
  const child: DNA = new Array(length);
  for (let i = 0; i < length; i++) {
    // 50% lấy gene cha, 50% lấy gene mẹ.
    const src = Math.random() < 0.5 ? parentA[i] : parentB[i];
    child[i] = cloneVec(src);
  }
  return child;
}

/**
 * ============================================================================
 *  MUTATION (Bước 2)
 * ============================================================================
 * Mutation = "nhiễu sáng" — góp phần tránh kẹt trong cực trị địa phương.
 *
 * Với mỗi gene, theo xác suất `mutationRate`:
 *   gene += randomVector * mutationStrength
 *     → không thay thế hoàn toàn (để tốt gene tốt không bị phá), chỉ "lắc nhẹ".
 *     → Vẫn cho phép xác suất nhỏ gene bị đảo lộn nếu mutationStrength đủ lớn.
 *
 *  Tuyệt đối không mutate một DNA đã được chọn giữ nguyên (elitism).
 */
export function mutate(dna: DNA, config: GAConfig): void {
  for (let i = 0; i < dna.length; i++) {
    if (Math.random() < config.mutationRate) {
      const noise = randomGene(1, 1); // vector đơn vị ngẫu nhiên
      dna[i] = {
        x: dna[i].x + noise.x * config.mutationStrength,
        y: dna[i].y + noise.y * config.mutationStrength,
      };
    }
  }
}

/**
 * ============================================================================
 *  ORCHESTRATOR — Tạo thế hệ tiếp theo (Bước 2)
 * ============================================================================
 * Pipeline cho 1 thế hệ:
 *   1. Tính fitness toàn quần thể, lấy tổng fitness + max fitness.
 *   2. ELITISM: giữ nguyên top-K cá thể tốt nhất (copy y hệt DNA, không mutate)
 *      → đảm bảo chất lượng không bao giờ tụt so với thế hệ trước.
 *   3. Điền phần còn lại bằng Selection → Crossover → Mutation.
 */
export interface EvolutionResult {
  /** DNA của thế hệ mới (đã elitism + crossover + mutate). */
  newDnas: DNA[];
  /** Fitness cao nhất thế hệ cũ (để vẽ biểu đồ / debug). */
  bestFitness: number;
  /** Fitness trung bình thế hệ cũ. */
  avgFitness: number;
}

export function evolvePopulation(
  dnas: DNA[],
  fitnesses: number[],
  config: GAConfig = DEFAULT_GA_CONFIG,
  elitismCount = 2,
): EvolutionResult {
  const popSize = dnas.length;
  if (popSize === 0) {
    return { newDnas: [], bestFitness: 0, avgFitness: 0 };
  }

  // --- 1) Thống kê ---
  let total = 0;
  let best = fitnesses[0];
  for (let i = 0; i < popSize; i++) {
    total += fitnesses[i];
    if (fitnesses[i] > best) {
      best = fitnesses[i];
    }
  }
  const avg = total / popSize;

  const newDnas: DNA[] = new Array(popSize);

  // --- 2) Elitism: copy nguyên top-K (không mutate) ---
  // Sắp xếp index theo fitness giảm dần, lấy K phần tử đầu.
  const order = fitnesses
    .map((f, i) => ({ f, i }))
    .sort((a, b) => b.f - a.f);
  const eliteCount = Math.min(elitismCount, popSize);
  for (let k = 0; k < eliteCount; k++) {
    newDnas[k] = dnas[order[k].i].map(cloneVec);
  }

  // --- 3) Điền còn lại bằng selection + crossover + mutation ---
  for (let i = eliteCount; i < popSize; i++) {
    const aIdx = rouletteWheelSelection(fitnesses, total);
    const bIdx = rouletteWheelSelection(fitnesses, total);
    let childDna = crossover(dnas[aIdx], dnas[bIdx]);
    mutate(childDna, config);
    newDnas[i] = childDna;
  }

  return {
    newDnas,
    bestFitness: best,
    avgFitness: avg,
  };
}
