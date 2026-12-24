import { useEffect, useRef, useState } from "react";

interface TopographicFieldProps {
  readonly theme: "light" | "dark";
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Harmonic {
  readonly freqX: number;
  readonly freqY: number;
  readonly phase: number;
  readonly amp: number;
}

function buildHarmonics(seed: number): readonly Harmonic[] {
  const rand = mulberry32(seed);
  const count = 4;
  const list: Harmonic[] = [];
  for (let i = 0; i < count; i += 1) {
    list.push({
      freqX: 0.0045 + rand() * 0.009,
      freqY: 0.005 + rand() * 0.009,
      phase: rand() * Math.PI * 2,
      amp: 12 + rand() * 20,
    });
  }
  return list;
}

function formatSeed(seed: number): string {
  return "0x" + (seed & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}

export function TopographicField({ theme }: TopographicFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const [seed, setSeed] = useState<number>(0x4f2a);
  const [coords, setCoords] = useState<string>("0.50, 0.50");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const harmonics = buildHarmonics(seed);
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const strokePrimary =
      theme === "dark" ? "rgba(242, 241, 236, 0.22)" : "rgba(17, 17, 16, 0.22)";
    const strokeAccent =
      theme === "dark" ? "rgba(217, 138, 99, 0.52)" : "rgba(158, 75, 43, 0.48)";
    const nodeColor =
      theme === "dark" ? "rgba(242, 241, 236, 0.55)" : "rgba(17, 17, 16, 0.52)";
    const gridColor =
      theme === "dark" ? "rgba(242, 241, 236, 0.05)" : "rgba(17, 17, 16, 0.055)";

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const drawFrame = (timeMs: number) => {
      const t = reducedMotion ? 0 : timeMs * 0.00042;
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural coordinate grid
      const gridStep = 44;
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = gridStep; x < width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = gridStep; y < height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const px = pointerRef.current.x * width;
      const py = pointerRef.current.y * height;
      const influence = pointerRef.current.active ? 1 : 0.35;

      const lineCount = 21;
      const paddingY = height * 0.12;
      const usableH = height - paddingY * 2;
      const stepX = Math.max(6, Math.floor(width / 72));

      for (let i = 0; i < lineCount; i += 1) {
        const ratio = i / (lineCount - 1);
        const baseY = paddingY + ratio * usableH;
        const isAccent = i === 6 || i === 14;

        ctx.beginPath();
        ctx.strokeStyle = isAccent ? strokeAccent : strokePrimary;
        ctx.lineWidth = isAccent ? 1.2 : 0.85;

        for (let x = -stepX; x <= width + stepX; x += stepX) {
          let dy = 0;
          for (const h of harmonics) {
            dy +=
              Math.sin(x * h.freqX + baseY * h.freqY + h.phase + t) *
              (h.amp * 0.42);
          }

          // Gentle gravitational ripple around pointer
          const dxp = x - px;
          const dyp = baseY - py;
          const distSq = dxp * dxp + dyp * dyp;
          const radiusSq = 15500;
          if (distSq < radiusSq * 3) {
            const falloff = Math.exp(-distSq / radiusSq);
            dy += Math.sin(Math.sqrt(distSq) * 0.045 - t * 3.2) * 14 * falloff * influence;
          }

          const y = baseY + dy;
          if (x === -stepX) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // Three quiet registration nodes on the accent contour
      ctx.fillStyle = nodeColor;
      const markers = [0.22, 0.54, 0.81];
      for (const m of markers) {
        const mx = m * width;
        const baseY = paddingY + (6 / (lineCount - 1)) * usableH;
        let dy = 0;
        for (const h of harmonics) {
          dy += Math.sin(mx * h.freqX + baseY * h.freqY + h.phase + t) * (h.amp * 0.42);
        }
        ctx.beginPath();
        ctx.arc(mx, baseY + dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [seed, theme]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerRef.current = { x: nx, y: ny, active: true };
    setCoords(`${nx.toFixed(2)}, ${ny.toFixed(2)}`);
  };

  const handlePointerLeave = () => {
    pointerRef.current = { ...pointerRef.current, active: false };
  };

  const regenerate = () => {
    setSeed((prev) => ((prev * 1664525 + 1013904223) & 0xffff) || 0x1a7f);
  };

  return (
    <figure className="artwork-frame" aria-label="Interactive generative topographic study">
      <div className="artwork-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="artwork-canvas"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        />
      </div>
      <figcaption className="artwork-bar">
        <div className="artwork-meta">
          <span>FIELD {formatSeed(seed)}</span>
          <span>XY {coords}</span>
        </div>
        <button type="button" className="artwork-btn" onClick={regenerate}>
          Regenerate
        </button>
      </figcaption>
    </figure>
  );
}
