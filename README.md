# Stitch

A browser-based tool that stitches multiple overlapping screenshots into a single seamless image — no server upload required.

Drop a series of partial screen captures, and Stitch will automatically detect overlapping regions, align them, and composite a full-page result you can download as PNG.

## Features

- **Automatic overlap detection** — feature-point matching finds the best alignment across every image pair.
- **Runs entirely in the browser** — all image processing happens client-side using Web Workers; nothing is uploaded.
- **Drag & drop or file picker** — add images however you prefer.
- **Adjustable settings** — tolerance, threshold, minimum overlap, and more for tricky captures.
- **Background options** — export with a transparent, white, or black background.
- **Live canvas preview** — see the stitched result before downloading.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- [pnpm](https://pnpm.io/)

### Install

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

Open the URL printed in the terminal (usually `http://localhost:5173`).

### Build

```bash
pnpm build
```

The production bundle is written to `dist/`.

### Test

```bash
pnpm test
```

### Lint

```bash
pnpm lint
```

## How It Works

1. **Feature extraction** — each image is scanned for distinctive anchor points using a lightweight gradient-based detector.
2. **Pair matching** — candidate image pairs are ranked by shared feature buckets, then each pair is evaluated by translating one image over the other and measuring pixel-level agreement.
3. **Graph layout** — a maximum spanning tree over the best-scoring edges determines the final placement of every image on the canvas.
4. **Compositing** — overlapping pixels are averaged (within tolerance) to produce a clean seam.

## Tech Stack

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Vitest](https://vitest.dev/) for testing

## License

[MIT](./LICENSE)
