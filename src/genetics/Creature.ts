import type { Vec2, DNA } from "../types";
import { distance, randomGene, cloneVec } from "./vector";

/**
 * Hằng số điều khiển hành vi của một Creature.
 * Tách riêng để dễ tinh chỉnh (vibe tuning) mà không sửa code.
 */
export const CREATURE_CONSTANTS = {
  /** Bán kính va chạm khi check "chạm đích". */
  GOAL_RADIUS: 12,
  /** Số bước tối đa trong DNA (= độ dài mảng vector). */
  DNA_LENGTH: 100,
} as const;

/**
 * ============================================================================
 *  CLASS: Creature  (Bước 1)
 * ============================================================================
 * Một "con vật" — chỉ là một chấm màu trên đĩa Petri.
 *
 * NÃO (DNA): mảng 100 vector. Ở mỗi bước thời gian `step`, con vật cộng vector
 *            DNA[step] vào vị trí hiện tại để di chuyển.
 *            → Điều này đảm bảo thứ tự gene khớp với trình tự thời gian, rất
 *              quan trọng khi Crossover (trộn gene cha mẹ theo trình tự).
 *
 * FIT:    "Ba điểm" (3-objetivos) để có selection công bằng:
 *         1. Khoảng cách tối thiểu đến đích (càng gần càng tốt).
 *         2. Đạt đích càng sớm càng tốt (ít bước hơn = nhanh hơn).
 *         3. Đạt đích (bonus lớn cho cá thể thành công).
 * ============================================================================
 */
export class Creature {
  /** Vị trí pixel hiện tại trên canvas. */
  position: Vec2;
  /** DNA: mảng 100 vector di chuyển. */
  readonly dna: DNA;
  /** Vị trí xuất phát (để reset). */
  readonly origin: Vec2;
  /** Đích của Creature này (mặc định lấy từ global config). */
  goal: Vec2;

  // --- Trạng thái runtime (không thuộc DNA) ---
  /** Bước thời gian hiện tại trong DNA (0..DNA_LENGTH-1). */
  private step = 0;
  /** Vị trí gần đích nhất từng đạt được. */
  closestPoint: Vec2;
  /** Khoảng cách nhỏ nhất từng đạt được tới đích. */
  private closestDist: number;
  /** Đã chạm đích chưa? */
  reachedGoal = false;
  /** Bước thời gian tại lúc chạm đích (để thưởng cho cá thể nhanh). */
  finishStep: number = CREATURE_CONSTANTS.DNA_LENGTH;
  /** Có đang sống không (false nếu đâm tường — sẽ xử lý ở Bước 3/4). */
  alive = true;
  /** Fitness đã tính (cache). */
  fitness = 0;

  constructor(origin: Vec2, goal: Vec2, dna?: DNA) {
    this.position = { ...origin };
    this.origin = { ...origin };
    this.goal = goal;
    // DNA: nếu không truyền vào → tạo ngẫu nhiên; ngược lại clone để tránh share reference.
    this.dna = dna ? dna.map(cloneVec) : this.randomDna();
    this.closestPoint = { ...origin };
    this.closestDist = distance(origin, goal);
  }

  /** Sinh DNA ngẫu nhiên (100 gene). */
  private randomDna(): DNA {
    const dna: DNA = [];
    for (let i = 0; i < CREATURE_CONSTANTS.DNA_LENGTH; i++) {
      dna.push(randomGene());
    }
    return dna;
  }

  /**
   * Áp dụng gene kế tiếp vào vị trí. Trả về vector vừa di chuyển (để Game Loop
   * check collision ở Bước 3/4) hoặc null nếu hết gene/chết/thắng.
   */
  nextMove(): Vec2 | null {
    if (!this.alive || this.reachedGoal) return null;
    if (this.step >= this.dna.length) return null;
    const gene = this.dna[this.step];
    this.step++;
    return { x: gene.x, y: gene.y };
  }

  /**
   * Cập nhật sau khi Game Loop đã di chuyển vị trí (và check va chạm).
   * - Theo dõi điểm gần đích nhất.
   * - Phát hiện "chạm đích".
   */
  observe(newPos: Vec2): void {
    const d = distance(newPos, this.goal);
    if (d < this.closestDist) {
      this.closestDist = d;
      this.closestPoint = { ...newPos };
    }
    if (d <= CREATURE_CONSTANTS.GOAL_RADIUS && !this.reachedGoal) {
      this.reachedGoal = true;
      this.finishStep = this.step;
    }
  }

  /**
   * ============================================================================
   *  HÀM TÍNH FITNESS  (Bước 1 — phần quan trọng nhất)
   * ============================================================================
   * Triết lý: một con vật "fit" là con TIẾN GẦN ĐÍCH NHẤT, và nếu tới được
   * thì phải TỚI NHANH. Công thức được thiết kế để có nhiều "gradient" — càng
   * gần đích fitness càng tăng rõ, giúp Selection dễ phân biệt cá thể tốt/xấu.
   *
   *   baseFitness = 1 / (closestDist + 1)
   *     → cộng 1 để tránh chia cho 0; closestDist càng nhỏ, fitness càng cao.
   *     → trả về giá trị ∈ (0, 1] (1 khi đang đứng đúng tại đích).
   *
   *   Bonus khi tới đích:
   *     completionBonus = 1.0                              (cố định: tới là được thưởng)
   *     speedBonus      = (DNA_LENGTH - finishStep) / DNA_LENGTH   ∈ [0, 1]
   *       → tới càng ít bước, bonus càng cao (thưởng sự nhanh nhẹn).
   *
   *   ⇒ fitness = baseFitness + completionBonus + speedBonus
   *     → con chưa tới: ≈ baseFitness ∈ (0, 1]
   *     → con tới được : ≈ (1..2] + speedBonus ∈ (1..3]
   *     → KHÔNG bao giờ âm ⇒ an toàn cho Roulette wheel.
   * ============================================================================
   */
  calculateFitness(): number {
    // 1) Khoảng cách: phần "kéo" cơ bản (luôn có).
    const baseFitness = 1 / (this.closestDist + 1);

    // 2) Bonus thành công + tốc độ (chỉ có khi tới đích).
    let bonus = 0;
    if (this.reachedGoal) {
      const completionBonus = 1.0;
      const speedBonus =
        (CREATURE_CONSTANTS.DNA_LENGTH - this.finishStep) /
        CREATURE_CONSTANTS.DNA_LENGTH;
      bonus = completionBonus + speedBonus;
    }

    this.fitness = baseFitness + bonus;
    return this.fitness;
  }

  /** Reset về xuất phát cho thế hệ mới (giữ nguyên DNA). */
  reset(): void {
    this.position = { ...this.origin };
    this.step = 0;
    this.closestPoint = { ...this.origin };
    this.closestDist = distance(this.origin, this.goal);
    this.reachedGoal = false;
    this.finishStep = CREATURE_CONSTANTS.DNA_LENGTH;
    this.alive = true;
    this.fitness = 0;
  }

  /** Cập nhật đích (khi người chơi thay đổi). */
  setGoal(goal: Vec2): void {
    this.goal = goal;
    this.closestDist = distance(this.position, goal);
  }
}
