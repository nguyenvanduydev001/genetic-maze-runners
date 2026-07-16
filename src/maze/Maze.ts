import type { Vec2 } from "../types";

/**
 * Kiểu của một ô trong mê cung.
 * - EMPTY: không gian trống (con vật đi được).
 * - WALL : tường (chắn).
 * - START: điểm xuất phát (chỉ 1 ô).
 * - GOAL : điểm đích (chỉ 1 ô).
 */
export enum CellType {
  Empty = 0,
  Wall = 1,
  Start = 2,
  Goal = 3,
}

/**
 * ============================================================================
 *  CLASS: Maze  (Bước 3)
 * ============================================================================
 * Mê cung dạng Grid 2D. Mỗi ô là một ô vuông `cellSize` pixel.
 *
 * Lưu trữ: dùng 1 mảng phẳng `Uint8Array` (bền kiểu, nhanh, ít RAM) thay vì
 * mảng 2D lồng nhau → indexing = y * cols + x.
 *
 * Vai trò:
 *   - Quản lý trạng thái ô (wall / empty / start / goal).
 *   - Hỗ trợ EDIT MODE: vẽ/xóa tường tại vị trí pixel chuột.
 *   - Phát hiện VA CHẠM giữa một điểm (hoặc circle) và tường.
 * ============================================================================
 */
export class Maze {
  readonly rows: number;
  readonly cols: number;
  readonly cellSize: number;
  /** Mảng phẳng [rows*cols], mỗi phần tử là CellType. */
  readonly grid: Uint8Array;

  private startCell: Vec2 | null = null;
  private goalCell: Vec2 | null = null;

  constructor(cols: number, rows: number, cellSize: number) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = cellSize;
    this.grid = new Uint8Array(cols * rows); // mặc định toàn Empty (0)
  }

  /** Index trong mảng phẳng từ toạ độ ô. */
  private idx(cx: number, cy: number): number {
    return cy * this.cols + cx;
  }

  /** Kiểm tra toạ độ ô có nằm trong grid không. */
  inBounds(cx: number, cy: number): boolean {
    return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows;
  }

  /** Đọc loại ô tại (cx, cy). Trả về Wall nếu ngoài biên (chắn biên). */
  getCell(cx: number, cy: number): CellType {
    if (!this.inBounds(cx, cy)) return CellType.Wall;
    return this.grid[this.idx(cx, cy)] as CellType;
  }

  /** Đặt loại ô. Tự dọn dẹp start/goal cũ khi ghi đè. */
  setCell(cx: number, cy: number, type: CellType): void {
    if (!this.inBounds(cx, cy)) return;
    // Chỉ giữ 1 Start và 1 Goal duy nhất.
    if (type === CellType.Start) {
      if (this.startCell) this.grid[this.idx(this.startCell.x, this.startCell.y)] = CellType.Empty;
      this.startCell = { x: cx, y: cy };
    } else if (type === CellType.Goal) {
      if (this.goalCell) this.grid[this.idx(this.goalCell.x, this.goalCell.y)] = CellType.Empty;
      this.goalCell = { x: cx, y: cy };
    } else {
      // Nếu đang ghi đè lên ô start/goal hiện tại → xoá tham chiếu.
      if (this.startCell?.x === cx && this.startCell?.y === cy) this.startCell = null;
      if (this.goalCell?.x === cx && this.goalCell?.y === cy) this.goalCell = null;
    }
    this.grid[this.idx(cx, cy)] = type;
  }

  /** Tọa độ pixel TRUNG TÂM của một ô. */
  cellCenter(cx: number, cy: number): Vec2 {
    return {
      x: cx * this.cellSize + this.cellSize / 2,
      y: cy * this.cellSize + this.cellSize / 2,
    };
  }

  /** Từ toạ độ pixel → toạ độ ô chứa nó. */
  pixelToCell(px: number, py: number): Vec2 {
    return {
      x: Math.floor(px / this.cellSize),
      y: Math.floor(py / this.cellSize),
    };
  }

  getStart(): Vec2 | null {
    return this.startCell ? this.cellCenter(this.startCell.x, this.startCell.y) : null;
  }
  getGoal(): Vec2 | null {
    return this.goalCell ? this.cellCenter(this.goalCell.x, this.goalCell.y) : null;
  }

  /**
   * ============================================================================
   *  PHÁT HIỆN VA CHẠM  (Bước 3)
   * ============================================================================
   * Kiểm tra xem một Creature (được mô hình hoá là một vòng tròn bán kính `r`)
   * tại vị trí `pos` có chạm tường nào không.
   *
   * Thuật toán: xác định "vùng ô" bao quanh vòng tròn (xem các ô trong bounding
   * box [px-r, px+r] x [py-r, py+r]), kiểm tra từng ô — nếu ô là Wall thì xem
   * xét va chạm circle-vs-AABB (axis-aligned box) chính xác.
   *
   * Trả về true nếu có va chạm với bất kỳ ô Wall nào.
   * ============================================================================
   */
  hitsWall(pos: Vec2, r: number): boolean {
    const minX = Math.floor((pos.x - r) / this.cellSize);
    const maxX = Math.floor((pos.x + r) / this.cellSize);
    const minY = Math.floor((pos.y - r) / this.cellSize);
    const maxY = Math.floor((pos.y + r) / this.cellSize);

    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        if (this.getCell(cx, cy) !== CellType.Wall) continue;
        // Tìm điểm gần nhất của ô (AABB) tới tâm circle.
        const boxLeft = cx * this.cellSize;
        const boxTop = cy * this.cellSize;
        const boxRight = boxLeft + this.cellSize;
        const boxBottom = boxTop + this.cellSize;
        const nx = clamp(pos.x, boxLeft, boxRight);
        const ny = clamp(pos.y, boxTop, boxBottom);
        const dx = pos.x - nx;
        const dy = pos.y - ny;
        if (dx * dx + dy * dy < r * r) return true; // chạm
      }
    }
    return false;
  }

  /** Reset toàn bộ grid về trống (giữ start/goal). */
  clearWalls(): void {
    this.grid.fill(CellType.Empty);
    // Khôi phục start/goal nếu đã có.
    if (this.startCell) this.grid[this.idx(this.startCell.x, this.startCell.y)] = CellType.Start;
    if (this.goalCell) this.grid[this.idx(this.goalCell.x, this.goalCell.y)] = CellType.Goal;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
