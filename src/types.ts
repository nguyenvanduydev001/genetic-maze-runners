/**
 * Các kiểu dùng chung trong toàn bộ project "Genetic Maze Runners".
 */

/** Một vector 2D đơn giản (tọa độ pixel trên canvas). */
export interface Vec2 {
  x: number;
  y: number;
}

/**
 * DNA của một Creature.
 * Được thiết kế là một MẢNG CÁC VECTOR DI CHUYỂN có độ dài cố định DNA_LENGTH.
 * - Mỗi gene (phần tử) là một bước đi: hướng + độ lớn (đại diện cho tốc độ).
 * - Gene i sẽ được áp dụng ở bước thời gian i trong Game Loop.
 */
export type DNA = Vec2[];

/** Cấu hình toàn cục của mô phỏng (sẽ mở rộng ở các bước sau). */
export interface SimulationConfig {
  /** Độ dài DNA = số bước tối đa mỗi Creature được di chuyển. */
  dnaLength: number;
  /** Bán kính circle được coi là "chạm đích". */
  goalRadius: number;
}
