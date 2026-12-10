import { detailLayer, fillClass, strokeClass, type Token } from "./visuals.css";

/** Anything `flat` accepts: markup, nested lists of markup, and the empty values `null`, `undefined` and `false`. */
export type Markup = string | number | false | null | undefined | readonly Markup[];

/** Colour token for a fill or stroke. */
export type Colour = Token;

/** Options every shape accepts. A fill or stroke left unset renders as `none`. */
export interface ShapeOptions {
  f?: Colour | "none" | null | undefined;
  s?: Colour | "none" | null | undefined;
  cls?: string;
  sw?: number;
  op?: number;
  dash?: string | null;
  rx?: number;
}

export interface ArrowOptions {
  s?: Colour | undefined;
  hs?: number;
  sw?: number;
  op?: number;
  dash?: string | null;
}

export interface PolyOptions extends ShapeOptions {
  closed?: boolean | number;
}

export interface TextOptions {
  fs?: number;
  /** Anchor: middle (default), start or end. */
  a?: "m" | "s" | "e";
  f?: Colour | undefined;
  b?: boolean | number;
  i?: boolean | number;
  op?: number;
  /** Draw outside the detail layer, so the text also shows in thumbnails. */
  keep?: boolean;
}

export interface GroupOptions {
  x?: number;
  y?: number;
  /** Rotation in degrees, applied after the translation and before the scale. */
  r?: number;
  /** Scale: one number, or the `sx,sy` pair as text. */
  s?: number | string;
  op?: number;
}

export interface CellStyle {
  f?: Colour | "none" | undefined;
  s?: Colour | undefined;
  sw?: number | undefined;
  op?: number | undefined;
  /** Detail text drawn in the cell. */
  t?: string | number | undefined;
  tf?: Colour | undefined;
}

export interface GridOptions {
  gap?: number;
  rx?: number;
  fs?: number;
}

export interface BarOptions {
  max?: number;
  gap?: number;
  f?: Colour | readonly (Colour | undefined)[] | undefined;
  rx?: number;
  op?: number;
  /** Set to `false` to leave out the baseline. */
  base?: boolean;
}

export interface CurveOptions extends PolyOptions {
  n?: number;
}

export interface AxesOptions {
  s?: Colour;
}

export interface TokenOptions {
  w?: number;
  h?: number;
  gap?: number;
  f?: Colour | readonly (Colour | undefined)[] | undefined;
  s?: Colour;
  sw?: number;
  op?: number;
  fs?: number;
}

export interface NetOptions {
  r?: number;
  /** Set to `false` to leave out the connections. */
  edges?: boolean;
  eop?: number;
  f?: readonly (Colour | undefined)[];
}

export interface Net {
  svg: string;
  pos: [number, number][][];
}

export type Point = [number, number];

/** A rectangle by its top-left corner and size. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** An ellipse by its centre and radii. */
export interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** A straight segment between two points. */
export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** A grid by its top-left corner, row and column counts and cell size. */
export interface GridBox {
  x: number;
  y: number;
  rows: number;
  cols: number;
  cw: number;
  ch: number;
}

/** The element of `list` at `index`; throws when there is none, so a slip in the drawing data fails loudly. */
export function nth<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`No element at index ${String(index)}`);

  return value;
}

/** The entry of `table` under `key`; throws when there is none. */
export function lookup<T>(table: Readonly<Record<string, T>>, key: string): T {
  const value = table[key];
  if (value === undefined) throw new Error(`No entry under key ${key}`);

  return value;
}

/** Whether a flag given as a boolean or a number is switched on. */
function on(flag: boolean | number | undefined): boolean {
  return flag !== undefined && flag !== false && flag !== 0;
}

/** The length of the vector `(dx, dy)`, or 1 for a zero or undefined length, so dividing by it is safe. */
export function lengthOrOne(dx: number, dy: number): number {
  const length = Math.hypot(dx, dy);

  return length === 0 || Number.isNaN(length) ? 1 : length;
}

function n(v: number): number {
  return Math.round(v * 100) / 100;
}

/** `n` as markup text. */
function m(v: number): string {
  return String(n(v));
}

export function esc(t: string | number): string {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function flat(x: Markup): string {
  if (Array.isArray(x)) return x.map(flat).join("");

  return x === null || x === undefined || x === false ? "" : String(x);
}

function at(o: Readonly<ShapeOptions>): string {
  const extra = o.cls === undefined || o.cls === "" ? "" : ` ${o.cls}`;
  let s = ` class="${fillClass[o.f ?? "none"]} ${strokeClass[o.s ?? "none"]}${extra}"`;
  if (o.s !== undefined && o.s !== null) s += ` stroke-width="${String(o.sw ?? 2)}"`;
  if (o.op !== undefined) s += ` opacity="${String(o.op)}"`;
  if (o.dash !== undefined && o.dash !== null && o.dash !== "") s += ` stroke-dasharray="${o.dash}"`;

  return s;
}

/* ---- primitives ---- */
export function R({ x, y, w, h }: Readonly<Box>, o: Readonly<ShapeOptions> = {}): string {
  return `<rect x="${m(x)}" y="${m(y)}" width="${m(w)}" height="${m(h)}"${o.rx === undefined ? "" : ` rx="${String(o.rx)}"`}${at(o)}/>`;
}
export function C(x: number, y: number, r: number, o: Readonly<ShapeOptions> = {}): string {
  return `<circle cx="${m(x)}" cy="${m(y)}" r="${m(r)}"${at(o)}/>`;
}
export function E({ x, y, rx, ry }: Readonly<Ellipse>, o: Readonly<ShapeOptions> = {}): string {
  return `<ellipse cx="${m(x)}" cy="${m(y)}" rx="${m(rx)}" ry="${m(ry)}"${at(o)}/>`;
}
export function L({ x1, y1, x2, y2 }: Readonly<Segment>, options: Readonly<ShapeOptions> = {}): string {
  const o = { ...options, s: options.s ?? "ink" };

  return `<line x1="${m(x1)}" y1="${m(y1)}" x2="${m(x2)}" y2="${m(y2)}"${at(o)}/>`;
}
/** Polyline through the points, or a polygon when `o.closed`. */
export function P(pts: readonly Point[], options: Readonly<PolyOptions> = {}): string {
  const d = pts.map((p) => `${m(p[0])},${m(p[1])}`).join(" ");
  const o = !on(options.closed) && (options.s === undefined || options.s === null) ? { ...options, s: "ink" as const } : options;

  return `<${on(o.closed) ? "polygon" : "polyline"} points="${d}"${at(o)}/>`;
}
/** Raw path data. */
export function D(d: string, options: Readonly<ShapeOptions> = {}): string {
  const o = (options.s === undefined || options.s === null) && (options.f === undefined || options.f === null) ? { ...options, s: "ink" as const } : options;

  return `<path d="${d}"${at(o)}/>`;
}
/** Arrow from (x1,y1) to (x2,y2) with a filled head of size `o.hs` (default 7). */
export function A({ x1, y1, x2, y2 }: Readonly<Segment>, o: Readonly<ArrowOptions> = {}): string {
  const s = o.s ?? "ink";
  const hs = o.hs ?? 7;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = lengthOrOne(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const bx = x2 - ux * hs;
  const by = y2 - uy * hs;
  const px = -uy * hs * 0.55;
  const py = ux * hs * 0.55;
  const line = L({ x1, y1, x2: bx + ux * 1, y2: by + uy * 1 }, { s, sw: o.sw ?? 2, ...(o.op === undefined ? {} : { op: o.op }), ...(o.dash === undefined ? {} : { dash: o.dash }) });
  const head = `<polygon points="${m(x2)},${m(y2)} ${m(bx + px)},${m(by + py)} ${m(bx - px)},${m(by - py)}" class="${fillClass[s]} ${strokeClass.none}"${o.op === undefined ? "" : ` opacity="${String(o.op)}"`}/>`;

  return line + head;
}
const ANCHOR = { m: "middle", s: "start", e: "end" } as const;
/** Text, always in the detail layer unless `o.keep`. */
export function T(x: number, y: number, str: string | number, o: Readonly<TextOptions> = {}): string {
  const a = ANCHOR[o.a ?? "m"];
  const t = `<text x="${m(x)}" y="${m(y)}" font-size="${String(o.fs ?? 11)}" text-anchor="${a}" class="${fillClass[o.f ?? "ink"]}"${on(o.b) ? ' font-weight="700"' : ""}${on(o.i) ? ' font-style="italic"' : ""}${o.op === undefined ? "" : ` opacity="${String(o.op)}"`}>${esc(str)}</text>`;

  return o.keep === true ? t : `<g class="${detailLayer}">${t}</g>`;
}
/** Wraps anything in the detail layer. */
export function DET(s: Markup): string {
  return `<g class="${detailLayer}">${flat(s)}</g>`;
}
/** Group with a transform: translate by `x,y`, rotate by `r` degrees, scale by `s`, opacity `op`. */
export function G(children: Markup, o: Readonly<GroupOptions> = {}): string {
  const t: string[] = [];
  const tx = o.x ?? 0;
  const ty = o.y ?? 0;
  if (tx !== 0 || ty !== 0) t.push(`translate(${m(tx)},${m(ty)})`);
  if (o.r !== undefined && o.r !== 0) t.push(`rotate(${String(o.r)})`);
  if (o.s !== undefined) t.push(`scale(${String(o.s)})`);

  return `<g${t.length > 0 ? ` transform="${t.join(" ")}"` : ""}${o.op === undefined ? "" : ` opacity="${String(o.op)}"`}>${flat(children)}</g>`;
}

/* ---- composite helpers ---- */
/** Grid of cells; `fn(r,c)` returns the cell's style or nothing to leave it empty. */
export function GRID({ x, y, rows, cols, cw, ch }: Readonly<GridBox>, fn: (r: number, c: number) => CellStyle | null | undefined | false, o: Readonly<GridOptions> = {}): string {
  const gap = o.gap ?? 1.5;
  const out: string[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const v = fn(r, c);
      if (v === null || v === undefined || v === false) continue;
      const cx = x + c * (cw + gap);
      const cy = y + r * (ch + gap);
      out.push(R({ x: cx, y: cy, w: cw, h: ch }, { f: v.f ?? "a", ...(v.s === undefined ? {} : { s: v.s }), sw: v.sw ?? 1, ...(v.op === undefined ? {} : { op: v.op }), rx: o.rx ?? 1.5 }));
      if (v.t !== undefined) out.push(T(cx + cw / 2, cy + ch / 2 + 3.5, v.t, { fs: o.fs ?? 9, f: v.tf ?? "ink" }));
    }

  return out.join("");
}
/** The colour of item `i` when `f` is one colour or a list cycled over the items, `fallback` when unset. */
function cycled(f: Colour | readonly (Colour | undefined)[] | undefined, i: number, fallback: Colour): Colour | undefined {
  if (f === undefined) return fallback;

  return typeof f === "string" ? f : f[i % f.length];
}
/** Vertical bar chart of `vals` (0..max). */
export function BARS({ x, y, w, h }: Readonly<Box>, vals: readonly number[], o: BarOptions = {}): string {
  const max = o.max ?? Math.max(...vals);
  const gap = o.gap ?? 3;
  const bw = (w - gap * (vals.length - 1)) / vals.length;
  const out: string[] = [];
  vals.forEach((v, i) => {
    const bh = Math.max(0.5, (h * v) / max);
    const f = cycled(o.f, i, "a");
    out.push(R({ x: x + i * (bw + gap), y: y + h - bh, w: bw, h: bh }, { ...(f === undefined ? {} : { f }), rx: o.rx ?? 1.5, ...(o.op === undefined ? {} : { op: o.op }) }));
  });
  if (o.base !== false) out.push(L({ x1: x - 2, y1: y + h, x2: x + w + 2, y2: y + h }, { s: "mut", sw: 1.5 }));

  return out.join("");
}
/** Sampled curve; `fn(t)` for t in 0..1 returns 0..1 (0 is the bottom of the box). */
export function CURVE({ x, y, w, h }: Readonly<Box>, fn: (t: number) => number, options: Readonly<CurveOptions> = {}): string {
  const o = options.s === undefined && (options.f === undefined || options.f === null) ? { ...options, s: "a" as const } : options;
  const N = o.n ?? 48;
  const pts: Point[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([x + t * w, y + h - fn(t) * h]);
  }

  return P(pts, o);
}
/** L-shaped axes. */
export function AXES({ x, y, w, h }: Readonly<Box>, o: Readonly<AxesOptions> = {}): string {
  const s = o.s ?? "mut";

  return L({ x1: x, y1: y, x2: x, y2: y + h }, { s, sw: 1.5 }) + L({ x1: x, y1: y + h, x2: x + w, y2: y + h }, { s, sw: 1.5 });
}
/** Row of token boxes labelled by `labels`. */
export function TOKS(x: number, y: number, labels: readonly (string | number | null | undefined)[], o: TokenOptions = {}): string {
  const w = o.w ?? 34;
  const h = o.h ?? 20;
  const gap = o.gap ?? 4;
  const out: string[] = [];
  labels.forEach((t, i) => {
    const f = cycled(o.f, i, "card");
    const bx = x + i * (w + gap);
    out.push(R({ x: bx, y, w, h }, { ...(f === undefined ? {} : { f }), s: o.s ?? "ink", sw: o.sw ?? 1.5, rx: 4, ...(o.op === undefined ? {} : { op: o.op }) }));
    if (t !== null && t !== undefined && t !== "") out.push(T(bx + w / 2, y + h / 2 + 4, t, { fs: o.fs ?? 10 }));
  });

  return out.join("");
}
/** Neuron layers; `layers` holds the unit count of each. `pos[l][i]` is the position of unit i of layer l. */
export function NET({ x, y, w, h }: Readonly<Box>, layers: readonly number[], o: NetOptions = {}): Net {
  const pos: [number, number][][] = [];
  const out: string[] = [];
  const r = o.r ?? 5;
  layers.forEach((cnt, l) => {
    const col: [number, number][] = [];
    for (let i = 0; i < cnt; i++) col.push([x + (layers.length === 1 ? w / 2 : (l * w) / (layers.length - 1)), y + (cnt === 1 ? h / 2 : (i * h) / (cnt - 1))]);
    pos.push(col);
  });
  if (o.edges !== false)
    for (let l = 0; l < pos.length - 1; l++)
      for (const p of pos[l] ?? []) for (const q of pos[l + 1] ?? []) out.push(L({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, { s: "mut", sw: 1, op: o.eop ?? 0.6 }));
  pos.forEach((col, l) => {
    col.forEach((p) => {
      const f = o.f?.[l] ?? "card";
      out.push(C(p[0], p[1], r, { f, s: "ink", sw: 1.5 }));
    });
  });

  return { svg: out.join(""), pos };
}
/** Deterministic pseudo-random number in [0,1) from `seed`, so visuals repeat exactly. */
export function rnd(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;

  return x - Math.floor(x);
}

/** One concept's illustration: a caption and a function drawing it on the 320x180 canvas. */
export interface Visual {
  cap: string;
  draw: () => Markup;
}
