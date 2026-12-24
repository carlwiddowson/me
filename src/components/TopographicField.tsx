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
  const list: Harmonic[] = [];
  for (let i = 0; i < 4; i += 1) {
    list.push({
      freqX: 0.0032 + rand() * 0.006,
      freqY: 0.004 + rand() * 0.008,
      phase: rand() * Math.PI * 2,
      amp: 14 + rand() * 26,
    });
  }
  return list;
}

function formatSeed(seed: number): string {
  return "0x" + (seed & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}

interface HeroPalette {
  readonly bg: string;
  readonly stroke: string;
  readonly accent: string;
  readonly node: string;
  readonly grid: string;
}

const PALETTES: Record<"light" | "dark", HeroPalette> = {
  // Sampled scheme: primary #7D9AFF, secondary #464A9F, slate #84889B, ice #EBF8FF
  light: {
    bg: "#f4fbff",
    stroke: "rgba(70, 74, 159, 0.26)",
    accent: "rgba(125, 154, 255, 0.95)",
    node: "rgba(70, 74, 159, 0.85)",
    grid: "rgba(132, 136, 155, 0.10)",
  },
  dark: {
    bg: "#20222b",
    stroke: "rgba(196, 203, 230, 0.24)",
    accent: "rgba(125, 154, 255, 0.9)",
    node: "rgba(125, 154, 255, 0.95)",
    grid: "rgba(196, 203, 230, 0.06)",
  },
};

/**
 * Full-bleed generative topographic hero backdrop. Pointer movement is tracked
 * on the surrounding hero section so the field responds across the whole hero,
 * including over the copy.
 */
export function TopographicField({ theme }: TopographicFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.7,
    y: 0.5,
    active: false,
  });
  const [seed, setSeed] = useState<number>(0x4f2a);
  const [coords, setCoords] = useState<string>("0.70, 0.50");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const harmonics = buildHarmonics(seed);
    const palette = PALETTES[theme];
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let visible = true;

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
    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion) drawFrame(0);
    });
    observer.observe(canvas);

    const drawFrame = (timeMs: number) => {
      rafId = 0;
      const t = reducedMotion ? 0 : timeMs * 0.00042;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);

      const gridStep = 56;
      ctx.strokeStyle = palette.grid;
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
      const influence = pointerRef.current.active ? 1 : 0.3;

      const lineCount = Math.max(22, Math.min(40, Math.round(height / 20)));
      const paddingY = height * 0.06;
      const usableH = height - paddingY * 2;
      const stepX = Math.max(5, Math.floor(width / 140));
      const ampScale = Math.min(1.6, Math.max(0.8, height / 520));

      for (let i = 0; i < lineCount; i += 1) {
        const ratio = i / (lineCount - 1);
        const baseY = paddingY + ratio * usableH;
        const isAccent = i % 8 === 5;

        ctx.beginPath();
        ctx.strokeStyle = isAccent ? palette.accent : palette.stroke;
        ctx.lineWidth = isAccent ? 1.3 : 0.9;

        for (let x = -stepX; x <= width + stepX; x += stepX) {
          let dy = 0;
          for (const h of harmonics) {
            dy +=
              Math.sin(x * h.freqX + baseY * h.freqY + h.phase + t) *
              h.amp *
              0.42 *
              ampScale;
          }

          const dxp = x - px;
          const dyp = baseY - py;
          const distSq = dxp * dxp + dyp * dyp;
          const radiusSq = 26000;
          if (distSq < radiusSq * 3) {
            const falloff = Math.exp(-distSq / radiusSq);
            dy += Math.sin(Math.sqrt(distSq) * 0.04 - t * 3.2) * 18 * falloff * influence;
          }

          const y = baseY + dy;
          if (x === -stepX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Quiet registration nodes along one accent contour
      ctx.fillStyle = palette.node;
      const accentIndex = 5;
      const markers = [0.58, 0.74, 0.9];
      for (const m of markers) {
        const mx = m * width;
        const baseY = paddingY + (accentIndex / (lineCount - 1)) * usableH;
        let dy = 0;
        for (const h of harmonics) {
          dy += Math.sin(mx * h.freqX + baseY * h.freqY + h.phase + t) * h.amp * 0.42 * ampScale;
        }
        ctx.beginPath();
        ctx.arc(mx, baseY + dy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion && visible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const start = () => {
      if (reducedMotion) drawFrame(0);
      else if (!rafId && visible) rafId = window.requestAnimationFrame(drawFrame);
    };
    start();

    const io = new IntersectionObserver((entries) => {
      const entry = entries[0];
      visible = entry ? entry.isIntersecting : true;
      if (visible) start();
      else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(canvas);

    // Track the pointer across the whole hero section.
    const host: HTMLElement = canvas.closest<HTMLElement>(".hero-stage") ?? canvas;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
      pointerRef.current = { x: nx, y: ny, active: true };
      setCoords(`${nx.toFixed(2)}, ${ny.toFixed(2)}`);
    };
    const onLeave = () => {
      pointerRef.current = { ...pointerRef.current, active: false };
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);

    return () => {
      observer.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [seed, theme]);

  const regenerate = () => {
    setSeed((prev) => ((prev * 1664525 + 1013904223) & 0xffff) || 0x1a7f);
  };

  return (
    <>
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      <div className="hero-controls font-mono">
        <span>FIELD {formatSeed(seed)}</span>
        <span className="hero-controls-xy">XY {coords}</span>
        <button type="button" className="artwork-btn" onClick={regenerate}>
          Regenerate
        </button>
      </div>
    </>
  );
}
