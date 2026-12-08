// Philae comet landing. Timed to words.json (219 words, 64.195 s).
export const FPS = 30;
export const TOTAL = 1926;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 16.55; // touchdown
export const HIT = 20.59; // harpoons/thruster failed
export const FLAK = 52.31; // woke
export const PATCH = 25.41;
export const KETTLE = 41.05;
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 174, light: "golden", crowd: "none", tau: (t) => t },
  { id: 2, a: 174, b: 343, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 343, b: 480, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 480, b: 628, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 628, b: 762, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 762, b: 937, light: "golden", crowd: "none", tau: (t) => t },
  { id: 7, a: 937, b: 1066, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 1066, b: 1232, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 1232, b: 1356, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1356, b: 1470, light: "golden", crowd: "none", tau: (t) => t },
  { id: 11, a: 1470, b: 1610, light: "golden", crowd: "none", tau: (t) => t },
  { id: 12, a: 1610, b: 1759, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1759, b: 1833, light: "golden", crowd: "none", tau: (t) => t },
  { id: 14, a: 1833, b: 1926, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 6: 8, 9: 8, 10: 8, 12: 8, 14: 8 };
export const FLASH_AT = 174;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([7.5, 5.4, 14.5],[0, 2.2, 0],pushK(f,0,0.0017),{fov:45,roll:0});
const S1b=(f:number)=>dolly([-6.2, 5.1, 13.3],[0, 2.1, 0],pushK(f,87,0.0017),{fov:43,roll:0.035});
const S2a=(f:number)=>dolly([-7.5, 5.800000000000001, 17],[0, 2.6, 0],pushK(f,174,0.0017),{fov:45,roll:0});
const S2b=(f:number)=>dolly([6.2, 5.5, 15.8],[0, 2.5, 0],pushK(f,258,0.0017),{fov:43,roll:-0.035});
const S3a=(f:number)=>dolly([7.5, 6.0, 14.5],[0, 2.8, 0],pushK(f,343,0.0017),{fov:45,roll:0});
const S3b=(f:number)=>dolly([-6.2, 5.699999999999999, 13.3],[0, 2.6999999999999997, 0],pushK(f,411,0.0017),{fov:43,roll:0.035});
const S4a=(f:number)=>dolly([-7.5, 5.2, 14.5],[0, 2.0, 0],pushK(f,480,0.0017),{fov:45,roll:0});
const S4b=(f:number)=>dolly([6.2, 4.9, 13.3],[0, 1.9, 0],pushK(f,554,0.0017),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([7.5, 6.2, 17],[0, 3.0, 0],pushK(f,628,0.0017),{fov:45,roll:0});
const S5b=(f:number)=>dolly([-6.2, 5.9, 15.8],[0, 2.9, 0],pushK(f,695,0.0017),{fov:43,roll:0.035});
const S6a=(f:number)=>dolly([-7.5, 5.0, 14.5],[0, 1.8, 0],pushK(f,762,0.0017),{fov:45,roll:0});
const S6b=(f:number)=>dolly([6.2, 4.7, 13.3],[0, 1.7, 0],pushK(f,849,0.0017),{fov:43,roll:-0.035});
const S7a=(f:number)=>dolly([7.5, 5.1, 14.5],[0, 1.9, 0],pushK(f,937,0.0017),{fov:45,roll:0});
const S7b=(f:number)=>dolly([-6.2, 4.8, 13.3],[0, 1.7999999999999998, 0],pushK(f,1001,0.0017),{fov:43,roll:0.035});
const S8a=(f:number)=>dolly([-7.5, 5.6, 14.5],[0, 2.4, 0],pushK(f,1066,0.0017),{fov:45,roll:0});
const S8b=(f:number)=>dolly([6.2, 5.3, 13.3],[0, 2.3, 0],pushK(f,1149,0.0017),{fov:43,roll:-0.035});
const S9a=(f:number)=>dolly([7.5, 5.6, 14.5],[0, 2.4, 0],pushK(f,1232,0.0017),{fov:45,roll:0});
const S9b=(f:number)=>dolly([-6.2, 5.3, 13.3],[0, 2.3, 0],pushK(f,1294,0.0017),{fov:43,roll:0.035});
const S10a=(f:number)=>dolly([-7.5, 5.2, 14.5],[0, 2.0, 0],pushK(f,1356,0.0017),{fov:45,roll:0});
const S10b=(f:number)=>dolly([6.2, 4.9, 13.3],[0, 1.9, 0],pushK(f,1413,0.0017),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([7.5, 5.4, 14.5],[0, 2.2, 0],pushK(f,1470,0.0017),{fov:45,roll:0});
const S11b=(f:number)=>dolly([-6.2, 5.1, 13.3],[0, 2.1, 0],pushK(f,1540,0.0017),{fov:43,roll:0.035});
const S12a=(f:number)=>dolly([-7.5, 5.1, 14.5],[0, 1.9, 0],pushK(f,1610,0.0017),{fov:45,roll:0});
const S12b=(f:number)=>dolly([6.2, 4.8, 13.3],[0, 1.7999999999999998, 0],pushK(f,1684,0.0017),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([7.5, 5.800000000000001, 14.5],[0, 2.6, 0],pushK(f,1759,0.0017),{fov:45,roll:0});
const S13b=(f:number)=>dolly([-6.2, 5.5, 13.3],[0, 2.5, 0],pushK(f,1796,0.0017),{fov:43,roll:0.035});
const S14a=(f:number)=>dolly([-7.5, 5.6, 17],[0, 2.4, 0],pushK(f,1833,0.0017),{fov:45,roll:0});
const S14b=(f:number)=>dolly([6.2, 5.3, 15.8],[0, 2.3, 0],pushK(f,1879,0.0017),{fov:43,roll:-0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:87,dur:26,s:S1b}],
 2:[{f:174,s:S2a},{f:258,dur:26,s:S2b}],
 3:[{f:343,s:S3a},{f:411,dur:26,s:S3b}],
 4:[{f:480,s:S4a},{f:554,dur:26,s:S4b}],
 5:[{f:628,s:S5a},{f:695,dur:26,s:S5b}],
 6:[{f:762,s:S6a},{f:849,dur:26,s:S6b}],
 7:[{f:937,s:S7a},{f:1001,dur:26,s:S7b}],
 8:[{f:1066,s:S8a},{f:1149,dur:26,s:S8b}],
 9:[{f:1232,s:S9a},{f:1294,dur:26,s:S9b}],
 10:[{f:1356,s:S10a},{f:1413,dur:26,s:S10b}],
 11:[{f:1470,s:S11a},{f:1540,dur:26,s:S11b}],
 12:[{f:1610,s:S12a},{f:1684,dur:26,s:S12b}],
 13:[{f:1759,s:S13a},{f:1796,dur:26,s:S13b}],
 14:[{f:1833,s:S14a},{f:1879,dur:26,s:S14b}],
};
const KICKS: [number, number][] = [[HIT, 0.45], [EXPLODE, 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:7,focus:()=>[0,2.2,0]}, {f:174,cInf:0,focus:()=>[0,2.6,0]}, {f:343,cInf:5,focus:()=>[0,2.8,0]}, {f:480,cInf:7,focus:()=>[0,2.0,0]}, {f:628,cInf:5,focus:()=>[0,3.0,0]}, {f:762,cInf:8,focus:()=>[0,1.8,0]}, {f:937,cInf:7,focus:()=>[0,1.9,0]}, {f:1066,cInf:6,focus:()=>[0,2.4,0]}, {f:1232,cInf:7,focus:()=>[0,2.4,0]}, {f:1356,cInf:8,focus:()=>[0,2.0,0]}, {f:1470,cInf:7,focus:()=>[0,2.2,0]}, {f:1610,cInf:7,focus:()=>[0,1.9,0]}, {f:1759,cInf:6,focus:()=>[0,2.6,0]}, {f:1833,cInf:5,focus:()=>[0,2.4,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
