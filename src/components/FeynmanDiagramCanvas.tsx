import { useEffect, useRef, useState } from "react";

export type DiagramId = "moller" | "annihilation" | "compton" | "beta";

interface FeynmanDiagramCanvasProps {
  /** Compact preview mode for cards (no controls, no popups). */
  readonly preview?: boolean;
}

type LineKind = "fermion" | "photon" | "boson";
type CardKind =
  | "electron"
  | "positron"
  | "muon"
  | "antimuon"
  | "photon"
  | "vphoton"
  | "w"
  | "neutrino"
  | "quark"

interface DiagramLine {
  readonly id: string;
  readonly kind: LineKind;
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
  /** Arrow direction along the drawn line: +1 toward b, -1 toward a. */
  readonly arrow: 1 | -1;
  readonly label: string;
  readonly labelAt: readonly [number, number];
  readonly card: CardKind;
  readonly name: string;
}

interface DiagramVertex {
  readonly id: string;
  readonly at: readonly [number, number];
  readonly card: "vertex" | "wvertex";
  readonly name: string;
}

interface Diagram {
  readonly id: DiagramId;
  readonly chip: string;
  readonly title: string;
  readonly reaction: string;
  readonly note: string;
  readonly lines: readonly DiagramLine[];
  readonly vertices: readonly DiagramVertex[];
  readonly amplitude: string;
}

const DIAGRAMS: readonly Diagram[] = [
  {
    id: "moller",
    chip: "e⁻e⁻",
    title: "Electron–electron scattering",
    reaction: "e⁻ + e⁻ → e⁻ + e⁻",
    note: "Møller scattering · one virtual photon exchanged",
    amplitude: "Two vertices · amplitude ∝ α ≈ 1/137",
    lines: [
      { id: "in1", kind: "fermion", a: [0.14, 0.08], b: [0.36, 0.36], arrow: 1, label: "e⁻", labelAt: [0.1, 0.07], card: "electron", name: "Incoming electron" },
      { id: "in2", kind: "fermion", a: [0.86, 0.08], b: [0.64, 0.36], arrow: 1, label: "e⁻", labelAt: [0.9, 0.07], card: "electron", name: "Incoming electron" },
      { id: "g", kind: "photon", a: [0.36, 0.36], b: [0.64, 0.36], arrow: 1, label: "γ", labelAt: [0.5, 0.41], card: "vphoton", name: "Virtual photon" },
      { id: "out1", kind: "fermion", a: [0.36, 0.36], b: [0.14, 0.9], arrow: 1, label: "e⁻", labelAt: [0.1, 0.93], card: "electron", name: "Outgoing electron" },
      { id: "out2", kind: "fermion", a: [0.64, 0.36], b: [0.86, 0.9], arrow: 1, label: "e⁻", labelAt: [0.9, 0.93], card: "electron", name: "Outgoing electron" },
    ],
    vertices: [
      { id: "v1", at: [0.36, 0.36], card: "vertex", name: "QED vertex" },
      { id: "v2", at: [0.64, 0.36], card: "vertex", name: "QED vertex" },
    ],
  },
  {
    id: "annihilation",
    chip: "e⁻e⁺",
    title: "Electron–positron annihilation",
    reaction: "e⁻ + e⁺ → μ⁻ + μ⁺",
    note: "Annihilation into a muon pair · needs √s > 211 MeV",
    amplitude: "Two vertices · amplitude ∝ α ≈ 1/137",
    lines: [
      { id: "em", kind: "fermion", a: [0.14, 0.08], b: [0.4, 0.3], arrow: 1, label: "e⁻", labelAt: [0.1, 0.12], card: "electron", name: "Incoming electron" },
      { id: "ep", kind: "fermion", a: [0.66, 0.08], b: [0.4, 0.3], arrow: -1, label: "e⁺", labelAt: [0.7, 0.06], card: "positron", name: "Incoming positron" },
      { id: "g", kind: "photon", a: [0.4, 0.3], b: [0.4, 0.66], arrow: 1, label: "γ", labelAt: [0.45, 0.48], card: "vphoton", name: "Virtual photon" },
      { id: "mm", kind: "fermion", a: [0.4, 0.66], b: [0.72, 0.9], arrow: 1, label: "μ⁻", labelAt: [0.77, 0.93], card: "muon", name: "Outgoing muon" },
      { id: "mp", kind: "fermion", a: [0.4, 0.66], b: [0.14, 0.9], arrow: -1, label: "μ⁺", labelAt: [0.1, 0.93], card: "antimuon", name: "Outgoing antimuon" },
    ],
    vertices: [
      { id: "v1", at: [0.4, 0.3], card: "vertex", name: "Annihilation vertex" },
      { id: "v2", at: [0.4, 0.66], card: "vertex", name: "Pair-creation vertex" },
    ],
  },
  {
    id: "compton",
    chip: "γe⁻",
    title: "Compton scattering",
    reaction: "γ + e⁻ → γ + e⁻",
    note: "A photon scatters off an electron · s-channel",
    amplitude: "Two vertices · amplitude ∝ α ≈ 1/137",
    lines: [
      { id: "gin", kind: "photon", a: [0.12, 0.1], b: [0.42, 0.32], arrow: 1, label: "γ", labelAt: [0.08, 0.08], card: "photon", name: "Incoming photon" },
      { id: "ein", kind: "fermion", a: [0.12, 0.56], b: [0.42, 0.32], arrow: 1, label: "e⁻", labelAt: [0.08, 0.59], card: "electron", name: "Incoming electron" },
      { id: "mid", kind: "fermion", a: [0.42, 0.32], b: [0.42, 0.66], arrow: 1, label: "e⁻", labelAt: [0.47, 0.49], card: "electron", name: "Intermediate electron" },
      { id: "gout", kind: "photon", a: [0.42, 0.66], b: [0.76, 0.88], arrow: 1, label: "γ", labelAt: [0.81, 0.91], card: "photon", name: "Outgoing photon" },
      { id: "eout", kind: "fermion", a: [0.42, 0.66], b: [0.76, 0.44], arrow: 1, label: "e⁻", labelAt: [0.81, 0.41], card: "electron", name: "Outgoing electron" },
    ],
    vertices: [
      { id: "v1", at: [0.42, 0.32], card: "vertex", name: "Absorption vertex" },
      { id: "v2", at: [0.42, 0.66], card: "vertex", name: "Emission vertex" },
    ],
  },
  {
    id: "beta",
    chip: "W⁻",
    title: "Beta decay of the neutron",
    reaction: "d → u + W⁻ → u + e⁻ + ν̄ₑ",
    note: "Weak interaction · virtual W⁻ boson",
    amplitude: "Weak vertices · coupling set by the Fermi constant G_F",
    lines: [
      { id: "d", kind: "fermion", a: [0.14, 0.08], b: [0.4, 0.34], arrow: 1, label: "d", labelAt: [0.1, 0.07], card: "quark", name: "Down quark (in neutron)" },
      { id: "u", kind: "fermion", a: [0.4, 0.34], b: [0.14, 0.9], arrow: 1, label: "u", labelAt: [0.1, 0.93], card: "quark", name: "Up quark (in proton)" },
      { id: "w", kind: "boson", a: [0.4, 0.34], b: [0.66, 0.6], arrow: 1, label: "W⁻", labelAt: [0.5, 0.52], card: "w", name: "Virtual W⁻ boson" },
      { id: "e", kind: "fermion", a: [0.66, 0.6], b: [0.93, 0.72], arrow: 1, label: "e⁻", labelAt: [0.96, 0.7], card: "electron", name: "Emitted electron" },
      { id: "nu", kind: "fermion", a: [0.66, 0.6], b: [0.84, 0.92], arrow: -1, label: "ν̄ₑ", labelAt: [0.87, 0.95], card: "neutrino", name: "Electron antineutrino" },
    ],
    vertices: [
      { id: "v1", at: [0.4, 0.34], card: "wvertex", name: "Quark weak vertex" },
      { id: "v2", at: [0.66, 0.6], card: "wvertex", name: "Lepton weak vertex" },
    ],
  },
];

const VERTEX_SRC = [
  "attribute vec2 a_pos;",
  "void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }",
].join("\n");

// Same contour language as the other experiments. Manual finite differences, no fwidth.
const FRAGMENT_SRC = [
  "precision highp float;",
  "uniform vec2 u_res;",
  "uniform float u_dpr;",
  "uniform float u_time;",
  "uniform vec2 u_pointer;",
  "uniform float u_hover;",
  "uniform float u_pulse;",
  "uniform vec3 u_bg;",
  "uniform vec3 u_ink;",
  "uniform vec3 u_primary;",
  "uniform vec3 u_secondary;",
  "uniform float u_dark;",
  "float field(vec2 q) {",
  "  float f = 0.6 * sin(q.x * 0.8 + u_time * 0.18) * cos(q.y * 0.7 - u_time * 0.14);",
  "  f += 0.4 * sin((q.x - q.y) * 0.5 + u_time * 0.1);",
  "  f += 0.3 * cos(length(q) * 1.2 - u_time * 0.35);",
  "  return f;",
  "}",
  "void main() {",
  "  vec2 p = gl_FragCoord.xy / u_dpr;",
  "  float h = u_res.y / u_dpr;",
  "  float w = u_res.x / u_dpr;",
  "  float unit = min(h, w) * 0.1;",
  "  vec2 c = vec2(w * 0.5, h * 0.5);",
  "  vec2 q = (p - c) / unit;",
  "  float e = 1.0 / u_dpr / unit;",
  "  float f = field(q);",
  "  float fx = field(q + vec2(e, 0.0));",
  "  float fy = field(q + vec2(0.0, e));",
  "  float grad = length(vec2(fx - f, fy - f));",
  "  float levels = 1.5;",
  "  float distToLine = abs(fract(f * levels - 0.5) - 0.5);",
  "  float dpx = distToLine / max(grad * levels, 1e-5);",
  "  float lineCov = 1.0 - smoothstep(0.45, 1.45, dpx);",
  "  vec2 pq = (u_pointer - c) / unit;",
  "  float pd = length(q - pq);",
  "  float pinfl = exp(-pd * pd / 2.5) * u_hover;",
  "  float gridStep = 48.0;",
  "  vec2 gp = mod(p + gridStep * 0.5, gridStep) - gridStep * 0.5;",
  "  float grid = (1.0 - smoothstep(0.0, 1.0, min(abs(gp.x), abs(gp.y)))) * 0.6;",
  "  vec3 col = u_bg;",
  "  col = mix(col, u_ink, grid * (u_dark > 0.5 ? 0.07 : 0.06));",
  "  col = mix(col, u_primary, (0.5 + 0.5 * f / 1.3) * (u_dark > 0.5 ? 0.09 : 0.07));",
  "  col = mix(col, u_secondary, lineCov * (u_dark > 0.5 ? 0.36 : 0.3));",
  "  col = mix(col, u_primary, lineCov * pinfl * 0.6);",
  "  gl_FragColor = vec4(col, 1.0);",
  "}",
].join("\n");

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

interface Palette {
  readonly bg: string;
  readonly ink: string;
  readonly primary: string;
  readonly secondary: string;
  readonly slate: string;
  readonly dark: boolean;
}

function readPalette(): Palette {
  const dark = document.documentElement.dataset.theme === "dark";
  const cs = getComputedStyle(document.documentElement);
  const raw = cs.getPropertyValue("--canvas-bg").trim();
  const bg = raw.startsWith("#") ? raw : dark ? "#20222b" : "#f4fbff";
  return dark
    ? { bg, ink: "#c4cbe6", primary: "#7d9aff", secondary: "#a9b8ff", slate: "#84889b", dark }
    : { bg, ink: "#393939", primary: "#7d9aff", secondary: "#464a9f", slate: "#84889b", dark };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = Number.parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

interface Pt { x: number; y: number }
type HitId = string;

interface Sim {
  diagram: number;
  progress: number;
  playing: boolean;
  time: number;
  previewClock: number;
  hover: HitId | null;
  locked: HitId | null;
  pointer: { x: number; y: number; inside: boolean };
  hits: { id: HitId; kind: "line" | "vertex"; pts: Pt[]; at: Pt }[];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = clamp01(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export function FeynmanDiagramCanvas({ preview = false }: FeynmanDiagramCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>({
    diagram: 0,
    progress: preview ? 0 : 1,
    playing: !preview,
    time: 0,
    previewClock: 0,
    hover: null,
    locked: null,
    pointer: { x: 0, y: 0, inside: false },
    hits: [],
  });

  const [diagramIdx, setDiagramIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState<HitId | null>(null);
  const [anchor, setAnchor] = useState<Pt>({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const selectDiagram = (i: number) => {
    const sim = simRef.current;
    sim.diagram = i;
    sim.progress = 0;
    sim.playing = true;
    sim.locked = null;
    setDiagramIdx(i);
    setPlaying(true);
    setProgress(0);
  };

  const togglePlay = () => {
    const sim = simRef.current;
    if (!sim.playing && sim.progress >= 1) sim.progress = 0;
    sim.playing = !sim.playing;
    setPlaying(sim.playing);
  };

  const scrub = (v: number) => {
    const sim = simRef.current;
    sim.progress = v;
    sim.playing = false;
    setPlaying(false);
    setProgress(v);
  };

  useEffect(() => {
    const stage = stageRef.current;
    const glCanvas = glCanvasRef.current;
    const overlay = overlayRef.current;
    if (!stage || !glCanvas || !overlay) return;
    const ctx = overlay.getContext("2d");
    if (!ctx) return;

    let gl = glCanvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    let program: WebGLProgram | null = null;
    if (gl) {
      const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SRC);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
      if (vs && fs) {
        const prog = gl.createProgram();
        if (prog) {
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) program = prog;
        }
      }
      if (!program) gl = null;
    }
    const uni = (name: string) => (gl && program ? gl.getUniformLocation(program, name) : null);
    if (gl && program) {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(program);
    }
    const U = {
      res: uni("u_res"), dpr: uni("u_dpr"), time: uni("u_time"), pointer: uni("u_pointer"),
      hover: uni("u_hover"), bg: uni("u_bg"), ink: uni("u_ink"), primary: uni("u_primary"),
      secondary: uni("u_secondary"), dark: uni("u_dark"),
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let palette = readPalette();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    const sim = simRef.current;
    if (reducedMotion && !preview) {
      sim.progress = 1;
      sim.playing = false;
      setProgress(1);
      setPlaying(false);
    }

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      for (const c of [glCanvas, overlay]) {
        c.width = Math.max(1, Math.floor(width * dpr));
        c.height = Math.max(1, Math.floor(height * dpr));
      }
      if (gl) gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setStageSize({ w: width, h: height });
    };

    const drawGL = () => {
      if (gl && program) {
        const bg = hexToRgb(palette.bg);
        const ink = hexToRgb(palette.ink);
        const pr = hexToRgb(palette.primary);
        const se = hexToRgb(palette.secondary);
        gl.uniform2f(U.res, glCanvas.width, glCanvas.height);
        gl.uniform1f(U.dpr, dpr);
        gl.uniform1f(U.time, sim.time);
        gl.uniform2f(U.pointer, sim.pointer.x, height - sim.pointer.y);
        gl.uniform1f(U.hover, sim.pointer.inside && !preview ? 1 : 0);
        gl.uniform3f(U.bg, bg[0], bg[1], bg[2]);
        gl.uniform3f(U.ink, ink[0], ink[1], ink[2]);
        gl.uniform3f(U.primary, pr[0], pr[1], pr[2]);
        gl.uniform3f(U.secondary, se[0], se[1], se[2]);
        gl.uniform1f(U.dark, palette.dark ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, width, height);
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = palette.secondary;
        for (let i = 1; i <= 10; i += 1) {
          ctx.beginPath();
          ctx.ellipse(width / 2, height / 2, i * width * 0.06, i * height * 0.07, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const mono = (size: number, weight = "") =>
      (weight ? weight + " " : "") + size + 'px "JetBrains Mono", ui-monospace, monospace';

    // Plot area mapping: diagram coords (x right, t up) -> pixels.
    const plot = () => {
      const left = preview ? width * 0.08 : Math.max(56, width * 0.1);
      const right = width * (preview ? 0.92 : 0.9);
      const top = height * (preview ? 0.1 : 0.16);
      const bottom = height * (preview ? 0.9 : 0.86);
      return { left, right, top, bottom };
    };
    const map = (p: readonly [number, number]): Pt => {
      const pl = plot();
      return { x: pl.left + p[0] * (pl.right - pl.left), y: pl.bottom - p[1] * (pl.bottom - pl.top) };
    };

    const sampleLine = (line: DiagramLine, steps = 80): { pts: Pt[]; ts: number[] } => {
      const a = map(line.a);
      const b = map(line.b);
      const pts: Pt[] = [];
      const ts: number[] = [];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let i = 0; i <= steps; i += 1) {
        const s = i / steps;
        let x = a.x + (b.x - a.x) * s;
        let y = a.y + (b.y - a.y) * s;
        if (line.kind !== "fermion") {
          const nx = -(b.y - a.y) / (len || 1);
          const ny = (b.x - a.x) / (len || 1);
          const waves = Math.max(3, Math.round(len / 16));
          const env = Math.sin(Math.PI * s) > 0 ? 1 : 0;
          const amp = (line.kind === "boson" ? 5 : 4.5) * Math.min(1, env + 0.15);
          const ph = line.kind === "boson" ? Math.sin(s * Math.PI * waves * 2) * 0.6 + Math.sin(s * Math.PI * waves) * 0.4 : Math.sin(s * Math.PI * waves * 2);
          x += nx * amp * ph;
          y += ny * amp * ph;
        }
        pts.push({ x, y });
        ts.push(line.a[1] + (line.b[1] - line.a[1]) * s);
      }
      return { pts, ts };
    };

    const drawArrow = (p: Pt, angle: number, size: number, color: string) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(-size * 0.7, size * 0.55);
      ctx.lineTo(-size * 0.7, -size * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let lastProgress = -1;
    let lastDiagram = -1;

    const drawOverlay = () => {
      if (gl) ctx.clearRect(0, 0, width, height);
      const d = DIAGRAMS[sim.diagram] ?? DIAGRAMS[0];
      if (!d) return;
      const pl = plot();
      const focus = preview ? null : sim.locked ?? sim.hover;
      sim.hits = [];
      const tNow = sim.progress;
      const inkLine = palette.dark ? "#e6ebff" : palette.ink;
      const labelSize = preview ? 10 : 12;

      // time axis
      const ax = pl.left - (preview ? 10 : 26);
      ctx.strokeStyle = palette.slate;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(ax, pl.bottom);
      ctx.lineTo(ax, pl.top);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, pl.top);
      ctx.lineTo(ax - 4, pl.top + 7);
      ctx.lineTo(ax + 4, pl.top + 7);
      ctx.closePath();
      ctx.fillStyle = palette.slate;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (!preview) {
        ctx.save();
        ctx.translate(ax - 12, (pl.top + pl.bottom) / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.font = mono(10);
        ctx.fillStyle = palette.slate;
        ctx.textAlign = "center";
        ctx.fillText("time", 0, 0);
        ctx.restore();
      }

      // moving time slice
      if (tNow < 1) {
        const y = pl.bottom - tNow * (pl.bottom - pl.top);
        ctx.save();
        ctx.setLineDash([2, 5]);
        ctx.strokeStyle = palette.primary;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(ax, y);
        ctx.lineTo(pl.right + 8, y);
        ctx.stroke();
        ctx.restore();
      }

      for (const line of d.lines) {
        const { pts, ts } = sampleLine(line);
        const t0 = Math.min(line.a[1], line.b[1]);
        const t1 = Math.max(line.a[1], line.b[1]);
        const isFocus = focus === "l:" + line.id;
        const color = isFocus ? palette.primary : line.kind === "fermion" ? inkLine : palette.secondary;
        // faint full guide
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.restore();

        // revealed portion, by time
        const drawn: Pt[] = [];
        for (let i = 0; i < pts.length; i += 1) {
          const t = ts[i] ?? 0;
          const p = pts[i];
          if (p && t <= tNow + 1e-6) drawn.push(p);
        }
        if (drawn.length > 1) {
          ctx.strokeStyle = color;
          ctx.lineWidth = isFocus ? 2.6 : line.kind === "fermion" ? 1.8 : 1.6;
          ctx.lineJoin = "round";
          ctx.beginPath();
          drawn.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
          ctx.lineWidth = 1;
        }

        // arrow once the line is fully drawn
        if (tNow >= t1 - 1e-6 && line.kind !== "photon") {
          const mid = Math.floor(pts.length / 2);
          const p = pts[mid];
          const q = pts[mid + 1] ?? pts[mid - 1];
          if (p && q) {
            const dir = line.arrow === 1 ? 1 : -1;
            const ang = Math.atan2((q.y - p.y) * dir, (q.x - p.x) * dir) + (line.arrow === 1 ? 0 : Math.PI);
            const fixed = Math.atan2((pts[mid + 1]?.y ?? p.y) - (pts[mid - 1]?.y ?? p.y), (pts[mid + 1]?.x ?? p.x) - (pts[mid - 1]?.x ?? p.x));
            drawArrow(p, line.arrow === 1 ? fixed : fixed + Math.PI, preview ? 6 : 8, color);
            void ang;
          }
        }
        if (tNow >= t0) {
          const lp = map(line.labelAt);
          ctx.font = mono(labelSize);
          ctx.fillStyle = isFocus ? palette.primary : palette.dark ? "#c4cbe6" : palette.secondary;
          ctx.textAlign = "center";
          ctx.fillText(line.label, lp.x, lp.y + 4);
          ctx.textAlign = "left";
        }
        sim.hits.push({ id: "l:" + line.id, kind: "line", pts, at: pts[Math.floor(pts.length / 2)] ?? { x: 0, y: 0 } });
        void t1;
      }

      for (const v of d.vertices) {
        if (tNow + 1e-6 < v.at[1]) continue;
        const p = map(v.at);
        const isFocus = focus === "v:" + v.id;
        const age = 1;
        ctx.fillStyle = palette.primary;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isFocus ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = palette.primary;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (isFocus ? 13 : 10) * age, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (!preview) {
          ctx.font = mono(9);
          ctx.fillStyle = palette.slate;
          ctx.fillText(v.card === "wvertex" ? "weak" : "α", p.x + 12, p.y - 8);
        }
        sim.hits.push({ id: "v:" + v.id, kind: "vertex", pts: [p], at: p });
      }

      if (!preview) {
        ctx.font = mono(11);
        ctx.fillStyle = palette.slate;
        ctx.fillText(d.reaction, pl.left, height - 14 > pl.bottom + 30 ? pl.bottom + 30 : height - 12);
      }
    };

    const hitTest = (x: number, y: number): HitId | null => {
      const p = { x, y };
      for (const h of sim.hits) {
        if (h.kind === "vertex" && Math.hypot(x - h.at.x, y - h.at.y) < 14) return h.id;
      }
      let best: HitId | null = null;
      let bestD = 12;
      for (const h of sim.hits) {
        if (h.kind !== "line") continue;
        for (let i = 1; i < h.pts.length; i += 1) {
          const a = h.pts[i - 1];
          const b = h.pts[i];
          if (!a || !b) continue;
          const dd = distToSegment(p, a, b);
          if (dd < bestD) {
            bestD = dd;
            best = h.id;
          }
        }
      }
      return best;
    };

    let lastActive: HitId | null = null;
    let lastAnchor = { x: -1, y: -1 };
    let downAt: Pt | null = null;
    let moved = 0;

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      sim.time += dt * (reducedMotion ? 0.3 : 1);

      if (preview) {
        sim.previewClock += dt;
        const cycle = 9;
        const local = sim.previewClock % cycle;
        sim.diagram = Math.floor(sim.previewClock / cycle) % DIAGRAMS.length;
        sim.progress = reducedMotion ? 1 : clamp01(local / 5.5);
      } else if (sim.playing) {
        sim.progress = Math.min(1, sim.progress + dt / 5);
        if (sim.progress >= 1) {
          sim.playing = false;
          setPlaying(false);
        }
      }

      drawGL();
      drawOverlay();

      if (!preview) {
        if (Math.abs(sim.progress - lastProgress) > 0.004 || sim.diagram !== lastDiagram) {
          lastProgress = sim.progress;
          lastDiagram = sim.diagram;
          setProgress(sim.progress);
        }
        if (sim.pointer.inside) sim.hover = hitTest(sim.pointer.x, sim.pointer.y);
        const shown = sim.locked ?? sim.hover;
        const hit = shown ? sim.hits.find((h) => h.id === shown) : undefined;
        const a = hit ? hit.at : { x: 0, y: 0 };
        const valid = shown && hit ? shown : null;
        if (valid !== lastActive) {
          lastActive = valid;
          setActive(valid);
        }
        if (valid && (Math.abs(a.x - lastAnchor.x) > 0.5 || Math.abs(a.y - lastAnchor.y) > 0.5)) {
          lastAnchor = { x: a.x, y: a.y };
          setAnchor({ x: a.x, y: a.y });
        }
        stage.style.cursor = sim.hover ? "pointer" : "default";
      }
      if (visible) raf = window.requestAnimationFrame(frame);
    };

    resize();
    raf = window.requestAnimationFrame(frame);
    const ro = new ResizeObserver(() => resize());
    ro.observe(stage);
    const io = new IntersectionObserver((entries) => {
      const entry = entries[0];
      visible = entry ? entry.isIntersecting : true;
      if (visible && !raf) {
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
      } else if (!visible && raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(stage);
    const mo = new MutationObserver(() => {
      palette = readPalette();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const localPoint = (e: PointerEvent): Pt => {
      const rect = stage.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onDown = (e: PointerEvent) => {
      if (preview) return;
      downAt = localPoint(e);
      moved = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (preview) return;
      const p = localPoint(e);
      sim.pointer = { x: p.x, y: p.y, inside: true };
      if (downAt) moved += 1;
    };
    const onUp = (e: PointerEvent) => {
      if (preview || !downAt) return;
      const p = localPoint(e);
      downAt = null;
      if (moved > 8) return;
      const hit = hitTest(p.x, p.y);
      sim.locked = hit && sim.locked === hit ? null : hit;
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      sim.pointer = { ...sim.pointer, inside: false };
      sim.hover = null;
    };
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      if (gl && program) gl.deleteProgram(program);
    };
  }, [preview]);

  const diagram = DIAGRAMS[diagramIdx] ?? DIAGRAMS[0];

  const card = (() => {
    if (!active || preview || !diagram) return null;
    if (active.startsWith("v:")) {
      const v = diagram.vertices.find((x) => "v:" + x.id === active);
      if (!v) return null;
      if (v.card === "wvertex") {
        return {
          kicker: v.name,
          rows: [
            ["Coupling", "Weak interaction"],
            ["Strength", "Set by G_F = 1.166 × 10⁻⁵ GeV⁻²"],
            ["Boson", "Virtual W⁻ (80.4 GeV/c²)"],
            ["Conserved", "Charge at every vertex"],
          ],
        };
      }
      return {
        kicker: v.name,
        rows: [
          ["Coupling", "One electron–photon vertex"],
          ["Amplitude", "∝ e = √(4πα) ≈ 0.303"],
          ["Fine structure", "α ≈ 1/137.036"],
          ["Rule", "Charge and fermion number conserved"],
        ],
      };
    }
    const line = diagram.lines.find((x) => "l:" + x.id === active);
    if (!line) return null;
    const kicker = line.name + " · " + line.label;
    switch (line.card) {
      case "electron":
        return { kicker, rows: [["Arrow", "Forward in time (particle)"], ["Charge", "−1e"], ["Mass", "0.511 MeV/c²"], ["Spin", "½"]] };
      case "positron":
        return { kicker, rows: [["Arrow", "Opposite the arrow of time: antiparticle"], ["Charge", "+1e"], ["Mass", "0.511 MeV/c²"], ["Drawn", "Arrow points backward in time"]] };
      case "muon":
        return { kicker, rows: [["Arrow", "Forward in time (particle)"], ["Charge", "−1e"], ["Mass", "105.66 MeV/c²"], ["Lifetime", "≈2.2 µs"]] };
      case "antimuon":
        return { kicker, rows: [["Arrow", "Opposite the arrow of time: antiparticle"], ["Charge", "+1e"], ["Mass", "105.66 MeV/c²"], ["Pair", "Created with μ⁻"]] };
      case "photon":
        return { kicker, rows: [["Line", "Wavy"], ["Charge", "0"], ["Mass", "0"], ["Spin", "1"]] };
      case "vphoton":
        return { kicker, rows: [["Line", "Wavy · internal"], ["Role", "Carries momentum between vertices"], ["Note", "Virtual: not observed directly"], ["Mass", "Off shell"]] };
      case "w":
        return { kicker, rows: [["Line", "Wavy (sometimes dashed)"], ["Charge", "−1e"], ["Mass", "80.4 GeV/c²"], ["Note", "Virtual in beta decay"]] };
      case "neutrino":
        return { kicker, rows: [["Arrow", "Opposite the arrow of time: antiparticle"], ["Charge", "0"], ["Mass", "< 1 eV/c²"], ["History", "Postulated by Pauli in 1930"]] };
      case "quark":
        return line.label === "d"
          ? { kicker, rows: [["Arrow", "Forward in time"], ["Charge", "−⅓e"], ["Change", "d → u at the weak vertex"], ["Bound in", "Neutron (udd)"]] }
          : { kicker, rows: [["Arrow", "Forward in time"], ["Charge", "+⅔e"], ["Result", "Neutron becomes a proton"], ["Bound in", "Proton (uud)"]] };
      default: {
        const _exhaustive: never = line.card;
        return _exhaustive;
      }
    }
  })();

  const popupStyle = (() => {
    const cardW = 280;
    const cardH = 200;
    let left = anchor.x + 20;
    let top = anchor.y - 20;
    if (stageSize.w && left + cardW > stageSize.w - 8) left = anchor.x - cardW - 20;
    if (left < 8) left = 8;
    if (stageSize.h && top + cardH > stageSize.h - 8) top = stageSize.h - cardH - 8;
    if (top < 8) top = 8;
    return { left, top };
  })();

  return (
    <div className={preview ? "atom-stage atom-stage-preview" : "atom-stage"}>
      <div ref={stageRef} className="atom-viewport fd-viewport" role="img" aria-label="Interactive Feynman diagram">
        <canvas ref={glCanvasRef} className="atom-canvas" />
        <canvas ref={overlayRef} className="atom-canvas atom-overlay" />
        {!preview && diagram ? (
          <>
            <div className="atom-hud beta-hud font-mono" aria-hidden="true">
              <span>{diagram.title}</span>
              <span>{diagram.amplitude}</span>
            </div>
            {card ? (
              <div className="atom-popup" style={popupStyle} role="status">
                <div className="atom-popup-kicker font-mono">{card.kicker}</div>
                <dl>
                  {card.rows.map(([k, v]) => (
                    <div key={k} className="atom-popup-row">
                      <dt className="font-mono">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {!preview && diagram ? (
        <>
          <div className="beta-readout font-mono" aria-live="polite">
            <span className="beta-readout-eq">{diagram.reaction}</span>
            <span>{diagram.note}</span>
            <span className="beta-readout-q">t = {Math.round(progress * 100)}%</span>
          </div>
          <div className="atom-controls">
            <div className="atom-states" role="group" aria-label="Choose a diagram">
              {DIAGRAMS.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  className={i === diagramIdx ? "atom-chip is-active" : "atom-chip"}
                  aria-pressed={i === diagramIdx}
                  aria-label={d.title}
                  onClick={() => selectDiagram(i)}
                >
                  {d.chip}
                </button>
              ))}
            </div>
            <button type="button" className="atom-chip atom-excite" onClick={togglePlay} aria-pressed={playing}>
              {playing ? "Pause" : "Play"}
            </button>
            <label className="fd-scrub font-mono">
              <span>Time</span>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(progress * 1000)}
                onChange={(e) => scrub(Number(e.target.value) / 1000)}
                aria-label="Scrub along the time axis"
              />
            </label>
            <span className="atom-hint font-mono">Hover or tap lines and vertices to inspect</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
