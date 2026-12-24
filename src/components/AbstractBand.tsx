import { useEffect, useRef } from "react";

export const BAND_VARIANTS = ["contours", "interference", "horizon", "vectorField"] as const;
export type BandVariant = (typeof BAND_VARIANTS)[number];

interface AbstractBandProps {
  /** Pin a specific algorithm; omit for a random pick on each mount. */
  readonly variant?: BandVariant;
  /** Pin a seed; omit for a fresh random seed on each mount. */
  readonly seed?: number;
  readonly caption?: boolean;
}

interface PointerState {
  x: number;
  y: number;
  target: number;
  value: number;
}

interface Palette {
  readonly bg: readonly [number, number, number];
  readonly ink: readonly [number, number, number];
  readonly accent: readonly [number, number, number];
  readonly dark: boolean;
}

interface BandParams {
  readonly variantIndex: number;
  readonly seed: number;
  readonly time: number;
  readonly pointer: PointerState;
  readonly palette: Palette;
}

const VERTEX_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// WebGL 1 shader. Screen-space derivatives are computed manually with finite
// differences so it runs without GL_OES_standard_derivatives (unsupported on
// some drivers, including software renderers).
const FRAGMENT_SRC = `
precision highp float;

uniform vec2 u_res;       // device pixels
uniform float u_dpr;
uniform float u_time;
uniform float u_seed;
uniform float u_variant;
uniform vec2 u_pointer;   // CSS pixels, y down
uniform float u_hover;    // 0..1 eased
uniform vec3 u_bg;
uniform vec3 u_ink;
uniform vec3 u_accent;
uniform float u_dark;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + u_seed * 0.0173);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

// Returns the scalar that is zero on the drawn curve and 1 on an accent curve.
// p is in CSS pixels (y down); h and w are CSS pixel dimensions.
float sampleField(vec2 p, float h, float w, out float accentFlag) {
  float t = u_time;
  float s = u_seed;
  accentFlag = 0.0;

  vec2 ptr = u_pointer;
  vec2 dp = p - ptr;
  float dist = length(dp);
  float infl = exp(-dist * dist / (h * h * 2.2)) * u_hover;

  if (u_variant < 0.5) {
    // contours — topographic isolines, sibling of the hero field
    vec2 q = vec2(p.x / h, p.y / h);
    float f = fbm(vec2(q.x * 1.6 + t * 0.035 + s, q.y * 2.2 - t * 0.02));
    f += 0.06 * sin(q.x * 3.0 + t * 0.15);
    f += infl * 0.10 * sin(dist / h * 14.0 - t * 1.4);
    float levels = 11.0 + mod(s, 5.0);
    float g = f * levels;
    float band = floor(g + 0.5);
    if (mod(band, 5.0) < 0.5) accentFlag = 1.0;
    return (fract(g - 0.5) - 0.5) / levels;
  } else if (u_variant < 1.5) {
    // interference — two slightly offset wave families forming a moire
    vec2 q = vec2(p.x / h, p.y / h);
    float ang = 0.12 + mod(s, 7.0) * 0.025;
    float k = 26.0 + mod(s, 9.0);
    float warp = fbm(vec2(q.x * 0.9 + t * 0.03, q.y * 1.4)) * 0.55;
    float a1 = sin((q.y + warp * 0.35) * k + q.x * ang * k * 0.35 + t * 0.25);
    float a2 = sin((q.y + warp * 0.35) * (k + 1.6) - q.x * ang * k * 0.3 - t * 0.2 + infl * 2.4);
    float f = (a1 + a2) * 0.5;
    float beat = abs(cos(q.x * 0.9 + t * 0.05 + s));
    accentFlag = smoothstep(0.985, 1.0, beat);
    return f / (k * 0.9);
  } else if (u_variant < 2.5) {
    // horizon — layered ink strata / ribbons
    float x = p.x / h;
    float y = p.y / h;
    float rows = 9.0;
    float best = 1e3;
    float bestIdx = 0.0;
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      float base = (fi + 0.5) / rows;
      float n = fbm(vec2(x * 0.85 + fi * 3.7 + t * 0.03 + s, fi * 1.3 + s * 0.1));
      float yy = base + (n - 0.5) * 0.16 + 0.012 * sin(x * 4.0 + fi + t * 0.2);
      float dyPix = (y - yy) * h;
      float dxp = p.x - ptr.x;
      dyPix -= infl * 10.0 * exp(-dxp * dxp / (h * h * 3.0)) * (fi - 4.0) * 0.08;
      if (abs(dyPix) < abs(best)) { best = dyPix; bestIdx = fi; }
    }
    if (mod(bestIdx, 4.0) < 0.5) accentFlag = 1.0;
    return best / h;
  } else {
    // vectorField — aligned hairline strokes bending toward the pointer
    float cell = max(18.0, h / 6.0);
    vec2 gid = floor(p / cell);
    vec2 gc = (gid + 0.5) * cell;
    vec2 rel = p - gc;
    float ang = fbm(vec2(gc.x / h * 1.4 + t * 0.04 + s, gc.y / h * 1.8 - t * 0.03)) * 6.2831;
    vec2 toP = ptr - gc;
    float near = exp(-dot(toP, toP) / (h * h * 2.2)) * u_hover;
    float target = atan(toP.y, toP.x);
    float diff = atan(sin(target - ang), cos(target - ang));
    ang += diff * near * 0.8;
    vec2 dir = vec2(cos(ang), sin(ang));
    vec2 nrm = vec2(-dir.y, dir.x);
    float along = dot(rel, dir);
    float perp = dot(rel, nrm);
    float halfLen = cell * 0.34;
    // signed distance to a capsule-like segment
    float over = max(abs(along) - halfLen, 0.0);
    float d = length(vec2(perp, over));
    if (perp < 0.0) d = -d;
    if (hash(gid) > 0.93) accentFlag = 1.0;
    return d / h;
  }
}

void main() {
  vec2 dev = gl_FragCoord.xy;
  vec2 p = vec2(dev.x, u_res.y - dev.y) / u_dpr;
  float h = u_res.y / u_dpr;
  float w = u_res.x / u_dpr;
  float e = 1.0 / u_dpr; // one device pixel in CSS pixels

  float a0;
  float ax;
  float ay;
  float f0 = sampleField(p, h, w, a0);
  float fx = sampleField(p + vec2(e, 0.0), h, w, ax);
  float fy = sampleField(p + vec2(0.0, e), h, w, ay);

  // distance to the zero crossing in device pixels
  float grad = length(vec2(fx - f0, fy - f0));
  float dpx = abs(f0) / max(grad, 1e-6);

  float halfWidth = u_variant > 2.5 ? 0.55 : 0.5;
  float cov = 1.0 - smoothstep(halfWidth, halfWidth + 1.0, dpx);

  float lineAlpha = u_dark > 0.5 ? 0.36 : 0.32;
  float accentAlpha = u_dark > 0.5 ? 0.78 : 0.72;

  vec3 col = u_bg;
  col = mix(col, u_ink, cov * lineAlpha);
  col = mix(col, u_accent, cov * a0 * accentAlpha);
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

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SRC);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function parseColor(value: string): [number, number, number] {
  const v = value.trim();
  if (v.startsWith("#")) {
    const hex = v.slice(1);
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
    const n = Number.parseInt(full.slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m && m[1]) {
    const parts = m[1].split(/[\s,/]+/).map(Number);
    return [(parts[0] ?? 0) / 255, (parts[1] ?? 0) / 255, (parts[2] ?? 0) / 255];
  }
  return [0.5, 0.5, 0.5];
}

function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  return {
    bg: parseColor(cs.getPropertyValue("--canvas-bg")),
    ink: parseColor(cs.getPropertyValue("--ink")),
    accent: parseColor(cs.getPropertyValue("--accent")),
    dark: document.documentElement.dataset.theme === "dark",
  };
}

function randomSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] ?? 0x4f2a) & 0xffff;
}

function randomVariant(): BandVariant {
  const i = Math.floor(Math.random() * BAND_VARIANTS.length);
  return BAND_VARIANTS[i] ?? "contours";
}

function formatSeed(seed: number): string {
  return "0x" + seed.toString(16).toUpperCase().padStart(4, "0");
}

const VARIANT_LABEL: Record<BandVariant, string> = {
  contours: "CONTOURS",
  interference: "INTERFERENCE",
  horizon: "HORIZON",
  vectorField: "VECTOR FIELD",
};

/* ---------- 2D canvas fallback (used when WebGL is unavailable) ---------- */

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(c: readonly [number, number, number], a: number): string {
  return `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;
}

function draw2D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: BandParams,
): void {
  const { palette, time, seed, variantIndex, pointer } = params;
  ctx.fillStyle = rgba(palette.bg, 1);
  ctx.fillRect(0, 0, width, height);
  const rand = mulberry32(seed);
  const ink = rgba(palette.ink, palette.dark ? 0.34 : 0.3);
  const accent = rgba(palette.accent, 0.7);
  const px = pointer.x * width;
  const py = pointer.y * height;

  if (variantIndex === 3) {
    const cell = Math.max(18, height / 6);
    for (let gy = cell / 2; gy < height + cell; gy += cell) {
      for (let gx = cell / 2; gx < width + cell; gx += cell) {
        let ang = rand() * Math.PI + Math.sin(gx * 0.004 + gy * 0.01 + time * 0.25) * 0.9;
        const dx = px - gx;
        const dy = py - gy;
        const near = Math.exp(-(dx * dx + dy * dy) / (height * height * 2.2)) * pointer.value;
        if (near > 0.01) {
          const target = Math.atan2(dy, dx);
          let diff = target - ang;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          ang += diff * near * 0.8;
        }
        const len = cell * 0.34;
        ctx.strokeStyle = rand() > 0.93 ? accent : ink;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx - Math.cos(ang) * len, gy - Math.sin(ang) * len);
        ctx.lineTo(gx + Math.cos(ang) * len, gy + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
    return;
  }

  const lines = variantIndex === 2 ? 9 : variantIndex === 1 ? 22 : 16;
  for (let i = 0; i < lines; i += 1) {
    const baseY = ((i + 0.5) / lines) * height;
    const phase = rand() * Math.PI * 2;
    const freq = 0.004 + rand() * 0.006;
    ctx.beginPath();
    ctx.strokeStyle = i % 4 === 2 ? accent : ink;
    ctx.lineWidth = 0.9;
    for (let x = 0; x <= width; x += 5) {
      let y =
        baseY +
        Math.sin(x * freq + phase + i * 0.55 + time * 0.3) * height * 0.11 +
        Math.sin(x * freq * 2.3 - phase + time * 0.18) * height * 0.04;
      if (variantIndex === 1) {
        y += Math.sin(x * freq * 1.07 + phase * 0.5 - time * 0.22 + i * 0.2) * height * 0.05;
      }
      const dx = x - px;
      const dy = baseY - py;
      const infl = Math.exp(-(dx * dx + dy * dy) / (height * height * 2.2)) * pointer.value;
      y += Math.sin(Math.hypot(dx, dy) * 0.05 - time * 1.4) * height * 0.08 * infl;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/* ---------- component ---------- */

export function AbstractBand({ variant, seed, caption = true }: AbstractBandProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chosen = useRef<{ variant: BandVariant; seed: number } | null>(null);
  if (!chosen.current) {
    chosen.current = { variant: variant ?? randomVariant(), seed: seed ?? randomSeed() };
  }
  const pick = chosen.current;

  useEffect(() => {
    const wrap = wrapRef.current;
    const initialCanvas = canvasRef.current;
    if (!wrap || !initialCanvas) return;

    let canvas: HTMLCanvasElement = initialCanvas;
    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let ctx2d: CanvasRenderingContext2D | null = null;

    const candidate = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    if (candidate) {
      program = createProgram(candidate);
      if (program) gl = candidate;
    }
    if (!gl) {
      // A canvas that handed out a WebGL context cannot also give a 2D context,
      // so swap in a fresh canvas for the fallback renderer.
      const fresh = canvas.cloneNode(false);
      if (fresh instanceof HTMLCanvasElement) {
        canvas.replaceWith(fresh);
        canvas = fresh;
        canvasRef.current = fresh;
      }
      ctx2d = canvas.getContext("2d");
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const variantIndex = BAND_VARIANTS.indexOf(pick.variant);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let start = performance.now();
    let elapsed = reducedMotion ? 4 : 0;
    const pointer: PointerState = { x: 0.5, y: 0.5, target: 0, value: 0 };
    let palette = readPalette();

    type Uniforms = Record<
      "res" | "dpr" | "time" | "seed" | "variant" | "pointer" | "hover" | "bg" | "ink" | "accent" | "dark",
      WebGLUniformLocation | null
    >;
    let uniforms: Uniforms | null = null;

    if (gl && program) {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(program);
      uniforms = {
        res: gl.getUniformLocation(program, "u_res"),
        dpr: gl.getUniformLocation(program, "u_dpr"),
        time: gl.getUniformLocation(program, "u_time"),
        seed: gl.getUniformLocation(program, "u_seed"),
        variant: gl.getUniformLocation(program, "u_variant"),
        pointer: gl.getUniformLocation(program, "u_pointer"),
        hover: gl.getUniformLocation(program, "u_hover"),
        bg: gl.getUniformLocation(program, "u_bg"),
        ink: gl.getUniformLocation(program, "u_ink"),
        accent: gl.getUniformLocation(program, "u_accent"),
        dark: gl.getUniformLocation(program, "u_dark"),
      };
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      if (gl && program && uniforms) {
        gl.uniform2f(uniforms.res, canvas.width, canvas.height);
        gl.uniform1f(uniforms.dpr, canvas.width / Math.max(1, width));
        gl.uniform1f(uniforms.time, elapsed);
        gl.uniform1f(uniforms.seed, pick.seed);
        gl.uniform1f(uniforms.variant, variantIndex);
        gl.uniform2f(uniforms.pointer, pointer.x * width, pointer.y * height);
        gl.uniform1f(uniforms.hover, pointer.value);
        gl.uniform3f(uniforms.bg, palette.bg[0], palette.bg[1], palette.bg[2]);
        gl.uniform3f(uniforms.ink, palette.ink[0], palette.ink[1], palette.ink[2]);
        gl.uniform3f(uniforms.accent, palette.accent[0], palette.accent[1], palette.accent[2]);
        gl.uniform1f(uniforms.dark, palette.dark ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else if (ctx2d) {
        draw2D(ctx2d, width, height, {
          variantIndex,
          seed: pick.seed,
          time: elapsed,
          pointer,
          palette,
        });
      }
    };

    const frame = (now: number) => {
      raf = 0;
      elapsed = (now - start) / 1000 + (reducedMotion ? 4 : 0);
      pointer.value += (pointer.target - pointer.value) * 0.06;
      draw();
      if (!reducedMotion && visible) raf = window.requestAnimationFrame(frame);
    };

    const requestDraw = () => {
      if (reducedMotion) {
        draw();
      } else if (!raf && visible) {
        start = performance.now() - elapsed * 1000;
        raf = window.requestAnimationFrame(frame);
      }
    };

    resize();
    draw();
    requestDraw();

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        visible = entry ? entry.isIntersecting : true;
        if (visible) requestDraw();
        else if (raf) {
          window.cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(wrap);

    const mo = new MutationObserver(() => {
      palette = readPalette();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.target = 1;
      if (reducedMotion) {
        pointer.value = 1;
        draw();
      }
    };
    const onLeave = () => {
      pointer.target = 0;
      if (reducedMotion) {
        pointer.value = 0;
        draw();
      }
    };
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);

    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      if (gl && program) gl.deleteProgram(program);
    };
  }, [pick]);

  return (
    <div
      ref={wrapRef}
      className="abstract-band"
      role="img"
      aria-label={`Generative abstract study: ${VARIANT_LABEL[pick.variant].toLowerCase()}`}
    >
      <canvas ref={canvasRef} className="abstract-band-canvas" />
      {caption ? (
        <div className="abstract-band-caption font-mono" aria-hidden="true">
          <span>{VARIANT_LABEL[pick.variant]}</span>
          <span>{formatSeed(pick.seed)}</span>
        </div>
      ) : null}
    </div>
  );
}
