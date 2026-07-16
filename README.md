# 🧬 Genetic Maze Runners

> *Vibecoding web-game*: 50 "con vật" (chấm sáng) dùng **DNA vector** tìm đường trong mê cung bằng **Thuật toán Di truyền (Genetic Algorithm)**.

## Demo

```
npm run dev     → http://localhost:5173
npm run build   → dist/
```

## Cách hoạt động

Mỗi creature có **DNA = 100 vector di chuyển**. Ở mỗi bước thời gian, nó cộng vector tương ứng vào vị trí để bò. Thuật toán di truyền chọn lọc, lai tạo và đột biến DNA qua các thế hệ để tìm con đường nhanh nhất từ Start → Goal.

## Kiến trúc

```
src/
├── genetics/        Creature.ts (DNA + Fitness)
│                   GA.ts (Selection/Crossover/Mutation)
│                   vector.ts
├── maze/           Maze.ts (Grid 2D + collision)
├── sim/            Simulation.ts (Game loop + evolve)
├── render/         Renderer.ts (Canvas + trail fade)
├── hooks/          useSimulation.ts (rAF + mode)
├── components/     Stats / FitnessChart / Controls
└── App.tsx
```

## Tech Stack

- **React + TypeScript** + **TailwindCSS**
- **HTML5 Canvas** thuần (hiệu năng cao cho nhiều vật thể)
- **Vite** bundler
- **Vitest** — 30 test (unit + integration)

## Thuật toán

| Thành phần | Phương pháp |
|---|---|
| DNA | 100 vector `{x,y}` — gene `i` = bước đi tại thời điểm `i` |
| Fitness | `1/(closestDist+1)` + bonus tới đích + bonus tốc độ |
| Selection | Roulette Wheel (∝ fitness) |
| Crossover | Uniform từng gene (giữ thứ tự thời gian) |
| Mutation | Nhiễu nhẹ `gene += randVec × strength`, rate 2% |
| Elitism | Top-2 giữ nguyên mỗi thế hệ |
