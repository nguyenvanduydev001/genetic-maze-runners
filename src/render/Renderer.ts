import { Maze, CellType } from "../maze/Maze";
import { CREATURE_RADIUS } from "../sim/Simulation";
import type { Creature } from "../genetics/Creature";

/**
 * ============================================================================
 *  CLASS: Renderer  (Bước 5b)
 * ============================================================================
 * Vẽ "đĩa Petri sinh học" lên HTML5 Canvas. Là class THUẦN (không phải React)
 * để được gọi trực tiếp trong Game Loop → hiệu năng cao, không re-render React.
 *
 * Kỹ thuật TRAIL FADE (dấu vết mờ dần — yêu cầu vibe):
 *   Thay vì xoá canvas mỗi frame rồi vẽ lại toàn bộ (sẽ KHÔNG có trail), ta:
 *     1. Mỗi frame phủ một lớp nền bán trong suốt (`fillRect` với alpha thấp)
 *        lên toàn canvas → các frame cũ bị "loang" mờ dần theo thời gian.
 *     2. Vẽ creature hiện tại lên trên → tạo vệt sáng đi theo.
 *   Đây là kỹ thuật kinh điển cho particle/trail trong canvas, rẻ hơn nhiều so
 *   với việc lưu lại lịch sử vị trí từng creature.
 * ============================================================================
 */
export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  readonly maze: Maze;
  readonly width: number;
  readonly height: number;

  constructor(canvas: HTMLCanvasElement, maze: Maze) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context không khả dụng.");
    this.ctx = ctx;
    this.maze = maze;
    this.width = maze.cols * maze.cellSize;
    this.height = maze.rows * maze.cellSize;
    canvas.width = this.width;
    canvas.height = this.height;
    // Khởi tạo nền đen đặc (cho trail có thứ để fade).
    this.ctx.fillStyle = "#0a0f14";
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * Vẽ một khung hình hoàn chỉnh:
   *   1. Phủ lớp trail fade (làm mờ frame cũ).
   *   2. Vẽ maze (tường + start + goal) — vẽ đè nhưng dạng "đặc" để không bị fade.
   *   3. Vẽ creatures.
   *
   * @param creatures quần thể hiện tại.
   * @param fadeAlpha độ mờ của lớp phủ (0.05 = trail dài, 0.3 = trail ngắn).
   */
  draw(creatures: Creature[], fadeAlpha = 0.12): void {
    const { ctx } = this;

    // --- 1) Trail fade: phủ nền đen bán trong suốt ---
    ctx.fillStyle = `rgba(10, 15, 20, ${fadeAlpha})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // --- 2) Maze (luôn vẽ đè để tường không bị phai) ---
    this.drawMaze();

    // --- 3) Creatures ---
    this.drawCreatures(creatures);
  }

  /** Vẽ mê cung: tường + start + goal. Gọi mỗi frame để không bị fade. */
  private drawMaze(): void {
    const { ctx, maze } = this;
    const cs = maze.cellSize;

    // Lưới mờ (đường kẻ ô) — tạo cảm giác "đĩa thí nghiệm có lưới".
    ctx.strokeStyle = "rgba(34, 211, 238, 0.05)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= maze.cols; x++) {
      ctx.moveTo(x * cs, 0);
      ctx.lineTo(x * cs, this.height);
    }
    for (let y = 0; y <= maze.rows; y++) {
      ctx.moveTo(0, y * cs);
      ctx.lineTo(this.width, y * cs);
    }
    ctx.stroke();

    // Tường + Start + Goal.
    for (let cy = 0; cy < maze.rows; cy++) {
      for (let cx = 0; cx < maze.cols; cx++) {
        const type = maze.getCell(cx, cy);
        if (type === CellType.Empty) continue;
        const px = cx * cs;
        const py = cy * cs;
        switch (type) {
          case CellType.Wall:
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(px, py, cs, cs);
            ctx.strokeStyle = "rgba(34, 211, 238, 0.2)";
            ctx.strokeRect(px + 0.5, py + 0.5, cs - 1, cs - 1);
            break;
          case CellType.Start:
            this.drawGlowDot(px + cs / 2, py + cs / 2, cs / 3, "#22d3ee");
            break;
          case CellType.Goal:
            // Đích phát sáng đỏ/hồng để nổi bật.
            this.drawGlowDot(px + cs / 2, py + cs / 2, cs / 3, "#f43f5e", true);
            break;
        }
      }
    }
  }

  /** Vẽ chấm có quầng sáng (dùng cho start/goal/creature). */
  private drawGlowDot(
    x: number,
    y: number,
    r: number,
    color: string,
    pulse = false,
  ): void {
    const { ctx } = this;
    const radius = pulse ? r * (1 + 0.15 * Math.sin(Date.now() / 300)) : r;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.5);
    grad.addColorStop(0, color);
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Vẽ tất cả creatures. Con còn sống sáng hơn, con chết mờ. */
  private drawCreatures(creatures: Creature[]): void {
    const { ctx } = this;
    for (const c of creatures) {
      if (c.reachedGoal) {
        // Con tới đích — xanh huỳnh quang rực rỡ.
        this.drawGlowDot(c.position.x, c.position.y, CREATURE_RADIUS + 1, "#34d399");
      } else if (c.alive) {
        ctx.fillStyle = "rgba(52, 211, 153, 0.85)";
        ctx.beginPath();
        ctx.arc(c.position.x, c.position.y, CREATURE_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
      // Con chết không vẽ (đã bị trail fade nuốt mất — đúng cảm giác "tắt").
    }
  }

  /** Vẽ lại hoàn toàn (dùng khi vào Edit mode, cần xoá trail). */
  clear(): void {
    this.ctx.fillStyle = "#0a0f14";
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.drawMaze();
  }
}
