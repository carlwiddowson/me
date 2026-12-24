import { useEffect, useRef, useState } from "react";

export type DecayMode = "minus" | "plus";
type Target = "nucleon" | "up" | "down" | "w" | "beta" | "neutrino";
type Phase = "idle" | "decay" | "done";

interface BetaDecayCanvasProps {
  /** Compact preview mode for the Playground index card (no controls, no popups). */
  readonly preview?: boolean;
}

const VERTEX_SRC = [
  "attribute vec2 a_pos;",
  "void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }",
].join("\n");

// WebGL 1 weak-field background. No derivative extensions: isolines use manual finite differences.
const FRAGMENT_SRC = [
  "precision highp float;",
  "uniform vec2 u_res;",
  "uniform float u_dpr;",
  "uniform float u_time;",
  "uniform float u_yaw;",
  "uniform float u_pitch;",
  "uniform vec2 u_origin;",
  "uniform float u_rippleT;",
  "uniform vec2 u_pointer;",
  "uniform float u_hover;",
  "uniform vec3 u_bg;",
  "uniform vec3 u_ink;",
  "uniform vec3 u_primary;",
  "uniform vec3 u_secondary;",
  "uniform float u_dark;",
  "",
  "float field(vec2 q) {",
  "  float r = length(q);",
  "  float f = 0.55 * sin(q.x * 0.9 + u_time * 0.25) * cos(q.y * 0.8 - u_time * 0.2);",
  "  f += 0.35 * sin((q.x + q.y) * 0.55 - u_time * 0.15);",
  "  f += 0.9 * exp(-r * r / 5.0) * cos(r * 1.6 - u_time * 0.6);",
  "  f += 0.25 * sin(q.y * 1.3 + u_yaw * 1.5) * cos(q.x * 1.1 + u_pitch * 2.0);",
  "  return f;",
  "}",
  "",
  "void main() {",
  "  vec2 p = gl_FragCoord.xy / u_dpr;",
  "  float h = u_res.y / u_dpr;",
  "  float w = u_res.x / u_dpr;",
  "  float unit = min(h, w) * 0.1;",
  "  vec2 q = (p - u_origin) / unit;",
  "  float e = 1.0 / u_dpr / unit;",
  "  float f = field(q);",
  "  float fx = field(q + vec2(e, 0.0));",
  "  float fy = field(q + vec2(0.0, e));",
  "  float grad = length(vec2(fx - f, fy - f));",
  "  float levels = 1.6;",
  "  float g = f * levels;",
  "  float distToLine = abs(fract(g - 0.5) - 0.5);",
  "  float dpx = distToLine / max(grad * levels, 1e-5);",
  "  float lineCov = 1.0 - smoothstep(0.45, 1.45, dpx);",
  "",
  "  vec2 pq = (u_pointer - u_origin) / unit;",
  "  float pd = length(q - pq);",
  "  float pinfl = exp(-pd * pd / 2.5) * u_hover;",
  "",
  "  float gridStep = 48.0;",
  "  vec2 gp = mod(p + gridStep * 0.5, gridStep) - gridStep * 0.5;",
  "  float grid = (1.0 - smoothstep(0.0, 1.0, min(abs(gp.x), abs(gp.y)))) * 0.6;",
  "",
  "  float ripple = 0.0;",
  "  if (u_rippleT >= 0.0) {",
  "    float radius = u_rippleT * 4.2;",
  "    float fade = exp(-u_rippleT * 0.55);",
  "    float band = 1.0 - smoothstep(0.0, 0.22, abs(length(q) - radius));",
  "    float inner = 1.0 - smoothstep(0.0, 0.12, abs(length(q) - radius * 0.8));",
  "    ripple = (band + inner * 0.4) * fade;",
  "  }",
  "",
  "  float fill = 0.5 + 0.5 * f / 1.8;",
  "  vec3 col = u_bg;",
  "  col = mix(col, u_ink, grid * (u_dark > 0.5 ? 0.07 : 0.06));",
  "  col = mix(col, u_primary, fill * (u_dark > 0.5 ? 0.10 : 0.08));",
  "  col = mix(col, u_secondary, lineCov * (u_dark > 0.5 ? 0.42 : 0.36));",
  "  col = mix(col, u_primary, lineCov * pinfl * 0.6);",
  "  col = mix(col, u_primary, ripple * 0.85);",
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
  readonly lavender: string;
  readonly dark: boolean;
}

function readPalette(): Palette {
  const dark = document.documentElement.dataset.theme === "dark";
  const cs = getComputedStyle(document.documentElement);
  const raw = cs.getPropertyValue("--canvas-bg").trim();
  const bg = raw.startsWith("#") ? raw : dark ? "#20222b" : "#f4fbff";
  return dark
    ? { bg, ink: "#c4cbe6", primary: "#7d9aff", secondary: "#a9b8ff", slate: "#84889b", lavender: "#c4cbe6", dark }
    : { bg, ink: "#393939", primary: "#7d9aff", secondary: "#464a9f", slate: "#84889b", lavender: "#c4cbe6", dark };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = Number.parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

interface Vec3 { x: number; y: number; z: number }
interface Pt { x: number; y: number }

function rotateView(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { x: x1, y: y2, z: z2 };
}

// Animation timeline, in simulation seconds since the decay was triggered.
const T_FLIP = 0.7;
const T_BRANCH = 2.3;
const T_END = 6.2;
const PREVIEW_CYCLE = 11;

const W_VERTEX: Vec3 = { x: 2.0, y: 0.15, z: 0.1 };
const BETA_DIR: Vec3 = { x: 0.8, y: 0.6, z: 0.12 };
const NU_DIR: Vec3 = { x: 0.86, y: -0.5, z: -0.18 };

interface Sim {
  mode: DecayMode;
  phase: Phase;
  t: number;
  time: number;
  previewClock: number;
  previewFired: boolean;
  slow: boolean;
  paused: boolean;
  yaw: number;
  pitch: number;
  targetYaw: number;
  targetPitch: number;
  velYaw: number;
  velPitch: number;
  dragging: boolean;
  lastX: number;
  lastY: number;
  moved: number;
  hoverTarget: Target | null;
  lockedTarget: Target | null;
  pointer: { x: number; y: number; inside: boolean };
  hits: { target: Target; x: number; y: number; r: number }[];
  anchors: Partial<Record<Target, Pt>>;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 2.2);

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

export function BetaDecayCanvas({ preview = false }: BetaDecayCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>({
    mode: "minus",
    phase: "idle",
    t: 0,
    time: 0,
    previewClock: 0,
    previewFired: false,
    slow: false,
    paused: false,
    yaw: 0.25,
    pitch: -0.2,
    targetYaw: 0.25,
    targetPitch: -0.2,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    hoverTarget: null,
    lockedTarget: null,
    pointer: { x: 0, y: 0, inside: false },
    hits: [],
    anchors: {},
  });

  const [mode, setMode] = useState<DecayMode>("minus");
  const [phase, setPhase] = useState<Phase>("idle");
  const [slow, setSlow] = useState(false);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<Target | null>(null);
  const [anchor, setAnchor] = useState<Pt>({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const startDecay = () => {
    const sim = simRef.current;
    sim.phase = "decay";
    sim.t = 0;
    sim.lockedTarget = null;
    setPhase("decay");
  };

  const reset = () => {
    const sim = simRef.current;
    sim.phase = "idle";
    sim.t = 0;
    sim.lockedTarget = null;
    setPhase("idle");
  };

  const trigger = () => {
    if (simRef.current.paused) {
      simRef.current.paused = false;
      setPaused(false);
    }
    startDecay();
  };

  const changeMode = (next: DecayMode) => {
    simRef.current.mode = next;
    setMode(next);
    reset();
  };

  const toggleSlow = () => {
    simRef.current.slow = !simRef.current.slow;
    setSlow(simRef.current.slow);
  };

  const togglePause = () => {
    simRef.current.paused = !simRef.current.paused;
    setPaused(simRef.current.paused);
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
      res: uni("u_res"), dpr: uni("u_dpr"), time: uni("u_time"), yaw: uni("u_yaw"), pitch: uni("u_pitch"),
      origin: uni("u_origin"), rippleT: uni("u_rippleT"), pointer: uni("u_pointer"), hover: uni("u_hover"),
      bg: uni("u_bg"), ink: uni("u_ink"), primary: uni("u_primary"), secondary: uni("u_secondary"), dark: uni("u_dark"),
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

    const unitPx = () => {
      const base = Math.min(height, width * 0.62);
      return base * (preview ? 0.15 : 0.118);
    };
    const narrow = () => width < 560;
    const origin = (): Pt => ({ x: width * (narrow() ? 0.42 : 0.36), y: height * (narrow() ? 0.56 : 0.54) });

    const project = (p: Vec3): Pt => {
      const r = rotateView(p, sim.yaw, sim.pitch);
      const c = origin();
      const u = unitPx();
      return { x: c.x + r.x * u, y: c.y - r.y * u };
    };

    const drawGL = () => {
      const rippleT = sim.phase === "idle" ? -1 : sim.t - T_FLIP;
      const o = origin();
      if (gl && program) {
        const bg = hexToRgb(palette.bg);
        const ink = hexToRgb(palette.ink);
        const pr = hexToRgb(palette.primary);
        const se = hexToRgb(palette.secondary);
        gl.uniform2f(U.res, glCanvas.width, glCanvas.height);
        gl.uniform1f(U.dpr, dpr);
        gl.uniform1f(U.time, sim.time);
        gl.uniform1f(U.yaw, sim.yaw);
        gl.uniform1f(U.pitch, sim.pitch);
        gl.uniform2f(U.origin, o.x, height - o.y);
        gl.uniform1f(U.rippleT, rippleT >= 0 && rippleT < 7 ? rippleT : -1);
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
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = palette.secondary;
        const u = unitPx();
        for (let i = 1; i <= 12; i += 1) {
          ctx.beginPath();
          ctx.ellipse(o.x, o.y, i * u * 0.7, i * u * 0.7 * Math.max(0.4, Math.cos(sim.pitch)), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (rippleT >= 0 && rippleT < 7) {
          ctx.globalAlpha = Math.max(0, 0.8 - rippleT * 0.12);
          ctx.strokeStyle = palette.primary;
          ctx.beginPath();
          ctx.arc(o.x, o.y, rippleT * 4.2 * u, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const mono = (size: number, weight = "") =>
      (weight ? weight + " " : "") + size + 'px "JetBrains Mono", ui-monospace, monospace';

    const drawLabel = (text: string, x: number, y: number, color: string, size = 11, align: CanvasTextAlign = "left") => {
      ctx.font = mono(size);
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.textAlign = "left";
    };

    // Curve helpers -------------------------------------------------------
    const betaCurve = (s: number): Vec3 => {
      const len = 3.6 * s;
      const bend = 0.55 * s * s;
      return {
        x: W_VERTEX.x + BETA_DIR.x * len - BETA_DIR.y * bend,
        y: W_VERTEX.y + BETA_DIR.y * len + BETA_DIR.x * bend,
        z: W_VERTEX.z + BETA_DIR.z * len,
      };
    };
    const nuCurve = (s: number): Vec3 => {
      const len = 3.9 * s;
      return {
        x: W_VERTEX.x + NU_DIR.x * len,
        y: W_VERTEX.y + NU_DIR.y * len - 0.18 * s * s,
        z: W_VERTEX.z + NU_DIR.z * len,
      };
    };
    const wCurve = (s: number, time: number): Vec3 => {
      const base = lerp3({ x: 0.55, y: 0.1, z: 0 }, W_VERTEX, s);
      const wob = Math.sin(s * Math.PI * 5 - time * 9) * 0.13 * Math.sin(s * Math.PI);
      return { x: base.x - 0.1 * wob, y: base.y + wob, z: base.z };
    };

    const strokeCurve = (fn: (s: number) => Vec3, upTo: number, steps = 60) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const pt = project(fn((i / steps) * upTo));
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    };

    const drawOverlay = () => {
      if (gl) ctx.clearRect(0, 0, width, height);
      const u = unitPx();
      const focus = preview ? null : sim.lockedTarget ?? sim.hoverTarget;
      sim.hits = [];
      sim.anchors = {};
      const minus = sim.mode === "minus";
      const t = sim.t;
      const started = sim.phase !== "idle";
      const flipped = started && t >= T_FLIP;
      const branched = started && t >= T_BRANCH;
      const progress = branched ? easeOut((t - T_BRANCH) / (T_END - T_BRANCH)) : 0;

      // Recoil of the nucleon after the vertex
      const recoil = branched ? -0.28 * easeOut((t - T_BRANCH) / 1.4) : 0;
      const nuc: Vec3 = { x: recoil, y: 0, z: 0 };
      const nucPt = project(nuc);
      const nucR = Math.max(preview ? 20 : 26, u * (preview ? 0.62 : 0.72));

      // Faint confinement field lines inside the halo
      const haloR = nucR * 1.75;
      ctx.save();
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.28;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.arc(nucPt.x, nucPt.y, haloR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Nucleon body
      const isProton = minus ? flipped : !flipped;
      const grad = ctx.createRadialGradient(
        nucPt.x - nucR * 0.35, nucPt.y - nucR * 0.35, nucR * 0.15,
        nucPt.x, nucPt.y, nucR,
      );
      grad.addColorStop(0, palette.dark ? "#2c2f3d" : "#ffffff");
      grad.addColorStop(1, palette.dark ? "#232634" : "#e3ecff");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nucPt.x, nucPt.y, nucR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = focus === "nucleon" ? palette.primary : palette.secondary;
      ctx.lineWidth = focus === "nucleon" ? 2 : 1.2;
      ctx.stroke();
      ctx.lineWidth = 1;

      // Quarks: triangular arrangement, slowly orbiting
      const before: readonly boolean[] = minus ? [true, false, false] : [true, true, false];
      const flipIndex = minus ? 1 : 2; // the d that becomes u, or the u that becomes d
      const quarkPts: { pt: Pt; up: boolean; flipped: boolean }[] = [];
      for (let i = 0; i < 3; i += 1) {
        const a = sim.time * 0.55 + (i * Math.PI * 2) / 3 - Math.PI / 2;
        const rr = nucR * 0.55;
        const pt = { x: nucPt.x + Math.cos(a) * rr, y: nucPt.y + Math.sin(a) * rr * 0.92 };
        const isFlip = i === flipIndex;
        const up = isFlip ? (flipped ? !(before[i] ?? false) : (before[i] ?? true)) : (before[i] ?? true);
        quarkPts.push({ pt, up, flipped: isFlip });
      }
      // gluon-field arcs between quarks
      ctx.save();
      ctx.strokeStyle = palette.slate;
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 3; i += 1) {
        const a = quarkPts[i];
        const b = quarkPts[(i + 1) % 3];
        if (!a || !b) continue;
        ctx.beginPath();
        const steps = 14;
        for (let k = 0; k <= steps; k += 1) {
          const s = k / steps;
          const mx = a.pt.x + (b.pt.x - a.pt.x) * s;
          const my = a.pt.y + (b.pt.y - a.pt.y) * s;
          const nx = -(b.pt.y - a.pt.y);
          const ny = b.pt.x - a.pt.x;
          const nl = Math.hypot(nx, ny) || 1;
          const wave = Math.sin(s * Math.PI * 6 + sim.time * 4) * 2.2 * Math.sin(s * Math.PI);
          const x = mx + (nx / nl) * wave;
          const y = my + (ny / nl) * wave;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      const qR = Math.max(6, nucR * 0.27);
      quarkPts.forEach((q) => {
        const flashing = q.flipped && started && t > T_FLIP - 0.35 && t < T_FLIP + 0.6;
        if (flashing) {
          const k = 1 - Math.abs(t - T_FLIP) / 0.6;
          ctx.strokeStyle = palette.primary;
          ctx.globalAlpha = 0.9 * clamp01(k);
          ctx.beginPath();
          ctx.arc(q.pt.x, q.pt.y, qR * (1.6 + 1.4 * (1 - clamp01(k))), 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = q.up ? palette.primary : palette.dark ? "#e6ebff" : palette.secondary;
        ctx.beginPath();
        ctx.arc(q.pt.x, q.pt.y, qR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = q.up ? "#ffffff" : palette.dark ? "#1c1d24" : "#ffffff";
        ctx.font = mono(Math.max(8, qR * 1.05), "600");
        ctx.textAlign = "center";
        ctx.fillText(q.up ? "u" : "d", q.pt.x, q.pt.y + qR * 0.38);
        ctx.textAlign = "left";
        const target: Target = q.up ? "up" : "down";
        sim.hits.push({ target, x: q.pt.x, y: q.pt.y, r: qR + 6 });
        if (!sim.anchors[target] || q.flipped) sim.anchors[target] = q.pt;
        const tf: Target = q.up ? "up" : "down";
        if (focus === tf) {
          ctx.strokeStyle = palette.primary;
          ctx.beginPath();
          ctx.arc(q.pt.x, q.pt.y, qR + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Nucleon label under the halo
      const nucLabel = isProton ? "p⁺" : "n⁰";
      drawLabel(nucLabel, nucPt.x, nucPt.y + haloR + 18, palette.secondary, 12, "center");
      if (!preview) {
        const sub = minus
          ? isProton ? "proton · uud" : "free neutron · udd"
          : isProton ? "proton in ¹¹C · uud" : "neutron in ¹¹B · udd";
        drawLabel(sub, nucPt.x, nucPt.y + haloR + 33, palette.slate, 10, "center");
      }
      sim.hits.push({ target: "nucleon", x: nucPt.x, y: nucPt.y, r: haloR + 4 });
      sim.anchors.nucleon = { x: nucPt.x + nucR, y: nucPt.y };

      // Virtual W boson propagator
      if (started && t >= T_FLIP) {
        const travel = clamp01((t - T_FLIP) / (T_BRANCH - T_FLIP));
        const fade = branched ? Math.max(0, 1 - (t - T_BRANCH) / 0.6) : 1;
        if (fade > 0) {
          ctx.save();
          ctx.strokeStyle = focus === "w" ? palette.primary : palette.secondary;
          ctx.lineWidth = focus === "w" ? 2.4 : 1.8;
          ctx.globalAlpha = 0.95 * fade;
          strokeCurve((s) => wCurve(s, sim.time), travel, 50);
          ctx.restore();
          const head = project(wCurve(travel, sim.time));
          ctx.fillStyle = palette.primary;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          const mid = project(wCurve(travel * 0.5, sim.time));
          drawLabel(minus ? "W⁻" : "W⁺", mid.x, mid.y - 12, palette.secondary, 12, "center");
          if (!branched) {
            sim.hits.push({ target: "w", x: head.x, y: head.y, r: 18 });
            sim.hits.push({ target: "w", x: mid.x, y: mid.y, r: 16 });
            sim.anchors.w = head;
          }
          if (focus === "w") {
            ctx.strokeStyle = palette.primary;
            ctx.beginPath();
            ctx.arc(head.x, head.y, 11, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Branch products
      if (branched) {
        const vPt = project(W_VERTEX);
        // vertex marker
        ctx.strokeStyle = palette.slate;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(vPt.x, vPt.y, 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // beta particle trail (solid, curving)
        ctx.save();
        ctx.strokeStyle = palette.primary;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.85;
        strokeCurve(betaCurve, progress, 60);
        ctx.restore();
        const b = project(betaCurve(progress));
        const bR = Math.max(6, u * 0.11);
        ctx.fillStyle = palette.dark ? "#f4f8ff" : palette.secondary;
        ctx.beginPath();
        ctx.arc(b.x, b.y, bR, 0, Math.PI * 2);
        ctx.fill();
        const rr = bR * (focus === "beta" ? 2.5 : 2.0);
        ctx.strokeStyle = palette.primary;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          ctx.moveTo(b.x + dx * rr * 0.7, b.y + dy * rr * 0.7);
          ctx.lineTo(b.x + dx * rr * 1.3, b.y + dy * rr * 1.3);
        }
        ctx.stroke();
        ctx.fillStyle = palette.dark ? "#20222b" : "#ffffff";
        ctx.font = mono(Math.max(8, bR * 1.0), "600");
        ctx.textAlign = "center";
        ctx.fillText(minus ? "−" : "+", b.x, b.y + bR * 0.36);
        ctx.textAlign = "left";
        drawLabel(minus ? "e⁻" : "e⁺", b.x + rr + 6, b.y - rr * 0.4, palette.secondary, 12);
        sim.hits.push({ target: "beta", x: b.x, y: b.y, r: rr + 6 });
        sim.anchors.beta = b;

        // neutrino trail (ghostly dashed)
        ctx.save();
        ctx.strokeStyle = palette.slate;
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = focus === "neutrino" ? 2 : 1.3;
        ctx.globalAlpha = 0.9;
        strokeCurve(nuCurve, progress, 60);
        ctx.restore();
        const n = project(nuCurve(progress));
        const nR = Math.max(6, u * 0.1);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = focus === "neutrino" ? palette.primary : palette.slate;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(n.x, n.y, nR * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = palette.dark ? "rgba(196,203,230,0.35)" : "rgba(196,203,230,0.7)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, nR * 0.8, 0, Math.PI * 2);
        ctx.fill();
        drawLabel(minus ? "ν̄ₑ" : "νₑ", n.x + nR * 1.8, n.y + nR * 1.6, palette.slate, 12);
        sim.hits.push({ target: "neutrino", x: n.x, y: n.y, r: nR * 2 + 4 });
        sim.anchors.neutrino = n;
      }
    };

    const hitTest = (x: number, y: number): Target | null => {
      // Prefer small particles over the big nucleon halo.
      const order: readonly Target[] = ["up", "down", "w", "beta", "neutrino", "nucleon"];
      for (const target of order) {
        for (const h of sim.hits) {
          if (h.target === target && Math.hypot(x - h.x, y - h.y) < h.r) return target;
        }
      }
      return null;
    };

    let lastActive: Target | null = null;
    let lastAnchor = { x: -1, y: -1 };
    let lastPhase: Phase = sim.phase;

    const frame = (now: number) => {
      raf = 0;
      const dtRaw = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dt = sim.paused ? 0 : dtRaw;

      if (!sim.paused) sim.time += dtRaw * (reducedMotion ? 0.3 : 1);

      if (preview) {
        sim.previewClock += dtRaw;
        if (!sim.previewFired && sim.previewClock > 1.6) {
          sim.previewFired = true;
          sim.phase = "decay";
          sim.t = 0;
        }
        if (sim.previewClock > PREVIEW_CYCLE) {
          sim.previewClock = 0;
          sim.previewFired = false;
          sim.phase = "idle";
          sim.t = 0;
          sim.mode = sim.mode === "minus" ? "plus" : "minus";
        }
      }

      if (sim.phase === "decay") {
        const focus = sim.lockedTarget ?? sim.hoverTarget;
        const inspectSlow = focus === "w" ? 0.25 : 1;
        sim.t += dt * (sim.slow ? 0.28 : 1) * inspectSlow;
        if (sim.t >= T_END) {
          sim.t = T_END;
          sim.phase = "done";
        }
      }
      if (sim.phase !== lastPhase) {
        lastPhase = sim.phase;
        if (!preview) setPhase(sim.phase);
      }

      if (!sim.dragging && !reducedMotion && !sim.paused) sim.targetYaw += dtRaw * 0.05;
      if (!sim.dragging) {
        sim.targetYaw += sim.velYaw;
        sim.targetPitch += sim.velPitch;
        sim.velYaw *= 0.94;
        sim.velPitch *= 0.94;
      }
      sim.targetPitch = Math.max(-1.0, Math.min(1.0, sim.targetPitch));
      sim.yaw += (sim.targetYaw - sim.yaw) * 0.12;
      sim.pitch += (sim.targetPitch - sim.pitch) * 0.12;

      drawGL();
      drawOverlay();

      if (!preview) {
        if (sim.pointer.inside && !sim.dragging) sim.hoverTarget = hitTest(sim.pointer.x, sim.pointer.y);
        else if (!sim.pointer.inside) sim.hoverTarget = null;
        let shown = sim.lockedTarget ?? sim.hoverTarget;
        if (shown && !sim.hits.some((h) => h.target === shown)) {
          if (sim.lockedTarget === shown) sim.lockedTarget = null;
          shown = null;
        }
        const a = (shown && sim.anchors[shown]) || { x: 0, y: 0 };
        if (shown !== lastActive) {
          lastActive = shown;
          setActive(shown);
        }
        if (shown && (Math.abs(a.x - lastAnchor.x) > 0.5 || Math.abs(a.y - lastAnchor.y) > 0.5)) {
          lastAnchor = { x: a.x, y: a.y };
          setAnchor({ x: a.x, y: a.y });
        }
        stage.style.cursor = sim.dragging
          ? "grabbing"
          : sim.hoverTarget
            ? "pointer"
            : "grab";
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

    const localPoint = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onDown = (e: PointerEvent) => {
      if (preview) return;
      const p = localPoint(e);
      sim.dragging = true;
      sim.moved = 0;
      sim.lastX = p.x;
      sim.lastY = p.y;
      sim.velYaw = 0;
      sim.velPitch = 0;
      stage.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (preview) return;
      const p = localPoint(e);
      sim.pointer = { x: p.x, y: p.y, inside: true };
      if (sim.dragging) {
        const dx = p.x - sim.lastX;
        const dy = p.y - sim.lastY;
        sim.moved += Math.abs(dx) + Math.abs(dy);
        sim.targetYaw += dx * 0.008;
        sim.targetPitch = Math.max(-1.0, Math.min(1.0, sim.targetPitch + dy * 0.008));
        sim.velYaw = dx * 0.003;
        sim.velPitch = dy * 0.003;
        sim.lastX = p.x;
        sim.lastY = p.y;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (preview) return;
      const wasDrag = sim.moved > 6;
      sim.dragging = false;
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      if (!wasDrag) {
        const p = localPoint(e);
        sim.pointer = { x: p.x, y: p.y, inside: true };
        const hit = hitTest(p.x, p.y);
        sim.lockedTarget = hit && sim.lockedTarget === hit ? null : hit;
      }
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      sim.pointer = { ...sim.pointer, inside: false };
      sim.hoverTarget = null;
    };

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      if (gl && program) gl.deleteProgram(program);
    };
  }, [preview]);

  const minus = mode === "minus";
  const flippedNow = phase === "done";
  const isProton = minus ? flippedNow : !flippedNow;

  const hudLeft = minus ? "β⁻ · free neutron" : "β⁺ · proton in ¹¹C";
  const hudRight =
    phase === "idle"
      ? minus ? "n⁰ → waiting" : "p⁺ → waiting"
      : phase === "decay"
        ? "weak vertex · W" + (minus ? "⁻" : "⁺") + " propagator"
        : minus
          ? "n → p + e⁻ + ν̄ₑ · Q ≈ 0.782 MeV"
          : "p → n + e⁺ + νₑ · inside nucleus";

  const card = (() => {
    if (!active || preview) return null;
    switch (active) {
      case "nucleon":
        return isProton
          ? {
              kicker: "Nucleon · Proton p⁺",
              rows: [
                ["Charge", "+1e"],
                ["Mass", "938.272 MeV/c²"],
                ["Composition", "2 up + 1 down (uud)"],
                ["Lifetime", "Stable (no decay observed)"],
              ] as const,
            }
          : {
              kicker: "Nucleon · Neutron n⁰",
              rows: [
                ["Charge", "0"],
                ["Mass", "939.565 MeV/c²"],
                ["Composition", "1 up + 2 down (udd)"],
                ["Mean lifetime", "≈878 s when free"],
              ] as const,
            };
      case "up":
        return {
          kicker: "Up quark u",
          rows: [
            ["Charge", "+⅔e"],
            ["Spin", "½"],
            ["Mass", "≈2.2 MeV/c²"],
            ["Confinement", "Never found alone; bound by gluons"],
          ] as const,
        };
      case "down":
        return {
          kicker: "Down quark d",
          rows: [
            ["Charge", "−⅓e"],
            ["Spin", "½"],
            ["Mass", "≈4.7 MeV/c²"],
            ["Weak change", minus ? "d → u emits virtual W⁻" : "u → d emits virtual W⁺"],
          ] as const,
        };
      case "w":
        return {
          kicker: "Virtual " + (minus ? "W⁻" : "W⁺") + " boson",
          rows: [
            ["Mass", "80.4 GeV/c² (on shell)"],
            ["Charge", minus ? "−1e" : "+1e"],
            ["Spin", "1"],
            ["Weak range", "≈10⁻¹⁸ m"],
            ["Note", "Virtual: too heavy to exist freely here"],
          ] as const,
        };
      case "beta":
        return {
          kicker: minus ? "Electron e⁻ (beta particle)" : "Positron e⁺ (beta particle)",
          rows: [
            ["Charge", minus ? "−1e" : "+1e"],
            ["Mass", "0.511 MeV/c²"],
            ["Spin", "½"],
            ["Energy", "Continuous spectrum, shares Q with neutrino"],
          ] as const,
        };
      case "neutrino":
        return {
          kicker: minus ? "Electron antineutrino ν̄ₑ" : "Electron neutrino νₑ",
          rows: [
            ["Charge", "0"],
            ["Mass", "< 1 eV/c² (nearly massless)"],
            ["Lepton number", minus ? "−1" : "+1"],
            ["History", "Postulated by Pauli in 1930 to save energy conservation"],
          ] as const,
        };
      default: {
        const _exhaustive: never = active;
        return _exhaustive;
      }
    }
  })();

  const popupStyle = (() => {
    const cardW = 280;
    const cardH = 210;
    let left = anchor.x + 22;
    let top = anchor.y - 20;
    if (stageSize.w && left + cardW > stageSize.w - 8) left = anchor.x - cardW - 22;
    if (left < 8) left = 8;
    if (stageSize.h && top + cardH > stageSize.h - 8) top = stageSize.h - cardH - 8;
    if (top < 8) top = 8;
    return { left, top };
  })();

  const equation = minus ? "n → p + e⁻ + ν̄ₑ" : "p → n + e⁺ + νₑ";
  const checks: readonly (readonly [string, string])[] = minus
    ? [["Charge", "0 = +1 − 1 + 0"], ["Baryon", "1 = 1 + 0 + 0"], ["Lepton", "0 = 0 + 1 − 1"]]
    : [["Charge", "+1 = 0 + 1 + 0"], ["Baryon", "1 = 1 + 0 + 0"], ["Lepton", "0 = 0 − 1 + 1"]];

  return (
    <div className={preview ? "atom-stage atom-stage-preview" : "atom-stage"}>
      <div ref={stageRef} className="atom-viewport" role="img" aria-label="Interactive beta decay visualization">
        <canvas ref={glCanvasRef} className="atom-canvas" />
        <canvas ref={overlayRef} className="atom-canvas atom-overlay" />
        {!preview ? (
          <>
            <div className="atom-hud beta-hud font-mono" aria-hidden="true">
              <span>{hudLeft}</span>
              <span>{hudRight}</span>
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

      {!preview ? (
        <>
          <div className="beta-readout font-mono" aria-live="polite">
            <span className="beta-readout-eq">{equation}</span>
            {checks.map(([k, v]) => (
              <span key={k} className="beta-readout-check">
                <span className="beta-readout-key">{k}</span> {v}
                <span className="beta-readout-ok" aria-label="conserved"> ✓</span>
              </span>
            ))}
            <span className="beta-readout-q">{minus ? "Q ≈ 0.782 MeV" : "Needs ≥ 1.022 MeV in nucleus"}</span>
          </div>
          <div className="atom-controls">
            <div className="atom-states" role="group" aria-label="Decay mode">
              <button
                type="button"
                className={minus ? "atom-chip is-active" : "atom-chip"}
                aria-pressed={minus}
                onClick={() => changeMode("minus")}
              >
                β⁻
              </button>
              <button
                type="button"
                className={!minus ? "atom-chip is-active" : "atom-chip"}
                aria-pressed={!minus}
                onClick={() => changeMode("plus")}
              >
                β⁺
              </button>
            </div>
            <button type="button" className="atom-chip atom-excite" onClick={trigger}>
              Trigger Decay
            </button>
            {phase !== "idle" ? (
              <button type="button" className="atom-chip" onClick={reset}>
                Reset
              </button>
            ) : null}
            <button type="button" className={slow ? "atom-chip is-active" : "atom-chip"} onClick={toggleSlow} aria-pressed={slow}>
              Slow-Mo
            </button>
            <button type="button" className="atom-chip" onClick={togglePause} aria-pressed={paused}>
              {paused ? "Play" : "Pause"}
            </button>
            <span className="atom-hint font-mono">Hover or tap particles to inspect · Drag to tilt</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
