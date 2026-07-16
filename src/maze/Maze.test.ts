import { describe, it, expect } from "vitest";
import { Maze, CellType } from "./Maze";

const CELL = 20; // mỗi ô 20px

function makeMaze(cols = 10, rows = 10): Maze {
  return new Maze(cols, rows, CELL);
}

describe("Maze — khởi tạo & lưu trữ (Bước 3)", () => {
  it("khởi tạo toàn ô trống", () => {
    const m = makeMaze();
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 10; x++) expect(m.getCell(x, y)).toBe(CellType.Empty);
  });

  it("setCell / getCell cơ bản", () => {
    const m = makeMaze();
    m.setCell(3, 4, CellType.Wall);
    expect(m.getCell(3, 4)).toBe(CellType.Wall);
    expect(m.getCell(3, 5)).toBe(CellType.Empty);
  });

  it("ngoài biên luôn là Wall (chắn biên tự động)", () => {
    const m = makeMaze();
    expect(m.getCell(-1, 0)).toBe(CellType.Wall);
    expect(m.getCell(10, 0)).toBe(CellType.Wall);
    expect(m.getCell(0, -1)).toBe(CellType.Wall);
  });

  it("chỉ giữ đúng 1 Start và 1 Goal", () => {
    const m = makeMaze();
    m.setCell(0, 0, CellType.Start);
    m.setCell(1, 1, CellType.Start); // Start mới
    expect(m.getCell(0, 0)).toBe(CellType.Empty); // Start cũ bị xoá
    expect(m.getCell(1, 1)).toBe(CellType.Start);
    expect(m.getStart()).toEqual({ x: 1 * CELL + CELL / 2, y: 1 * CELL + CELL / 2 });
  });

  it("pixelToCell & cellCenter nhất quán", () => {
    const m = makeMaze();
    expect(m.pixelToCell(5, 5)).toEqual({ x: 0, y: 0 });
    expect(m.pixelToCell(CELL + 1, CELL + 1)).toEqual({ x: 1, y: 1 });
    const center = m.cellCenter(2, 3);
    expect(center).toEqual({ x: 2 * CELL + CELL / 2, y: 3 * CELL + CELL / 2 });
  });
});

describe("Maze — phát hiện va chạm (Bước 3)", () => {
  it("không có tường → không bao giờ va chạm", () => {
    const m = makeMaze();
    expect(m.hitsWall({ x: 100, y: 100 }, 5)).toBe(false);
  });

  it("va chạm khi tâm circle nằm trong tường", () => {
    const m = makeMaze();
    m.setCell(5, 5, CellType.Wall); // ô (5,5) = pixel [100..120, 100..120]
    expect(m.hitsWall({ x: 110, y: 110 }, 5)).toBe(true);
  });

  it("không va chạm khi ở xa tường", () => {
    const m = makeMaze();
    m.setCell(5, 5, CellType.Wall);
    expect(m.hitsWall({ x: 50, y: 50 }, 5)).toBe(false);
  });

  it("va chạm khi circle chạm cạnh tường (tiếp xúc)", () => {
    const m = makeMaze();
    m.setCell(5, 5, CellType.Wall); // box [100,100]-[120,120]
    // Tâm ở (95,110), r=5 → điểm gần nhất của box là (100,110), khoảng cách 5.
    // dx*dx+dy*dy = 25 < r*r = 25? Sai: 25 < 25 là false → KHÔNG va chạm (tiếp xúc ngoài).
    expect(m.hitsWall({ x: 95, y: 110 }, 5)).toBe(false);
    // Tiến gần thêm 1px → va chạm.
    expect(m.hitsWall({ x: 96, y: 110 }, 5)).toBe(true);
  });

  it("clearWalls xoá toàn bộ tường, giữ lại Start/Goal", () => {
    const m = makeMaze();
    m.setCell(0, 0, CellType.Start);
    m.setCell(9, 9, CellType.Goal);
    m.setCell(5, 5, CellType.Wall);
    m.clearWalls();
    expect(m.getCell(5, 5)).toBe(CellType.Empty);
    expect(m.getCell(0, 0)).toBe(CellType.Start);
    expect(m.getCell(9, 9)).toBe(CellType.Goal);
  });
});
