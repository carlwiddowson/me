import { useEffect, useRef, useState } from "react";

export type AtomState = "1s" | "2p" | "3d";
type Target = "proton" | "electron" | "orbital" | "photon";

interface HydrogenAtomCanvasProps {
  /** Compact preview mode for the Playground index card (no controls, no popups). */
  readonly preview?: boolean;
}

interface StateInfo {
  readonly label: AtomState;
  readonly n: number;
  readonly l: number;
  readonly m: number;
  readonly name: string;
  readonly energy: string;
  readonly radialNodes: number;
  readonly angularNodes: number;
  readonly shape: string;
}

const STATES: Record<AtomState, StateInfo> = {
  "1s": {
    label: "1s",
    n: 1,
    l: 0,
    m: 0,
    name: "Ground state · spherical",
    energy: "−13.6 eV",
    radialNodes: 0,
    angularNodes: 0,
    shape: "Sphere centred on the nucleus",
  },
  "2p": {
    label: "2p",
    n: 2,
    l: 1,
    m: 0,
    name: "Dumbbell lobes along z",
    energy: "−3.40 eV",
    radialNodes: 0,
    angularNodes: 1,
    shape: "Two lobes with a nodal plane at the nucleus",
  },
  "3d": {
    label: "3d",
    n: 3,
    l: 2,
    m: 0,
    name: "dz² · lobes and torus",
    energy: "−1.51 eV",
    radialNodes: 0,
    angularNodes: 2,
    shape: "Two lobes along z plus a ring in the xy-plane",
  },
};

const STATE_ORDER: readonly AtomState[] = ["1s", "2p", "3d"];

interface PhotonEvent {
  readonly from: number;
  readonly to: number;
  readonly series: string;
  readonly wavelength: string;
  readonly energy: string;
  start: number;
}

interface TransitionInfo {
  readonly series: string;
  readonly wavelength: string;
  readonly energy: string;
}

// Wavelengths from the Rydberg formula with the hydrogen Rydberg constant.
const TRANSITIONS: Record<string, TransitionInfo> = {
  "2-1": { series: "Lyman-α", wavelength: "121.6 nm", energy: "10.2 eV" },
  "3-1": { series: "Lyman-β", wavelength: "102.6 nm", energy: "12.1 eV" },
  "3-2": { series: "Balmer-α", wavelength: "656.3 nm", energy: "1.89 eV" },
};

const VERTEX_SRC = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

// WebGL 1, no derivative extensions (manual finite differences for isolines).
const FRAGMENT_SRC = `
precision highp float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_yaw;
uniform float u_pitch;
uniform float u_w1;
uniform float u_w2;
uniform float u_w3;
uniform vec2 u_pointer;
uniform float u_hover;
uniform float u_photonT;
uniform vec3 u_bg;
uniform vec3 u_ink;
uniform vec3 u_primary;
uniform vec3 u_secondary;
uniform float u_dark;

float density(vec3 p) {
  float r = length(p);
  float c = r > 0.0001 ? p.z / r : 0.0;
  float d1 = exp(-2.0 * r);
  float d2 = r * r * exp(-r) * c * c;
  float k = 3.0 * c * c - 1.0;
  float d3 = r * r * r * r * exp(-2.0 * r / 3.0) * k * k;
  return u_w1 * d1 + u_w2 * d2 * 0.55 + u_w3 * d3 * 0.045;
}

float peak() {
  return u_w1 * 1.0 + u_w2 * 0.30 + u_w3 * 0.25;
}

void main() {
  vec2 p = gl_FragCoord.xy / u_dpr;
  float h = u_res.y / u_dpr;
  float w = u_res.x / u_dpr;
  float unit = min(h, w) * 0.115;
  vec2 centre = vec2(w * 0.5, h * 0.52);
  vec2 q = (p - centre) / unit;
  float rho = length(q);

  vec2 pq = (u_pointer - centre) / unit;
  float pd = length(q - pq);
  float pinfl = exp(-pd * pd / 1.6) * u_hover;

  float cy = cos(u_yaw), sy = sin(u_yaw);
  float cx = cos(u_pitch), sx = sin(u_pitch);
  vec3 v = vec3(q.x, q.y, 0.0);
  v = vec3(v.x, v.y * cx + v.z * sx, -v.y * sx + v.z * cx);
  vec3 m = vec3(v.x * cy - v.z * sy, v.y, v.x * sy + v.z * cy);

  float f = density(m);
  float e = 1.0 / u_dpr / unit;
  float fx = density(m + vec3(e * cy, 0.0, e * sy));
  float fy = density(m + vec3(-e * sx * sy, e * cx, e * sx * cy));
  float grad = length(vec2(fx - f, fy - f));

  float pk = max(peak(), 0.001);
  float lf = log(max(f, 1e-7) / pk);
  float levels = 2.4;
  float g = lf * levels;
  float distToLine = abs(fract(g - 0.5) - 0.5);
  float gradG = grad / max(f, 1e-7) * levels;
  float dpx = distToLine / max(gradG, 1e-5);
  float inside = smoothstep(1e-4 * pk, 2e-3 * pk, f);
  float lineCov = (1.0 - smoothstep(0.45, 1.45, dpx)) * inside;

  float fill = clamp(f / pk, 0.0, 1.0);
  fill = pow(fill, 0.55) * inside;

  float ripple = 0.5 + 0.5 * sin(rho * 2.2 - u_time * 1.1);

  float gridStep = 48.0;
  vec2 gp = mod(p + gridStep * 0.5, gridStep) - gridStep * 0.5;
  float grid = (1.0 - smoothstep(0.0, 1.0, min(abs(gp.x), abs(gp.y)))) * 0.6;

  float photon = 0.0;
  if (u_photonT >= 0.0) {
    float radius = u_photonT * 5.5;
    float fade = exp(-u_photonT * 0.9);
    photon = (1.0 - smoothstep(0.02, 0.16, abs(rho - radius))) * fade;
    photon += (1.0 - smoothstep(0.02, 0.10, abs(rho - radius * 0.86))) * fade * 0.35;
  }

  float lineAlpha = u_dark > 0.5 ? 0.55 : 0.5;
  vec3 col = u_bg;
  col = mix(col, u_ink, grid * (u_dark > 0.5 ? 0.07 : 0.06));
  col = mix(col, u_primary, fill * (u_dark > 0.5 ? 0.16 : 0.13));
  col = mix(col, u_secondary, lineCov * lineAlpha * (0.8 + 0.2 * ripple) + lineCov * pinfl * 0.3);
  col = mix(col, u_primary, lineCov * pinfl * 0.5);
  col = mix(col, u_primary, photon * 0.9);
  gl_FragColor = vec4(col, 1.0);
}
`;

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
interface ScreenPt { x: number; y: number; depth: number }

function rotateView(p: Vec3, yaw: number, pitch: number): ScreenPt {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { x: x1, y: y2, depth: z2 };
}

interface Sim {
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
  weights: [number, number, number];
  targetWeights: [number, number, number];
  state: AtomState;
  electronAngle: number;
  paused: boolean;
  photon: PhotonEvent | null;
  hoverTarget: Target | null;
  lockedTarget: Target | null;
  pointer: { x: number; y: number; inside: boolean };
  time: number;
  electronScreen: ScreenPt;
  protonScreen: ScreenPt;
  orbitalScreen: ScreenPt;
  electronRadiusPx: number;
}

function targetWeightsFor(state: AtomState): [number, number, number] {
  return state === "1s" ? [1, 0, 0] : state === "2p" ? [0, 1, 0] : [0, 0, 1];
}

const ORBIT_TILT = 0.42;

export function HydrogenAtomCanvas({ preview = false }: HydrogenAtomCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>({
    yaw: 0.6,
    pitch: -0.35,
    targetYaw: 0.6,
    targetPitch: -0.35,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    weights: [1, 0, 0],
    targetWeights: [1, 0, 0],
    state: "1s",
    electronAngle: 0,
    paused: false,
    photon: null,
    hoverTarget: null,
    lockedTarget: null,
    pointer: { x: 0, y: 0, inside: false },
    time: 0,
    electronScreen: { x: 0, y: 0, depth: 0 },
    protonScreen: { x: 0, y: 0, depth: 0 },
    orbitalScreen: { x: 0, y: 0, depth: 0 },
    electronRadiusPx: 10,
  });

  const [state, setState] = useState<AtomState>("1s");
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<Target | null>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [readout, setReadout] = useState<string>("Ground state · n=1 · −13.6 eV");
  const [photonSnapshot, setPhotonSnapshot] = useState<PhotonEvent | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const changeState = (next: AtomState) => {
    const sim = simRef.current;
    sim.state = next;
    sim.targetWeights = targetWeightsFor(next);
    setState(next);
    const info = STATES[next];
    setReadout(next + " · n=" + info.n + " · " + info.energy);
  };

  const togglePause = () => {
    simRef.current.paused = !simRef.current.paused;
    setPaused(simRef.current.paused);
  };

  const excite = () => {
    const sim = simRef.current;
    const idx = STATE_ORDER.indexOf(sim.state);
    if (idx < STATE_ORDER.length - 1) {
      const next = STATE_ORDER[idx + 1] ?? "2p";
      const from = STATES[sim.state].n;
      const to = STATES[next].n;
      changeState(next);
      const delta = 13.6 / (from * from) - 13.6 / (to * to);
      setReadout("Absorbed · n=" + from + " → " + to + " · +" + delta.toFixed(2) + " eV");
    } else {
      const toN = Math.random() < 0.5 ? 1 : 2;
      const next: AtomState = toN === 1 ? "1s" : "2p";
      const tr = TRANSITIONS["3-" + toN];
      changeState(next);
      if (tr) {
        const ev: PhotonEvent = { from: 3, to: toN, series: tr.series, wavelength: tr.wavelength, energy: tr.energy, start: sim.time };
        sim.photon = ev;
        setPhotonSnapshot(ev);
        setReadout("Emitted γ · n=3 → " + toN + " · " + tr.series + " · " + tr.wavelength + " · " + tr.energy);
      }
    }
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
      w1: uni("u_w1"), w2: uni("u_w2"), w3: uni("u_w3"), pointer: uni("u_pointer"), hover: uni("u_hover"),
      photonT: uni("u_photonT"), bg: uni("u_bg"), ink: uni("u_ink"), primary: uni("u_primary"),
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

    const unitPx = () => Math.min(height, width) * (preview ? 0.13 : 0.115);
    const centre = () => ({ x: width * 0.5, y: height * 0.52 });

    const project = (p: Vec3): ScreenPt => {
      const r = rotateView(p, sim.yaw, sim.pitch);
      const c = centre();
      const u = unitPx();
      return { x: c.x + r.x * u, y: c.y - r.y * u, depth: r.depth };
    };

    const orbitRadius = () => {
      const n = STATES[sim.state].n;
      return n === 1 ? 2.0 : n === 2 ? 3.0 : 3.8;
    };

    const electronModel = (angle: number): Vec3 => {
      const R = orbitRadius();
      const z0 = Math.sin(angle) * R;
      return { x: Math.cos(angle) * R, y: z0 * Math.sin(ORBIT_TILT), z: z0 * Math.cos(ORBIT_TILT) };
    };

    const drawGL = () => {
      const photonT = sim.photon ? sim.time - sim.photon.start : -1;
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
        gl.uniform1f(U.w1, sim.weights[0]);
        gl.uniform1f(U.w2, sim.weights[1]);
        gl.uniform1f(U.w3, sim.weights[2]);
        gl.uniform2f(U.pointer, sim.pointer.x, height - sim.pointer.y);
        gl.uniform1f(U.hover, sim.pointer.inside ? 1 : 0);
        gl.uniform1f(U.photonT, photonT >= 0 && photonT < 4 ? photonT : -1);
        gl.uniform3f(U.bg, bg[0], bg[1], bg[2]);
        gl.uniform3f(U.ink, ink[0], ink[1], ink[2]);
        gl.uniform3f(U.primary, pr[0], pr[1], pr[2]);
        gl.uniform3f(U.secondary, se[0], se[1], se[2]);
        gl.uniform1f(U.dark, palette.dark ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, width, height);
        const c = centre();
        const u = unitPx();
        ctx.save();
        ctx.globalAlpha = 0.35;
        for (let i = 1; i <= 9; i += 1) {
          ctx.beginPath();
          ctx.strokeStyle = i % 3 === 0 ? palette.primary : palette.secondary;
          ctx.ellipse(c.x, c.y, i * u * 0.55, i * u * 0.55 * Math.max(0.4, Math.cos(sim.pitch)), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const mono = (size: number, weight = "") =>
      (weight ? weight + " " : "") + size + 'px "JetBrains Mono", ui-monospace, monospace';

    const drawOverlay = () => {
      if (gl) ctx.clearRect(0, 0, width, height);
      const c = centre();
      const u = unitPx();
      const focusTarget = sim.lockedTarget ?? sim.hoverTarget;

      // Bohr radius ring a0 with measurement ticks
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = focusTarget === "orbital" ? palette.primary : palette.slate;
      ctx.globalAlpha = focusTarget === "orbital" ? 0.95 : 0.6;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 120; i += 1) {
        const a = (i / 120) * Math.PI * 2;
        const pt = project({ x: Math.cos(a), y: 0, z: Math.sin(a) });
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = palette.slate;
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const inner = project({ x: Math.cos(a) * 0.94, y: 0, z: Math.sin(a) * 0.94 });
        const outer = project({ x: Math.cos(a) * 1.06, y: 0, z: Math.sin(a) * 1.06 });
        ctx.beginPath();
        ctx.moveTo(inner.x, inner.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const labelPt = project({ x: 1.0, y: 0, z: 0 });
      ctx.font = mono(10);
      ctx.fillStyle = palette.slate;
      ctx.fillText("a₀", labelPt.x + 8, labelPt.y + 14);
      sim.orbitalScreen = labelPt;

      // electron orbit path
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let i = 0; i <= 140; i += 1) {
        const pt = project(electronModel((i / 140) * Math.PI * 2));
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // electron trail
      const trailLen = 26;
      ctx.fillStyle = palette.primary;
      for (let i = trailLen; i > 0; i -= 1) {
        const pt = project(electronModel(sim.electronAngle - i * 0.045));
        ctx.globalAlpha = (1 - i / trailLen) * 0.55;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // nucleus / proton
      const proton = project({ x: 0, y: 0, z: 0 });
      sim.protonScreen = proton;
      const pulse = 1 + 0.12 * Math.sin(sim.time * 2.2);
      const protonR = Math.max(9, u * 0.2);
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(proton.x, proton.y, protonR * 1.9 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(proton.x, proton.y, (protonR * 2.7) / pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(
        proton.x - protonR * 0.3, proton.y - protonR * 0.3, protonR * 0.2,
        proton.x, proton.y, protonR,
      );
      grad.addColorStop(0, palette.primary);
      grad.addColorStop(1, palette.secondary);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(proton.x, proton.y, protonR, 0, Math.PI * 2);
      ctx.fill();

      const quarks = [
        { dx: -0.38, dy: -0.28, up: true },
        { dx: 0.4, dy: -0.22, up: true },
        { dx: 0.0, dy: 0.42, up: false },
      ];
      quarks.forEach((qk, i) => {
        const wob = sim.time * 1.3 + i * 2.1;
        const qx = proton.x + (qk.dx + 0.06 * Math.sin(wob)) * protonR * 1.4;
        const qy = proton.y + (qk.dy + 0.06 * Math.cos(wob * 1.2)) * protonR * 1.4;
        ctx.fillStyle = qk.up ? "#ffffff" : palette.lavender;
        ctx.beginPath();
        ctx.arc(qx, qy, Math.max(1.8, protonR * 0.2), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#ffffff";
      ctx.font = mono(Math.max(9, protonR * 0.62), "600");
      ctx.textAlign = "center";
      ctx.fillText("p⁺", proton.x, proton.y + protonR * 0.22);
      ctx.textAlign = "left";

      if (focusTarget === "proton") {
        ctx.strokeStyle = palette.primary;
        ctx.beginPath();
        ctx.arc(proton.x, proton.y, protonR * 1.45, 0, Math.PI * 2);
        ctx.stroke();
      }

      // electron with crosshair reticle
      const e = project(electronModel(sim.electronAngle));
      sim.electronScreen = e;
      const eR = Math.max(5, u * 0.1);
      sim.electronRadiusPx = eR;
      ctx.fillStyle = palette.dark ? "#f4f8ff" : palette.secondary;
      ctx.beginPath();
      ctx.arc(e.x, e.y, eR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.primary;
      const rr = eR * (focusTarget === "electron" ? 2.6 : 2.1);
      ctx.beginPath();
      ctx.arc(e.x, e.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      const ticks: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of ticks) {
        ctx.moveTo(e.x + dx * rr * 0.7, e.y + dy * rr * 0.7);
        ctx.lineTo(e.x + dx * rr * 1.35, e.y + dy * rr * 1.35);
      }
      ctx.stroke();
      ctx.fillStyle = palette.dark ? "#20222b" : "#ffffff";
      ctx.font = mono(Math.max(7, eR * 0.95), "600");
      ctx.textAlign = "center";
      ctx.fillText("−", e.x, e.y + eR * 0.35);
      ctx.textAlign = "left";

      // photon packet travelling outward after emission
      if (sim.photon) {
        const pt = sim.time - sim.photon.start;
        if (pt < 4) {
          const dist = pt * 5.5;
          const ang = -0.6;
          const px = c.x + Math.cos(ang) * dist * u;
          const py = c.y + Math.sin(ang) * dist * u;
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = Math.max(0, 1 - pt / 4);
          ctx.beginPath();
          for (let i = 0; i <= 40; i += 1) {
            const s = i / 40;
            const along = (s - 0.5) * u * 1.6;
            const wave = Math.sin(s * Math.PI * 6 - pt * 12) * u * 0.16;
            const x = px + Math.cos(ang) * along - Math.sin(ang) * wave;
            const y = py + Math.sin(ang) * along + Math.cos(ang) * wave;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.fillStyle = palette.secondary;
          ctx.font = mono(10);
          ctx.fillText("γ " + sim.photon.wavelength, px + 10, py - 10);
          ctx.globalAlpha = 1;
        } else {
          sim.photon = null;
        }
      }
    };

    const hitTest = (x: number, y: number): Target | null => {
      const e = sim.electronScreen;
      const p = sim.protonScreen;
      const de = Math.hypot(x - e.x, y - e.y);
      const dp = Math.hypot(x - p.x, y - p.y);
      const protonR = Math.max(9, unitPx() * 0.2);
      if (de < Math.max(18, sim.electronRadiusPx * 3)) return "electron";
      if (dp < protonR * 1.8) return "proton";
      const c = centre();
      const r = Math.hypot(x - c.x, y - c.y) / unitPx();
      if (sim.photon && sim.time - sim.photon.start < 4) {
        const radius = (sim.time - sim.photon.start) * 5.5;
        if (Math.abs(r - radius) < 0.4) return "photon";
      }
      if (r < 4.6) return "orbital";
      return null;
    };

    let lastActive: Target | null = null;
    let lastAnchor = { x: -1, y: -1 };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!sim.paused) sim.time += dt;

      if (!sim.dragging && !reducedMotion && !sim.paused) {
        sim.targetYaw += dt * 0.08;
      }
      if (!sim.dragging) {
        sim.targetYaw += sim.velYaw;
        sim.targetPitch += sim.velPitch;
        sim.velYaw *= 0.94;
        sim.velPitch *= 0.94;
      }
      sim.targetPitch = Math.max(-1.2, Math.min(1.2, sim.targetPitch));
      sim.yaw += (sim.targetYaw - sim.yaw) * 0.12;
      sim.pitch += (sim.targetPitch - sim.pitch) * 0.12;

      for (let i = 0; i < 3; i += 1) {
        const cw = sim.weights[i] ?? 0;
        const tw = sim.targetWeights[i] ?? 0;
        sim.weights[i] = cw + (tw - cw) * 0.05;
      }

      const focusTarget = sim.lockedTarget ?? sim.hoverTarget;
      const speedScale = focusTarget === "electron" ? 0.15 : 1;
      if (!sim.paused && !reducedMotion) {
        const n = STATES[sim.state].n;
        sim.electronAngle += dt * (1.6 / Math.sqrt(n)) * speedScale;
      }

      if (!preview) {
        if (sim.pointer.inside && !sim.dragging) {
          sim.hoverTarget = hitTest(sim.pointer.x, sim.pointer.y);
        } else if (!sim.pointer.inside) {
          sim.hoverTarget = null;
        }
      }

      drawGL();
      drawOverlay();

      if (!preview) {
        const shown = sim.lockedTarget ?? sim.hoverTarget;
        let a = { x: 0, y: 0 };
        if (shown === "electron") a = { x: sim.electronScreen.x, y: sim.electronScreen.y };
        else if (shown === "proton") a = { x: sim.protonScreen.x, y: sim.protonScreen.y };
        else if (shown === "orbital") a = sim.pointer.inside ? { x: sim.pointer.x, y: sim.pointer.y } : { x: sim.orbitalScreen.x, y: sim.orbitalScreen.y };
        else if (shown === "photon") a = { x: sim.pointer.x, y: sim.pointer.y };
        if (shown !== lastActive) {
          lastActive = shown;
          setActive(shown);
        }
        if (shown && (Math.abs(a.x - lastAnchor.x) > 0.5 || Math.abs(a.y - lastAnchor.y) > 0.5)) {
          lastAnchor = a;
          setAnchor({ x: a.x, y: a.y });
        }
        stage.style.cursor = sim.dragging
          ? "grabbing"
          : sim.hoverTarget && sim.hoverTarget !== "orbital"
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
        sim.targetPitch = Math.max(-1.2, Math.min(1.2, sim.targetPitch + dy * 0.008));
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

  const info = STATES[state];

  const card = (() => {
    if (!active || preview) return null;
    switch (active) {
      case "proton":
        return {
          kicker: "Nucleus · Proton p⁺",
          rows: [
            ["Charge", "+1e (+1.602 × 10⁻¹⁹ C)"],
            ["Mass", "1.6726 × 10⁻²⁷ kg (≈1,836 × electron)"],
            ["Composition", "2 up + 1 down quarks (uud)"],
            ["Charge radius", "≈0.84 fm"],
          ],
        };
      case "electron":
        return {
          kicker: "Electron e⁻",
          rows: [
            ["Charge", "−1e (−1.602 × 10⁻¹⁹ C)"],
            ["Mass", "9.109 × 10⁻³¹ kg"],
            ["State", state + " · n=" + info.n],
            ["Energy", info.energy],
            ["Spin", "½"],
          ],
        };
      case "orbital":
        return {
          kicker: "Orbital · " + state,
          rows: [
            ["Quantum numbers", "(n, l, m) = (" + info.n + ", " + info.l + ", " + info.m + ")"],
            ["Shape", info.shape],
            ["Bohr radius", "a₀ = 52.9 pm"],
            ["Energy", info.energy + " = −13.6 eV / n²"],
            ["Nodes", info.radialNodes + " radial · " + info.angularNodes + " angular"],
          ],
        };
      case "photon":
        return {
          kicker: "Photon γ",
          rows: photonSnapshot
            ? [
                ["Transition", "n=" + photonSnapshot.from + " → " + photonSnapshot.to],
                ["Series", photonSnapshot.series],
                ["Wavelength", photonSnapshot.wavelength],
                ["Energy", photonSnapshot.energy],
              ]
            : [["Photon", "Use Emit γ to release one"]],
        };
      default: {
        const _exhaustive: never = active;
        return _exhaustive;
      }
    }
  })();

  const popupStyle = (() => {
    const cardW = 280;
    const cardH = 200;
    let left = anchor.x + 24;
    let top = anchor.y - 20;
    if (stageSize.w && left + cardW > stageSize.w - 8) left = anchor.x - cardW - 24;
    if (left < 8) left = 8;
    if (stageSize.h && top + cardH > stageSize.h - 8) top = stageSize.h - cardH - 8;
    if (top < 8) top = 8;
    return { left, top };
  })();

  return (
    <div className={preview ? "atom-stage atom-stage-preview" : "atom-stage"}>
      <div ref={stageRef} className="atom-viewport" role="img" aria-label="Interactive hydrogen atom visualization">
        <canvas ref={glCanvasRef} className="atom-canvas" />
        <canvas ref={overlayRef} className="atom-canvas atom-overlay" />
        {!preview ? (
          <>
            <div className="atom-hud font-mono" aria-hidden="true">
              <span>¹H · {state}</span>
              <span>{readout}</span>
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
        <div className="atom-controls">
          <div className="atom-states" role="group" aria-label="Quantum state">
            {STATE_ORDER.map((s) => (
              <button
                key={s}
                type="button"
                className={s === state ? "atom-chip is-active" : "atom-chip"}
                aria-pressed={s === state}
                onClick={() => changeState(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <button type="button" className="atom-chip atom-excite" onClick={excite}>
            {state === "3d" ? "Emit γ" : "Excite ↑"}
          </button>
          <button type="button" className="atom-chip" onClick={togglePause} aria-pressed={paused}>
            {paused ? "Play" : "Pause"}
          </button>
          <span className="atom-hint font-mono">Hover or tap particles to inspect · Drag to tilt</span>
        </div>
      ) : null}
    </div>
  );
}
