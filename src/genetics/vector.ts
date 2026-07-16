import type { Vec2 } from "../types";

/** Khoảng cách Euclid giữa hai điểm. */
export function distance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Bình phương khoảng cách — rẻ hơn `distance` vì bỏ qua sqrt. Dùng để so sánh. */
export function distanceSquared(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/**
 * Sinh một gene ngẫu nhiên: một vector di chuyển.
 * - `angle`: hướng đi ngẫu nhiên (đại diện "hướng đi mặc định" trong DNA).
 * - `magnitude`: độ lớn ∈ [minMag, maxMag].
 *
 * Mặc định [4, 8]: mỗi gene = một bước đi dài ~6px. Với 100 gene → creature có
 * thể đi tổng cộng tới ~600px, đủ để bò qua mê cung vừa (cellSize=20, 30 ô).
 * Cỡ này cho phép cá thể MAY MẮN tới đích ngay thế hệ đầu → GA có "seed" để học.
 */
export function randomGene(minMag = 4, maxMag = 8): Vec2 {
  const angle = Math.random() * Math.PI * 2;
  const magnitude = minMag + Math.random() * (maxMag - minMag);
  return { x: Math.cos(angle) * magnitude, y: Math.sin(angle) * magnitude };
}

/** Sao chép nông một Vec2 (tránh tham chiếu chung khi copy DNA). */
export function cloneVec(v: Vec2): Vec2 {
  return { x: v.x, y: v.y };
}
