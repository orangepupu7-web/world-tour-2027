/* ==================== 小工具 ==================== */
const { sin, cos, tan, atan, atan2, abs, min, max, exp, sqrt, floor, pow, PI, hypot, sign } = Math, TAU = PI * 2
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const outBack = (t, k = 1.7) => { t = clamp(t) - 1; return t * t * ((k + 1) * t + k) + 1 }, outExpo = t => t >= 1 ? 1 : 1 - pow(2, -10 * clamp(t)), easeIO = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) }
const rng = s => { s = (s * 7919 + 13) % 2147483647 || 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f(); f(); return f }
const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, mix: (a, b, t) => a.map((x, i) => mix(x, b[i], t)) }

const STAY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const pal = (a, b) => ({ a: rgb(a), b: rgb(b || a) })

/* ==================== 时间和轨迹：一格是十六分音符，原曲一分钟 92 拍 ==================== */
const S16 = 60 / 92 / 4
function track (keys) {
  const n = keys.length, w = keys[0].length, d = (i, j) => (keys[i + 1][j] - keys[i][j]) / (keys[i + 1][0] - keys[i][0]), T = keys.map((_, i) => Array.from({ length: w }, (_, j) => { if (!j) return 1; if (i === 0) return d(0, j) * .5; if (i === n - 1) return 0; const a = d(i - 1, j), b = d(i, j); if (a * b <= 0) return 0; const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0]; return 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b) }))
  return t => { t = clamp(t, keys[0][0], keys[n - 1][0]); let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, r = []; for (let j = 1; j < w; j++) r.push((2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * T[i][j] + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * T[i + 1][j]); return r }
}
function glide (keys, cut = -99, w = .1) {
  const f = track(keys), k = [[-1.6, .1], [-.8, .23], [0, .34], [.8, .23], [1.6, .1]]; return t => { const r = [0, 0, 0, 0, 0, 0]; for (const [d, g] of k) { const u = t + d * w, v = f(t < cut ? min(u, cut) : max(u, cut)); for (let j = 0; j < 6; j++) r[j] += v[j] * g } return r }
}
const NONE = [0, 0, 0, -1]
function posed (c, ry, { s = [1, 1, 1], rx = 0, rz = 0, d = [0, 0, 0] }) {
  const C = cos(ry), K = sin(ry), R = [C, 0, K, 0, 1, 0, -K, 0, C], a = cos(rx), b = sin(rx), e = cos(rz), f = sin(rz), m3 = (p, q) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(p[i * 3] * q[j] + p[i * 3 + 1] * q[3 + j] + p[i * 3 + 2] * q[6 + j]); return o }, T = q => [q[0], q[3], q[6], q[1], q[4], q[7], q[2], q[5], q[8]]
  const A = m3(m3(m3(R, [1, 0, 0, 0, a, -b, 0, b, a]), m3([e, -f, 0, f, e, 0, 0, 0, 1], [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]])), T(R)), v = [0, 1, 2].map(i => c[i] + R[i * 3] * d[0] + R[i * 3 + 1] * d[1] + R[i * 3 + 2] * d[2] - A[i * 3] * c[0] - A[i * 3 + 1] * c[1] - A[i * 3 + 2] * c[2]); return new Float32Array([A[0], A[3], A[6], 0, A[1], A[4], A[7], 0, A[2], A[5], A[8], 0, v[0], v[1], v[2], 1])
}
function along (m, c, n, k) {
  const S = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? 1 : 0) + (k - 1) * n[i] * n[j])), t = [0, 1, 2].map(i => c[i] - S[i][0] * c[0] - S[i][1] * c[1] - S[i][2] * c[2]), o = new Float32Array(16); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) o[j * 4 + i] = m[i] * S[0][j] + m[4 + i] * S[1][j] + m[8 + i] * S[2][j]; o[12 + i] = m[i] * t[0] + m[4 + i] * t[1] + m[8 + i] * t[2] + m[12 + i] } o[15] = 1; return o
}
const shiver = (t, w) => sin(t * 97) * w * w, spring = (a, k = 5.5, f = 15) => exp(-a * k) * cos(a * f)
const placed = (p, q) => { const s = q.s || 1, c = cos(q.ry || 0) * s, k = sin(q.ry || 0) * s; return [q.x + p[0] * c + p[2] * k, (q.y || 0) + p[1] * s, q.z - p[0] * k + p[2] * c] }, turned = (p, ry) => [p[0] * cos(ry) + p[2] * sin(ry), p[1], -p[0] * sin(ry) + p[2] * cos(ry)]
const carry = (m, e) => [0, 1, 2].map(k => m[k] * e[0] + m[4 + k] * e[1] + m[8 + k] * e[2] + m[12 + k])
const times = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }

/* ==================== 搭东西的积木 ==================== */
let edgeId = 1; const newId = () => (edgeId = edgeId % 251 + 1, (edgeId * 89) % 251 + 1)
const K = { plain: 0, sash: 1, glass: 2, tile: 3, ashlar: 4, rock: 5, plank: 6, clock: 7, cloud: 8, dentil: 9, leafy: 10, lattice: 11, baluster: 12, net: 13, flute: 14, leaf: 15, road: 16, grass: 17, panel: 18, port: 19, globe: 20, rubble: 21, glow: 22, rope: 23, fur: 24, sand: 25, needle: 26, ice: 27, gilt: 28, brick: 29, cliff: 30, snow: 31, print: 32, feather: 33, decal: 34, stencil: 35 }
const HARD = new Set([1, 2, 3, 4, 6, 7, 9, 11, 12, 14, 18, 19, 20, 21, 27, 28, 29, 34, 35])
const MOVE = { still: 0, bob: 1, flag: 4, bobflag: 5, leaf: 8, float: 16 }
class Mesh {
  constructor () { this.f = []; this.b = []; this.i = []; this.w = []; this.n = 0; this.m = null; this.stack = []; this.o = { a: [1, 1, 1] } }
  set (o) { this.o = { ...this.o, ...o }; return this }
  at (x, y, z, ry = 0, s = 1) { const c = cos(ry) * s, k = sin(ry) * s, p = this.stack.length ? this.stack[this.stack.length - 1] : null, m = [c, 0, k, x, 0, s, 0, y, -k, 0, c, z]; this.m = p ? Mesh.mul(p, m) : m; return this }
  push (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { let m = [cos(ry) * s, 0, sin(ry) * s, x, 0, s, 0, y, -sin(ry) * s, 0, cos(ry) * s, z]; if (rx) m = Mesh.mul(m, [1, 0, 0, 0, 0, cos(rx), -sin(rx), 0, 0, sin(rx), cos(rx), 0]); if (rz) m = Mesh.mul(m, [cos(rz), -sin(rz), 0, 0, sin(rz), cos(rz), 0, 0, 0, 0, 1, 0]); const p = this.stack.length ? this.stack[this.stack.length - 1] : null; if (p) m = Mesh.mul(p, m); this.stack.push(m); this.m = m; return this }
  pop () { this.stack.pop(); this.m = this.stack.length ? this.stack[this.stack.length - 1] : null; return this }
  static mul (a, b) { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o }
  pt (p) { const m = this.m; return m ? [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]] : p }
  dir (p) { const m = this.m; return m ? [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]] : p }
  vert (p, n, u, v, o) { const P = this.pt(p), N = this.dir(n), a = o.a, c = o.b || a; this.f.push(P[0], P[1], P[2], N[0], N[1], N[2], u, v); this.b.push(a[0] * 255, a[1] * 255, a[2] * 255, o.type || 0, c[0] * 255, c[1] * 255, c[2] * 255, o.mover || 0, o.id, (o.edge === undefined ? 1 : o.edge) * 255, o.group || 0, (o.tone === undefined ? .5 : o.tone) * 255); return this.n++ }
  poly (ps, o, uv, nrm) {
    o = { ...this.o, ...o }; if (!o.id) o.id = newId(); const n = nrm || V.norm(V.cross(V.sub(ps[1], ps[0]), V.sub(ps[2], ps[0]))), k = ps.map((p, j) => this.vert(p, Array.isArray(n[0]) ? n[j] : n, uv ? uv[j][0] : 0, uv ? uv[j][1] : 0, o)); for (let j = 2; j < k.length; j++) this.i.push(k[0], k[j - 1], k[j]); return this
  }
  slab (x0, y0, z0, x1, y1, z1, o = {}, skip = '') {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, q = o.cell || [1, 1], s = { ...o }; if (s.id !== 3) delete s.id; const t = { ...s, type: o.topType || (o.type === K.ashlar ? K.ashlar : 0), a: o.top || o.a || this.o.a, b: o.top || o.b || this.o.b }, uv = (a, b) => [[0, 0], [a / q[0], 0], [a / q[0], b / q[1]], [0, b / q[1]]]
    if (!skip.includes('f')) this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], s, uv(w, h)); if (!skip.includes('b')) this.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], s, uv(w, h)); if (!skip.includes('l')) this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], s, uv(d, h)); if (!skip.includes('r')) this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], s, uv(d, h)); if (!skip.includes('t')) this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], t, uv(w, d)); if (!skip.includes('d')) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], t, uv(w, d)); return this
  }
  grid (n, m, f, o, same = true, nrm, uvf) {
    const P = [], N = [], id = o.id || newId(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, p = f(u, v); P.push(p); if (nrm) N.push(nrm(u, v)); else { const e = 1e-3, a = V.sub(f(min(1, u + e), v), f(max(0, u - e), v)), b = V.sub(f(u, min(1, v + e)), f(u, max(0, v - e))); N.push(V.norm(V.cross(a, b))) } }
    const q = { ...this.o, ...o, id }, k = o.cell || [1, 1], b0 = this.n; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = uvf ? uvf(i / n, j / m, P[j * (n + 1) + i]) : [i / n * k[0], j / m * k[1]]; this.vert(P[j * (n + 1) + i], N[j * (n + 1) + i], t[0], t[1], q) } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; this.i.push(a, b, d, a, d, c) } return this
  }
  lathe (prof, seg, o = {}, cx = 0, cz = 0, arc = 1) {
    let cur = { ...o, id: o.id === 3 ? 3 : newId() }
    for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1, c] = prof[j]; if (c) cur = { ...cur, ...c, id: o.id === 3 ? 3 : newId() }; const q = { ...this.o, ...cur }, dy = y1 - y0, dr = r1 - r0, l = hypot(dy, dr) || 1, k = q.cell || [1, 1], b = this.n; for (let i = 0; i <= seg; i++) { const t = i / seg * TAU * arc, n = [cos(t) * dy / l, -dr / l, sin(t) * dy / l]; this.vert([cx + cos(t) * r0, y0, cz + sin(t) * r0], n, i / seg * k[0], 0, q); this.vert([cx + cos(t) * r1, y1, cz + sin(t) * r1], n, i / seg * k[0], k[1], q) } for (let i = 0; i < seg; i++) { const a = b + i * 2; this.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) } } return this
  }
  ball (x, y, z, r, seg, o = {}) { return this.grid(seg, seg >> 1, (u, v) => { const t = u * TAU, s = v * PI - PI / 2; return [x + cos(t) * cos(s) * r, y + sin(s) * r, z + sin(t) * cos(s) * r] }, o, true, (u, v) => { const t = u * TAU, s = v * PI - PI / 2; return [cos(t) * cos(s), sin(s), sin(t) * cos(s)] }) }
  disc (c, r, seg, o, right = [1, 0, 0], up = [0, 1, 0]) { const ps = [], uv = []; for (let i = 0; i < seg; i++) { const t = i / seg * TAU; ps.push(V.add(c, V.add(V.mul(right, cos(t) * r), V.mul(up, sin(t) * r)))); uv.push([cos(t), sin(t)]) } return this.poly(ps, o, uv) }
  tube (ps, r, seg, o, r1 = r) {
    const id = o.id || newId(), q = { ...this.o, ...o, id }, b = this.n, n = ps.length; let up = [0, 1, 0], l = 0; for (let j = 0; j < n; j++) { const d = V.norm(V.sub(ps[min(j + 1, n - 1)], ps[max(0, j - 1)])); if (abs(V.dot(up, d)) > .95) up = [1, 0, 0]; const a = V.norm(V.cross(up, d)), c = V.cross(d, a), R = mix(r, r1, j / (n - 1)); up = c; if (j) l += hypot(...V.sub(ps[j], ps[j - 1])); for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, m = V.add(V.mul(a, cos(t)), V.mul(c, sin(t))); this.vert(V.add(ps[j], V.mul(m, R)), m, i / seg, l, q) } } for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = b + j * (seg + 1) + i, c = a + seg + 1; this.i.push(a, c, a + 1, a + 1, c, c + 1) } return this
  }
  ring (c, R, r, o, a = [1, 0, 0], b = [0, 1, 0], s = 14, k = 6) { const ps = []; for (let i = 0; i <= s; i++) { const t = i / s * TAU; ps.push(V.add(c, V.add(V.mul(a, cos(t) * R), V.mul(b, sin(t) * R)))) } return this.tube(ps, r, k, o) }
  wire (ps, w = 1.6, o = {}) { const m = { ...this.o, ...o }; for (let j = 1; j < ps.length; j++) { const a = this.pt(ps[j - 1]), b = this.pt(ps[j]); this.w.push(...a, ...b, w, m.group || 0, m.mover || 0) } return this }
  leafs (list, o) {
    const q = { ...this.o, ...o, type: K.leaf, mover: MOVE.leaf }; for (const [p, c, s, a, b, id, col] of list) { q.id = id; if (col) { q.a = col[0]; q.b = col[1] } const n = V.sub(p, c), b0 = this.n; this.vert(V.add(p, V.add(V.mul(a, -s), V.mul(b, -s * .5))), n, -1, -1, q); this.vert(V.add(p, V.add(V.mul(a, s), V.mul(b, -s * .5))), n, 1, -1, q); this.vert(V.add(p, V.add(V.mul(a, s), V.mul(b, s * .5))), n, 1, 1, q); this.vert(V.add(p, V.add(V.mul(a, -s), V.mul(b, s * .5))), n, -1, 1, q); this.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3) } return this
  }
  pack (inst = [{ x: 0, y: 0, z: 0 }]) {
    const n = this.n, vb = new ArrayBuffer(n * 44), F = new Float32Array(vb), B = new Uint8Array(vb), f = this.f, b = this.b, I = new Float32Array(inst.length * 12), T = this.i, H = [], S = []
    for (let i = 0; i < n; i++) { for (let j = 0; j < 8; j++) F[i * 11 + j] = f[i * 8 + j]; for (let j = 0; j < 12; j++) B[i * 44 + 32 + j] = b[i * 12 + j] }
    for (let i = 0; i < T.length; i += 3) (HARD.has(b[T[i] * 12 + 3]) ? H : S).push(T[i], T[i + 1], T[i + 2])
    inst.forEach((q, i) => I.set([q.x, q.y || 0, q.z, q.s || 1, cos(q.ry || 0), sin(q.ry || 0), q.id === undefined ? i * 41 : q.id, q.ph === undefined ? i * 1.7 : q.ph, q.group === undefined ? -1 : q.group, q.delay === undefined ? -1 : q.delay, q.rad || 10, q.mid || 0], i * 12))
    const W0 = this.w, wn = W0.length / 9, w = new Float32Array(wn * inst.length * 10); let k = 0; inst.forEach((q, i) => { const c = cos(q.ry || 0) * (q.s || 1), s = sin(q.ry || 0) * (q.s || 1), t = (x, y, z) => [q.x + x * c + z * s, (q.y || 0) + y * (q.s || 1), q.z - x * s + z * c]; for (let j = 0; j < W0.length; j += 9) { w.set([...t(W0[j], W0[j + 1], W0[j + 2]), ...t(W0[j + 3], W0[j + 4], W0[j + 5]), W0[j + 6], q.group === undefined ? W0[j + 7] : q.group, W0[j + 8], q.ph === undefined ? i * 1.7 : q.ph], k); k += 10 } })
    this.f = this.b = this.i = this.w = null; return { vb, ib: n < 65536 ? Uint16Array.from(H.concat(S)) : Uint32Array.from(H.concat(S)), hard: H.length, soft: S.length, iv: I, inst: inst.length, wv: w, wires: wn * inst.length, verts: n }
  }
}

/* ---------- 通用零件：云、山包、礁石、彩旗、海鸥、建筑与船 ---------- */
const clouds = M => M
function cloudShapes (M, list, o, D = 1500) {
  for (const [az, el, s, seed] of list) { const R = rng(seed), id = newId(), c = [sin(az) * D, tan(el) * D, -cos(az) * D], r = [cos(az), 0, sin(az)], k = s * D, n = V.norm([-sin(az), .3, cos(az)]); [[-.62, -.05, .3], [-.3, .13, .4], [.08, .24, .46], [.45, .06, .36], [.74, -.08, .22], [-.02, -.1, .4], [.3, -.12, .34], [-.4, -.12, .32]].map(p => [p[0] + (R() - .5) * .14, p[1] + (R() - .5) * .1, p[2] * (.85 + .3 * R())]).forEach(([x, y, q], j) => { const ps = [], uv = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, X = x + cos(t) * q, Y = max(-.3, y + sin(t) * q * .82); ps.push(V.add(c, V.add(V.mul(r, X * k), V.add([0, Y * k, 0], V.mul(n, j * 1.5))))); uv.push([X, Y * 1.9]) } M.poly(ps, { ...o, id, type: K.cloud }, uv, n) }) } return M
}
const moundY = (m, X, Z) => { const a = (X - m[0]) / m[2], b = (Z - m[1]) / m[3], r = a * a + b * b; return r >= 1 ? -1 : m[4] * pow(1 - r, .85) * (1 + .13 * sin(X * .09 + m[5]) * sin(Z * .11 + m[5] * 2) + .06 * sin(X * .31 + m[5] * 3)) - .6 }
function mound (M, m, o, seg = 34) { return M.grid(seg, 12, (u, v) => { const t = u * TAU, r = pow(1 - v, .8) * .999, X = m[0] + cos(t) * m[2] * r, Z = m[1] + sin(t) * m[3] * r; return [X, moundY(m, X, Z), Z] }, { type: K.grass, ...o }) }
function boulder (M, x, y, z, r, seed, o) { const R = rng(seed), k = Array.from({ length: 40 }, () => .8 + .4 * R()), P = (i, j) => { const t = (i % 7) / 7 * TAU + seed, b = j / 4 * PI - PI / 2, q = r * k[(i % 7) * 5 + j]; return [x + cos(t) * cos(b) * q * 1.2, y + sin(b) * q * .8, z + sin(t) * cos(b) * q] }; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), q = { ...o, type: K.rock, edge: R() < .6 ? .8 : .25 }; if (j) M.poly([a, c, b], q); if (j < 3) M.poly([a, d, c], q) } return M }
function gulls (list, o) { const M = new Mesh(); for (const k of [1, -1]) M.grid(5, 1, (u, v) => [k * (.12 + u * 1.25), .12 + .34 * sin(u * 2.4), (v - .5) * (.42 - .3 * u) + u * .18], { ...o, ...pal('#ffffff', '#cfd3e8'), mover: MOVE.flag, cell: [1.4, 1] }, true, () => [0, 1, 0]); M.lathe([[.01, -.62], [.13, -.3], [.15, .1], [.04, .5]], 7, { ...o, ...pal('#ffffff', '#d9d4e4') }); return M.pack(list.map(([x, y, z, ph, ry = 0]) => ({ x, y, z, ph: ph * 2, ry, s: 1.1 }))) }

function pierced (M, x0, x1, y0, y1, holes, o, rv) {
  const id = o.id || newId(), W = { ...o, id }, q = o.cell || [1, 1], top = h => h.y + h.h + (h.arch ? h.w / 2 : 0), ys = [...new Set([y0, y1, ...holes.flatMap(h => h.arch ? [h.y, h.y + h.h, top(h)] : [h.y, top(h)])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b)
  const face = (a, c, b, d) => M.poly([[a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0]], W, [[a / q[0], c / q[1]], [b / q[0], c / q[1]], [b / q[0], d / q[1]], [a / q[0], d / q[1]]], [0, 0, 1])
  for (let k = 1; k < ys.length; k++) { const c = ys[k - 1], d = ys[k], m = (c + d) / 2, cut = holes.filter(h => h.y < m && top(h) > m).sort((a, b) => a.x - b.x); let x = x0; for (const h of cut) { if (h.x > x + 1e-4) face(x, c, h.x, d); x = h.x + h.w } if (x < x1 - 1e-4) face(x, c, x1, d) }
  for (const h of holes) {
    const D = h.d === undefined ? .35 : h.d, a = h.x, b = h.x + h.w, c = h.y, e = h.y + h.h, R = { ...o, ...(rv || {}), type: 0, id: newId(), tone: .62, edge: .8 }, G = { group: o.group, mover: o.mover, a: [.16, .2, .4], b: [.1, .12, .28], type: K.sash, ...h, id: newId() }; delete G.x; delete G.y; delete G.w; delete G.h; delete G.d
    M.poly([[a, c, 0], [a, c, -D], [a, e, -D], [a, e, 0]], R, null, [1, 0, 0]); M.poly([[b, c, -D], [b, c, 0], [b, e, 0], [b, e, -D]], R, null, [-1, 0, 0]); M.poly([[a, c, 0], [b, c, 0], [b, c, -D], [a, c, -D]], R, null, [0, 1, 0]); const nx = h.nx || 2, ny = h.ny || 3
    if (h.arch) { const r = h.w / 2, cx = a + r, n = 10, arc = i => { const t = PI - i / n * PI; return [cx + cos(t) * r, e + sin(t) * r] }, back = [[a, c, -D], [b, c, -D]], uv = [[0, 0], [nx, 0]]
      for (let i = 0; i < n; i++) { const p = arc(i), s = arc(i + 1), t = PI - (i + .5) / n * PI; M.poly([[p[0], p[1], 0], [p[0], p[1], -D], [s[0], s[1], -D], [s[0], s[1], 0]], R, null, [-cos(t), -sin(t), 0]); const k = i < n / 2 ? a : b; M.poly([[k, e + r, 0], [p[0], p[1], 0], [s[0], s[1], 0]], W, [[k / q[0], (e + r) / q[1]], [p[0] / q[0], p[1] / q[1]], [s[0] / q[0], s[1] / q[1]]], [0, 0, 1]) }
      for (let i = n; i >= 0; i--) { const p = arc(i); back.push([p[0], p[1], -D]); uv.push([(p[0] - a) / h.w * nx, (p[1] - c) / (h.h + r) * ny]) } M.poly(back, G, uv, [0, 0, 1])
    } else { M.poly([[a, e, 0], [a, e, -D], [b, e, -D], [b, e, 0]], R, null, [0, -1, 0]); M.poly([[a, c, -D], [b, c, -D], [b, e, -D], [a, e, -D]], G, [[0, 0], [nx, 0], [nx, ny], [0, ny]], [0, 0, 1]) }
  }
  return M
}
const row = (n, x0, x1, w, f) => Array.from({ length: n }, (_, i) => f(x0 + (x1 - x0) * (n === 1 ? .5 : i / (n - 1)) - w / 2, i))
function cornice (M, x0, x1, y, D, steps, o) { for (const [h, p, type] of steps) { M.slab(x0 - p, y, -D - p, x1 + p, y + h, p, { ...o, type: type || 0, cell: [.55, h] }, 'd'); y += h } return y }
function block (M, x0, x1, y0, y1, D, front, side, o, rv, back = true) {
  const cx = (x0 + x1) / 2, w = x1 - x0, id = newId(); M.push(cx, 0, 0); pierced(M, -w / 2, w / 2, y0, y1, front || [], { ...o, id }, rv).pop(); for (const s of [1, -1]) M.push(cx + s * w / 2, 0, -D / 2, s * PI / 2) && pierced(M, -D / 2, D / 2, y0, y1, side || [], { ...o, id: newId() }, rv).pop(); if (back) M.push(cx, 0, -D, PI) && pierced(M, -w / 2, w / 2, y0, y1, [], { ...o, id: newId() }).pop(); return M
}
function column (M, x, z, y0, h, r, o, seg = 14) { M.lathe([[r * 1.35, y0], [r * 1.35, y0 + r * .3], [r * 1.12, y0 + r * .5, {}], [r, y0 + r * .62], [r * .97, y0 + h * .4, { type: K.flute, cell: [18, 1] }], [r * .84, y0 + h - r * 1.1], [r * .95, y0 + h - r * .95, { type: 0 }], [r * 1.25, y0 + h - r * .5], [r * 1.25, y0 + h - r * .42]], seg, o, x, z); return M.slab(x - r * 1.35, y0 + h - r * .42, z - r * 1.35, x + r * 1.35, y0 + h, z + r * 1.35, o, 'd') }
const rail = (M, x0, x1, y, z, h, o) => { M.slab(x0, y, z - .16, x1, y + h * .16, z + .16, o); M.slab(x0, y + h * .16, z - .1, x1, y + h * .84, z + .1, { ...o, type: K.baluster, cell: [.34, h * .68] }, 'td'); return M.slab(x0, y + h * .84, z - .2, x1, y + h, z + .2, o) }

/* ---------- 船、帆船与船头马灯 ---------- */
function hull (M, q) {
  const { L = 15, B = 4.4, H = 2, rake = 2.2, rise = .85, c, o = {} } = q, sheer = u => H * (1 + rise * pow(u, 3.4) + .2 * pow(1 - u, 2.4)), Wd = u => u < .5 ? mix(.82, 1, sin(u * PI)) : 1 - pow((u - .5) / .5, 2.8)
  const P = (u, v, s) => { const k = ss(.45, 1, u), w = B / 2 * Wd(u) * mix(.34 + .66 * pow(v, .5), pow(v, .78), k); return [s * max(w, .002), mix(-1, sheer(u), v), L * (u - .5) + rake * pow(v, 1.5) * ss(.5, 1, u)] }
  const bands = [[0, .42, c.bottom, 1], [.42, .77, c.side, 4], [.77, .84, c.stripe, 1], [.84, 1, c.top, 2]]
  for (const s of [1, -1]) { for (const [a, b, col, n] of bands) M.grid(20, 2, (u, v) => P(u, mix(a, b, v), s), { ...o, ...col, type: K.plank, cell: [1, n] }); M.grid(3, 1, (u, v) => { const p = P(mix(.93, 1, u), mix(.82, 1, v), s); return [p[0] + s * .012, p[1], p[2] + .012] }, { ...o, ...c.nose })
    const run = (v, n = 20) => Array.from({ length: n + 1 }, (_, i) => P(i / n, v, s)); M.tube(run(1), .1, 5, { ...o, ...c.rail }); M.tube(run(.8), .075, 4, { ...o, ...c.rail }); M.tube(run(.44).slice(0, 18), .05, 4, { ...o, ...c.rail, edge: .6 })
    M.grid(16, 1, (u, v) => { const p = P(u * .97, 1, s); return [p[0] - s * min(.12, abs(p[0])), p[1] - .95 * v, p[2]] }, { ...o, ...c.inner, tone: .6 }) }
  M.tube([0, .2, .4, .6, .8, 1].map(v => { const p = P(1, v, 1); return [0, p[1], p[2]] }), .11, 6, { ...o, ...c.rail })
  M.grid(18, 1, (u, v) => { const p = P(u * .965, 1, 1); return [mix(-p[0], p[0], v), p[1] - .92, p[2]] }, { ...o, ...c.deck, type: K.plank }, true, () => [0, 1, 0], (u, v, p) => [p[2], p[0] / .27 + .5])
  const st = []; for (let i = 0; i <= 5; i++) st.push(P(0, i / 5, 1)); for (let i = 5; i >= 0; i--) st.push(P(0, i / 5, -1)); M.poly(st, { ...o, ...c.side, type: K.plank }, st.map(p => [p[0], p[1] * 2]), [0, 0, -1])
  const skin = (u, v, s) => { const p = P(u, v, s), a = V.norm(V.sub(P(min(1, u + .01), v, s), P(u - .01, v, s))), b = V.norm(V.sub(P(u, v + .01, s), P(u, v - .01, s))); let n = V.norm(V.cross(a, b)); if (n[0] * s < 0) n = V.mul(n, -1); return { p, n, a, b } }
  return { P, sheer, skin, deckY: u => P(u, 1, 1)[1] - .92, half: u => P(u, 1, 1)[0] }
}
function eye (H, u, v, r, s, o, M, open, shut) {
  const k = H.skin(u, v, s), at = (x, y, d) => V.add(k.p, V.add(V.mul(k.n, d), V.add(V.mul(k.a, x), V.mul(k.b, y)))), el = (cx, cy, rx, ry, d, q) => { const ps = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; ps.push(at(cx + cos(t) * rx, cy + sin(t) * ry, d)) } open.poly(ps, { ...o, ...q }, null, k.n) }
  el(0, 0, r * 1.5, r * 1.02, .06, pal('#ffffff', '#f2ead8')); el(r * .22, 0, r * .66, r * .7, .085, pal('#20232e', '#11131c')); el(r * .4, r * .22, r * .2, r * .2, .1, pal('#ffffff'))
  const n = 8, brow = i => { const t = mix(.12, .88, i / n) * PI, w = r * (.34 * sin(i / n * PI) + .06); return [at(-cos(t) * r * 1.9, sin(t) * r * 1.35 + r * .15, .07), at(-cos(t) * (r * 1.9 + w), sin(t) * (r * 1.35 + w) + r * .15 + w * .4, .07)] }, id = newId(); for (let i = 0; i < n; i++) { const [a, b] = brow(i), [c, d] = brow(i + 1); M.poly([a, c, d, b], { ...o, id, ...pal('#2f9e5a', '#1b6d47') }, null, k.n) }
  if (shut) { const ink = { ...o, ...pal('#2a2230', '#1a1420'), edge: 1, tone: .95 }, arc = t => at(-cos(t * PI) * r * 1.45, -sin(t * PI) * r * .62 + r * .12, .09); shut.tube(Array.from({ length: 13 }, (_, i) => arc(i / 12)), r * .1, 6, ink); for (const t of [.24, .5, .76]) { const p = arc(t); shut.tube([p, V.add(p, V.add(V.mul(k.b, -r * .42), V.mul(k.a, (t - .5) * r * .7)))], r * .07, 5, ink, r * .03) } }
  return { p: k.p, up: k.b, n: k.n }
}
const eyes = (M, H, u, v, r, o) => { for (const s of [1, -1]) eye(H, u, v, r, s, o, M, M) }
const flagOn = (M, x, y, z, w, h, o, dir = [0, 0, -1]) => M.grid(7, 3, (u, v) => { const t = 1 - .35 * u; return [x + dir[0] * u * w, y + (v - .5) * h * t, z + dir[2] * u * w] }, { ...o, cell: [w, 1] }, true, () => V.norm([dir[2], .15, -dir[0]]))

function sydneyBoat (M, s, o = {}, hero) { // 悉尼港帆船游艇：木壳、白船舱、高桅白帆与彩旗
  const R = rng(60 + s), C = hero ? hero.paint : [[pal('#1f7fb8', '#155a93'), pal('#c8392f', '#8f2438'), pal('#f4ead0', '#dcc8a0')], [pal('#28a79a', '#127078'), pal('#ff6a4a', '#c0303a'), pal('#fff6e4', '#e0d0b8')], [pal('#ff9a2e', '#d0601e'), pal('#2a5fb0', '#1c4286'), pal('#fff8e6', '#e6d6b4')], [pal('#3280d8', '#1a4ca8'), pal('#e8503a', '#a82a38'), pal('#fff4dc', '#e2cda8')], [pal('#e25a6a', '#a82a4a'), pal('#22537f', '#173a60'), pal('#f6ead2', '#d9c49c')]][s % 5], bob = hero ? o : { ...o, mover: MOVE.bob }, wood = pal('#c78d54', '#8e5a34'), white = pal('#fffaf0', '#e4d6c4')
  const H = hull(M, { o: bob, c: { bottom: C[1], side: C[0], stripe: C[2], top: C[0], nose: C[2], rail: wood, inner: C[2], deck: pal('#d8a972', '#a8784e') } }); if (hero) hero.eye = eye(H, .87, .66, .74, hero.side, bob, M, hero.open, hero.shut); else eyes(M, H, .9, .66, .36, bob)
  const L = 15, dk = H.deckY(.34)
  M.push(0, dk, -2.2); const w = 1.32; block(M, -w, w, 0, 1.95, 3.8, row(3, -.86, .86, .62, x => ({ x, y: .82, w: .62, h: .72, d: .08, nx: 1, ny: 1 })), row(3, -1.25, 1.25, .64, x => ({ x, y: .82, w: .64, h: .7, d: .08, nx: 1, ny: 1 })), { ...bob, ...white }); M.slab(-w - .24, 1.95, -4.05, w + .24, 2.12, .35, { ...bob, ...C[0] }).pop()
  if (o.plain) { // 远景帆船带一面简洁白帆
    M.tube([[0, dk + .2, .6], [0, dk + 8.6, .4]], .09, 6, { ...bob, ...wood }, .05)
    M.grid(6, 5, (u, v) => { const k = 1 - v; return [.28 * sin(u * PI) * k, dk + 1.5 + v * 6.9, .4 - u * 4.4 * k] }, { ...o, mover: MOVE.bobflag, ...pal('#fffef8', '#e6e8f6'), cell: [2, 2] }, true, () => [1, .1, 0])
    return H
  }
  const m1 = [0, H.deckY(.58), 1.4], mastH = 8.4; M.tube([m1, [0, m1[1] + mastH, 1.2]], .11, 7, { ...bob, ...wood }, .055); M.tube([[0, m1[1] + 1.4, 1.3], [0, m1[1] + 1.5, -3.6]], .08, 6, { ...bob, ...wood }, .05)
  M.wire([[0, m1[1] + mastH, 1.2], [0, H.sheer(1) + .1, L / 2 + 2]], 1.3, bob).wire([[0, m1[1] + mastH, 1.2], [0, dk + 2.2, -5.6]], 1.2, bob)
  const fl = { ...o, mover: hero ? MOVE.flag : MOVE.bobflag }, sailCol = hero ? pal('#fffdf6', '#f3e7d8') : pal('#fffaf0', '#dde6f8')
  // 主帆与前帆（微鼓迎风）
  M.grid(7, 6, (u, v) => { const k = 1 - v * .94, z = 1.2 - u * 4.5 * k, bulge = (hero ? -hero.side : 1) * .55 * sin(u * PI) * sin(v * PI * .92); return [bulge, m1[1] + 1.55 + v * (mastH - 1.8), z] }, { ...fl, ...sailCol, cell: [3, 4] }, true, () => [hero ? -hero.side : 1, .1, 0])
  M.grid(6, 5, (u, v) => { const k = 1 - v * .96, z = mix(1.4, 7.6, u * k), bulge = (hero ? -hero.side : 1) * .4 * sin(u * PI) * sin(v * PI * .9); return [bulge, m1[1] + 1.7 + v * (mastH - 2.3), z] }, { ...fl, ...C[2], cell: [2, 3] }, true, () => [hero ? -hero.side : 1, .1, 0])
  flagOn(M, 0, m1[1] + mastH - .2, 1.2, 1.6, .65, { ...fl, ...C[0] }, [.3, 0, -.95])
  for (const k of [1, -1]) for (const u of [.24, .46, .64]) { const p = H.skin(u, .7, k); M.ring(V.add(p.p, V.mul(p.n, .14)), .24, .09, { ...bob, ...pal('#3a4458', '#222836') }, p.a, p.b, 10, 5) }
  return H
}

function lantern (M, x, y, z, s, o) { // 船头黄铜航海马灯
  const red = pal('#e8402c', '#b3243a'), brass = pal('#f0b23c', '#b9762c'); M.push(x, y, z, .3, s)
  M.lathe([[.02, -.02], [.2, 0], [.21, .03], [.2, .11], [.13, .135], [.09, .15, brass], [.1, .19], [.115, .2]], 22, { ...o, ...red }); M.lathe([[.105, .2], [.15, .26], [.168, .33], [.155, .4], [.115, .47], [.105, .49]], 22, { ...o, ...pal('#ffe9a0', '#ffb23a'), type: K.glow }); M.lathe([[.13, .485], [.135, .51], [.1, .53, red], [.1, .57], [.15, .59], [.155, .61], [.09, .66], [.085, .7], [.04, .72]], 22, { ...o, ...brass })
  for (const k of [1, -1]) M.tube([[k * .19, .1, 0], [k * .245, .14, 0], [k * .25, .5, 0], [k * .235, .56, 0], [k * .15, .6, 0]], .017, 6, { ...o, ...red }); for (const h of [.27, .4]) M.ring([0, h, 0], .178, .006, { ...o, ...brass }, [1, 0, 0], [0, 0, 1], 18, 4); for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + .4; M.tube([.21, .27, .34, .41, .48].map((h, j) => [cos(t) * [.13, .178, .19, .176, .125][j], h, sin(t) * [.13, .178, .19, .176, .125][j]]), .006, 4, { ...o, ...brass }) }
  M.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * PI; return [cos(t) * .245, .52 + sin(t) * .42, 0] }), .01, 5, { ...o, ...brass }); return M.pop()
}

function tree (M, h, r, seed, c, o, n = 760) {
  const R = rng(seed), bark = { ...o, ...pal('#6b4a56', '#3d2a40'), type: K.rock, tone: .62 }, C = [0, h - r * .7, 0], lean = [(R() - .5) * .5, (R() - .5) * .3], knot = [lean[0], h * .36, lean[1]]; M.tube([[0, -.3, 0], [lean[0] * .3 + .06, h * .16, lean[1] * .4], knot], .27, 8, bark, .17); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * .7, e = [cos(a) * r * .66, h - r * (.62 + .3 * R()), sin(a) * r * .66], m = lerp3(knot, e, .5); m[1] -= .15; M.tube([[knot[0], knot[1] - .12, knot[2]], m, e], .125, 5, bark, .045); M.tube([m, [e[0] * .7 + (R() - .5), e[1] + .9 + R() * .7, e[2] * .7 + (R() - .5)]], .07, 4, bark, .025) }
  const id = newId(), puff = [], N = 13; for (let i = 0; i < N; i++) { const a = i * 2.4 + R() * .5, q = sqrt((i + .4) / N), p = [C[0] + lean[0] + cos(a) * r * .72 * q, C[1] + r * (.4 * (1 - q * q) + (R() - .5) * .2), C[2] + sin(a) * r * .72 * q], s = r * (.3 + .12 * R()), w = R() * 9; puff.push([p, s]); M.grid(14, 8, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, k = s * (1 + .09 * sin(t * 5 + w) * cos(b * 3 + w) + .07 * sin(t * 9 + b * 7 + w * 2) * cos(b)); return [p[0] + cos(t) * cos(b) * k, p[1] + sin(b) * k * .7, p[2] + sin(t) * cos(b) * k] }, { ...o, a: c[0], b: c[1], type: K.leafy, id, edge: .8, tone: .56 }) }
  const L = []; for (let i = 0; i < n; i++) { const [p, s] = puff[i % N], a = R() * TAU, b = Math.asin(R() * 1.86 - .9), d = [cos(a) * cos(b), sin(b) * .74, sin(a) * cos(b)], q = V.add(p, V.mul(d, s * (.98 + R() * .2))), t = V.norm([R() - .5, R() * .9 - .65, R() - .5]), w = V.norm(V.cross(t, V.add(d, [R() * .5, R() * .5, R() * .5]))), k = R(), low = clamp(.5 - d[1] * .7); L.push([q, C, r * (.036 + .036 * R()), t, w, 1 + (i * 37) % 250, k > .9 && c[3] ? [c[3], V.mix(c[3], c[1], .35)] : [V.mix(V.mix(c[0], c[2], k), c[1], low * .55), V.mix(c[0], c[1], .15 + .85 * R())]]) } M.leafs(L, { ...o, edge: .5 }); return C
}
function streetLamp (M, x, z, o) {
  const G = { ...o, ...pal('#3c4a5e', '#232c40') }, bulb = { ...pal('#fff3c4', '#ffd978'), type: K.glow }; M.lathe([[.36, 0], [.36, .22], [.22, .36, {}], [.18, .9], [.125, 1.05, {}], [.09, 1.2], [.07, 4.2], [.15, 4.3, {}], [.15, 4.42], [.06, 4.5, {}], [.05, 5.12], [.12, 5.2]], 10, G, x, z)
  for (const [dx, y] of [[-.64, 4.62], [.64, 4.62], [0, 5.25]]) { if (dx) M.tube([[x, 4.34, z], [x + dx * .5, 4.16, z], [x + dx * .95, 4.28, z], [x + dx, y - .06, z]], .036, 6, G); M.lathe([[.05, y - .1], [.15, y - .02], [.2, y + .06], [.29, y + .16, bulb], [.32, y + .32], [.26, y + .5], [.12, y + .6, G], [.1, y + .66], [.02, y + .84]], 14, G, x + dx, z) } return M
}

/* ---------- 悉尼歌剧院、海港大桥与港湾小屋 ---------- */
function sydneyShell (M, x, y, z, w, h, d, lean, o, glass) { // 悉尼歌剧院标志性雪白凸面球壳白帆（纯洁暖瓷白外凸壳面 + 底部内嵌暖金小拱窗）
  const id = newId(), shell = { ...o, ...pal('#ffffff', '#e4eef8'), tone: .16, id }, rim = { ...o, ...pal('#f4f6fc', '#cad8ec'), tone: .24, id: newId() }
  const dir = lean >= 0 ? 1 : -1, span = abs(lean)
  const at = (u, v, bulge = 1) => {
    const k = u * 2 - 1, arch = pow(max(0, 1 - k * k), .52), taper = pow(1 - v, .58)
    const sx = x + dir * span * w * pow(v, 1.12) + k * w * taper * .92
    const sy = y + h * (v * .98 + .1 * arch * (1 - v))
    const sz = z + (arch * d * .62 * bulge * (1 - v * .68)) + (1 - taper) * d * .08
    return [sx, sy, sz]
  }
  // 正面外凸洁白瓷帆 + 背面封闭壳体，确保任何视角都呈现莹白饱满贝壳轮廓！
  M.grid(16, 12, (u, v) => at(u, v, 1), shell)
  M.grid(16, 12, (u, v) => at(1 - u, v, -.28), rim)
  if (glass) { // 仅在帆脚开口下缘 36% 处内嵌暖琥珀小玻璃拱，绝不遮盖雪白主帆！
    const gx = x - dir * w * .28, gw = w * .48, gh = h * .34, gz = z + d * .26
    const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * PI; return [gx + cos(t) * gw, y + sin(t) * gh, gz] })
    M.poly([[gx - gw, y, gz], [gx + gw, y, gz], ...pts], { ...o, ...pal('#ffe28a', '#c88446'), type: K.glow, edge: .5, id: newId() }, null, [0, 0, 1])
  }
}
function sydneyOperaHouse (M, o) { // 悉尼歌剧院：花岗岩台阶基座 + 横向排开的三组交错洁白大帆贝壳（侧正三分视角纯白立体剪影）
  const base = { ...o, ...pal('#efe0cc', '#c2a696'), type: K.ashlar, cell: [2, 1] }, warm = { ...o, ...pal('#e4ccb2', '#b09282') }
  M.slab(-18.5, -2, -10, 18.5, 2.2, 10, base).slab(-16, 2.2, -8.5, 16, 4.0, 8.5, warm)
  for (let i = 0; i < 5; i++) M.slab(-12.5 + i * .6, 2.2 + i * .36, 8.5, 12.5 - i * .6, 2.56 + i * .36, 11.8 - i * .5, base)
  // 左音乐厅群（3 座高耸向左扬起白帆 + 1 座向右反拱帆）
  sydneyShell(M, -11.4, 3.8, -.8, 4.6, 11.4, 5.4, -.72, o, false)
  sydneyShell(M, -7.8, 3.8, .4, 5.2, 14.8, 6.4, -.78, o, true)
  sydneyShell(M, -3.6, 3.8, 1.4, 5.6, 17.6, 7.2, -.82, o, true)
  sydneyShell(M, 0.2, 3.8, 2.0, 4.2, 10.8, 5.6, .68, o, true)
  // 右歌剧厅群（3 座高耸白帆 + 反拱帆）
  sydneyShell(M, 4.2, 3.8, -.2, 4.6, 12.2, 5.8, -.76, o, true)
  sydneyShell(M, 7.8, 3.8, .8, 5.0, 15.2, 6.6, -.80, o, true)
  sydneyShell(M, 11.4, 3.8, 1.8, 3.8, 9.6, 5.0, .66, o, true)
  // 前方贝尼朗餐厅双小帆
  sydneyShell(M, -1.6, 3.8, 5.8, 3.4, 7.4, 4.4, -.65, o, true)
  sydneyShell(M, 4.4, 3.8, 5.8, 3.0, 6.4, 4.0, -.62, o, true)
  return M
}
function harbourBridge (M, o) { // 悉尼海港大桥：四座花岗岩桥塔 + 标志性钢铁大抛物线拱
  const st = { ...o, ...pal('#e6d2b8', '#a89288'), type: K.ashlar, cell: [4, 2] }, steel = { ...o, ...pal('#7c90b4', '#4a5a82') }, deck = { ...o, ...pal('#607094', '#384468') }
  const S = 74, Y0 = 18, H1 = 36, H2 = 25, Z0 = -245
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (S + 5), z = Z0 + sz * 7; M.slab(x - 4.4, -4, z - 3.6, x + 4.4, Y0 + 23, z + 3.6, st); M.slab(x - 4.8, Y0 + 23, z - 4, x + 4.8, Y0 + 25.5, z + 4, st)
    M.slab(x - 2.6, Y0 + 25.5, z - 2.2, x + 2.6, Y0 + 28, z + 2.2, st)
  }
  M.slab(-S - 64, Y0 - 2.2, Z0 - 9, S + 64, Y0 + 1.2, Z0 + 9, deck)
  const N = 26, topY = x => Y0 + H1 * (1 - pow(x / S, 2)) + 3.2, botY = x => Y0 - 2 + H2 * (1 - pow(x / S, 2))
  for (const sz of [-1, 1]) {
    const z = Z0 + sz * 7.2, upPts = [], loPts = []
    for (let i = 0; i <= N; i++) { const x = mix(-S, S, i / N); upPts.push([x, topY(x), z]); loPts.push([x, botY(x), z]) }
    M.tube(upPts, 1.05, 6, steel).tube(loPts, 1.15, 6, steel)
    for (let i = 1; i < N; i++) {
      const a = upPts[i], b = loPts[i], c = upPts[i + 1], d = loPts[i + 1]
      M.wire([a, b], 2.2, o).wire([a, d], 1.6, o).wire([b, c], 1.6, o)
      if (b[1] > Y0 + 1) M.wire([b, [b[0], Y0, z]], 1.4, o)
    }
  }
  for (let i = 2; i < N - 1; i += 2) { const x = mix(-S, S, i / N); M.wire([[x, topY(x), Z0 - 7.2], [x, topY(x), Z0 + 7.2]], 1.8, o) }
  return M
}
function coastalVilla (M, w, d, fl, seed, o) { // 港湾彩色坡屋顶小屋
  const R = rng(seed), h = fl * 2.9, st = [pal('#fff2dc', '#dcc4aa'), pal('#ffdcc0', '#d0a288'), pal('#e6f2f6', '#b0c6d8')][seed % 3], S = { ...o, ...st, type: K.ashlar, cell: [1.4, .9] }, holes = (n, w) => Array.from({ length: fl }, (_, f) => row(n, -w / 2 + 1.1, w / 2 - 1.1, .95, (x, i) => ({ x, y: f * 2.9 + (f || i ? 1.15 : .02), w: .95, h: f || i ? 1.05 : 2.05, d: .26, nx: 2, ny: 2, ...(f || i ? {} : { type: K.plank, a: rgb('#3a6a98'), b: rgb('#20406a') }) }))).flat(), n = max(2, Math.round(w / 2.1)), m = max(1, Math.round(d / 2.6))
  block(M, -w / 2, w / 2, 0, h, d, holes(n, w), holes(m, d).map(q => ({ ...q, type: K.sash, h: 1.05, y: q.y < .5 ? 1.15 : q.y })), S, pal('#e8d4bc', '#b89a84'))
  const ov = .42, rh = 1.2 + d * .08, x0 = -w / 2 - ov, x1 = w / 2 + ov, z0 = -d - ov, z1 = ov, cz = -d / 2, rx = max(.4, w / 2 - d / 2 * .85), T = { ...o, ...(R() < .5 ? pal('#e86c48', '#b03c38') : pal('#4882b8', '#2a5088')), type: K.tile }, A = [-rx, h + rh, cz], B = [rx, h + rh, cz], y = h - .1
  M.poly([[x0, y, z1], [x1, y, z1], B, A], T, [[0, 0], [w, 0], [w / 2 + rx, d / 2], [w / 2 - rx, d / 2]]).poly([[x1, y, z0], [x0, y, z0], A, B], T, [[0, 0], [w, 0], [w / 2 + rx, d / 2], [w / 2 - rx, d / 2]]).poly([[x0, y, z0], [x0, y, z1], A], T, [[0, 0], [d, 0], [d / 2, w / 2 - rx]]).poly([[x1, y, z1], [x1, y, z0], B], T, [[0, 0], [d, 0], [d / 2, w / 2 - rx]])
  return M
}

/* ==================== 纽约地标：大都会钟楼、自由女神像、帝国大厦、克莱斯勒、世贸与布鲁克林大桥 ==================== */
const STONE = { warm: pal('#efcfa0', '#cf9f78'), pale: pal('#f3e4c8', '#d6b79e'), grey: pal('#e0cdb8', '#b59a92'), red: pal('#d98a62', '#a8564a') }, COPPER = pal('#3fae96', '#1f7a78'), GLASS = pal('#2b3a66', '#1a2346')
const clockFace = (M, c, r, right, n, o) => { const up = [0, 1, 0], f = d => V.add(c, V.mul(n, d)); M.disc(f(.02), r * 1.16, 40, { ...o, ...pal('#ffd25a', '#c98828'), type: K.gilt }, right, up).disc(f(.1), r * 1.06, 40, { ...o, ...pal('#3a3248', '#201c2e') }, right, up).disc(f(.16), r, 40, { ...o, ...pal('#fffbe9', '#ffe9b4'), type: K.clock }, right, up) }

function nyClockTower (M0, o, T) { // 纽约大都会风格大钟楼（左岸敲钟主角）
  let M = M0
  const S = { ...o, ...STONE.pale, type: K.ashlar, cell: [1.7, .85] }, P = { ...o, ...STONE.warm }, D = 26, rv = pal('#d4a880', '#a0725e'), gold = { ...o, ...pal('#ffd458', '#c88a28'), type: K.gilt }
  block(M, -17, 17, 0, 9.3, D, [{ x: -9.8, y: .7, w: 19.6, h: 7.2, d: 3.6, type: K.panel, nx: 5, ny: 2, a: rgb('#4a4264'), b: rgb('#2c2444') }, ...[-14.4, 12.8].map(x => ({ x, y: 2.6, w: 1.6, h: 3.4, arch: 1, nx: 2, ny: 4 }))], row(5, -10, 10, 1.7, x => ({ x, y: 2.6, w: 1.7, h: 3.4, nx: 2, ny: 4 })), S, rv, false)
  for (const x of [-5.9, -2, 2, 5.9]) column(M, x, -.95, .7, 7.2, .82, P, 18); M.slab(-10.6, 0, -.6, 10.6, .35, 1.3, P).slab(-10.2, .35, -.6, 10.2, .7, .75, P)
  let y = cornice(M, -17, 17, 9.3, D, [[.45, .18], [.3, .5], [.22, .8]], P)
  block(M, -17, 17, y, 14.4, D, row(7, -13.6, 13.6, 2, x => ({ x, y: 10.9, w: 2, h: 2.6, arch: 1, nx: 2, ny: 3 })), row(5, -10, 10, 1.9, x => ({ x, y: 10.9, w: 1.9, h: 2.6, nx: 2, ny: 3 })), S, rv, false); y = cornice(M, -17, 17, 14.4, D, [[.3, .22], [.28, .75]], P); rail(M, -11.6, 11.6, y, .55, 1.05, P)
  const strip = (x, w) => ({ x, y: 16.1, w, h: 14.4, d: .8, type: K.panel, nx: 1, ny: 4, a: rgb('#394872'), b: rgb('#7a6868') }), xs = [-14.1, -8.6, -4.3, 0, 4.3, 8.6, 14.1]
  block(M, -17, 17, y, 31.4, D, xs.map(x => strip(x - 1.15, 2.3)), row(5, -10, 10, 2, x => strip(x, 2)), S, rv, false); for (const x of [-10.9, -6.45, -2.15, 2.15, 6.45, 10.9]) M.slab(x - .42, 15, 0, x + .42, 31, .32, S, 'bd')
  y = cornice(M, -17, 17, 31.4, D, [[.4, .25], [1.5, .12, K.panel], [.3, .4], [.5, .55, K.dentil], [.35, 1.35], [.4, 1.75]], P)
  M.push(0, 0, -1.4); block(M, -15.6, 15.6, y, y + 3.2, D - 2.8, row(9, -9, 9, 1.1, x => ({ x, y: y + .9, w: 1.1, h: 1.4 })), row(6, -9, 9, 1.1, x => ({ x, y: y + .9, w: 1.1, h: 1.4 })), S, rv); const y1 = cornice(M, -15.6, 15.6, y + 3.2, D - 2.8, [[.3, .3], [.25, .55]], P); rail(M, -9.6, 9.6, y1, .1, 1, P); M.pop()
  M.push(0, 0, -D / 2); const tier = (w, a, b, h1, hs) => { M.push(0, 0, w); block(M, -w, w, a, b, w * 2, h1, h1, S, rv); const t = hs ? cornice(M, -w, w, b, w * 2, hs, P) : b; M.pop(); return t }
  let t = tier(8.4, y, y + 6.2, row(5, -6, 6, 1.1, x => ({ x, y: y + 3.2, w: 1.1, h: 1.6, arch: 1 })), [[.35, .3], [.3, .7]])
  if (T) { M = T; M.push(0, 0, -D / 2) }
  const a = t; t = tier(5.9, a, a + 9.4, row(5, -3.3, 3.3, .85, x => ({ x, y: a + 2.6, w: .85, h: 4.6, arch: 1, d: .9, nx: 1, ny: 5 })), [[.35, .25], [.3, .5, K.dentil], [.35, .85]])
  const b = t, cy = b + 5.3; t = tier(5.1, b, b + 10.6, [], [[.4, .3], [.35, .55, K.dentil], [.35, 1], [.3, .7]]); for (const [n, r] of [[[0, 0, 1], [1, 0, 0]], [[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]], [[0, 0, -1], [-1, 0, 0]]]) { const c = [n[0] * 5.1, cy, n[2] * 5.1]; clockFace(M, c, 3.5, r, n, o) }
  const c0 = t; t = tier(4.1, c0, c0 + 5.4, row(3, -2.1, 2.1, 1.2, x => ({ x, y: c0 + 1, w: 1.2, h: 2.6, arch: 1, d: 1.2, nx: 1, ny: 3 })), [[.3, .25], [.3, .6]])
  M.lathe([[4.3, t], [3.5, t + 2.4], [1.6, t + 6.6], [.45, t + 9.4], [.6, t + 9.8], [.08, t + 11.4]], 4, { ...o, ...gold }); M.ball(0, t + 11.7, 0, .55, 12, { ...o, ...pal('#fff4b0', '#ffbc38'), type: K.glow }); M.wire([[0, t + 11.8, 0], [0, t + 17.5, 0]], 3, o); flagOn(M, 0, t + 16.5, 0, 3.2, 1.7, { ...o, mover: MOVE.flag, ...pal('#2f7cf4', '#1842a8') }, [.9, 0, .43]); M.pop(); if (T) M0.pop(); return { cy, face: 5.1, top: t, base: a, mid: -D / 2 }
}

function classic (M, q, o) {
  const { W = 22, D = 20, floors = 5, bays = 7, st = STONE.pale, top = 0, arch = 0, giant = 0 } = q, S = { ...o, ...st, type: K.ashlar, cell: [1.7, .85] }, P = { ...o, ...st }, rv = pal('#c9a183', '#96705f'), x = W / 2 - W / bays / 2, ww = W / bays * .44
  block(M, -W / 2, W / 2, 0, 5.8, D, row(bays, -x, x, W / bays * .6, a => ({ x: a, y: .5, w: W / bays * .6, h: 3, arch: 1, d: .8, nx: 2, ny: 4, a: rgb('#3a3350'), b: rgb('#241f38') })), row(4, -D * .36, D * .36, 1.7, a => ({ x: a, y: 1, w: 1.7, h: 2.6, arch: 1, d: .6 })), S, rv, false); let y = cornice(M, -W / 2, W / 2, 5.8, D, [[.35, .2], [.3, .6]], P); const y0 = y, H = floors * 3.9
  const f = (n, x, w) => Array.from({ length: floors }, (_, j) => row(n, -x, x, w, a => ({ x: a, y: y0 + .85 + j * 3.9, w, h: arch && j === floors - 1 ? 1.7 : 2.35, arch: arch && j === floors - 1 ? 1 : 0, d: .4, nx: 2, ny: 3 }))).flat(); block(M, -W / 2, W / 2, y, y + H, D, f(bays, x, ww), f(5, D * .38, 1.4), S, rv, false)
  if (giant) for (let i = 0; i <= bays; i++) { const a = -W / 2 + W / bays * i; if (i && i < bays) column(M, a, .05, y, H - .2, .55, P, 10) } else for (let j = 1; j < floors; j++) M.slab(-W / 2 - .12, y + j * 3.9 - .1, -.2, W / 2 + .12, y + j * 3.9 + .15, .22, P, 'b'); for (const s of [-1, 1]) M.slab(s * W / 2 - (s > 0 ? 1.1 : 0), y, 0, s * W / 2 + (s > 0 ? 0 : 1.1), y + H, .3, S, 'bd')
  y = cornice(M, -W / 2, W / 2, y + H, D, [[.45, .15], [.4, .45, K.dentil], [.35, 1.1], [.35, 1.45]], P); rail(M, -W / 2 + .3, W / 2 - .3, y, -.25, 1.2, P)
  if (top === 1) for (const s of [-1, 1]) { M.lathe([[2.5, y], [2.5, y + 4, { type: K.ashlar, cell: [8, 4] }], [2.9, y + 4.3, { type: 0 }], [2.4, y + 4.5, COPPER], [2.1, y + 6], [1.2, y + 7.2], [.3, y + 7.8], [.02, y + 10]], 18, { ...S }, s * (W / 2 - 2.9), -3) } else if (top === 2) { M.push(0, 0, -5); block(M, -4, 4, y, y + 5.4, 8, [{ x: -1.3, y: y + 1, w: 2.6, h: 2, arch: 1, d: .7 }], [], S, rv); const t = cornice(M, -4, 4, y + 5.4, 8, [[.3, .3], [.3, .6]], P); M.lathe([[4.2, t], [3.9, t + 1.6], [2.6, t + 3.4], [.8, t + 4.6], [.05, t + 7]], 4, { ...o, ...COPPER, type: K.tile, cell: [4, 1] }, 0, -4).pop() } else if (top === 3) { M.push(0, 0, -1.6); block(M, -W / 2 + 1.6, W / 2 - 1.6, y, y + 3.6, D - 3.2, row(bays, -x + 1.4, x - 1.4, 1.3, a => ({ x: a, y: y + .9, w: 1.3, h: 1.6 })), [], S, rv); cornice(M, -W / 2 + 1.6, W / 2 - 1.6, y + 3.6, D - 3.2, [[.3, .35]], P); M.pop() } return y
}
function flatiron (M, o) { // 纽约经典阶梯顶红砖老楼
  const S = { ...o, ...pal('#e29a74', '#a85a4a'), type: K.brick, cell: [1.5, .7] }, P = { ...o, ...pal('#f2d6b4', '#c49a80') }, rv = pal('#b8745c', '#7e4a44'), W = 23, D = 36
  block(M, -W / 2, W / 2, 0, 7.2, D, row(4, -7.8, 7.8, 3, x => ({ x, y: .5, w: 3, h: 3.6, arch: 1, d: 1, nx: 3, ny: 4, a: rgb('#3a3350'), b: rgb('#241f38') })), row(7, -14, 14, 2.5, x => ({ x, y: .8, w: 2.5, h: 3.4, arch: 1, d: .8 })), S, rv, false); let y = cornice(M, -W / 2, W / 2, 7.2, D, [[.4, .25], [.3, .6]], P); const f = (n, x) => Array.from({ length: 8 }, (_, j) => row(n, -x, x, 1.5, a => ({ x: a, y: y + 1 + j * 3.7, w: 1.5, h: 2.1, d: .4, nx: 2, ny: 2 }))).flat()
  block(M, -W / 2, W / 2, y, y + 30.5, D, f(5, 7.8), f(8, 15), S, rv, false); y = cornice(M, -W / 2, W / 2, y + 30.5, D, [[.45, .3], [.4, .5, K.dentil], [.4, 1.2]], P); rail(M, -W / 2, W / 2, y, .1, 1.2, P)
  M.slab(-7, y, -28, 7, y + 7, -6, P).slab(-4.2, y + 7, -24, 4.2, y + 13, -10, P); M.lathe([[3.6, y + 13], [.2, y + 23]], 4, { ...o, ...COPPER }, 0, -17)
}
function nyTaxi (M, o) { // 纽约经典黄色出租车
  const yel = { ...o, ...pal('#ffd22a', '#e89614') }, win = { ...o, ...pal('#3a4a78', '#222c50'), type: K.glass }, tire = { ...o, ...pal('#2e2c3a', '#181622') }
  M.slab(-1.05, .36, -2.5, 1.05, 1.08, 2.5, yel).slab(-.92, 1.08, -1.25, .92, 1.68, 1.05, win).slab(-.95, 1.66, -1.28, .95, 1.76, 1.08, yel)
  M.slab(-.32, 1.76, -.18, .32, 1.98, .18, { ...o, ...pal('#fff8c4', '#ffd84a'), type: K.glow })
  for (const sx of [-1, 1]) for (const sz of [-1.5, 1.5]) M.ball(sx * 1.02, .38, sz, .36, 10, tire)
}

function statueOfLiberty (M, o, B1 = M, B2 = M) { // 自由女神像：方形古典花岗岩高台座 + 铜绿褶皱长袍 + 真实朝向（右手举火炬在观者左侧 -x，左手抱法典在观者右侧 +x）+ 雕琢面庞七芒皇冠(B1) + 金色火炬(B2)
  const stone = { ...o, ...pal('#f2e6d4', '#bca89a'), type: K.ashlar, cell: [10, 4] }, trim = { ...o, ...pal('#faf2e4', '#cbb6a4') }, copper = { ...o, ...pal('#52dcc4', '#1d8a88') }, darkCop = { ...o, ...pal('#2f9e94', '#145e66') }, robe = { ...copper, type: K.flute, cell: [16, 1] }, gold = { ...o, ...pal('#ffdf58', '#e0961e'), type: K.gilt }, flameC = { ...o, ...pal('#fff6a8', '#ff9a24'), type: K.glow }
  // 经典方形新古典花岗岩基座 + 星堡底座 + 四面柱廊
  M.lathe([[56, 0], [52, 22, stone], [46, 24, trim]], 11, stone)
  M.slab(-34, 22, -34, 34, 48, 34, stone).slab(-36, 48, -36, 36, 52, 36, trim)
  M.slab(-26, 52, -26, 26, 126, 26, stone).slab(-29, 126, -29, 29, 134, 29, trim).slab(-24, 134, -24, 24, 146, 24, stone)
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; M.push(sin(a) * 26, 0, cos(a) * 26, a); for (const x of [-16, -6, 6, 16]) column(M, x, 1.5, 96, 28, 2.2, trim, 8); M.pop() }
  // 铜绿长袍主体与斜披肩
  M.lathe([[25, 146], [26, 158, robe], [23, 192], [19, 226], [22, 250], [15, 266, copper], [9.5, 274]], 28, robe)
  // 左臂（观者右侧 +x）稳托《独立宣言》法典铭牌
  M.tube([[16, 250, 6], [26, 232, 12], [22, 214, 18]], 6.4, 12, copper, 5.0)
  M.push(23, 224, 21, -.35, 1, -.18, -.22); M.slab(-11, -15, -2.6, 11, 15, 2.6, { ...copper, ...pal('#68e4d0', '#249892') }); M.slab(-9, -12, 2.6, 9, 12, 3.3, { ...o, ...pal('#e6fff8', '#90dcd4') }); for (const ly of [-7, -2, 3, 8]) M.slab(-6.5, ly, 3.3, 6.5, ly + 1.2, 3.7, darkCop); M.pop()
  // 古典雕塑面庞、波浪卷发与七芒放射皇冠（B1，庄严雕塑感，无滑稽圆点五官）
  B1.ball(0, 283, 2, 13.0, 22, copper)
  for (const s of [-1, 1]) { B1.ball(s * 12.4, 281, -1, 5.0, 10, darkCop); B1.ball(s * 10.6, 275, -2, 4.2, 10, darkCop) } // 古典波浪发髻
  B1.tube([[-6.5, 286.2, 13.2], [0, 286.8, 14.4], [6.5, 286.2, 13.2]], 1.0, 6, copper, .9) // 典雅雕塑眉弓
  B1.tube([[0, 286.5, 14.2], [0, 281.2, 16.2]], 1.35, 6, copper, .85) // 挺直古典鼻梁
  B1.tube([[-2.8, 278.0, 14.2], [0, 277.6, 14.8], [2.8, 278.0, 14.2]], .55, 6, copper) // 沉静雕塑唇线
  B1.lathe([[14, 288], [16.2, 294, copper], [14.8, 298]], 22, copper, 0, 2)
  for (let i = 0; i < 7; i++) { const a = mix(-1.2, 1.2, i / 6), dx = sin(a), dy = cos(a); B1.tube([[dx * 12, 292 + dy * 5, 5], [dx * 34, 295 + dy * 30, 7]], 2.2, 7, copper, .35) }
  // 高举的右臂（观者左侧 -x，100% 还原真实自由女神右手高举火炬！）
  M.tube([[-16, 252, 2], [-25, 286, 5], [-30, 320, 7], [-31, 346, 8]], 6.4, 14, copper, 4.4)
  // 金色火炬与熊熊火焰（B2）
  B2.lathe([[6, 344], [11.5, 354, copper], [14.8, 359, gold], [10, 362], [7, 366]], 20, copper, -31, 8)
  B2.grid(18, 12, (u, v) => { const t = u * TAU, q = pow(sin(PI * pow(v, .62)), .88) * (1 - .25 * v); return [-31 + cos(t) * 11.8 * q, 363 + 40 * v, 8 + sin(t) * 11.8 * q] }, flameC)
  B2.ball(-31, 378, 8, 9.8, 16, { ...o, ...pal('#fffbe0', '#ffd448'), type: K.glow })
}
function empireState (M, o) { // 帝国大厦：经典多层阶梯退台 + 艺术装饰尖塔
  const S = { ...o, ...pal('#f2dec2', '#b89da4'), type: K.glass, cell: [4, 5] }, T = { ...o, ...pal('#fff0d8', '#d0b4a8') }, G = { ...o, ...pal('#ffd86a', '#c88c3a'), type: K.gilt }
  const tiers = [[54, 0, 60], [42, 60, 150], [32, 150, 360], [23, 360, 440], [16, 440, 490], [10, 490, 526]]
  for (const [w, y0, y1] of tiers) { M.slab(-w, y0, -w * .72, w, y1, w * .72, S); M.slab(-w - 1, y1, -w * .72 - 1, w + 1, y1 + 3, w * .72 + 1, T) }
  M.lathe([[8, 526], [6.5, 558, T], [5, 560, G], [2.2, 586, T], [.4, 640]], 16, T)
}
function chryslerBldg (M, o) { // 克莱斯勒大厦：标志性弧形放射状银白阶梯尖顶
  const S = { ...o, ...pal('#e6e2f2', '#9ea0c6'), type: K.glass, cell: [3.6, 4.4] }, C = { ...o, ...pal('#ffffff', '#c6d0ee'), type: K.flute, cell: [16, 1] }
  M.slab(-38, 0, -34, 38, 70, 34, S).slab(-28, 70, -26, 28, 340, 26, S)
  let y = 340; for (let i = 0; i < 6; i++) { const r = 27 - i * 4.1, h = 22 - i * 1.4; M.lathe([[r, y], [r * .92, y + h * .55, C], [r * .68, y + h]], 16, C); y += h * .88 }
  M.lathe([[3.6, y], [.4, y + 66]], 12, C)
}
function oneWTC (M, o) { // 世贸中心一号楼：八面交错水晶玻璃尖碑
  const G = { ...o, ...pal('#86dcf6', '#3d7cd8'), type: K.glass, cell: [16, 28] }, T = { ...o, ...pal('#d6f0ff', '#86b4e6') }
  M.slab(-34, 0, -34, 34, 62, 34, { ...o, ...pal('#c0d6ee', '#7692c0'), type: K.flute, cell: [24, 1] })
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4, b = a + PI / 2, m = (a + b) / 2, R0 = 46, R1 = 31
    M.poly([[cos(a) * R0, 62, sin(a) * R0], [cos(b) * R0, 62, sin(b) * R0], [cos(m) * R1, 456, sin(m) * R1]], G, [[0, 0], [18, 0], [9, 64]])
    M.poly([[cos(b) * R0, 62, sin(b) * R0], [cos(m + PI / 2) * R1, 456, sin(m + PI / 2) * R1], [cos(m) * R1, 456, sin(m) * R1]], { ...G, ...pal('#a8eaf8', '#5294e4') }, [[9, 0], [18, 64], [0, 64]])
  }
  M.lathe([[22, 456], [22, 466, T], [4, 468], [1.2, 548]], 16, T)
}
function brooklynBridge (M, o) { // 布鲁克林大桥：双哥特尖拱花岗岩桥塔与斜拉索
  const st = { ...o, ...pal('#ebd3b4', '#a88c7e'), type: K.ashlar, cell: [4, 2] }, dk = { ...o, ...pal('#5e6480', '#383c54') }
  M.slab(-130, 14, -14, 130, 18, 14, dk)
  for (const x of [-56, 56]) {
    M.push(x, 0, 0)
    M.slab(-12, 0, -16, -5.5, 58, 16, st).slab(-2.5, 0, -16, 2.5, 58, 16, st).slab(5.5, 0, -16, 12, 58, 16, st)
    M.slab(-12.8, 48, -16.8, 12.8, 62, 16.8, st)
    M.pop()
  }
  for (const z of [-13, 13]) {
    const mid = Array.from({ length: 17 }, (_, i) => { const u = i / 16; return [mix(-56, 56, u), 58 - 32 * 4 * u * (1 - u), z] })
    M.tube(mid, .9, 5, { ...o, ...pal('#c6c8d8', '#7880a0') })
    for (let i = 1; i < 16; i += 2) M.wire([mid[i], [mid[i][0], 18, z]], 1.4, o)
    for (const s of [-1, 1]) {
      const side = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [s * mix(56, 130, u), mix(58, 18, pow(u, .82)), z] })
      M.tube(side, .85, 5, { ...o, ...pal('#c6c8d8', '#7880a0') })
    }
  }
}
function skyscraper (M, s, o) {
  const R = rng(200 + s), g = [pal('#5fb7d8', '#2f5fb0'), pal('#7f8fe8', '#4a4bb0'), pal('#e6be98', '#a67c72'), pal('#a98aea', '#6248b0'), pal('#f0b48a', '#b9707a'), pal('#6fa8f0', '#3458b8')][s % 6], h = 95 + 140 * R(), w = 15 + 10 * R(), d = 13 + 9 * R(), G = { ...o, ...g, type: K.glass, cell: [2.6, 4] }, t = s % 8, P = { ...o, ...pal('#efe0d2', '#baa2b4') }; M.slab(-w * 1.35, 0, -d * 1.3, w * 1.35, 14, d * 1.3, { ...G, cell: [4, 5] })
  if (t === 1 || t === 5) { M.lathe([[w, 14], [w, h, { type: K.glass, cell: [30, h / 4.4] }], [w * 1.04, h + 1.5, P], [w * .7, h + 3], [w * .7, h + 12, { type: K.glass, cell: [20, 3] }], [w * .3, h + 16, P], [.4, h + 34]], 28, G) } else if (t === 2) { const k = 22; M.poly([[-w, 14, d], [w, 14, d], [w, h + k, d], [-w, h, d]], G, [[0, 0], [w / 1.3, 0], [w / 1.3, (h + k) / 4], [0, h / 4]]).poly([[w, 14, -d], [-w, 14, -d], [-w, h, -d], [w, h + k, -d]], G, [[0, 0], [w / 1.3, 0], [w / 1.3, h / 4], [0, (h + k) / 4]]).poly([[w, 14, d], [w, 14, -d], [w, h + k, -d], [w, h + k, d]], G, [[0, 0], [d / 1.3, 0], [d / 1.3, (h + k) / 4], [0, (h + k) / 4]]).poly([[-w, 14, -d], [-w, 14, d], [-w, h, d], [-w, h, -d]], G, [[0, 0], [d / 1.3, 0], [d / 1.3, h / 4], [0, h / 4]]).poly([[-w, h, d], [w, h + k, d], [w, h + k, -d], [-w, h, -d]], P) } else { M.slab(-w, 14, -d, w, h, d, G); if (t === 3) { M.slab(-w * .8, h, -d * .8, w * .8, h + 16, d * .8, G).slab(-w * .55, h + 16, -d * .55, w * .55, h + 30, d * .55, G).lathe([[w * .5, h + 30], [.3, h + 54]], 4, P) } else if (t === 4) { M.slab(-w * 1.05, h, -d * 1.05, w * 1.05, h + 2.5, d * 1.05, P); for (const x of [-w * .8, w * .8]) M.slab(x - 2, h + 2.5, -d * .8, x + 2, h + 18, d * .8, P) } else if (t === 6) { M.lathe([[w * 1.1, h], [w * .9, h + 10], [w * .4, h + 19], [.4, h + 24], [.2, h + 44]], 8, { ...P, ...COPPER }) } else M.slab(-w * .9, h, -d * .9, w * .9, h + 7, d * .9, { ...G, cell: [1.4, 7] }).slab(-w * .3, h + 7, -d * .3, w * .3, h + 13, d * .3, P) } return h
}
function nyFerry (M, o) { // 纽约史泰登岛橙白渡轮
  const b = { ...o, mover: MOVE.bob }, org = pal('#ff7e28', '#d4481c'), w = pal('#fff8ea', '#e3cfc4'); hull(M, { L: 44, B: 11, H: 2.6, rake: 3, rise: .35, o: b, c: { bottom: pal('#2a4278', '#1a2a54'), side: org, stripe: w, top: org, nose: org, rail: w, inner: w, deck: pal('#d9b48f', '#b08a74') } }); let y = 2; [[4.6, -19, 13], [4.2, -17, 9], [3.2, -13, 3]].forEach(([k, a, c], i) => { M.push(0, 0, c); block(M, -k, k, y, y + 2.7, c - a, row(5, -k + 1, k - 1, 1.3, x => ({ x, y: y + .8, w: 1.3, h: 1.3, d: .1, nx: 1, ny: 1 })), row(9, -(c - a) / 2 + 1.6, (c - a) / 2 - 1.6, 1.9, x => ({ x, y: y + .8, w: 1.9, h: 1.3, d: .1, nx: 1, ny: 1 })), { ...b, ...(i === 0 ? org : w) }).slab(-k - .5, y + 2.7, -(c - a) - .5, k + .5, y + 2.95, .5, { ...b, ...(i === 2 ? org : w) }).pop(); y += 2.95 }); M.wire([[0, y, -4], [0, y + 6, -4]], 2.4, b)
}

/* ==================== 各站公用几何与换景工具 ==================== */
const flipped = [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0]
const upside = (M, f) => { M.stack.push(M.m ? Mesh.mul(M.m, flipped) : flipped); M.m = M.stack[M.stack.length - 1]; f(); M.pop() }
function lump (M, x, y, z, rx, ry, rz, seed, o, k = .1, seg = 16) {
  const w = seed * 1.73; return M.grid(seg, seg >> 1, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, q = 1 + k * (sin(t * 3 + w) * cos(b) + .7 * sin(t * 5 + b * 3 + w * 2) * cos(b) + .5 * sin(b * 5 + w)); return [x + cos(t) * cos(b) * rx * q, y + sin(b) * ry * q, z + sin(t) * cos(b) * rz * q] }, o, true, null, (u, v) => [u * 2 - 1, v * 2 - 1])
}
function peep (open, shut, p, r, o, n = [0, 0, 1], look = [.12, 0]) {
  const a = V.norm(V.cross([0, 1, 0], n)), b = V.cross(n, a), at = (x, y, d) => V.add(p, V.add(V.mul(n, d * r), V.add(V.mul(a, x * r), V.mul(b, y * r)))), el = (x, y, q, d, c) => { const ps = []; for (let i = 0; i < 18; i++) { const t = i / 18 * TAU; ps.push(at(x + cos(t) * q, y + sin(t) * q * 1.08, d)) } open.poly(ps, { ...o, ...c }, null, n) }
  if (open) { el(0, 0, 1, .1, pal('#ffffff', '#f4eee4')); el(look[0], look[1], .62, .16, pal('#241f30', '#120f1c')); el(look[0] + .2, look[1] + .24, .2, .22, pal('#ffffff')) }
  if (shut) shut.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * PI; return at(-cos(t) * .95, .1 - sin(t) * .5, .1) }), r * .12, 5, { ...o, ...pal('#241f30', '#120f1c'), tone: .95 })
}
function crown (M, n, r0, r1, y, h, lift, o, turn = 0, rib) {
  const P = (i, r) => { const t = (i + .5) / n * TAU + turn; return [sin(t) * r, cos(t) * r] }; for (let i = 0; i < n; i++) { const a = P(i, 1), b = P(i + 1, 1); M.grid(8, 5, (u, v) => { const k = abs(u * 2 - 1), r = mix(r0 * (1 + .1 * k * k * k), r1, v), x = mix(a[0], b[0], u) * r, z = mix(a[1], b[1], u) * r; return [x, y + h * pow(v, 1.45) + lift * pow(k, 3) * (1 - v) * (1 - v), z] }, { ...o, cell: [max(2, Math.round(r0 * 2.4 * PI / n)), 3] }); if (rib) M.tube(Array.from({ length: 6 }, (_, j) => { const v = j / 5, r = mix(r0 * 1.1, r1, v); return [b[0] * r, y + h * pow(v, 1.45) + lift * (1 - v) * (1 - v) + .02 * r0, b[1] * r] }), r0 * .035, 5, rib, r0 * .02) } return M
}
function hip (M, w, d, y, h, out, lift, o, rib, keep = .5) {
  const W = w / 2 + out, D = d / 2 + out, K_ = w / 2 * keep, prof = v => h * pow(v, 1.4), side = (ax, sg) => M.grid(12, 6, (u, v) => { const k = u * 2 - 1, up = lift * pow(abs(k), 3.2) * (1 - v) * (1 - v), e = 1 + .05 * pow(abs(k), 3) * (1 - v); return ax ? [sg * mix(W, K_, v) * e, y + prof(v) + up, k * mix(D, 0, v) * -sg * e] : [k * mix(W, K_, v) * sg * e, y + prof(v) + up, sg * mix(D, 0, v) * e] }, { ...o, cell: [max(2, Math.round((ax ? D : W) * 1.1)), 3] }); side(0, 1); side(0, -1); side(1, 1); side(1, -1)
  if (rib) { M.tube(Array.from({ length: 9 }, (_, i) => { const k = i / 4 - 1; return [k * K_ * 1.06, y + h + lift * .35 * pow(abs(k), 4) + .1, 0] }), .2 + w * .008, 6, rib); for (const a of [1, -1]) for (const b of [1, -1]) M.tube(Array.from({ length: 7 }, (_, j) => { const v = j / 6; return [a * mix(W * 1.05, K_, v), y + prof(v) + lift * (1 - v) * (1 - v) + .08, b * mix(D * 1.05, 0, v)] }), .12 + w * .006, 5, rib) } return M
}
function land (M, n, m, f, o) { return M.grid(n, m, f, { type: K.grass, edge: .4, ...o }) }
const bezier = pts => { const n = pts.length - 1; return u => { u = clamp(u) * n; const i = min(n - 1, floor(u)), t = u - i, p = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n, i + 2)]]; return pts[0].map((_, k) => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t)) } }
function route (pts) {
  const f = bezier(pts), N = 48, P = [], L = [0]; for (let i = 0; i <= N; i++) { P.push(f(i / N)); if (i) L.push(L[i - 1] + hypot(...V.sub(P[i], P[i - 1]))) } const all = L[N] || 1
  const seg = s => { const x = clamp(s) * all; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= x) a = m; else b = m } return [a, clamp((x - L[a]) / (L[b] - L[a] || 1))] }
  return { len: all, at: s => { const [i, t] = seg(s); return lerp3(P[i], P[i + 1], t) }, dir: s => { const a = clamp(s - .02), b = clamp(s + .02), [i, t] = seg(a), [j, u] = seg(b); return V.norm(V.sub(lerp3(P[j], P[j + 1], u), lerp3(P[i], P[i + 1], t))) } }
}
const kick = (a, k, f) => a < 0 ? 0 : spring(a, k, f)
const tear = (r, h, twist = 0) => (u, v) => { const t = u * TAU, q = pow(sin(PI * pow(v, .62)), .9) * (1 - .3 * v), b = 1 + .14 * sin(t * 3 + v * 5 + twist) * (1 - v); return [cos(t) * r * q * b + sin(v * 5 + twist) * r * .22 * v, h * v, sin(t) * r * q * b] }
function flame (M, x, y, z, r, h, o) {
  [['#ff5a2a', '#e0203a', 1, 1], ['#ffa02a', '#ff6a1f', .72, .78], ['#ffe87a', '#ffc23a', .44, .52]].forEach(([a, b, k, l], i) => { const f = tear(r * k, h * l, i * 2); M.grid(14, 12, (u, v) => { const p = f(u, v); return [x + p[0], y + p[1], z + p[2] + i * r * .42] }, { ...o, ...pal(a, b), type: K.glow }) })
}
const bezierRow = (pts, n) => { const f = bezier(pts); return Array.from({ length: n }, (_, i) => f(i / (n - 1))) }

const DOORWAY = {
  32: { kind: 'over', cut: .4, len: 1.5, wave: 1 }, // 翻过太平洋浪头进入纽约
  160: { kind: 'thru', peek: 1, cut: .5 }, // 从富士山云洞俯冲马尔代夫
  192: { kind: 'ice', pre: .56, cut: 0, len: 1.3 }, // 热带大浪冰封碎裂进入芬兰极光村
  224: { kind: 'thru', peek: 1, cut: .48 }, // 钻进水晶雪花球抵达威尼斯
  256: { kind: 'thru', peek: 1, cut: .48 }, // 穿行里亚托桥拱进入秘鲁马丘比丘
  288: { kind: 'over', cut: .4, len: 1.5 }, // 翻越印加石墙落入巴黎
  320: { kind: 'thru', peek: .3, cut: .48 }, // 推开巴黎左岸法式花窗望见瑞士雪山
  352: { kind: 'swap', cut: .48 }, // 瑞士红白风旗掀开呈现印度泰姬陵
  384: { kind: 'swap', cut: .42 }, // 印度排灯金焰落入埃及金色沙丘
  416: { kind: 'over', cut: .4, len: 1.5 }, // 翻过撒哈拉沙丘来到圣托里尼
  448: { kind: 'glare', at: 1, pre: .2, shift: .24, cut: .3, len: 1.5 } // 爱琴海朝阳收成家里窗帘缝
}
for (const k in DOORWAY) DOORWAY[k].sync = ['over', 'thru', 'swap'].includes(DOORWAY[k].kind)

/* ==================== 手画贴画（8×8 图集） ==================== */
const DECAL = {}, decal = (name, x, y, w, h, draw) => { DECAL[name] = { x, y, w, h, draw }; return name }
const decalUV = name => { const d = DECAL[name]; return (u, v) => [(d.x + clamp(u, .006, .994) * d.w) / 8, (d.y + (1 - clamp(v, .006, .994)) * d.h) / 8] }
const patch = (M, name, f, o = {}, n = 10, m = 10) => { const uv = decalUV(name); return M.grid(n, m, f, { type: K.stencil, a: [1, 1, 1], ...o }, true, null, uv) }
const board = (M, name, x0, y0, x1, y1, z, o = {}) => { const uv = decalUV(name); return M.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], { type: K.decal, a: [1, 1, 1], b: [1, 1, 1], ...o }, [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1)], [0, 0, 1]) }
const KAI = '"Tada Hand","Georgia","PingFang SC","Microsoft YaHei",serif'

/* ==================== 活物带路（鸟、鱼、蝴蝶、浪漫心形彩鸢） ==================== */
const BIRDS = {
  gull: { a: pal('#ffffff', '#d4dcf0'), tip: pal('#4a5468', '#2a3040'), beak: pal('#ffb02a', '#e07a1f'), span: 1.25, neck: .16, tail: .3 },
  eagle: { a: pal('#b8763a', '#6a3a2a'), tip: pal('#5a3428', '#34201c'), beak: pal('#ffc62f', '#d98a1f'), head: pal('#f2c98a', '#c9925a'), span: 1.75, neck: .2, tail: .5, deep: 1.5 }
}
function birdKit (up, name, look, o = {}) { const L = BIRDS[look] || look, q = { group: 3, ...o }, B = new Mesh(), nk = L.neck, hz = .42 + nk * .92, hy = .06 + nk * .34; lump(B, 0, 0, 0, .15, .15, .46, 3, { ...q, ...L.a, type: K.feather }, .02, 14); B.tube([[0, .03, .34], [0, .05 + nk * .1, .42 + nk * .4], [0, hy, hz]], .1, 8, { ...q, ...(L.nape || L.a) }, .06); B.ball(0, hy + .02, hz + .03, .095, 10, { ...q, ...(L.head || L.a) }); B.tube([[0, hy + .01, hz + .1], [0, hy - .01, hz + .22 + nk * .22]], .035, 6, { ...q, ...L.beak }, .008); for (const s of [1, -1]) B.ball(s * .07, hy + .045, hz + .08, .02, 6, { ...q, ...pal('#1a1622') })
  for (let i = -2; i <= 2; i++) B.poly([[i * .03, .01, -.36], [i * .03 + .05, .01, -.36], [i * .1 + .05, .0, -.42 - L.tail], [i * .1 - .04, .0, -.42 - L.tail]], { ...q, ...L.a, type: K.feather }, null, [0, 1, 0]); up(B.pack(), name, null, true)
  for (const s of [1, -1]) { const W_ = new Mesh(), n = 9; for (let i = 0; i < n; i++) { const u = i / (n - 1), id = newId(), x0 = s * (.1 + u * L.span * .82), z0 = .2 + .12 * sin(u * 2.4) - .26 * u * u, l = (.42 + .18 * sin(u * 3)) * (L.deep || 1), a = s * .95 * pow(u, 1.7), d = [sin(a), -cos(a)], w = L.span * .066; W_.grid(2, 4, (p, v) => { const k = (p * 2 - 1) * w * sqrt(max(0, 1 - pow(v, 3))); return [x0 + d[0] * l * v + k * cos(a), .02 + .09 * sin(u * 2.6) - .012 * (i % 2), z0 + d[1] * l * v + k * sin(a) * -1] }, { ...q, ...(u > .62 ? L.tip : L.a), type: K.feather, cell: [2, 3], id }) } W_.tube(Array.from({ length: 7 }, (_, i) => { const u = i / 6; return [s * (.08 + u * L.span * .84), .03 + .09 * sin(u * 2.6), .21 + .12 * sin(u * 2.4) - .26 * u * u] }), .05, 6, { ...q, ...L.a }, .02); up(W_.pack(), name + (s > 0 ? 'R' : 'L'), null, true) } }
const flapOf = (r, s, rate, amp, ph = 0) => r.gone ? r : { ...r, pose: times(r.pose, posed([0, 0, 0], 0, { rz: s * (.12 + amp * sin(now * rate + ph)) })) }
const birdActs = (name, k, opt = {}, rate = 13, amp = .62) => ({ [name]: q => ride(q, k, opt), [name + 'R']: q => flapOf(ride(q, k, opt), 1, rate, amp), [name + 'L']: q => flapOf(ride(q, k, opt), -1, rate, amp) })
function fishKit (up, name, o = {}, c = pal('#ff7a3a', '#e0301f')) { const q = { group: 3, ...o }, B = new Mesh(), T = new Mesh(); B.grid(16, 12, (u, v) => { const t = u * TAU, r = .21 * pow(sin(PI * pow(v, .72)), .8); return [cos(t) * r * .55, sin(t) * r, mix(.55, -.42, v)] }, { ...q, ...c, type: K.feather, cell: [10, 9] }); for (const s of [1, -1]) { B.ball(s * .075, .05, .36, .045, 8, { ...q, ...pal('#ffffff') }); B.ball(s * .1, .05, .38, .025, 6, { ...q, ...pal('#1a1622') }); B.poly([[s * .09, -.05, .18], [s * .1, -.04, .02], [s * .34, -.16, -.12]], { ...q, ...c }, null, [0, 1, 0]) } B.poly([[0, .19, .16], [0, .4, -.06], [0, .13, -.26]], { ...q, ...c }, null, [1, 0, 0]); up(B.pack(), name, null, true)
  T.poly([[0, .05, -.38], [0, .34, -.86], [0, 0, -.68]], { ...q, ...c }, null, [1, 0, 0]).poly([[0, -.05, -.38], [0, 0, -.68], [0, -.34, -.86]], { ...q, ...c }, null, [1, 0, 0]); up(T.pack(), name + 'T', null, true) }
const fishActs = (name, k, opt = {}) => ({ [name]: q => ride(q, k, opt), [name + 'T']: q => { const r = ride(q, k, opt); return r.gone ? r : { ...r, pose: times(r.pose, posed([0, 0, -.38], 0, { rx: 0, d: [.16 * sin(now * 26), 0, 0] })) } } })
function flutterKit (up, name, o = {}, c = pal('#ff8ab4', '#e83b6e')) { const q = { group: 3, ...o }, B = new Mesh(); B.tube([[0, 0, -.3], [0, .02, 0], [0, .03, .3]], .035, 6, { ...q, ...pal('#3a2a3a', '#1f1622') }, .03); for (const s of [1, -1]) B.tube([[0, .04, .3], [s * .09, .16, .5]], .009, 4, { ...q, ...pal('#3a2a3a', '#1f1622') }); up(B.pack(), name, null, true); for (const s of [1, -1]) { const W_ = new Mesh(); [[.62, .5, .5, .12], [.44, .4, .4, -.3]].forEach(([w, h, l, z], i) => { const id = newId(), rim = (k, y) => Array.from({ length: 12 }, (_, j) => { const t = j / 11 * PI * 1.1 - .55; return [s * (.02 + (cos(t) * .5 + .5) * w * k), y, z + sin(t) * h * k * (i ? .9 : 1) + (i ? -.05 : .08)] }); W_.poly(rim(1, 0), { ...q, ...pal('#3a2230', '#1f1622'), id }, null, [0, 1, 0]).poly(rim(.84, .006), { ...q, ...c, id: newId() }, null, [0, 1, 0]).poly(rim(.4, .012), { ...q, ...pal('#ffe27a', '#ffc02a'), id: newId() }, null, [0, 1, 0]) }); up(W_.pack(), name + (s > 0 ? 'R' : 'L'), null, true) } }
function fuse (M, pts, r, o, seg = 6) { const f = route(pts); M.tube(Array.from({ length: 49 }, (_, i) => f.at(i / 48)), r, seg, o); return f }

/* 环游世界浪漫热气球彩鸢：从纽约飞进富士山云海，牵着写给她的情书 */
decal('kite', 0, 0, 2, 2, (g, w, h) => {
  const s = w / 200; g.scale(s, s); g.translate(100, 100)
  // 浪漫彩色热气球剪影：珊瑚红、暖金、海蓝、粉白拼接，中间点缀金色爱心
  const clipBall = () => { g.beginPath(); g.moveTo(0, -86); g.bezierCurveTo(68, -86, 84, -22, 60, 24); g.bezierCurveTo(44, 52, 26, 62, 18, 70); g.lineTo(-18, 70); g.bezierCurveTo(-26, 62, -44, 52, -60, 24); g.bezierCurveTo(-84, -22, -68, -86, 0, -86); g.closePath() }
  g.save(); clipBall(); g.clip()
  g.fillStyle = '#ff5468'; g.fillRect(-90, -90, 180, 170)
  const band = (x0, x1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -88); g.quadraticCurveTo(x0 * 1.45, -18, x0 * .32, 72); g.lineTo(x1 * .32, 72); g.quadraticCurveTo(x1 * 1.45, -18, 0, -88); g.closePath(); g.fill() }
  band(-66, -34, '#ffd448'); band(-34, -12, '#3bc6ec'); band(-12, 12, '#fff5e4'); band(12, 34, '#3bc6ec'); band(34, 66, '#ffd448')
  g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(0, -8); g.bezierCurveTo(0, -28, -28, -28, -28, -8); g.bezierCurveTo(-28, 10, 0, 22, 0, 32); g.bezierCurveTo(0, 22, 28, 10, 28, -8); g.bezierCurveTo(28, -28, 0, -28, 0, -8); g.fill()
  g.strokeStyle = '#1c1626'; g.lineWidth = 2.6; for (const x of [-66, -34, -12, 12, 34, 66]) { g.beginPath(); g.moveTo(0, -88); g.quadraticCurveTo(x * 1.45, -18, x * .32, 72); g.stroke() }
  g.restore()
  clipBall(); g.lineWidth = 3.2; g.strokeStyle = '#1c1626'; g.stroke()
  // 吊篮与绳索
  g.strokeStyle = '#3a2c38'; g.lineWidth = 2.2; for (const x of [-12, 12]) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x * .85, 82); g.stroke() }
  g.fillStyle = '#d98e46'; g.strokeStyle = '#1c1626'; g.lineWidth = 2.4; g.fillRect(-14, 82, 28, 14); g.strokeRect(-14, 82, 28, 14)
})
function kiteKit (up, name, o = {}) { const M = new Mesh(), q = { group: 3, ...o }; patch(M, 'kite', (u, v) => [(.5 - u) * 1.08, (v - .5) * 1.08, -.28 * pow(abs(u - .5) * 2, 2) * .3 + .05 * sin(v * 3)], q, 12, 8); up(M.pack(), name, null, true); const T = new Mesh(); for (const s of [1, -1]) T.grid(16, 1, (u, v) => [s * (.12 + .05 * u) + (v - .5) * .045, -.52 - u * 1.45, -.05 - .45 * u], { ...q, ...pal(s > 0 ? '#ff5468' : '#ffd23f', s > 0 ? '#c42248' : '#e8981f'), mover: MOVE.flag, cell: [1.6, 1] }, true, () => [0, 0, 1]); up(T.pack(), name, null, true) }

/* ==================== 翻过去 / 穿过去 / 一站一根线 ==================== */
const OVER_CAM = [
  [-.8, 21.1, -4.1, 1, 86], [-.6, 19.2, -4.3, 1.6, 86], [-.4, 17.3, -4.35, 2.2, 86], [-.2, 15.4, -4.3, 2.8, 86], [0, 13.5, -4.2, 3.2, 86], [.2, 11.6, -3.8, 3.4, 86], [.4, 9.7, -2.6, 3, 86], [.6, 7.8, -.8, 1.4, 86], [.8, 5.9, 1.1, -1, 86], [1, 4, 2.9, -3.6, 86], [1.2, 2.1, 4.3, -5.4, 86], [1.4, .2, 5.2, -6, 86], [1.6, -1.8, 5.8, -6, 86]]
const overRows = (at, t0, c0, c1) => OVER_CAM.filter(r => r[0] >= c0 - 1e-6 && r[0] <= c1 + 1e-6).map(([c, z, y, p, f]) => [t0 + c, at[0], at[1] + y, at[2] + z, 0, p, f])
const notch = (x, s = 3, k = 1) => { const a = abs(x); return k * 2.7 * ss(3, 14, a) + .24 * ss(0, 3, a) * (sin(x * .62 + s) + .6 * sin(x * 1.37 + s * 2)) }
const RIDGE = { dune: { near: pal('#ffe09a', '#f0a850'), far: pal('#c9763e', '#8a4a62'), type: K.sand } }
function ridgeSlope (M, L, s, o, { near = 18, deep = 6.8, k = 1, bump = .16, bend = 1.2 } = {}) {
  const zc = x => bend * (sin(x * .15 + s) - sin(s)), X = 48; M.grid(80, 18, (u, v) => { const x = X - 2 * X * u, z = near * pow(v, 1.25), y = notch(x, s, k) * (1 - .55 * v) - deep * (1 - exp(-z / 6.2)) + bump * sin(x * .8 + z * 1.1 + s) * v; return [x, y, zc(x) + z] }, { ...o, ...L.near, type: L.type }, true, null, (u, v) => [u * 40, v * 9])
  M.grid(80, 6, (u, v) => { const x = -X + 2 * X * u, z = -9 * v; return [x, notch(x, s, k) - 11 * (1 - exp(z / 3.6)), zc(x) + z] }, { ...o, ...L.far, type: L.type }, true, null, (u, v) => [u * 40, v * 4]); return zc
}
function ridge (up, kind, at, { seed = 3, name = 'ridge', group = 5, act = true } = {}) {
  const M = new Mesh(), o = { group }, L = RIDGE[kind]
  if (kind === 'dune') ridgeSlope(M, L, seed, o, { bump: .1, bend: 2.2 })
  if (kind === 'wall') { // 马丘比丘印加翠绿花岗岩石梯田台地（彻底去除中世纪城墙锯齿垛口！）
    const face = { ...o, ...pal('#dfd4be', '#928884'), type: K.ashlar }, grass = { ...o, ...pal('#72dc64', '#268450'), type: K.grass }, cop = { ...o, ...pal('#ede2c8', '#a89c90') }, st = .85, lift = x => st * floor(max(0, abs(x) - 2.4) / 4.6)
    for (let i = 0; i < 18; i++) {
      const xa = (i - 9) * 4.6, cx = xa + 2.3, y = lift(cx)
      M.slab(xa, y - 15, -.6, xa + 4.6, y - 1.35, .5, { ...face, cell: [2.2, 1.1] }, 'b')
      M.slab(xa, y - 1.48, -.65, xa + 4.6, y - 1.15, .64, cop)
      M.slab(xa, y - 1.75, -5.2, xa + 4.6, y - 1.25, -.5, grass)
      M.slab(xa, y - 14, -5.6, xa + 4.6, y - 1.35, -5.1, { ...face, cell: [2.2, 1.1] })
    }
  }
  up(M.pack([{ x: at[0], y: at[1], z: at[2] }]), act ? name : undefined, { at })
}
const ridgeOut = k => (q, m) => { const { a, w, str } = q.hs[k], c = [m.at[0], m.at[1] - 1.5, m.at[2] + 2.4]; return { core: [...c, a < 0 ? 2.8 * w : 2.8 + 60 * (1 - exp(-a * 4))], heat: a < 0 ? .5 * w : .45 * exp(-a * 5), hot: [...c, 3.4], str: a < 0 ? 1 : str, pop: .45, lit: STOPS[q.stop].sc, org: m.at } }
const ridgeIn = (q, m) => q.t > 1.9 ? { gone: 1 } : { core: [...m.at, 1e4], str: force(DOORS[q.stop - 1].h), pop: .45, lit: STOPS[q.stop - 1].sc, org: m.at }
const RIDGE_KIND = { 32: 'wave', 288: 'wall', 416: 'dune' }
const ridgePour = (at, step) => { const kind = RIDGE_KIND[step], steep = kind === 'wall', y = (x, z) => steep ? -1 - z * .7 : kind === 'wave' ? -z * .7 : notch(x) * (1 - z * .03) - 6.8 * (1 - exp(-z / 6.2)); return [[-2.6, 1.4, .34], [2.9, 1.1, .4], [-5.4, .8, .5], [5.8, 1, .46], [-1.2, 5.2, .5], [1.9, 6, .44]].map(([x, z, k], i) => { const X = x * (1 + .18 * sin(step + i * 2.1)), Z = steep ? .8 : z, p = V.add(at, [X, y(X, z) + .1, Z]); p.k = k; return p }) }
const ridgeHit = (at, step, cols, o = {}) => ({ pour: ridgePour(at, step), step, g: -1, dive: 2, leave: 4.6, land: V.add(at, [0, -1.5, 2.6]), core: () => V.add(at, [0, -1.5, 2.6]), cols, r: 4.6, n: 420, petals: 60, floor: at[1] - 4.6, hole: .9, knock: 1.1, door: DOORWAY[step], ...o })
const THRU = [[-1, 8.7], [-.8, 7.5], [-.6, 6.33], [-.4, 5.2], [-.2, 4.12], [0, 3.1], [.15, 2.38], [.3, 1.7], [.45, 1.04], [.6, .4], [.75, -.26], [.9, -.94], [1.05, -1.62]]
const thruRows = (at, half, t0, c0, c1) => THRU.filter(r => r[0] >= c0 - 1e-6 && r[0] <= c1 + 1e-6).map(([c, d]) => [t0 + c, at[0], at[1], at[2] + d * half, 0, 0, 86])
const thruHit = (at, half, step, cols, o = {}) => ({ step, g: -1, dive: 2, leave: 4.6, land: at, core: () => at, cols, r: half * 1.05, n: 420, petals: 50, hole: half * .8, floor: at[1] - half * 1.6, knock: 1.1, door: DOORWAY[step], pour: Array.from({ length: 6 }, (_, i) => { const a = (i + .5) / 6 * TAU, p = V.add(at, [cos(a) * half * 1.12, sin(a) * half * 1.12, half * .12]); p.k = .12; return p }), ...o })
const WAVE_H = 8, waveTop = level => level + 8.9, waveAt = (at, rise) => [at[2] - 1.03, WAVE_H * rise, 9, 1]
function thread (pts, stations) {
  const f = route(pts), n = 240, g = bezier(pts), L = [0]; let p = g(0); for (let i = 1; i <= n; i++) { const q = g(i / n); L.push(L[i - 1] + hypot(...V.sub(q, p))); p = q } const at = i => L[Math.round(i / (pts.length - 1) * n)] / L[n] * f.len, S = [0, ...stations]
  return { len: f.len, route: f, pts, at, leg: j => ({ from: pts[S[j]], way: pts.slice(S[j] + 1, S[j + 1]), land: pts[S[j + 1]] }), burn: (q, ks) => { let b = 0; ks.forEach((k, j) => { const h = hitOf(q, k); if (!h) return; const T = spot(h, q); if (T.u > 0) b = mix(at(S[j]), at(S[j + 1]), T.u >= 1 ? 1 : T.e) }); return b } }
}

/* ==================== 一、悉尼：悉尼港、悉尼歌剧院与海港大桥 ==================== */
const LAMP = [0, 4.42, -.35], FLAME = [0, 4.24, -.35], HARBOUR = { right: [[62, -152, 54, 46, 36, 1], [36, -124, 30, 26, 16, 2], [116, -172, 62, 50, 50, 3], [22, -108, 16, 13, 3.6, 4]], left: [[-60, -172, 48, 42, 32, 5], [-110, -184, 62, 50, 52, 6], [-36, -150, 21, 19, 12, 7]] }
const HERO = [
  { side: -1, ry: .9, tip: [-.2, -16.6], paint: [pal('#ff4a30', '#d22a2c'), pal('#a81f36', '#7a1836'), pal('#fff3dc', '#f0d3b4')], cols: ['#ff4a30', '#ff7a3c', '#ffb14a', '#fff1d0'] },
  { side: 1, ry: -.9, tip: [.2, -39.6], paint: [pal('#ffc21a', '#f09a10'), pal('#e8641c', '#b5441e'), pal('#fff8e4', '#f3dcb4')], cols: ['#ffc21a', '#ffe066', '#ff9a1f', '#fffbe0'] }].map(b => ({ ...b, s: 1.2, x: b.tip[0] - 11.5 * sin(b.ry), z: b.tip[1] - 11.5 * cos(b.ry), eye: [b.side * .86, 1.78, 6.85] }))
const eyeAt = b => placed(b.eye, b)
function rear (b, h) {
  const { a, w } = h, t = max(0, a); return posed([b.x, 0, b.z], b.ry, a < 0 ? { d: [shiver(a, w) * .05, -.16 * w, -1.5 * ss(0, 1, w)], rx: .085 * w + shiver(a, w) * .008, s: [1 + .03 * w, 1 - .05 * w, 1 - .04 * w] } : { d: [0, .35 * spring(t), 1.9 * (1 - exp(-t * 34)) * exp(-t * 3.2) - 1.5 * exp(-t * 40)], rx: -.17 * spring(t, 4, 9) * (1 - exp(-t * 40)), s: [1 + .06 * spring(t), 1 + .1 * spring(t), 1] })
}
const EA_CREST = [0, waveTop(0), -91], swell = t => waveAt(EA_CREST, ss(4.2, 5.12, t))
const eaMark = (pts, i) => { const f = bezier(pts), n = 48, x = i / (pts.length - 1) * n; let l = 0, p = f(0); for (let j = 1; j <= n && j <= x + .5; j++) { const q = f(j / n); l += hypot(...V.sub(q, p)); p = q } return l }
const eaPull = (A, B, dA, dB) => { const z = B[2] - A[2], k = V.mul(V.sub(dB, dA), 1 / z), o = V.sub(dA, V.mul(k, A[2])); return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, k[0], k[1], 1 + k[2], 0, o[0], o[1], o[2], 1]) }
const EA_STAY = [[2.08, 7.74, 1.35], [1.42, 7.3, .78], [.72, 6.86, .2], [.13, 6.5, -.27], [.02, 6.1, -.35], [0, 5.5, -.35], [0, 4.98, -.35]]
const EA_BOW = [0, 3.86, -1.42], eaTip = b => placed([0, 3.86, 9.5], b), EA_MOOR = [EA_BOW, [.1, 2.7, -4.6], [-.1, 2.16, -8.8], [-.2, 2.9, -13], eaTip(HERO[0])]
const EA_FLAGS = [eaTip(HERO[0]), [-.7, 1.9, -21], [-.2, .7, -27.5], [.4, 1.3, -33.5], eaTip(HERO[1])]
EA_MOOR.d0 = eaMark([FLAME, ...EA_MOOR, eyeAt(HERO[0])], 1); EA_FLAGS.d0 = eaMark([eyeAt(HERO[0]), ...EA_FLAGS, eyeAt(HERO[1])], 1)
const EA_SUN = [0, 18, -900]
const DEEP = ['#0c3596', '#1264d8', '#1f9cea', '#38d2ee', '#e4fbf6'].map(rgb)
const SYDNEY = {
  step: 0, sway: t => 1 - ss(4.1, 4.9, t), sky: ['#fffbe2', '#ffe06c', '#ffad55', '#ff8287', '#6fc0ea', '#2f86e0'].map(rgb), spread: 1.05, sunDir: V.norm([-.5, .52, .44]), key: [1.18, .92, .7], shade: [.72, .6, .94], wake: 1, glow: rgb('#ffd38a'), pool: ['#ffa63c', '#c23a8a', '#8a6ad8'].map(rgb),
  sea: DEEP, gold: ['#ff9a35', '#ffe680'].map(rgb), amp: [.2, .35, 48, 92], level: 0, far: [26, 135], haze: [...rgb('#ffc7a8'), .0004], shadow: { c: [0, 2, -28], r: 46, h: 46, d: 130 },
  disc: (t, q) => { const h = q.hs[3], a = h.a; return a < 0 ? [0, -.088 - .02 * h.w + .006 * shiver(a, h.w), .115] : [0, mix(-.108, .12, outBack(clamp(a / .42), 2.2)), .115 * (1 + .5 * spring(a, 6, 16))] },
  mirror: q => HERO.map((b, i) => { const h = q.hs[i + 1]; return [b.tip[0] - sin(b.ry) * 3.5, b.tip[1] + 1.5, 9 * (h.a < 0 ? 0 : 1 - exp(-h.a * 5)), h.str] }), mirrorC: HERO.flatMap(b => b.cols.slice(0, 1).map(rgb)[0]),
  cam: (() => { const come = glide([[-3.6, .7, 4.8, 7.9, -1.2, -1.5, 79], [-2, .6, 4.72, 6.9, -1, -1.2, 74], [-.7, .46, 4.6, 5.4, -.8, -.7, 67], [0, .38, 4.52, 4.5, -.6, -.4, 62]]), fly = glide([
    [0, .38, 4.52, 4.5, -.6, -.4, 62], [.1, .42, 4.72, 6.1, -.6, -.7, 76], [.24, .48, 4.92, 7.15, -.7, -1, 85], [.78, .8, 4.92, 6.95, -1.4, -1.1, 84], [1.08, 1.2, 4.6, 4.7, -3.4, -1.1, 86], [1.34, 1.55, 4.05, .8, -7, -.6, 88],
    [1.63, 1.95, 3.4, -4.2, -8.6, .2, 88], [1.92, 2.3, 2.95, -10.6, -6, 1, 89], [2.25, 1.4, 2.75, -18.4, .4, 1.4, 89], [2.61, -1.2, 2.75, -26.4, 6.6, 1.4, 88], [2.95, -2.2, 2.8, -34.4, 6, 1.8, 88], [3.25, -1.8, 3, -42.6, 2.6, 1.8, 88],
    [3.55, -.7, 3.7, -52.5, .4, 1.4, 88], [3.92, -.1, 4.6, -61.4, 0, .8, 86], [4.2, 0, 4.9, -66.4, 0, .7, 86], ...overRows(EA_CREST, 5.217, -.8, 1.2)], 0, .07); return t => t < 0 ? come(t) : fly(t) })(),
  sway2: q => { const A = eaTip(HERO[0]), Z = eaTip(HERO[1]); return eaPull(A, Z, V.sub(carry(rear(HERO[0], q.hs[1]), A), A), V.sub(carry(rear(HERO[1], q.hs[2]), Z), Z)) }, wave: swell, gulls: [[-13, 24, -118, 0, .4], [-6, 28, -128, 1.3, .2], [10, 22, -96, 2.1, -.5], [16, 33, -140, 3.3, -.3], [-20, 36, -150, 4.2, .5]],
  acts: {
    stay: q => burnt(q, 0, EA_STAY.len),
    moor: q => { const S = spot(hitOf(q, 1), q), b = HERO[0], P_ = eaTip(b); return { burn: S.u <= 0 ? 0 : S.u >= 1 ? 1e4 : S.len * S.e - EA_MOOR.d0, pose: eaPull(EA_BOW, P_, [0, 0, 0], V.sub(carry(rear(b, q.hs[1]), P_), P_)) } },
    flags: q => { const S = spot(hitOf(q, 2), q); return { burn: S.u <= 0 ? 0 : S.u >= 1 ? 1e4 : S.len * S.e - EA_FLAGS.d0, pose: SYDNEY.sway2(q) } },
    boat: (q, m) => { const h = q.hs[m.i], a = h.a; return { pose: rear(HERO[m.i - 1], h), core: [...m.c, a < 0 ? 3.1 * h.w : 3.1 + 26 * (1 - exp(-a * 7))], heat: a < 0 ? .8 * h.w : .7 * exp(-a * 7), hot: [...m.c, 3.4], str: a < 0 ? 1 : undefined, pop: .72 } },
    open: (q, m) => { const h = q.hs[m.i], k = h.a < 0 ? .16 * ss(.3, 1, h.w) : 1 + .4 * spring(h.a, 6, 17), r = SYDNEY.acts.boat(q, m); return k < .02 ? { gone: 1 } : { ...r, pose: along(r.pose, m.c, m.v, k), core: [...m.c, 60], heat: h.a < 0 ? .7 * h.w : 0, pop: .9 } },
    shut: (q, m) => q.hs[m.i].a < 0 ? { ...SYDNEY.acts.boat(q, m), core: NONE } : { gone: 1 },
    lamp: q => {
      const h = q.hs[0], a = h.a, beat = [-16, -12, -8].reduce((k, s) => { const u = (q.t - s * S16) / .09; return k + (u > 0 ? .055 * u * exp(1 - u) : 0) }, 0), z = a < 0 ? 1 + beat + .3 * h.w * h.w : 1 + .5 * spring(a, 5, 15), tr = a < 0 ? shiver(a, h.w) * .05 : 0; return { pose: posed(FLAME, 0, { s: [z * (1 + .05 * h.w * (a < 0)), z, z], d: [tr, -tr * .6, 0], rz: a < 0 ? .03 * sin(q.wall * 1.3) + tr * 1.4 : .32 * exp(-a * 1.8) * sin(a * 7) }), core: [...FLAME, 40], hot: [...FLAME, a < 0 ? .62 + .5 * h.w : .62], heat: a < 0 ? .1 + .85 * h.w : .22 + .7 * exp(-a * 4), str: 1, pop: .3 }
    }
  },
  build (up) {
    for (let i = 0; i < 2; i++) {
      const b = HERO[i], M = new Mesh(), O = new Mesh(), D = new Mesh(), hero = { paint: b.paint, side: b.side, open: O, shut: D }; sydneyBoat(M, i, { group: i + 1 }, hero); M.tube([[0, 3.2, 8.75], [0, 5.62, 9.02]], .075, 7, { group: i + 1, ...pal('#e0a060', '#9a5c36') }, .05).ball(0, 5.7, 9.03, .12, 9, { group: i + 1, ...pal('#ffd24a', '#c98a24') }); const e = hero.eye, at = [{ x: b.x, z: b.z, ry: b.ry, s: b.s }], m = { i: i + 1, c: placed(e.p, b), v: turned(e.up, b.ry) }; up(M.pack(at), 'boat', m); up(O.pack(at), 'open', m); up(D.pack(at), 'shut', m)
    }
    { // 脚下帆船的船头、缆绳、浮球与马灯
      const M = new Mesh(), o = { group: 0 }, wood = pal('#b9824e', '#8a5836'), rope = { ...o, ...pal('#f0d69c', '#c79a5e'), type: K.rope }; M.push(0, 0, 8.2, PI); const H = hull(M, { B: 4.7, o, c: { bottom: pal('#c8392f', '#8f2438'), side: pal('#1f7fb8', '#155a93'), stripe: pal('#f4ead0', '#dcc8a0'), top: pal('#1f7fb8', '#155a93'), nose: pal('#e23b2e', '#ab2438'), rail: pal('#d8904e', '#9a5c36'), inner: pal('#3aa6a0', '#23777f'), deck: pal('#cf9f6a', '#a06f48') } }), y = z => H.deckY(z / 15 + .5)
      const coil = (x, z, r, n) => { for (let i = 0; i < n; i++) M.ring([x, y(z) + .06 + i * .1, z], r - i * .012 + (i % 2) * .03, .056, rope, [1, 0, 0], [0, 0, 1], 20, 6) }; coil(-.62, 5.7, .42, 4); coil(.78, 4.7, .34, 3); M.slab(-.2, y(6.9), 6.6, .2, y(6.9) + .62, 7.1, { ...o, ...pal('#4a5570', '#2f3850') }).tube([[-.42, y(6.9) + .48, 6.85], [.42, y(6.9) + .48, 6.85]], .1, 8, { ...o, ...pal('#4a5570', '#2f3850') }); M.tube([[.4, y(6.9) + .5, 6.85], [.7, y(6.2) + .1, 6.2], [.78, y(5.3) + .12, 5.1]], .05, 5, rope)
      ;[[1.35, 3.4, .27, '#ff7b2e'], [1.05, 3.05, .24, '#ffd23f'], [1.45, 2.8, .24, '#f04f3a'], [-1, 4.7, .2, '#ff7b2e'], [-1.2, 4.95, .18, '#ffd23f']].forEach(([x, z, r, c]) => M.ball(x, y(z) + r * .9, z, r, 12, { ...o, a: rgb(c), b: rgb('#c9502e') }))
      M.pop()
      { const g = { ...o, ...wood, type: K.plank }, iron = { ...o, ...pal('#5a6684', '#333c56') }; M.tube([[-.62, 2.7, -.02], [-.68, 4, -.2], [-.78, 5.3, -.34], [-.81, 6.2, -.38]], .125, 9, g, .1).ball(-.81, 6.28, -.38, .15, 10, { ...o, ...pal('#e23b2e', '#ab2438') }); for (const h of [3.35, 4.6, 5.55]) M.ring([-mix(.62, .82, (h - 2.7) / 3.3), h, -.18 - (h - 3.2) * .08], .135, .03, { ...rope }, [1, 0, 0], [0, 0, 1], 12, 5); M.tube([[-.8, 5.72, -.37], [-.72, 6.34, -.37], [-.44, 6.66, -.36], [-.12, 6.6, -.35], [.02, 6.3, -.35], [0, 5.96, -.35], [-.09, 5.82, -.35], [-.18, 5.92, -.35]], .055, 8, iron, .038).tube([[-.77, 5.2, -.35], [-.5, 6.02, -.36], [-.32, 6.6, -.36]], .034, 6, iron)
        M.lathe([[.17, EA_BOW[1] - .62], [.17, EA_BOW[1] - .16], [.25, EA_BOW[1] - .1, {}], [.25, EA_BOW[1] + .04], [.12, EA_BOW[1] + .12]], 12, { ...o, ...pal('#5a6684', '#333c56') }, 0, EA_BOW[2]); for (let i = 0; i < 3; i++) M.ring([0, EA_BOW[1] - .5 + i * .11, EA_BOW[2]], .22, .06, rope, [1, 0, 0], [0, 0, 1], 14, 6); M.tube([EA_STAY[0], [3.4, 8.66, 2.5], [6.4, 10.9, 5.2]], .05, 6, rope) }
      up(M.pack()); { const M = new Mesh(); EA_STAY.len = fuse(M, EA_STAY, .05, { group: 0, ...pal('#ffe0a0', '#c98a4a'), type: K.rope }, 7).len; up(M.pack(), 'stay', null, true); const N = new Mesh(); fuse(N, EA_MOOR, .075, { group: 1, ...pal('#ffe0a0', '#c98a4a'), type: K.rope }, 7); up(N.pack(), 'moor', null, true) }
      const L = new Mesh(); lantern(L, LAMP[0], LAMP[1] - .75, LAMP[2], 1.72, { group: 0, edge: 1 }); up(L.pack(), 'lamp', null, true)
    }
    {
      const R_ = new Mesh(); fuse(R_, EA_FLAGS, .07, { group: 2, ...pal('#ffe0a0', '#c98a4a'), type: K.rope }, 7); up(R_.pack(), 'flags', null, true)
      const F = new Mesh(); [[0, '#ff7a2f', '#d94a2a'], [.62, '#ffd23f', '#e89a2a']].forEach(([x, a, b]) => F.ball(x, .12, x * .7, .33, 12, { ...pal(a, b), mover: MOVE.bob })); up(F.pack([[-2.6, -9.5, 1], [4.6, -21, 1], [-4.2, -29, 1], [4.4, -33, 2], [-5.6, -48, 2], [5.4, -58, 2]].map(([x, z, g], i) => ({ x, z, ry: i, ph: i * 2.3, group: g }))))
      const B = [new Mesh(), new Mesh()]; B.forEach((m, i) => sydneyBoat(m, i * 2 + 1, { plain: 1 })); const spots = [[-19, -13, 1.25, 1, 0], [18, -17, -1.2, 1, 1], [24, -34, -1.25, 2, 0], [-22, -45, 1.2, 2, 1], [-17, -66, 1.1, 2, 0], [19, -66, -1.15, 2, 1], [36, -99, .5, 2, 0], [-30, -128, 1.2, 2, 0]]; B.forEach((m, i) => up(m.pack(spots.filter(s => s[4] === i).map(([x, z, ry, group], j) => ({ x, z, ry, group, ph: j * 2.1 + i, s: 1.05 })))))
    }
    { // 右侧岬角：悉尼歌剧院！远方海面横跨悉尼海港大桥！
      const M = new Mesh(), gr = [pal('#72c04e', '#2c8456'), pal('#9ad058', '#449850'), pal('#52a85c', '#206858'), pal('#e2c69c', '#aa8a76')]; HARBOUR.right.forEach((m, i) => mound(M, m, { group: 2, ...gr[i], tone: .5 })); HARBOUR.left.forEach((m, i) => mound(M, m, { group: 2, ...gr[(i + 1) % 3], tone: .54 })); const st = { group: 2, ...pal('#e0b082', '#9e6c70'), tone: .56 }; for (let i = 0; i < 16; i++) boulder(M, 8 + i * 4.4, -.2, -98 - (i * 5 % 7) - i * .5, 1.1 + (i * 3 % 4) * .35, i + 50, st); for (let i = 0; i < 9; i++) boulder(M, -17 - i * 5, -.2, -134 - (i * 5 % 6) - i, 1.5 + (i * 3 % 4) * .5, i + 80, st)
      M.push(15.5, 1.4, -104, -.28, 1.08); sydneyOperaHouse(M, { group: 2 }); M.pop()
      { const R = rng(404), all = [...HARBOUR.right.slice(0, 3), ...HARBOUR.left], c = [pal('#4fb84a', '#1c7a50'), pal('#8fd048', '#3f9a48'), pal('#2f9a62', '#155f52'), pal('#ff7a6a', '#c03854'), pal('#ffc23a', '#df7a22')], top = (x, z) => max(...all.map(n => moundY(n, x, z))); for (let i = 0; i < 52; i++) { const m = all[i % 6], a = R() * TAU, q = sqrt(R()) * .92, x = m[0] + cos(a) * m[2] * q, z = m[1] + abs(sin(a)) * m[3] * q; if (top(x, z) < 1.5 || hypot(x - 21, z + 110) < 24) continue; const id = newId(), col = c[pow(R(), 1.6) * 5 | 0]; for (let j = 0; j < 4; j++) { const r = (j ? .9 : 1.5) + 1.1 * R(), X = x + (j ? (R() - .5) * 5.4 : 0), Z = z + (j ? (R() - .5) * 3 : 0), y = top(X, Z); M.grid(10, 5, (u, v) => { const t = u * TAU, b = v * PI / 2, k = r * (1 + .1 * sin(t * 5 + i) * cos(b)); return [X + cos(t) * cos(b) * k, y - .7 + sin(b) * k * .95, Z + sin(t) * cos(b) * k] }, { group: 2, ...col, type: K.leafy, id, edge: .6 }) } } } up(M.pack())
      const br = new Mesh(); harbourBridge(br, { group: 3 }); [[-165, -760, 120, 50, 46, 1], [170, -800, 100, 50, 32, 3], [-360, -860, 150, 60, 74, 4], [330, -880, 160, 60, 66, 6]].forEach((m, i) => mound(br, m, { group: 3, ...pal(['#7d6fd0', '#8a78dc', '#5f5cc0', '#6a62c8'][i], '#4a46a8'), tone: .56 }, 26)); up(br.pack())
    }
    {
      const R = rng(77), spots = [], all = [...HARBOUR.right.slice(0, 3), ...HARBOUR.left], top = (x, z) => max(...all.map(m => moundY(m, x, z))); for (let i = 0; i < 800 && spots.length < 36; i++) { const right = R() < .6, x = right ? 44 + 60 * R() : -28 - 62 * R(), z = right ? -128 - 36 * R() : -140 - 36 * R(), y = top(x, z); if (y < 4 || y > 34 || spots.some(p => hypot(p.x - x, (p.z - z) * 1.3) < 9.6)) continue; spots.push({ x, y: y - 1.4, z, ry: atan2(-x * .5, 70) + (R() - .5) * .5, s: 1.3 + .3 * R(), v: spots.length % 4 }) }
      const kinds = [[7, 6, 2, 1], [6, 6, 3, 4], [8.6, 6.4, 2, 9], [5.4, 5.6, 2, 6]]; for (let v = 0; v < 4; v++) { const M = new Mesh(); coastalVilla(M, ...kinds[v], { group: 2 }); up(M.pack(spots.filter(p => p.v === v))) } up(gulls(this.gulls, { group: 3 }))
    }
  },
  hits: [
    { step: 0, g: 0, dive: 4, leave: 19, from: EA_STAY[0], way: EA_STAY.slice(1, -1), land: EA_STAY[EA_STAY.length - 1], core: () => FLAME, mid: [0, 4, 6], floor: 2.5, grow: 18, rate: 2.6, sea: 16, sc: [0, 2], knock: 0, r: 5.2, n: 420, petals: 40, pud: .72, cols: ['#ffb02a', '#ff6a1f', '#ff3a26', '#ffe27a', '#e81f3a'], pour: [[-1.5, 2.6, 2.4], [1.4, 2.7, 1.8], [-7.6, 2.4, -12.6], [6.8, 3.2, -13], [-3.4, .2, -7], [3.6, .2, -8.5]].map((p, i) => Object.assign(p, { k: [.5, .55, .62, .7, .5, .5][i] })) },
    { step: 10, g: 1, dive: 2, leave: 8.7, way: [EA_BOW, ...EA_MOOR.slice(1, -1), q => q], glint: [1.9, .62], mid: [0, 0, 14], r0: 27, grow: 54, rate: 2.6, s0: 27, sea: 56, sc: [0, 14], floor: .2, hole: 1.5, knock: 1.6, r: 6.4, n: 340, petals: 26 },
    { step: 16, g: 2, dive: 2, leave: 4.7, glint: [1.9, .62], mid: [0, 0, 30], r0: 62, grow: 240, rate: 1.7, s0: 62, sea: 190, sc: [0, 30], floor: .2, hole: 1.5, knock: 1.6, r: 6.8, n: 340, petals: 26 },
    { step: 26, g: 3, dive: 2, leave: 8.6, from: eyeAt(HERO[1]), way: [[1.6, .7, -62], [.3, .5, -130], [0, .5, -330]], pace: x => { x = clamp(x); return x * x * (.35 + .65 * x) }, tail: .12, core: () => EA_SUN, glint: [1.7, .8], ring: 44, mid: [0, 0, -300], grow: 6500, rate: 2.6, sea: 2600, sc: [0, -240], knock: 1.6, r: 34, n: 760, petals: 90, far: 74, cols: ['#fff3a8', '#ffd23f', '#ff9a3c', '#ffe680', '#ff6a7a'] },
    ridgeHit(EA_CREST, 32, ['#ffffff', '#8ff0ff', '#38c8ee', '#1f8cea', '#ffffff'], { from: EA_SUN, way: [[0, 1.4, -240], [0, 4, -120]], tail: .3, floor: 1, n: 560, r: 5.4 })].map((h, i) => { if (i !== 1 && i !== 2) return h; const b = HERO[i - 1], eyeQ = q => carry(rear(b, q.hs[i]), eyeAt(b)); return { ...h, cols: b.cols, core: eyeQ, way: i === 1 ? q => [EA_BOW, ...EA_MOOR.slice(1, -1), carry(rear(b, q.hs[1]), eaTip(b))] : q => { const m = SYDNEY.sway2(q); return EA_FLAGS.map(p => carry(m, p)) }, pour: (i === 1 ? [[-2.2, 3.4, -20.5], [1.6, .3, -13.5], [-7.4, 3, -17], [4.2, .3, -19], [-3, .3, -11.5], [.4, 8.4, -23]] : [[1.9, 3.4, -43.5], [-1.8, .3, -36.5], [7.2, 3, -40], [-4.4, .3, -42], [3.2, .3, -34.5], [-.6, 8.6, -46]]).map((p, j) => Object.assign(p, { k: [.35, .5, .6, .6, .45, .8][j] })) } })
}

/* ==================== 二、纽约：曼哈顿港湾、大钟楼与自由女神像 ==================== */
const TURN = 190, BANK = 20, road = s => { const a = clamp((s - 4) / TURN, 0, .64), e = max(0, s - 4 - TURN * .64); return s < 4 ? { x: BANK, z: -s, a: 0 } : { x: BANK + TURN * (1 - cos(a)) + sin(a) * e, z: -4 - TURN * sin(a) - cos(a) * e, a } }
const beside = (s, d, y = 0) => { const r = road(s); return [r.x + cos(r.a) * d, y, r.z + sin(r.a) * d] }, facing = s => PI / 2 - road(s).a
const EASTWARD = -1.082
const HOUSE = (() => { const s = 120, p = beside(s, -13), q = { x: p[0], y: .1, z: p[2], ry: facing(s), s: 1 }, up = 1.2, foot = [0, 41.7, -13], big = c => c.map((v, i) => foot[i] + (v - foot[i]) * up); return { s, q, up, foot: placed(foot, q), dial: placed(big([-5.35, 57.4, -13]), q), raw: placed([-5.35, 57.4, -13], q), heart: placed(big([0, 57.4, -13]), q) } })()
const crouch = h => { const { a, w } = h, k = HOUSE.up; return posed(HOUSE.foot, HOUSE.q.ry, a < 0 ? { s: [k * (1 + .05 * w), k * (1 - .1 * w), k * (1 + .05 * w)], d: [shiver(a, w) * .22, 0, shiver(a + .3, w) * .12] } : { s: [k * (1 - .07 * spring(a, 4.5, 15)), k * (1 + .15 * spring(a, 4.5, 15)), k * (1 - .07 * spring(a, 4.5, 15))], rx: .05 * exp(-a * 3) * sin(a * 15) }) }
const TREES = [[1, -18, 0], [1, -2, 2], [1, 14, 4], [1, 30, 5], [1, 46, 1], [1, 62, 3], [-1, 70, 5], [1, 78, 0], [-1, 92, 1], [1, 94, 2], [1, 110, 4], [-1, 108, 3], [1, 126, 5], [-1, 126, 0], [1, 143, 1], [-1, 146, 2]].map(([k, s, c], i) => { const p = beside(s, k > 0 ? 6.1 : -6.6); return { k, s, c, x: p[0], z: p[2], ry: i * 1.3 } })
const LEAVES = [['#ffb81f', '#e0660f', '#ffe45a', '#7fc83a'], ['#ff3b2a', '#a8123a', '#ff9a4a', '#4fb84a'], ['#ff4f9c', '#b01b78', '#ffb0d0', '#5fc86a'], ['#35c95a', '#0f7f58', '#b8f05a', '#ffd84a'], ['#9a5cff', '#4a28b8', '#d8a8ff', '#ff7ac0'], ['#ff8420', '#c23a18', '#ffcf55', '#ff4a3a']]
const LOOK = { x: cos(EASTWARD), z: sin(EASTWARD) }, STAND = (() => { const p = beside(48, 6); return [p[0], 46, p[2]] })(), PUDONG = (x, y, d) => [STAND[0] + LOOK.x * d - LOOK.z * x, y, STAND[2] + LOOK.z * d + LOOK.x * x]
const LIBERTY = { x: -60, d: 430, foot: PUDONG(-60, -2, 430), crown: PUDONG(-60, 282, 430), torch: PUDONG(-90, 366, 436) }, climb = w => mix(2, 370, pow(w, .92))
const FAR_RY = atan2(-LOOK.x, -LOOK.z), tallOf = q => { const { a, w } = q.hs[1]; return a < 0 ? 1 - .035 * w : 1 + .07 * spring(a, 4.5, 14) }, fillOf = q => { const { a, w } = q.hs[1], y = climb(w); return { core: [...LIBERTY.foot, a < 0 ? (w > 0 ? y : 0) : 370 + 440 * (1 - exp(-a * 7))], heat: a < 0 ? w > 0 ? .95 : 0 : .8 * exp(-a * 5), hot: [LIBERTY.foot[0], -2 + min(y, 370), LIBERTY.foot[2], 46], str: a < 0 ? 1 : undefined } }
const SH_CREST = [57.1, waveTop(-4), 14], shCam = glide([...overRows(SH_CREST, 0, 0, 1.2),
  [1.42, 57.2, 9.7, 11.5, -2, -2, 85], [1.63, 57.2, 10.6, 6, -3, 3, 84], [1.95, 57.1, 12.4, -3, 1.6, 6, 84], [2.28, 57.2, 14.4, -12, 8.4, 7.4, 84], [2.61, 57.8, 16.4, -21, 13.2, 8, 84], [3.1, 60, 19.4, -34, 18.6, 8.4, 84], [3.65, 64, 22.4, -48, 23.2, 8.2, 84], [4.24, 69.6, 25, -62, 26.6, 8, 84],
  [4.6, 73.4, 26.6, -70.6, 27.2, 9.4, 84], [4.85, 75.8, 38, -75.6, 27.4, 20, 85], [5.1, 78.2, 88, -80.6, 27.4, 38.5, 86], [5.35, 80.6, 166, -85.6, 27.4, 57, 86], [5.617, 83.2, 262, -91, 27.4, 70, 84], [5.9, 86, 350, -97, 27.4, 72, 84], [6.3, 90, 420, -105, 27.4, 72, 84]], -99, .06)
const SH_UP = [[56.5, 12, -8], [54, 24, -46], [50, 44, -86]], SH_ACROSS = [[56, 68, -140], [78, 66, -206], [130, 48, -310]]
const shDisc = (t, q) => NEWYORK.disc(t, q), shKite = q => { const t = q.t, L = lens(STOPS[q.stop], now), D = mix(30, 12, ss(4.5, 5.4, t)), x = mix(-.7, 0, ss(4.5, 5.4, t)), y = mix(-1.3, .14, ss(4.5, 5.4, t)); return { L, p: V.add(L.eye, V.add(V.mul(L.f, D), V.add(V.mul(L.u, D * L.tan[1] * y), V.mul(L.r, D * L.tan[0] * x)))) } }
const NEWYORK = {
  step: 32, sky: ['#fff8d4', '#ffd84e', '#ff923a', '#f4508c', '#a04fd8', '#4038cc'].map(rgb), spread: 1.12, sunDir: V.norm([.74, .5, .36]), key: [1.2, .94, .68], shade: [.74, .6, .94], glow: rgb('#ffc56a'), pool: ['#ffb03a', '#525b72', '#727e96'].map(rgb),
  clock: q => { const h = q.hs[0], a = h.a; return (a < 0 ? mix(6 + 53 / 60, 6 + 47.5 / 60, ss(0, .8, h.w)) + shiver(a, h.w) * .006 : 7 - 12.5 / 60 * spring(a, 9, 24)) * TAU },
  sea: ['#105288', '#1a7ab2', '#38a8c8', '#ff9ca4', '#fff4d4'].map(rgb), gold: ['#ff8f3c', '#ffe88a'].map(rgb), amp: [.35, .35, 0, 1], level: -4, side: [-LOOK.z, LOOK.x], far: [220, 2600], haze: [...rgb('#ffb59a'), .00022], shadow: { c: (() => { const p = beside(100, -14); return [p[0], 12, p[2]] })(), r: 92, h: 78, d: 190 },
  disc: (t, q) => { const h = q.hs[2], a = h.a, z = PI / 2 + EASTWARD + .03; return a < 0 ? [z, -.075 - .015 * h.w, .085] : [z, mix(-.09, .085, outBack(clamp(a / .45), 2)) + max(0, a - .5) * .006, .085 * (1 + .45 * spring(a, 6, 16))] },
  cam: shCam, crest: SH_CREST, wave: t => waveAt(SH_CREST, 1 - ss(1.3, 1.7, t)),
  extra: q => { const t = q.t, d = shDisc(t, q), up = max(0, d[1]), a = q.hs[2].a; return t > 4.44 ? { all: [sin(d[0]) * cos(up), sin(up), -cos(d[0]) * cos(up), a < 0 ? .05 : (.16 + 3.8 * (1 - exp(-a * 2.9))) * (1 - ss(4.62, 5.4, t)) + .04] } : {} },
  over: (q, L) => { if (q.t < 4.5) return; const p = L.at(V.add(shKite(q).p, V.mul(L.u, -1.8))); if (p[2] > .3) starAt(p[0], p[1], PX * 19 * clamp(16 / p[2], .75, 1.5) * ss(4.5, 4.68, q.t), 0) },
  acts: {
    ...birdActs('gull', [0, 1], { s: 2.6, early: .3, after: .5, rise: 6, bank: 1.8, off: [0, -.14, -.1], keep: .06 }, 14, .66),
    kite: q => { if (q.t < 4.46) return { gone: 1 }; const { L, p } = shKite(q), k = 1 - ss(4.7, 5.5, q.t); return { pose: times(steer(p, L.f, 3.5, .14 * sin(now * 1.7) + .5 * k * sin(q.t * 9)), posed([0, 0, 0], 0, { rx: -.32 + .08 * sin(now * 2.3) - .5 * k })), core: [...p, 1e3], str: 1, pop: .75 } },
    high: q => q.t > 5.5 ? { gone: 1 } : null,
    tower: q => { const h = q.hs[0], a = h.a, w = h.w; return { pose: crouch(h), core: [...HOUSE.dial, a < 0 ? 9.5 * w : 9.5 + 70 * (1 - exp(-a * 7))], heat: a < 0 ? .75 * w : .8 * exp(-a * 6), hot: [...HOUSE.dial, a < 0 ? 5.2 : 9], str: a < 0 ? 1 : undefined, pop: .55 } },
    liberty: q => { const { a, w } = q.hs[1], k = tallOf(q); return { ...fillOf(q), pop: .48, pose: posed(LIBERTY.foot, FAR_RY, { s: [2 - k, k, 2 - k], d: [a < 0 ? shiver(a, w) * 1.6 : 0, 0, 0] }) } },
    part: (q, m) => { const { a, w } = q.hs[1], full = a < 0 ? ss(m.on - .16, m.on, w) : 1, k = a < 0 ? 1 + .18 * full + .03 * shiver(a, w) * full : 1 + .75 * exp(-a * 4.6) + .12 * spring(a, 3, 21); return { ...fillOf(q), pop: .78, pose: posed(m.c, FAR_RY, { s: [k, k, k], d: [a < 0 ? shiver(a, w) * 1.6 : 0, (tallOf(q) - 1) * m.y, 0] }) } },
    sail: (q, m) => ({ pose: posed([0, 0, 0], 0, { d: [sin(m.r) * m.v * (q.t - 4.2), 0, cos(m.r) * m.v * (q.t - 4.2)] }) })
  },
  build (up) {
    { // 曼哈顿滨海大道、人行道、绿化与黄色出租车
      const M = new Mesh(), S = (a, b, d0, d1, y, o, n = 70) => M.grid(n, 1, (u, v) => { const p = beside(mix(a, b, u), mix(d0, d1, v)); return [p[0], y, p[2]] }, { ...o }, true, () => [0, 1, 0]), W = (a, b, d, y0, y1, o, n = 70, sg = 1) => M.grid(n, 1, (u, v) => { const p = beside(mix(a, b, u), d); return [p[0], mix(y0, y1, v), p[2]] }, { cell: [(b - a) / 1.6, (y1 - y0) / .8], ...o }, true, u => { const r = road(mix(a, b, u)); return [cos(r.a) * sg, 0, sin(r.a) * sg] }), A = -70, B = 330, G = { group: 0 }, stone = pal('#e8cfae', '#b79a92')
      S(A, B, -8.6, 9.2, 0, { ...G, ...pal('#8e96a8', '#566078'), type: K.road }); S(A, B, -13, -8.6, .16, { ...G, ...pal('#ebd9c2', '#bca698') }); W(A, B, -8.6, 0, .16, { ...G, ...stone }); S(A, B, 9.2, 11.6, .16, { ...G, ...pal('#eedcc6', '#bfa89a') }); W(A, B, 9.2, 0, .16, { ...G, ...stone }, 70, -1)
      for (let s = -60; s < 250; s += 7) for (const d of [-2.7, .4, 3.5]) M.poly([[s, d - .07], [s, d + .07], [s + 3.2, d + .07], [s + 3.2, d - .07]].map(([a, b]) => beside(a, b, .02)), { ...G, ...pal('#ffe268', '#e8a824'), edge: .5, tone: .5 }, null, [0, 1, 0])
      for (let s = -66; s < 250; s += 6) { const c = [['#ff5a86', '#b8246a'], ['#ffc53a', '#e07a1f'], ['#4fc860', '#1b8358'], ['#ff7a3a', '#c23a30']][(s / 6 & 3)]; M.grid(6, 5, (u, v) => { const p = beside(s + 6 * u, 11.7 + 1.1 * v - .18 * sin(v * 9 + s) * (v < .9 ? 1 : 0)); return [p[0], .16 + 1.75 * sin(min(1, v * 1.25) * PI / 2) + .1 * sin(u * 11 + s), p[2]] }, { ...G, ...pal(...c), type: K.leafy }) } W(A, B, 12.8, .1, 2.1, { ...G, ...stone, type: K.ashlar }, 70, -1)
      S(A, B, 12.8, 30, 2.1, { ...G, ...pal('#f3c9ae', '#c98fa4'), type: K.ashlar, cell: [90, 6] }); W(A, B, 30, -6, 2.1, { ...G, ...stone, type: K.ashlar, cell: [140, 5] }); W(A, B, 29.7, 2.1, 2.6, { ...G, ...stone }, 70, -1); W(A, B, 29.7, 2.6, 3.4, { ...G, ...pal('#f3e2c4', '#c9a894'), type: K.baluster, cell: [600, 1] }, 70, -1); S(A, B, 29.5, 30.1, 3.4, { ...G, ...stone }); S(A, B, -60, -13, .1, { ...G, ...pal('#b98aa0', '#8a5f88') }, 40); up(M.pack())
      const TX = new Mesh(); nyTaxi(TX, { group: 0 }); up(TX.pack([24, 52, 86, 134, 178].map((s, i) => { const p = beside(s, i % 2 ? 2.4 : -4.8); return { x: p[0], y: .04, z: p[2], ry: -road(s).a, s: 1.12 } })))
    }
    for (let c = 0; c < 6; c++) { const M = new Mesh(), my = TREES.filter(t => t.c === c); tree(M, 9.6, 4.5, 5 + c * 3, LEAVES[c].map(rgb), { group: 0 }, 760); up(M.pack(my.map(t => ({ x: t.x, z: t.z, ry: t.ry, s: t.k > 0 ? .98 : .9, group: 0, delay: hypot(t.x - HOUSE.dial[0], 46, t.z - HOUSE.dial[2]) / 190, rad: 13, mid: 5.5 })))) }
    birdKit(up, 'gull', { ...BIRDS.gull, a: pal('#ffffff', '#8fb8ff'), tip: pal('#2f49b8', '#1a2870'), span: 1.4, tail: .36 }, { group: 1 }); kiteKit(up, 'kite')
    { const M = new Mesh(); streetLamp(M, 0, 0, {}); const L = []; for (let i = 0; i < 24; i++) { const s = -46 + i * 10.4, d = i % 2 ? 9.9 : -9.4, p = beside(s, d); L.push({ x: p[0], z: p[2], ry: -road(s).a, s: 1.18, group: 0 }) } for (let i = 0; i < 16; i++) { const p = beside(-10 + i * 17, 27.5); L.push({ x: p[0], y: 2.1, z: p[2], ry: -road(-10 + i * 17).a, group: 0 }) } up(M.pack(L)) }
    const put = (s, f, o = {}, d = -13) => { const M = new Mesh(), p = beside(s, d); f(M); up(M.pack([{ x: p[0], y: .1, z: p[2], ry: facing(s), ...o }])) }, B = { group: 0 }
    put(4, M => classic(M, { W: 25, D: 22, floors: 4, bays: 7, st: STONE.warm, top: 3 }, B)); put(-24, M => classic(M, { W: 28, D: 22, floors: 5, bays: 8, st: STONE.grey, top: 1 }, B)); put(48, M => classic(M, { W: 32, D: 22, floors: 5, bays: 9, st: STONE.pale, giant: 1, top: 2 }, B))
    { const M = new Mesh(), T = new Mesh(); nyClockTower(M, B, T); up(M.pack([HOUSE.q])); up(T.pack([HOUSE.q]), 'tower') }
    put(86, M => classic(M, { W: 24, D: 22, floors: 5, bays: 7, st: STONE.pale, arch: 1, top: 2 }, B)); put(156, M => classic(M, { W: 25, D: 22, floors: 4, bays: 8, st: STONE.red, top: 1, giant: 1 }, B)); put(182, M => classic(M, { W: 22, D: 22, floors: 6, bays: 6, st: STONE.grey, top: 3 }, B)); put(207, M => flatiron(M, B)); put(238, M => classic(M, { W: 26, D: 22, floors: 6, bays: 7, st: STONE.warm, top: 2 }, B))
    // 对岸：自由女神像、布鲁克林大桥、帝国大厦、克莱斯勒大厦、世贸中心与曼哈顿天际线
    const ry = FAR_RY, over = (f, x, d, s = 1, o = {}) => { const M = new Mesh(), p = PUDONG(x, 0, d); f(M); up(M.pack([{ x: p[0], y: -2, z: p[2], ry, s, ...o }])) }, E = { group: 3 }
    { const M = new Mesh(), B1 = new Mesh(), B2 = new Mesh(), at = [{ x: LIBERTY.foot[0], y: -2, z: LIBERTY.foot[2], ry }]; statueOfLiberty(M, { group: 1 }, B1, B2); up(M.pack(at), 'liberty'); up(B1.pack(at), 'part', { c: LIBERTY.crown, on: .65, y: 282 }); up(B2.pack(at), 'part', { c: LIBERTY.torch, on: .92, y: 366 }) }
    over(M => empireState(M, E), 210, 820); over(M => chryslerBldg(M, E), 76, 790); over(M => oneWTC(M, E), 144, 750); over(M => brooklynBridge(M, { group: 1 }), 26, 372, .8)
    { const by = Array.from({ length: 8 }, () => []); [[-420, 760], [-372, 640], [-330, 800], [-290, 690], [-250, 860], [-232, 740], [-176, 620], [-140, 760], [-112, 900], [212, 700], [232, 880], [262, 800], [300, 700], [338, 830], [380, 690], [430, 800], [-196, 1040], [320, 1000], [-470, 900], [480, 960], [-24, 900, .42], [6, 960, .36], [36, 940, .4], [60, 860, .5], ...Array.from({ length: 34 }, (_, i) => [-400 + i * 25 + (i * 7 % 5) * 3, 400 + (i * 11 % 7) * 16, .16 + (i * 5 % 6) * .03])].forEach(([x, d, k], i) => { if (k && d < 520 && abs(x + 60) < 62) return; const p = PUDONG(x, 0, d); by[i % 8].push({ x: p[0], y: -2, z: p[2], ry: ry + (i % 3 - 1) * .3, s: k || .78 + (i * 5 % 7) * .07 }) }); for (let i = 0; i < 8; i++) { const M = new Mesh(); skyscraper(M, i, E); up(M.pack(by[i])) } }
    { const M = new Mesh(), g = (x0, x1, d0, d1, y, o) => M.poly([[x0, d0], [x1, d0], [x1, d1], [x0, d1]].map(([x, d]) => PUDONG(x, y, d)), { ...E, ...o }, null, [0, 1, 0]); g(-2200, 2200, 302, 3200, -1.8, pal('#c98ab8', '#8a5fb0')); { const R = rng(91), c = [pal('#3fc46a', '#157a5c'), pal('#8fd84a', '#2f9a5a'), pal('#2fa870', '#12685a'), pal('#ffb02e', '#d8641f'), pal('#ff7a8a', '#b83a6a')]; for (let i = 0; i < 64; i++) { const x = -420 + i * 13 + R() * 6, id = newId(), col = c[pow(R(), 1.5) * 5 | 0]; for (let j = 0; j < 3; j++) { const X = x + (R() - .5) * 13, d = 306 + R() * 18, r = 4.4 + 4.4 * R(), p = PUDONG(X, 0, d); M.grid(10, 5, (u, v) => { const t = u * TAU, b = v * PI / 2, k = r * (1 + .11 * sin(t * 5 + i) * cos(b)); return [p[0] + cos(t) * cos(b) * k, -2.3 + sin(b) * k * 1.15, p[2] + sin(t) * cos(b) * k] }, { group: abs(x + 40) < 130 ? 1 : 3, ...col, type: K.leafy, id, edge: .7, tone: .52 }) } } } M.grid(40, 1, (u, v) => PUDONG(mix(-900, 900, u), mix(-6, -.4, v), 300), { ...E, ...pal('#e8cdb8', '#a98aa8'), type: K.ashlar, cell: [240, 1] }, true, () => [-LOOK.x, 0, -LOOK.z])
      up(M.pack(), null, null, true) }
    const boat = (f, x, d, turn, s, v) => { const M = new Mesh(), p = PUDONG(x, 0, d), r = ry + turn; f(M); up(M.pack([{ x: p[0], y: -4, z: p[2], ry: r, s }]), 'sail', { r, v }) }
    boat(M => nyFerry(M, E), -34, 250, PI / 2 - .3, 1.7, 7); boat(M => nyFerry(M, E), 92, 214, -PI / 2 + .16, 1.25, 6); boat(M => sydneyBoat(M, 3, { ...E, plain: 1 }), -70, 150, 1.8, 1.3, 5)
    up(gulls([[-22, 60, 130, 0], [-10, 66, 150, 1.4], [22, 62, 140, 2.6], [36, 74, 190, 3.8]].map(([x, y, d, ph]) => { const p = PUDONG(x, y, d); return [p[0], p[1], p[2], ph, ry + .5] }), E))
  },
  hits: [
    { step: 42, g: 0, dive: 2, leave: 8.8, from: V.add(SH_CREST, [0, 2.4, 0]), way: SH_UP, land: HOUSE.raw, tail: .07, core: q => carry(crouch(q.hs[0]), HOUSE.raw), mid: HOUSE.dial, floor: .1, grow: 330, rate: 1.5, sea: 0, sc: [0, 0], knock: 2.6, r: 19, n: 620, petals: 130, rings: 2, ring: 40, hole: 5, pour: [beside(138, -3, .2), beside(116, 7, 9), beside(154, -20, 27), beside(103, -26, 66), beside(112, -30, 88), beside(128, -40, 74)].map((p, i) => Object.assign(p, { k: [.5, .6, .8, .3, .2, .35][i] })), pools: TREES.slice(0, 12).map(t => ({ p: [t.x, 0, t.z], r: 9, d: .34 + hypot(t.x - HOUSE.dial[0], 46, t.z - HOUSE.dial[2]) / 190 })), cols: ['#ffb81f', '#ff5a2a', '#ffe27a', '#ff4f9c', '#fff6dc'] },
    { step: 48, g: 1, dive: 1.98, leave: 4.6, way: SH_ACROSS, land: [LIBERTY.foot[0], 6, LIBERTY.foot[2]], tail: .1, core: q => { const { a, w } = q.hs[1]; return a < 0 ? [LIBERTY.foot[0], climb(w) - 2, LIBERTY.foot[2]] : LIBERTY.torch }, burstAt: [LIBERTY.torch, LIBERTY.crown], mid: LIBERTY.foot, floor: -2, grow: 210, rate: 1.7, s0: 60, sea: 460, sc: [LIBERTY.foot[0], LIBERTY.foot[2]], knock: 3.4, r: 118, n: 520, petals: 90, pour: [PUDONG(-148, 90, 560), PUDONG(-26, -3, 236), PUDONG(98, 330, 790), PUDONG(-112, -3, 286), PUDONG(150, 210, 760), PUDONG(28, 26, 372)].map((p, i) => Object.assign(p, { k: [.5, .55, .5, .45, .6, .8][i] })), cols: ['#42e0c4', '#ffd84a', '#ff923a', '#fff6c8', '#24a8a0'] },
    { step: 58, g: 3, dive: 2, leave: 8.6, from: LIBERTY.torch, way: [PUDONG(-16, 266, 520), PUDONG(10, 120, 720)], tail: .12, core: () => PUDONG(27, 50, 900), glint: [1.6, .8], ring: 44, mid: PUDONG(27, 10, 640), grow: 8500, rate: 2.4, sea: 3000, sc: (p => [p[0], p[2]])(PUDONG(0, 0, 300)), knock: 3.2, r: 60, n: 860, petals: 120, far: 130, cols: ['#fff3a8', '#ffd23f', '#ff923a', '#ffe88a', '#f4508c'] }]
}

/* ==================== 三、日本 · 富士山云海（情书互动 + 富士山 + 樱花树 + 红鸟居五重塔） ==================== */
function puffs (n, seed, spot) {
  const R = rng(seed), L = []; for (let i = 0; i < n; i++) { const p = spot(R, i); if (p) L.push({ x: p[0], y: p[1], z: p[2], s: p[3], ry: R() * TAU, ph: R() * 9 }) } return L
}
const puffMesh = (seed, o) => { const M = new Mesh(), R = rng(seed), w = R() * 9; M.grid(16, 8, (u, v) => { const t = u * TAU, b = v * PI / 2, k = 1 + .11 * sin(t * 4 + w) * cos(b) + .07 * sin(t * 7 + b * 4 + w * 2); return [cos(t) * cos(b) * k, sin(b) * k * .62 - .1, sin(t) * cos(b) * k * .9] }, { type: K.cloud, mover: MOVE.bob, ...o }, true, null, (u, v) => [u * 2 - 1, v * 1.5 - .7]); return M }
function crag (M, x, y, z, w, h, seed, o, top = .5) {
  const R = rng(seed), n = 7, f = Array.from({ length: n }, () => .76 + .46 * R()), c = R() * 6, st = [R(), R(), R()].map(v => .25 + .65 * v), at = (u, v) => { const k = u * n, i = floor(k) % n, j = (i + 1) % n, q = k - floor(k), r = mix(f[i], f[j], q) * (1 - .1 * sin(q * PI)), t = u * TAU + c, sh = st.reduce((a, s, m) => a - (v > s && (i + m) % 3 === 0 ? .16 : 0), 1), cap = v > .86 ? 1 - .82 * pow((v - .86) / .14, 1.5) : 1, a = w * r * sh * mix(1, top, pow(v, 1.15)) * cap; return [x + cos(t) * a, y + h * (v + .05 * sin(k * 2.7 + seed) * v * v), z + sin(t) * a * .85] }
  return M.grid(28, 16, at, { ...o, type: K.cliff }, true)
}
function mountFuji (M, x, y, z, R0, H, o) { // 标志性宽阔对称富士山微凹优美锥体：黛青火山坡 + 锯齿雪线白雪冠 + 火山口平顶
  const blue = { ...o, ...pal('#5c78d4', '#2c3d8c'), type: K.cliff, edge: .7 }, snow = { ...o, ...pal('#ffffff', '#d8e6ff'), type: K.snow, edge: .75 }
  const at = (u, v) => {
    const t = u * TAU, rad = R0 * (.11 + .89 * pow(1 - v, 1.36)) * (1 + .025 * sin(t * 7 + .4) * (1 - v))
    const dip = v > .96 ? -1.2 * pow((v - .96) / .04, 2) : 0
    return [x + cos(t) * rad, y + H * v + dip, z + sin(t) * rad * .82]
  }
  const N = 48; M.grid(N, 9, (u, v) => at(u, v * .58 + .045 * sin(u * TAU * 12) * ss(.3, 1, v)), blue, true)
  M.grid(N, 9, (u, v) => { const s0 = .54 + .065 * sin(u * TAU * 12) + .025 * cos(u * TAU * 5); return at(u, mix(s0, 1, v)) }, snow, true)
  return M
}
function sakuraPad (M, x, y, z, r, seed, o, flat = .56) { const w = seed * 1.7; return M.grid(16, 8, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, k = r * (1 + .13 * sin(t * 5 + w) * cos(b) + .08 * sin(t * 9 + w * 2)); return [x + cos(t) * cos(b) * k, y + sin(b) * k * flat, z + sin(t) * cos(b) * k * .88] }, { type: K.leafy, ...o }) }
const SAKURA1 = pal('#ffb4d2', '#ee5c94'), SAKURA2 = pal('#ffe8f2', '#ff8ab8'), GRANITE = pal('#d8c8b6', '#8a7a78'), BARK = pal('#6e444a', '#3d2434')
function smallSakura (M, x, y, z, h, seed, o) { const R = rng(seed), l = (R() - .5) * h * .3; M.tube([[x, y - .4, z], [x + l * .5, y + h * .5, z], [x + l, y + h, z]], h * .045, 5, { ...o, ...BARK, type: K.rock }, h * .02); for (let i = 0; i < 3; i++) sakuraPad(M, x + l * (.5 + i * .25) + (R() - .5) * h * .3, y + h * (.58 + i * .2), z, h * (.44 - i * .07), seed + i, { ...o, ...(i % 2 ? SAKURA1 : SAKURA2) }) }
function toriiPagoda (M, x, y, z, o) { // 忠灵塔风格朱红五重塔 + 鸟居
  const red = { ...o, ...pal('#ff4232', '#b81a28') }, roof = { ...o, ...pal('#4c5474', '#2a3048'), type: K.tile }, cream = { ...o, ...pal('#fff6e8', '#dfd0c4') }, gold = { ...o, ...pal('#ffd84a', '#c88a24'), type: K.gilt }
  M.push(x, y, z)
  let h = 0; for (let i = 0; i < 5; i++) {
    const w = 3.2 - i * .36, th = 2.45 - i * .12
    M.slab(-w * .65, h, -w * .65, w * .65, h + th * .76, w * .65, cream)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.slab(sx * w * .66 - .14, h, sz * w * .66 - .14, sx * w * .66 + .14, h + th * .76, sz * w * .66 + .14, red)
    M.slab(-w * .8, h + th * .62, -w * .8, w * .8, h + th * .82, w * .8, red)
    crown(M, 4, (w + 1.1) * 1.32, (w * .66) * 1.1, h + th * .76, .85, .58, roof, 0, red)
    h += th
  }
  M.lathe([[.55, h + .2], [.34, h + 1], [.22, h + 2.8], [.34, h + 3.1], [.06, h + 4.4]], 10, gold)
  // 前方朱红大鸟居
  M.push(0, 0, 4.4); for (const s of [-1, 1]) M.tube([[s * 2.1, -.2, 0], [s * 1.9, 5.2, 0]], .24, 8, red, .2)
  M.slab(-2.5, 4.05, -.18, 2.5, 4.45, .18, red); M.slab(-.32, 4.45, -.2, .32, 5.2, .2, gold)
  M.grid(14, 2, (u, v) => { const k = u * 2 - 1; return [k * 3.2, 5.2 + v * .45 + .55 * pow(abs(k), 2.5), (v - .5) * .45] }, red)
  M.grid(14, 2, (u, v) => { const k = u * 2 - 1; return [k * 3.32, 5.65 + v * .22 + .6 * pow(abs(k), 2.5), (v - .5) * .54] }, roof)
  M.pop(); M.pop()
}

const SONG = { x: 17.8, y: 16, z: -92, s: 1.3 }, PEAK = [-34, -222], DOME = [-22, -112], DOME_AT = [-18, 9, -81]
const ARMS = [
  { root: [-1.5, 6.2], tip: [-10.4, 5.2], pads: [[.45, 2.0], [.72, 2.4], [1, 2.5]], w: 1 }, { root: [-1.1, 4.4], tip: [5.2, 5.2], pads: [[.6, 2.0], [1, 2.2]], w: .85 }, { root: [-1.9, 7.8], tip: [4.4, 8.6], pads: [[.5, 2.2], [1, 2.4]], w: .9 }, { root: [-2.1, 8.6], tip: [-7.2, 8.8], pads: [[.5, 2.3], [1, 2.5]], w: .95 }, { root: [-2.3, 9.6], tip: [-2, 11.6], pads: [[.4, 2.9], [1, 3.1]], w: .6 }]
const STONE_AT = { x: -12, y: 28, z: -115, s: 1 }
const SINK = [[-1.2, 16.1, 40, 0, 86], [-1, 15.4, 35.6, -.5, 86], [-.8, 14.6, 31.3, -2, 86], [-.6, 13.5, 27, -5.5, 86], [-.4, 12, 22.7, -11, 86], [-.2, 9.7, 18.3, -18.2, 85], [0, 6.3, 14, -25.8, 85], [.15, 2.8, 10.9, -31.6, 85], [.3, -1.6, 8, -37, 85], [.45, -6.3, 5.3, -40.4, 85], [.6, -10.9, 2.6, -40.6, 85], [.75, -15, -.2, -37, 85], [.9, -18.5, -3.4, -31, 85], [1.05, -21.2, -7, -24.5, 85], [1.2, -23, -10.9, -18, 86], [1.35, -24.2, -14.9, -11.6, 86]]
const sinkRows = (at, t0, c0, c1) => SINK.filter(r => r[0] >= c0 - 1e-6 && r[0] <= c1 + 1e-6).map(([c, y, z, p, f]) => [t0 + c, at[0], at[1] + y, at[2] + z, 0, p, f])
const HS_GAP = [0, -2, -154.6], HS_SUN = [0, 64, -900], HS_HOLD = [0, 18, -161]
const kiteAt = (t, L) => { const o = ss(8.95, 9.86, t), p = V.add(L.eye, V.add(V.mul(L.f, 12), V.add(V.mul(L.u, 12 * L.tan[1] * mix(.14, .64, ss(.1, 1.5, t)) + .35 * sin(now * 1.3) * ss(0, 1, t)), V.mul(L.r, 1.1 * sin(now * .9) * ss(.2, 1.6, t))))); return lerp3(p, V.add(DOME_AT, [0, 1.8, 0]), o) }
const hsRise = q => { const a = q.hs[0].a; return a < 0 ? -90 : -74 * exp(-a * 9) + 5 * exp(-a * 3.4) * sin(min(a * 11, PI * 3)) }
const FUJI = {
  step: 64, enter: { step: 64, kind: 'plain', cut: .4, len: .4 },
  sky: ['#fffbe6', '#ffe07a', '#ffb8b8', '#ff86b0', '#9a8cf0', '#4f86f0'].map(rgb), spread: 1.45, sunDir: V.norm([.42, .62, .4]), key: [1.16, .96, .78], shade: [.8, .72, .92], glow: rgb('#ffd38a'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [120, 700], haze: [...rgb('#ffe0d4'), .0009], shadow: { c: [0, 20, -120], r: 66, h: 66, d: 190 }, sway: () => .6,
  snow: t => t > 12.1 ? { cols: ['#ffb8d2', '#ffe8f2', '#ff8ab8', '#ffffff'], rate: 28, size: .05, fall: .55, wind: .7 } : null,
  disc: (t, q) => { const a = q.hs[3].a, w = q.hs[3].w; return a < 0 ? [0, -.13 - .02 * w, .1] : [0, mix(-.02, .17, outBack(clamp(a / .5), 1.8)), .1 * (1 + .45 * spring(a, 6, 16))] },
  extra: (q, L) => q.t < 10.4 ? FUJI.page(q.t, L) : {},
  cam: glide([[0, 0, 46, 338, 0, 70, 84], [.4, 0, 47, 325, 0, 70, 84], [.8, 0, 47.6, 312, 0, 57, 85], [1.25, 1, 46, 297, 1, 32, 87], [1.7, 3.4, 41.6, 282, 3, 12, 88], [2.25, 7.4, 34.6, 263, 5, 2, 88], [3.3, 7, 28, 228, -8, 2, 88], [4.7, -8, 25, 180, -8, 4, 87], [6.1, -9, 25, 133, 7, 3, 87], [7.5, 3, 25, 88, 7, 3, 86], [8.7, 3.4, 21.8, 50, 1, 4.6, 84], [9.6, .8, 20.4, 26, -3.6, 5, 84], [10.435, 0, 19.6, 2, -5, 5, 84], [11.3, 0, 20, -22.6, -1.4, 4.8, 85],
    [12.065, 0, 20.6, -45, 6.2, 5, 84], [12.5, 0, 20.5, -58, 3, 6.4, 85], [13.043, 0, 19.8, -74.4, -4.4, 8, 84], [13.6, 0, 17.8, -91, -2.6, 5, 85], [14.1, 0, 15.6, -105, -.4, 2, 86], ...sinkRows(HS_GAP, 15.652, -1.2, 1.05)], -99, .08),
  acts: {
    kite: q => {
      const t = q.t, tilt = posed([0, 0, 0], 0, { rx: -.32 + .08 * sin(now * 2.3), rz: t < 8.95 ? 0 : .14 * sin(now * 1.7) }); if (t < 8.95) { const L = lens(STOPS[q.stop], now), p = kiteAt(t, L); return { pose: times(steer(p, L.f, 3.5, .14 * sin(now * 1.7)), tilt), core: [...p, 1e3], str: 1, pop: .75 } }
      const g = now - hop(hitOf(q, 4)).t1; if (g > 0) { const d = V.norm([0, -.86, -.5]), p = V.add(HS_GAP, V.mul(d, 24 * g)), s = 3.5 * (1 - ss(.15, .72, g)); return s < .05 ? { gone: 1 } : { pose: times(steer(V.add(p, [0, 1.8, 0]), d, s), tilt), core: [...p, 1e3], str: 1, pop: .75 } }
      const r = chain(q, [0, 1, 2, 3, 4], { s: 3.5, off: [0, 1.8, 0], after: .1, rise: 0, bank: 1.1, lift: .7, keep: .05 }); return r.gone ? r : { ...r, pose: times(r.pose, tilt), pop: .75 }
    },
    bulge: q => { const h = q.hs[0], a = h.a, w = h.w, z = .5 + .5 * ss(-1.6, -.3, a) + .45 * w * w; return a >= 0 ? { gone: 1 } : { pose: posed([DOME[0], 0, DOME[1]], 0, { s: [z * (1 + .04 * shiver(a, w)), z * (1 + .5 * w), z], d: [shiver(a, w) * .5, 0, 0] }), core: [...DOME_AT, w * 13], heat: w, hot: [...DOME_AT, 12 * w + 1], str: 1 } },
    peak: q => { const h = q.hs[0], a = h.a, y = hsRise(q); return a < 0 ? { gone: 1 } : { pose: posed([PEAK[0], 0, PEAK[1]], 0, { d: [0, y, 0], s: [1 - .05 * spring(a), 1 + .09 * spring(a), 1] }), core: [PEAK[0], 42 + y, PEAK[1] + 20, 40 + 240 * (1 - exp(-a * 5))], heat: .5 * exp(-a * 5), pop: .35 } },
    post: q => { const a = q.hs[0].a, b = q.hs[2]; return a < 0 ? { gone: 1 } : { pose: posed([0, 0, 0], 0, { d: [0, hsRise(q), 0] }), core: [STONE_AT.x, STONE_AT.y, STONE_AT.z, b.a < 0 ? 0 : 80 * (1 - exp(-max(0, b.a - .1) * 5))], str: b.str } },
    trunk: q => { const h = q.hs[1], a = h.a; return { core: [SONG.x - 1.5, SONG.y + 8, SONG.z, a < 0 ? 3.4 * h.w : 3.4 + 30 * (1 - exp(-a * 7))], heat: a < 0 ? .7 * h.w : .6 * exp(-a * 6), hot: [SONG.x - 2.4, SONG.y + 9.6, SONG.z, 4], str: a < 0 ? 1 : undefined, pop: .5, pose: posed([SONG.x, SONG.y, SONG.z], 0, { rz: a < 0 ? -.05 * h.w + .006 * shiver(a, h.w) : .09 * spring(a, 4, 11) }) } },
    arm: (q, m) => { const h = q.hs[1], a = h.a, w = h.w, r = FUJI.acts.trunk(q), out = m.side, shut = 1.02 * m.w, ang = a < 0 ? out * (shut * (.72 + .28 * w) + .02 * shiver(a + m.w, w)) : out * (shut * exp(-a * 15) - .2 * m.w * spring(a - .05, 4.2, 12) * ss(.03, .1, a)), k = a < 0 ? .84 - .05 * w : 1 + .1 * spring(a, 5, 13); return { ...r, pose: posed(m.root, 0, { rz: ang, s: [k, k, k] }) } },
    pagoda: q => { if (q.hs[0].a < 0) return { gone: 1 }; const h = q.hs[2], a = h.a, lift = ss(-1.15, -.25, a), up_ = hsRise(q); if (a < 0) return { pose: posed([STONE_AT.x, STONE_AT.y, STONE_AT.z], 0, { d: [shiver(a, h.w) * .16, 4.6 * lift + .5 * h.w + up_, 0], rz: .08 * lift * sin(q.t * 5) + .012 * shiver(a, h.w), s: [1 - .03 * h.w, 1 + .05 * h.w, 1] }), core: [STONE_AT.x, STONE_AT.y + 9 + 4.6 * lift, STONE_AT.z, 6.5 * h.w], heat: .8 * h.w, hot: [STONE_AT.x, STONE_AT.y + 9 + 4.6 * lift, STONE_AT.z + 3, 5.5], str: 1, pop: .45 }; const sq = spring(a, 9, 26); return { pose: posed([STONE_AT.x, STONE_AT.y, STONE_AT.z], 0, { s: [1 + .16 * sq, 1 - .2 * sq, 1 + .16 * sq], d: [0, max(0, 5.1 - a * 170), 0], rz: .04 * exp(-a * 4) * sin(a * 19) }), core: [STONE_AT.x, STONE_AT.y + 4, STONE_AT.z, 6 + 65 * (1 - exp(-a * 6))], heat: .5 * exp(-a * 6), pop: .45 } },
    sea: q => { const a = q.hs[4].a; return a < 0 ? null : { pose: posed([0, 0, 0], 0, { d: [0, 7 * ss(.08, .5, a), 0] }) } },
    lid: (q, m) => { const { a, str } = q.hs[4], c = q.t - 15.652, k = ss(-.95, .05, c) + (a < 0 ? 0 : 1.15 * (1 - exp(-a * 4.2))), l = m.far * k; return { pose: posed(m.p, m.ry, { d: [0, -2.4 * min(1, k) + (a < 0 ? 0 : 7 * ss(.08, .5, a)), l], rx: l / 32 }), core: [HS_GAP[0], HS_GAP[1], HS_GAP[2], a < 0 ? 0 : 70 * (1 - exp(-a * 5))], str: a < 0 ? 1 : str, pop: .4 } },
    gap: q => q.t < 14.66 ? { gone: 1 } : { mask: 1 }
  },
  build (up) {
    const spots = puffs(560, 11, (R, i) => { const near = i < 290, z = near ? 372 - 560 * R() : -40 - 760 * pow(R(), 1.25), x = (R() - .5) * (near ? 150 : 130 + abs(z) * 1.35), s0 = near ? 7 + 10 * R() : 10 + 13 * R() + abs(z) * .035, s = abs(x) < 24 && z < 10 && z > -140 || abs(x) < 60 && abs(z - HS_GAP[2]) < 40 ? min(s0, 12) : s0; if (hypot(x - HS_GAP[0], z - HS_GAP[2]) < 16 + s) return null; if (hypot(x - DOME[0], z - DOME[1]) < 22 + s * .5) return null; return [x, -5 - s * .12 + 2.5 * R(), z, s] }).concat(puffs(90, 12, R => { const x = (R() - .5) * 76, z = 12 - 186 * R(); return hypot(x - DOME[0], z - DOME[1]) < 24 || hypot(x - HS_GAP[0], z - HS_GAP[2]) < 28 ? null : [x, -6.4 + 1.6 * R(), z, 10 + 2.4 * R()] }))
    { const R = rng(77); [[-34, 300, 30], [30, 262, 38], [-30, 222, 44], [36, 196, 30], [-40, 158, 36], [31, 128, 46], [-33, 92, 34], [37, 66, 30], [-52, 40, 40], [58, 20, 34], [-70, 250, 50], [74, 150, 54]].forEach(([x, z, h]) => { for (let k = 0; k < 11; k++) { const u = k / 10, w = 15 * (1 - u * .62), a = R() * 6.3; spots.push({ x: x + cos(a) * w * .75, y: u * h + 2 * R(), z: z + sin(a) * w * .6, s: w * (.62 + .3 * R()), ry: R() * TAU, ph: R() * 9 }) } }) }
    { const M = new Mesh(); M.grid(40, 9, (u, v) => { const r = 16.5 * pow(44, v), t = u * TAU; return [HS_GAP[0] + cos(t) * r, -7, HS_GAP[2] + sin(t) * r] }, { group: 3, ...pal('#ffe9df', '#f7b6c4'), type: K.cloud, edge: 0 }, true, () => [0, 1, 0]); up(M.pack(), 'sea', null, true) }
    for (let k = 0; k < 3; k++) up(puffMesh(k + 1, { group: 3, ...pal('#fff6e6', ['#f59ab8', '#ffb48e', '#d79ad8'][k]), edge: .8 }).pack(spots.filter((_, i) => i % 3 === k)), 'sea')
    { const M = puffMesh(5, { group: 0, ...pal('#fff2d8', '#ffc296') }); up(M.pack([{ x: DOME[0], y: -4, z: DOME[1], s: 25 }]), 'bulge', null, true) }
    { // 富士山巍峨破云而出，完整坐镇樱花与忠灵塔后方天际！
      const M = new Mesh(); mountFuji(M, PEAK[0], -18, PEAK[1], 92, 102, { group: 0 }); up(M.pack(), 'peak')
    }
    { // 右侧山崖上的巨型垂枝樱花树！
      const C = new Mesh(), o = { group: 1, ...GRANITE }; C.slab(SONG.x - 5, -14, SONG.z - 7, SONG.x + 8, SONG.y - .2, SONG.z + 3.4, { ...o, type: K.cliff }); crag(C, SONG.x - 6, -14, SONG.z - 1, 5, SONG.y + 11, 32, o, .8); crag(C, SONG.x + 3, -14, SONG.z + 2.6, 5, SONG.y + 9, 34, o, .8); crag(C, SONG.x + 14, -14, SONG.z - 4, 10, SONG.y + 36, 33, o, .7); smallSakura(C, SONG.x + 12, SONG.y + 14, SONG.z + 1, 5, 71, o); up(C.pack())
      const T = new Mesh(), b = { group: 1, ...BARK, type: K.rock, tone: .6 }; T.push(SONG.x, SONG.y, SONG.z, 0, SONG.s); T.tube([[.2, -1, 0], [-.3, 1.4, .1], [-.9, 3.6, 0], [-1.4, 6, -.1], [-2, 8.4, 0], [-2.3, 10.2, 0]], .72, 9, b, .3); T.tube([[.3, -.6, .2], [1.6, -.2, .5], [2.6, -.7, .7]], .34, 6, b, .12).tube([[-.4, -.5, .3], [-1.7, -.3, .6], [-2.6, -.8, .8]], .3, 6, b, .1); T.pop(); up(T.pack(), 'trunk')
      ARMS.forEach((A, i) => { const M = new Mesh(), [rx, ry] = A.root, [tx, ty] = A.tip, side = sign(tx - rx) || 1; M.push(SONG.x, SONG.y, SONG.z, 0, SONG.s); M.tube([[rx, ry, 0], [mix(rx, tx, .35), mix(ry, ty, .3) + .5, .3], [mix(rx, tx, .7), mix(ry, ty, .72) + .3, .2], [tx, ty, 0]], .26, 6, b, .08); for (const [u, r] of A.pads) { const id = newId(); sakuraPad(M, mix(rx, tx, u), mix(ry, ty, u) + .6, .3, r, i * 3 + u * 5, { group: 1, ...SAKURA1, id }); sakuraPad(M, mix(rx, tx, u) + side * r * .48, mix(ry, ty, u) + .3, -.5, r * .85, i * 5 + u * 3, { group: 1, ...SAKURA2, id }) } M.pop(); up(M.pack(), 'arm', { root: placed([rx, ry, 0], SONG), side: i === 4 ? -.35 : side, w: A.w }) })
    }
    { // 左侧山崖与悬空朱红五重塔+大鸟居
      const C = new Mesh(), o = { group: 2, ...GRANITE }; { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3; p.push([STONE_AT.x + cos(a) * 6.4, STONE_AT.y + .1, STONE_AT.z + sin(a) * 5.6]) } for (let i = 0; i < 8; i++) { const a = p[i], b = p[(i + 1) % 8], k = q => [STONE_AT.x + (q[0] - STONE_AT.x) * 1.7, -14, STONE_AT.z + (q[2] - STONE_AT.z) * 1.7]; C.poly([k(b), k(a), a, b], { ...o, type: K.cliff }) } C.poly(p, { ...o, type: K.rock }, null, [0, 1, 0]) } crag(C, STONE_AT.x - 11, -14, STONE_AT.z - 4, 8, STONE_AT.y + 24, 42, o); [[-6.4, -3, 2, 5], [6.6, -5, 1, 4.4], [3.6, .1, 1.6, 3.2], [-10, 11, 1, 5]].forEach(([x, y, z, h], i) => smallSakura(C, STONE_AT.x + x, STONE_AT.y + y, STONE_AT.z + z, h, 80 + i, o)); up(C.pack(), 'post', null, true)
      const S = new Mesh(); toriiPagoda(S, STONE_AT.x, STONE_AT.y, STONE_AT.z, { group: 2 }); up(S.pack(), 'pagoda')
    }
    kiteKit(up, 'kite')
    { // 云洞
      for (let i = 0; i < 8; i++) { const M = new Mesh(), t = i / 8 * TAU + .3, near = i % 2 === 0, r = near ? 4.6 : 9.6, s = near ? 9.4 : 10.4, p = [HS_GAP[0] + sin(t) * r, HS_GAP[1] - (near ? .4 : 1.2), HS_GAP[2] + cos(t) * r]; lump(M, ...p, s, s * .64, s * .92, i * 5 + 2, { group: 5, ...pal('#fff6e6', ['#f59ab8', '#ffb48e', '#d79ad8'][i % 3]), type: K.cloud, tone: .5 }, .08, 22); up(M.pack(), 'lid', { p, ry: t, far: near ? 19 : 15 }, true) }
      const M = new Mesh(); M.disc([HS_GAP[0], -19, HS_GAP[2]], 560, 40, { group: 3 }, [1, 0, 0], [0, 0, -1]); up(M.pack(), 'gap', null, true)
    }
    { const M = new Mesh(), R = rng(5); for (let i = 0; i < 22; i++) { const z = -340 - 400 * R(), x = (i % 2 ? 1 : -1) * (46 + (60 + abs(z) * .5) * R()), h = 24 + 32 * R(); crag(M, x, -16, z, 12 + 16 * R(), h, 100 + i, { group: 3, ...pal('#b9a4d8', '#6a5cae'), edge: .7 }, .5) } up(M.pack()) }
  },
  hits: [
    { step: 128, g: 0, dive: 3.4, leave: 63.6, tail: .02, track: (t, L) => { const o = ss(8.95, 9.86, t), k = kiteAt(t, L); return lerp3(V.add(k, V.mul(L.u, -1.8)), DOME_AT, o) }, core: () => DOME_AT, mid: [PEAK[0], 22, PEAK[1]], grow: 135, rate: 2, knock: 1.4, quake: 1.6, r: 24, n: 420, petals: 120, blow: [0, .5, 0], ring: 42, floor: 1, pour: [[-46, 6, -98, .45], [-33, 4, -72, .4], [-8, 3, -66, .4], [-52, 42, -142, .5], [-44, 60, -148, .6], [-54, 24, -130, .5]].map(([x, y, z, k]) => Object.assign([x, y, z], { k })), cols: ['#6288f0', '#ffffff', '#ffb8d2', '#ffe27a'] },
    { step: 138, g: 1, dive: 2, leave: 8.4, from: V.add(DOME_AT, [2, 15, 3]), way: [[-8, 31, -80], [3, 32, -80]], tail: .1, core: () => [SONG.x - 2.4, SONG.y + 9.6, SONG.z + 1], mid: [SONG.x, 14, SONG.z], grow: 70, rate: 2.2, knock: 1.6, r: 11, n: 420, petals: 90, cols: ['#ff9ec4', '#ffd6e6', '#ff5a92', '#ffffff', '#ffe27a'] },
    { step: 144, g: 2, dive: 2, leave: 4.7, way: [[6, 34, -92], [-4, 41, -106]], tail: .1, core: q => { const { a, w } = q.hs[2]; return [STONE_AT.x, STONE_AT.y + 7 + (a < 0 ? 4.6 * ss(-1.15, -.25, a) + .5 * w : 0), STONE_AT.z + 2] }, burstAt: [[STONE_AT.x, STONE_AT.y + 2, STONE_AT.z + 2]], mid: [STONE_AT.x, 20, STONE_AT.z], grow: 90, rate: 2.2, knock: 1.2, quake: 3.2, r: 12, n: 460, petals: 80, blow: [0, -.12, 0], floor: 28, cols: ['#ff3b28', '#ffd84a', '#ff8ab4', '#ffffff'] },
    { step: 154, g: 3, dive: 2, leave: 8.4, way: [[-7, 38, -128], [-2, 30, -148]], land: HS_HOLD, tail: .1, core: () => HS_SUN, glint: [1.7, .8], ring: 44, mid: [0, 0, -120], grow: 3200, rate: 2.4, knock: 1.8, r: 34, n: 760, petals: 80, far: 74, cols: ['#fff3a8', '#ffd23f', '#ff9a3c', '#ffd0c0', '#ffb0d0'] },
    { step: 160, g: -1, dive: 2, leave: 4.6, from: HS_HOLD, way: [[0, 11, -160]], land: HS_GAP, tail: .12, core: () => HS_GAP, breath: 0, knock: .8, r: 7.4, n: 460, petals: 60, hole: 2.4, floor: -4, pour: [0, 1, 2, 3, 4, 5].map(i => { const t = i / 6 * TAU + .5; return Object.assign([HS_GAP[0] + sin(t) * 13, 1, HS_GAP[2] + cos(t) * 12], { k: .7 }) }), cols: ['#ffffff', '#ffd6c4', '#ffb0a0', '#fff0dc', '#ffe27a'], door: DOORWAY[160] }]
}

/* ==================== 四、马尔代夫：碧海白沙、海上木屋与冰封巨浪 ==================== */
const COCO = [-7.6, .9, -25], AQUA = ['#0f78d8', '#12a8d8', '#2fd2cc', '#97f2de', '#ffffff'].map(rgb), SA_WX = 10
const surge = t => ({ h: ss(3.1, 4.16, t), z: mix(-122, -91, ss(3.05, 4.24, t)) }), barrel = t => { const w = surge(t); return [w.z + 17, 0, 6, 1] }
function frond (M, p, a, len, droop, o, seed) {
  const R = rng(seed), d = [cos(a), 0, sin(a)], q = [-d[2], 0, d[0]], at = u => [p[0] + d[0] * len * u, p[1] + len * (.34 * sin(u * 2.2) - droop * u * u), p[2] + d[2] * len * u], n = 9; M.tube([0, .25, .5, .75, 1].map(at), .09, 4, { ...o, ...pal('#c9b04a', '#8a7a2e') }, .02); const c = pal(['#5fe06a', '#9af04a', '#35c46a'][seed % 3], '#1f9a5a'), id = newId(); for (let i = 1; i < n; i++) for (const s of [1, -1]) { const u = i / n, a0 = at(u - .045), a1 = at(u + .065), l = len * .36 * pow(sin(PI * (u * .82 + .14)), .7) * (.85 + .3 * R()), t = V.add(at(min(1, u + .16)), [q[0] * s * l, -l * .55, q[2] * s * l]); M.poly(s > 0 ? [a0, a1, t] : [a1, a0, t], { ...o, ...c, id, edge: o.leaf || .7, tone: o.leaf ? .1 : .3 }) }
}
function valve (M, sg, o) {
  const f = (u, v) => { const a = (u - .5) * 2.75, w = cos(u * 5 * TAU), r = 3.3 * v * (1 + .1 * w * v), h = 1.25 * pow(sin(min(1, v * 1.02) * PI * .56), .8) * (1 - .35 * pow(abs(u - .5) * 2, 2)) * (1 - .55 * ss(.62, 1, v)) + .2 * w * v; return [sin(a) * r, sg * h, cos(a) * r - 1.5] }; M.grid(40, 9, f, { ...o, ...pal('#ffb49a', '#e0637e'), type: K.flute, cell: [10, 1] }, true); M.grid(40, 9, (u, v) => { const p = f(u, v); return [p[0] * .97, p[1] - sg * .13, p[2] * .97 - .03] }, { ...o, ...pal('#fff0f4', '#d9b4ea') }, true)
}
const CREST = t => { const w = surge(t); return [6.6 + SA_WX, 19.6 * w.h, w.z + 9.6] }, curl = v => { const P = [[13, -.12], [7, -.02], [2.6, .1], [.2, .32], [-.4, .55], [.7, .78], [3.1, .95], [6.2, 1.0], [8.8, .9]], k = clamp(v) * 8, i = min(7, floor(k)), t = k - i, g = j => P[clamp(j, 0, 8)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)) }
function bigWave (M, H, o) {
  const R = rng(8), C = [['#0f4fb8', '#0a2f8a'], ['#1f8ae0', '#0f5cc0'], ['#0f63c8', '#0c3f9e'], ['#38c0ec', '#1f86d8'], ['#1573d6', '#0f4db0'], ['#8fe6f2', '#3cb4e6']].map(c => pal(...c)), n = 84, X = i => -52 + i * 104 / n, lift = x => .74 + .5 * exp(-pow((x + 3) / 13, 2)) + .05 * sin(x * .4), bow = x => .009 * x * x
  for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1), id = newId(); M.grid(1, 24, (u, v) => { const x = mix(a, b, u), p = curl(v), sw = x + (5.5 * sin(v * 2.2) + 7 * v * v * exp(-pow((x + 3) / 16, 2))) * (1 - x / 90); return [sw, p[1] * H * lift(x), p[0] * H / 15 + bow(x) + .16 * sin(v * 26 + i)] }, { ...o, ...C[[0, 2, 0, 4, 1, 4, 2, 0, 3, 4, 2, 1, 5, 4, 0, 2, 3, 0][i % 18]], id, edge: .5 }) }
  M.grid(36, 6, (u, v) => { const x = mix(-52, 52, u), sw = x + (5.5 * sin(2.2) + 7 * exp(-pow((x + 3) / 16, 2))) * (1 - x / 90); return [sw, H * lift(x) * (.9 + .16 * sin(v * PI)) * (1 - ss(.35, 1, v) * .9), 8.8 * H / 15 * cos(v * 2.2) - 30 * v + bow(x)] }, { ...o, ...pal('#1f86d8', '#0c3f9e') })
  const F = { ...o, ...pal('#ffffff', '#bfe6f8'), type: K.cloud, edge: .8 }; let fid = 0; const blob = (x, y, z, r) => { if (!(fid++ % 4)) F.id = newId(); const w = R() * 9; M.grid(12, 6, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, k = r * (1 + .12 * sin(t * 4 + w)); return [x + cos(t) * cos(b) * k, y + sin(b) * k * .85, z + sin(t) * cos(b) * k] }, F, true, null, (u, v) => [u * 2 - 1, v * 2 - 1.1]) }
  for (let i = 0; i < 74; i++) { const x = -44 + i * 1.2 + R() * .7, sw = x + (5.5 * sin(2.2) + 7 * exp(-pow((x + 3) / 16, 2))) * (1 - x / 90), p = curl(.93 + .07 * R()), y = p[1] * H * lift(x), z = p[0] * H / 15 + bow(x); blob(sw, y + .35 * R(), z - .5, .85 + .95 * R()); if (i % 2) blob(sw + (R() - .5) * 1.4, y - .9 - 1.1 * R(), z + .85, .55 + .55 * R()); if (i % 3 === 0) blob(sw + (R() - .5) * 2, y - 2.1 - 2.2 * R(), z + 1.3 + R() * 1.2, .22 + .26 * R()) }
}
const saShore = z => -5 + 74 * pow(ss(34, 128, z), 1.25) + 17.5 * exp(-pow((z + 57) / 10, 2)) - 26 * ss(-68, -98, z) - 110 * ss(-92, -200, z) + 1.5 * sin(z * .09 + 1)
const saSand = (x, z) => { const d = saShore(z) - x; return -.75 + min(4.6, max(0, d) * .17) + .28 * sin(x * .3 + z * .21) * ss(5, 14, d) + 9 * ss(46, 120, d) }
const saPow = (v, p) => sign(v) * pow(abs(v), p)
const saSkin = (c, r, seed, k = .06, p = .74) => (t, b, off = 0) => { const w = seed * 1.73, q = 1 + k * (sin(t * 2 + w) * cos(b) + .7 * sin(t * 3 + b * 2 + w * 2) * cos(b) + .6 * sin(b * 3 + w)), h = saPow(cos(b), p); return [c[0] + saPow(cos(t), p) * h * (r[0] * q + off), max(-.9, c[1] + saPow(sin(b), p) * (r[1] * q + off)), c[2] + saPow(sin(t), p) * h * (r[2] * q + off)] }
const SA_GRANITE = pal('#f6e0b8', '#b89680')
function saRock (M, skin, o, seg = 30) { return M.grid(seg, 18, (u, v) => skin(u * TAU, v * PI - PI / 2), { ...SA_GRANITE, type: K.rock, ...o }, true) }
function saStains (M, skin, seed, n, o) { const R = rng(seed); for (let i = 0; i < n; i++) { const t = .15 + 2.7 * R(), w = .035 + .07 * R(), b1 = 1.05 - .3 * R(), b0 = b1 - .5 - .9 * R(); M.grid(2, 9, (u, v) => { const b = mix(b1, b0, v), k = sin(PI * min(1, .12 + v * .95)); return skin(t + (u * 2 - 1) * w * k + .05 * sin(v * 5 + i), b, .035) }, { ...o, ...pal('#e6c8a2', '#b8987c'), type: K.rock, edge: .2, tone: .45 }) } }
const saGlyph = (M, name, skin, tc, dt, cy, ry, y0, y1, o) => patch(M, name, (u, v) => { const y = (mix(y0, y1, v) - cy) / ry; return skin(tc + dt * (1 - 2 * u), Math.asin(clamp(saPow(y, 1 / .74), -1, 1)), .07) }, o, 12, 12)
const mvCarve = (g, ch, x, y, z) => { g.font = `900 ${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = z * .08; g.strokeStyle = '#8a1438'; g.strokeText(ch, x, y); g.fillStyle = '#8a1438'; g.fillText(ch, x, y); g.lineWidth = z * .04; g.strokeStyle = '#ff385c'; g.strokeText(ch, x + z * .01, y + z * .01); g.fillStyle = '#ff385c'; g.fillText(ch, x + z * .01, y + z * .01) }
const mvHeart = (g, cx, cy, r) => { const p = (dx, dy, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx + dx, cy + dy + r * .46); g.bezierCurveTo(cx + dx - r * .95, cy + dy - r * .05, cx + dx - r * .88, cy + dy - r * .9, cx + dx, cy + dy - r * .34); g.bezierCurveTo(cx + dx + r * .88, cy + dy - r * .9, cx + dx + r * .95, cy + dy - r * .05, cx + dx, cy + dy + r * .46); g.fill() }; p(-r * .04, -r * .04, '#8a1438'); p(r * .03, r * .03, '#ff365e') }
decal('mvLove1', 4, 1, 1, 1, (g, w, h) => mvCarve(g, '2027', w / 2, h * .52, w * .42))
decal('mvLove2', 5, 1, 1, 1, (g, w, h) => mvHeart(g, w / 2, h * .54, w * .38))
decal('mvWave', 6, 1, 1, 1, (g, w, h) => { mvCarve(g, 'LOVE', w / 2, h * .34, w * .34); mvHeart(g, w / 2, h * .72, w * .22) })
decal('mvSun', 7, 1, 1, 1, (g, w, h) => { mvCarve(g, '★', w / 2, h * .2, w * .34); mvHeart(g, w / 2, h * .52, w * .24); mvCarve(g, '★', w / 2, h * .82, w * .34) })
const SA_T = { c: [-2.8, 3.7, -53], r: [6.3, 5.5, 5], t: 1.56 }, SA_H = { c: [6.4, 2.9, -61], r: [4.5, 4.3, 4], t: 1.42 }, SA_N = [-10.4, -66]
const saFace = saSkin(SA_T.c, SA_T.r, 3), saFace2 = saSkin(SA_H.c, SA_H.r, 7), SA_MARK = saFace(SA_T.t, .06, .4), SA_HIT = saFace(.8, .06, .5)
const saColumn = (t, v, off = 0) => { const y = -1 + 21 * v, r = (3.1 * pow(max(0, 1 - pow(v, 3.2)), .5) * (1 - .34 * v) + off) * (1 + .1 * sin(t * 2 + 1 + v * 3) + .06 * sin(t * 3 + v * 5)); return [SA_N[0] + cos(t) * r + 1.5 * v * v, y, SA_N[1] + sin(t) * r * .85] }
function saPalm (M, x, y, z, h, seed, o, n = 9) { M.tube(Array.from({ length: 7 }, (_, i) => [x + .24 * sin(i * 1.4), y + h * i / 6 - .4, z]), h * .046, 8, { ...o, ...pal('#e0b080', '#9a6a58'), type: K.rope }, h * .026); for (let i = 0; i < n; i++) frond(M, [x, y + h - .5, z], i / n * TAU + seed, h * (.5 + .06 * (i % 3)), .3 + .16 * (i % 2), o, seed + i); for (let i = 0; i < 5; i++) M.ball(x + cos(i * 1.3) * .45, y + h - .9 - .12 * (i % 2), z + sin(i * 1.3) * .45, .34, 9, { ...o, ...pal('#c98a3a', '#7a4a2a') }) }
function mvVilla (M, o) { // 马尔代夫标志性水上木屋（高脚木桩 + 栈桥 + 茅草尖顶 + 露台）
  const wood = { ...o, ...pal('#cfa06c', '#8e5e40'), type: K.plank }, wall = { ...o, ...pal('#fff7ea', '#e0cab2') }, thatch = { ...o, ...pal('#ffe088', '#d09446'), type: K.flute, cell: [22, 1] }, win = { ...o, ...pal('#ffea9e', '#f0a644'), type: K.glow }
  for (const x of [-2.4, 0, 2.4]) for (const z of [-2.4, 0, 2.4]) M.tube([[x, -1.6, z], [x, 1.5, z]], .14, 6, wood)
  M.slab(-3.2, 1.4, -3, 3.2, 1.72, 3.4, wood) // 木露台
  rail(M, -3.1, 3.1, 1.72, 3.25, .85, wood); M.slab(-2.1, 1.72, -2.2, 2.1, 4.3, 1.7, wall)
  M.poly([[-1.1, 2.1, 1.75], [1.1, 2.1, 1.75], [1.1, 3.9, 1.75], [-1.1, 3.9, 1.75]], win, null, [0, 0, 1])
  M.lathe([[3.6, 4.15], [3.8, 4.35], [2.4, 5.4], [1.1, 6.2], [.1, 6.9]], 4, thatch, 0, -.25) // 四坡茅草尖顶
}
function saHut (M, o, c) {
  M.tube([[0, -.4, 0], [0, 2.7, 0]], .09, 6, { ...o, ...pal('#b9824e', '#7a4f38') }); M.lathe([[2.15, 2.05], [2.25, 2.2], [1.35, 2.75], [.55, 3.2], [.06, 3.5]], 18, { ...o, ...pal('#ffdf8a', '#d99a48'), type: K.flute, cell: [26, 1] }); M.lathe([[2.18, 1.82], [2.2, 2.12]], 18, { ...o, ...pal('#f4c86a', '#c98a40'), type: K.flute, cell: [34, 1] }); for (const s of [1, -1]) { M.slab(s * 1.35 - .34, .3, -.9, s * 1.35 + .34, .42, .75, { ...o, ...c }); M.poly([[s * 1.35 - .34, .42, -.9], [s * 1.35 + .34, .42, -.9], [s * 1.35 + .34, 1.02, -1.5], [s * 1.35 - .34, 1.02, -1.5]], { ...o, ...c }) }
}
const saWall = (x, v, t) => { const w = surge(t), p = curl(v), H = 17, k = .55 + .45 * w.h, lift = .74 + .5 * exp(-pow((x + 3) / 13, 2)) + .05 * sin(x * .4); return [x + (5.5 * sin(v * 2.2) + 7 * v * v * exp(-pow((x + 3) / 16, 2))) * (1 - x / 90) + SA_WX, p[1] * H * lift * w.h - .6 * (1 - w.h) + .25, (p[0] * H / 15 + .009 * x * x) * k + w.z + .5] }
const SA_IN = [1, 34, 29.3], saEdge = z => [saShore(z) + .36 + .35 * sin(z * .4 + .5) + .5 * sin(z * .93), .24, z], SA_LINE = Array.from({ length: 20 }, (_, i) => saEdge(8 - i * 2.875)), SA_TREE = saEdge(-24.4)
const SA_LEN = (f => { const T = []; for (let i = 0; i <= 160; i++) T.push([f.at(i / 160)[2], f.len * i / 160]); return z => { let i = 0; while (i < 160 && T[i + 1][0] > z) i++; const a = T[i], b = T[min(160, i + 1)]; return mix(a[1], b[1], clamp((a[0] - z) / (a[0] - b[0] || 1))) } })(route(SA_LINE))
const MALDIVES = {
  step: 160, still: t => t > 4.2 ? 1 : ss(3.98, 4.2, t), lift: t => .1 * ss(3.3, 4.2, t),
  sky: ['#fffbe0', '#fff0a0', '#8fe8e0', '#3fc0ea', '#1f8ae6', '#1f5ad0'].map(rgb), spread: 1.5, sunDir: V.norm([.5, .74, .34]), key: [1.2, 1.06, .84], shade: [.76, .78, .98], glow: rgb('#fff0b0'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), sea: AQUA, gold: ['#bff8ea', '#ffffff'].map(rgb), amp: [.16, .34, 30, 90], level: 0, wake: .7, far: [150, 640], haze: [...rgb('#c8f4f4'), .0005], shadow: { c: [-6, 2, -38], r: 42, h: 42, d: 110 }, sway: t => mix(.6, 1, ss(.6, 1.4, t)) * (1 - ss(3.9, 4.2, t)),
  disc: (t, q) => { const a = q.hs[1].a; return a < 0 ? [.05, -.4, .07] : [.05, mix(.16, .52, outBack(clamp(a / .45), 1.6)), .078 * (1 + .9 * spring(a, 7, 16))] }, wave: barrel,
  ice: (q, L) => { const h = q.hs[2], a = h.a; if (a < 0) return null; const c = L.at(CREST(q.t)); return [c[0], c[1], 2.6 * (1 - exp(-a * 6.5)) + .02, .96] },
  extra (q) {
    const h0 = q.hs[0], h1 = q.hs[1], grow = (h, g, r, d = .3) => h.a < d ? 0 : g * (1 - exp(-(h.a - d) * r)), d = MALDIVES.disc(q.t, q), up = max(0, d[1])
    return { seaR: [6, -25, h0.a < 0 ? 0 : 7 * min(1, h0.a * 9) + grow(h0, 380, 2, .12), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hit: [...COCO, grow(h0, 70, 3.2), SA_T.c[0], 0, SA_T.c[2], grow(h1, 90, 3.4), 2, 0, -26, grow(h0, 340, 2, .2), 0, 0, -60, h1.a < 0 ? 0 : 3000 * pow(1 - exp(-h1.a * 2), 2)], str: [h0.str, h1.str, h0.str, h1.str], all: [sin(d[0]) * cos(up), sin(up), -cos(d[0]) * cos(up), h1.a < 0 ? 0 : .16 + 3.8 * (1 - exp(-h1.a * 2.9))], glit: h1.a < 0 ? 0 : ss(.05, .7, h1.a) }
  },
  cam: glide([...sinkRows(SA_IN, 0, -1.2, 1.35), [1.49, 1, 9, 10.4, -1.7, -6, 86], [1.63, 1.1, 8.2, 6.5, -3.9, -1.8, 86], [2.1, 2.5, 5.8, -9, -6, 2.4, 86], [2.609, 5.7, 4.7, -25.2, -5.6, 3.8, 86],
    [3.1, 10, 4.2, -39.4, -1, 5.6, 87], [3.6, 13.8, 4, -51.8, 1.4, 9, 88], [3.95, 14.9, 4, -57.8, .6, 13, 88], [4.24, 15, 4, -60.4, 0, 16, 88], [4.565, 15, 4, -61.8, 0, 18, 86], [5.217, 15, 4.4, -64, 0, 17, 84], [6, 15, 4.4, -64.8, 0, 17, 84]], -99, .08),
  acts: {
    saLine: q => { const a = spot(hitOf(q, 0), q), b = spot(hitOf(q, 1), q), S = b.u > 0 ? b : a; return { burn: S.u <= 0 ? 0 : SA_LEN(S.p[2]) } },
    palm: q => { const { a, w } = q.hs[0], pull = ss(-.95, -.12, a), k = a < 0 ? 4.6 * pull + 2.2 * w + .22 * shiver(a, w) : 6.8 * exp(-a * 24) - 4.6 * (1 - exp(-a * 24)) * spring(a, 2.9, 10.5) + .5; return { bend: [k, a < 0 ? -.8 * pull : .5 * spring(a, 3, 9), COCO[1], 11], core: [COCO[0] + k, COCO[1] + 9.4, COCO[2], a < 0 ? 3.6 * w : 3.6 + 26 * (1 - exp(-a * 7))], heat: a < 0 ? .75 * w : .6 * exp(-a * 6), str: a < 0 ? 1 : undefined, pop: .55 } },
    saStone: q => { const { a, w } = q.hs[1], sq = a < 0 ? .05 * ss(-.8, -.35, a) + .07 * w : 0; return { pose: posed([SA_T.c[0], 0, SA_T.c[2]], 0, { s: [1 + sq * .6 + .05 * kick(a, 6, 16), 1 - sq + .13 * kick(a, 5.4, 16), 1 + sq * .5 + .05 * kick(a, 6, 16)], d: [.18 * shiver(a, w) * (a < 0), 0, 0], rz: a < 0 ? .016 * shiver(a + .3, w) : 0 }), core: [...SA_HIT, a < 0 ? 0 : 7 + 70 * (1 - exp(-a * 6))], heat: a < 0 ? .55 * w : .4 * exp(-a * 6), hot: [...SA_HIT, 2.6], str: a < 0 ? 1 : undefined, pop: .45 } },
    saInk: (q, m) => q.hs[1].a > -.3 + m.i * .1 ? { gone: 1 } : { ...MALDIVES.acts.saStone(q), heat: 0 },
    saWord: (q, m) => { const { a, w } = q.hs[1], b = a + .3 - m.i * .1; if (b < 0) return { gone: 1 }; const s = MALDIVES.acts.saStone(q), k = a < 0 ? 1 + .3 * exp(-b * 13) + .025 * shiver(a, w) : 1 + .3 * exp(-a * 7) + .05 * kick(a, 4, 18); return { pose: times(s.pose, posed(SA_MARK, 0, { s: [k, k, 1], d: [0, 0, a < 0 ? .12 * w : .12 + .8 * exp(-a * 6)] })), heat: a < 0 ? .5 * exp(-b * 9) + .22 * w * (.5 + .5 * sin(now * 40)) : .5 * exp(-a * 5), hot: [...SA_MARK, 6], pop: 1 } },
    saHaiS: q => { const { a } = q.hs[1], b = a - .12; return { pose: posed([SA_H.c[0], 0, SA_H.c[2]], 0, { s: [1 - .04 * kick(b, 6, 16), 1 + .12 * kick(b, 5.4, 16), 1] }), core: [SA_H.c[0], SA_H.c[1], SA_H.c[2] + 3, b < 0 ? 0 : 50 * (1 - exp(-b * 7))], pop: .45 } },
    saPillar: q => { const { a } = q.hs[1], b = a - .2; return { pose: posed([SA_N[0], 0, SA_N[1]], 0, { s: [1 - .05 * kick(b, 6, 16), 1 + .1 * kick(b, 5.4, 16), 1] }), core: [SA_N[0], 2, SA_N[1], b < 0 ? 0 : 60 * (1 - exp(-b * 7))], pop: .45 } },
    surf: q => { const w = surge(q.t); return w.h < .02 ? { gone: 1 } : { pose: posed([0, 0, 0], 0, { s: [1, w.h, .55 + .45 * w.h], d: [SA_WX, -.6 * (1 - w.h), w.z] }), core: [SA_WX, 0, w.z, 999], str: q.hs[1].str, pop: .55 } }
  },
  build (up) {
    { // 白色珊瑚沙滩与绿意热带环礁
      const M = new Mesh(); M.grid(46, 84, (u, v) => { const z = mix(60, -215, v), x = mix(saShore(z), -170, pow(u, 1.75)); return [x, saSand(x, z), z] }, { group: 2, ...pal('#fff0c4', '#f2c48c'), type: K.sand }); up(M.pack()); const F = new Mesh(); for (const [a, b, w] of [[.1, .72, .35]]) F.grid(1, 150, (u, v) => { const z = mix(140, -120, v); return [saShore(z) + mix(a, b, u) + w * sin(z * .4 + a * 5) + .5 * sin(z * .93), .13, z] }, { group: 2, ...pal('#ffffff', '#dff8f8'), edge: 0, id: 3 }, true, () => [0, 1, 0]); up(F.pack(), null, null, true)
      const G_ = new Mesh(), edge = z => saShore(z) - 27 - 5 * sin(z * .06) - 3 * sin(z * .17); G_.grid(26, 60, (u, v) => { const z = mix(150, -200, v), x = mix(edge(z), -190, pow(u, 1.3)), d = edge(z) - x; return [x, saSand(x, z) + .3 * ss(0, 2, d) + 13 * ss(20, 110, d) * (.7 + .5 * sin(z * .045 + 1)) + 1.1 * sin(x * .4) * sin(z * .37) * ss(1, 6, d), z] }, { group: 0, ...pal('#9af06a', '#2fae5e'), type: K.leafy }); up(G_.pack())
    }
    { const H = new Mesh(); saPalm(H, ...COCO, 11, 5, { group: 0 }); up(H.pack(), 'palm'); const M = new Mesh(); saPalm(M, 0, 0, 0, 10, 9, { leaf: .18 }, 8); const R = rng(17), P = [[-22, -38, 1.1], [-19, -64, 1], [-16, -8, 1.05], [-24, -22, 1.2], [-13.5, -40, .85], [-27, -52, 1.15], [-18, 8, 1.1]]; for (let i = 0; i < 26; i++) { const z = -10 - 175 * R(); P.push([saShore(z) - 17 - 24 * R(), z, .85 + .5 * R()]) } up(M.pack(P.map(([x, z, s], i) => ({ x, y: saSand(x, z), z, s, ry: i * 1.3, group: 0 })))) }
    { // 海滩茅草伞 + 泄湖上一排标志性马尔代夫水上木屋与木栈桥！
      const at = [[-13.5, -15, .4], [-10.4, -36, -.3]], C = [pal('#ff6a4a', '#d8304a'), pal('#ffd23f', '#f0902a')]; at.forEach(([x, z, ry], i) => { const M = new Mesh(); saHut(M, { group: 0 }, C[i]); up(M.pack([{ x, y: saSand(x, z), z, ry, s: 1.15 }])) })
      const V_ = new Mesh(); mvVilla(V_, { group: 1 }); up(V_.pack([[21, -44, -.42, 1.08], [23.5, -58, -.48, 1.15], [25, -73, -.54, 1.18], [23, -89, -.58, 1.12]].map(([x, z, ry, s]) => ({ x, y: 0, z, ry, s }))))
      const B_ = new Mesh(), wood = { group: 1, ...pal('#cfa06c', '#8e5e40'), type: K.plank }; B_.grid(1, 24, (u, v) => [mix(16.5, 22, v) + (u - .5) * 2.1, 1.35, mix(-34, -91, v)], wood); for (let i = 0; i < 12; i++) { const v = i / 11, x = mix(16.5, 22, v), z = mix(-34, -91, v); for (const s of [-1, 1]) B_.tube([[x + s * .95, -1.6, z], [x + s * .95, 1.4, z]], .12, 5, wood) } up(B_.pack())
    }
    { // 刻着 2027 ♥ 与 LOVE 的珊瑚礁石
      const o = { group: 1 }, A = new Mesh(), H = new Mesh(), N = new Mesh(), B = new Mesh(); saRock(A, saFace, { ...o, id: 77 }); saStains(A, saFace, 5, 9, { ...o, id: 77 }); up(A.pack(), 'saStone'); for (let i = 0; i < 2; i++) for (const [n, g] of [['saInk', 1], ['saWord', 4]]) { const G_ = new Mesh(); saGlyph(G_, i ? 'mvLove2' : 'mvLove1', saFace, SA_T.t, .35, SA_T.c[1], SA_T.r[1], i ? .5 : 4.4, i ? 4.35 : 8.2, { group: g }); up(G_.pack(), n, { i }, true) } saRock(H, saFace2, { ...o, id: 88 }); saStains(H, saFace2, 8, 7, { ...o, id: 88 }); saGlyph(H, 'mvWave', saFace2, SA_H.t, .52, SA_H.c[1], SA_H.r[1], .7, 5.9, o); up(H.pack(), 'saHaiS')
      N.grid(22, 24, (u, v) => saColumn(u * TAU, v), { ...o, ...SA_GRANITE, type: K.rock }); patch(N, 'mvSun', (u, v) => saColumn(1.2 + .95 * (1 - 2 * u), mix(.5, .93, v), .1), o, 10, 12); up(N.pack(), 'saPillar'); [[-10.6, -52, 2.6, 2], [-8.4, -46.6, 1.5, 4], [2.9, -48.2, 1.7, 5], [9.4, -53.6, 1.9, 6], [-14.6, -57, 3.4, 8], [1.2, -58.4, 2.4, 9], [11.5, -57.8, 1.2, 10], [-5.6, -45.2, .8, 11], [-15.8, -48.6, 1.4, 12]].forEach(([x, z, r, k]) => saRock(B, saSkin([x, saSand(x, z) + r * .45, z], [r * 1.15, r, r], k, .08), o, 18)); up(B.pack())
    }
    { const M = new Mesh(); fuse(M, SA_LINE, .2, { group: 5, ...pal('#ffffff', '#8fe8ff'), type: K.cloud }, 7); up(M.pack(), 'saLine', null, true) }
    { const M = new Mesh(); bigWave(M, 17, { group: 3 }); up(M.pack(), 'surf', null, true) }
    { const M = new Mesh(); [[-150, -620, 90, 46, 28, 1], [130, -560, 80, 44, 22, 3], [230, -620, 110, 50, 32, 4], [40, -760, 60, 30, 14, 6]].forEach((m, i) => mound(M, m, { group: 3, ...pal(['#4fc88a', '#5fd09a', '#3fb0a0', '#7ad0c0'][i], '#1f7a8a'), tone: .54 }, 26)); up(M.pack(), null, null, true) }
  },
  hits: [
    { step: 170, g: 0, dive: 2, leave: 6.6, from: SA_LINE[2], way: [...SA_LINE.slice(3, 12), SA_TREE, [COCO[0] + 1, 4.2, COCO[2] + .8]], tail: .12, core: q => { const b = MALDIVES.acts.palm(q).bend, x = COCO[0] + b[0] * .92, y = COCO[1] + 10.4 - b[0] * b[0] / 11 * .4; return [x, y, COCO[2] + .6] }, burstAt: [[COCO[0] + .8, COCO[1] + 9.8, COCO[2] + 1.4]], mid: COCO, r0: 4, grow: 70, rate: 2.2, floor: .5, dry: 1, knock: 1.7, r: 6.6, n: 420, petals: 70, hole: 1.2, cols: ['#35d84a', '#a8f04a', '#12a85a', '#ffe27a', '#eafad0'], pour: () => [[-15, 2, -20, .9], [-3.6, .2, -15.5, .5], [-20, 8, -37, .7], [2.6, .2, -23, .7], [-11.5, 3.4, -35, .4], [-6, 19, -30, .3]].map(([x, y, z, k]) => Object.assign([x, y, z], { k })) },
    { step: 176, g: 1, dive: 1.7, leave: 5.6, from: SA_TREE, way: SA_LINE.slice(12), tail: .14, core: () => SA_HIT, mid: [SA_T.c[0], 0, SA_T.c[2]], grow: 90, rate: 2, floor: 1, dry: 1, knock: 1.9, quake: 1.4, flash: .3, ring: 44, r: 7.6, n: 400, petals: 90, hole: 2, blow: [.42, .32, .25], cols: ['#34dce8', '#ffd84a', '#fff6c8', '#48e8c4', '#ff6a84', '#ffffff'], pour: () => [[7, 5.6, -56.6, .6], [9.6, .3, -42, .6], [7, .2, -36.5, .45], [6, 17, -58, .3], [-7, 18, -58, .35], [12.5, 8, -52, .5]].map(([x, y, z, k]) => Object.assign([x, y, z], { k })) },
    { step: 188, dive: 1.6, leave: 9.6, from: SA_LINE[19], way: q => [[7.5, .5, -48], [12.8, .4, -55.5], saWall(9, .12, q.t), saWall(7, .36, q.t), saWall(3.4, .58, q.t), saWall(-1.6, .78, q.t)], core: q => CREST(q.t), calm: 1, flash: .2, knock: .6, quake: 2.6, r: 10, n: 420, petals: 60, cols: ['#ffffff', '#d8f8ff', '#9be8ff', '#e8ffff'] },
    { step: 192, dive: 3, leave: 3, from: q => CREST(q.t), way: [], core: () => [15, 7.4, -78], ring: 46, breath: 9, calm: 1, flash: .55, knock: 0, door: DOORWAY[192] }]
}

/* ==================== 五、芬兰 · 极光圣诞村（大雪人 + 巨型星光圣诞树 + 极光冰城与水晶球） ==================== */
const YETI = { x: -4.6, y: 0, z: -21, ry: .42 }, SANTA_AT = { x: 12, y: 0, z: -70, ry: -.16, s: .78 }, DOME_Y = 24
const onion = (r, h) => Array.from({ length: 15 }, (_, i) => { const v = i / 14; return [r * (v < .62 ? pow(sin((.2 + v * .8) * PI / 1.24 * 1.02), .8) * 1.14 : mix(.86, .02, pow((v - .62) / .38, .62))), h * v] })
function santaChapelTree (M, D, o) { // 北欧法鲁红圣诞老人木屋教堂(M) + 巨型星光圣诞树(D)
  const red = { ...o, ...pal('#e2463a', '#9e1f30'), type: K.plank, cell: [1.4, .5] }, trim = { ...o, ...pal('#fff8ec', '#d6d4ea') }, snow = { ...o, ...pal('#ffffff', '#cfe4ff') }, glow = { ...o, ...pal('#fff2a0', '#ffb838'), type: K.glow }, gold = { ...o, ...pal('#ffe054', '#d89020'), type: K.gilt }
  // 底座与圣诞老人木屋（左右两侧对称红木屋）
  M.slab(-18, 0, -25, 18, 1.1, 5, { ...o, ...pal('#dfe8f8', '#a8b8dc') }); M.push(0, 1.1, 0)
  for (const s of [-1, 1]) {
    M.push(s * 12.2, 0, -6); block(M, -5.2, 5.2, 0, 11.5, 14, row(2, -2.2, 2.2, 1.8, x => ({ x, y: 3.4, w: 1.8, h: 3.6, arch: 1, d: .4, ...glow })), [], red, trim)
    // 积雪人字木屋顶
    M.poly([[-6.2, 11.3, 1], [0, 19.6, 1], [0, 19.6, -15], [-6.2, 11.3, -15]], snow).poly([[6.2, 11.3, 1], [6.2, 11.3, -15], [0, 19.6, -15], [0, 19.6, 1]], snow)
    M.poly([[-5.4, 11.3, .2], [5.4, 11.3, .2], [0, 19.2, .2]], red).slab(-6.2, 10.9, -15.2, 6.2, 11.5, 1.2, trim); M.pop()
  }
  // 树干与底座大礼盒
  M.lathe([[2.4, 0], [1.9, 13]], 12, { ...o, ...pal('#8a5442', '#522e30') }, 0, -12.7)
  const gifts = [[-5.4, -7.2, 2.8, '#ff4868', '#ffd84a'], [4.8, -7.5, 2.5, '#32c8e8', '#ffffff'], [-2.2, -5.4, 2.2, '#ffd448', '#ff4848'], [2.4, -5.8, 2.4, '#46d888', '#ffd84a']]
  for (const [gx, gz, gs, gc, gr] of gifts) { M.slab(gx - gs, 0, gz - gs, gx + gs, gs * 1.9, gz + gs, { ...o, ...pal(gc, gc) }); M.slab(gx - gs * 1.04, gs * .75, gz - gs * 1.04, gx + gs * 1.04, gs * 1.08, gz + gs * 1.04, { ...o, ...pal(gr, gr) }); M.slab(gx - gs * .22, 0, gz - gs * 1.05, gx + gs * .22, gs * 1.96, gz + gs * 1.05, { ...o, ...pal(gr, gr) }) }
  M.pop()
  // 巨型星光圣诞树主体（放进 D，节拍到来时整体澎湃弹出、满树星灯闪耀）
  const pine = { ...o, ...pal('#24b868', '#0d6852'), type: K.needle }, pine2 = { ...o, ...pal('#38d078', '#147a5e'), type: K.needle }
  const bCols = ['#ff4264', '#ffd848', '#42e8ff', '#ff80e4', '#fff8c8']
  for (let i = 0; i < 6; i++) {
    const y0 = 9.5 + i * 6.4, r0 = 13.8 - i * 2.05, h = 8.4 - i * .45
    D.grid(26, 5, (u, v) => { const t = u * TAU, q = mix(r0, .4, pow(v, .92)) * (1 + .11 * sin(t * 9 + i) * (1 - v)); return [cos(t) * q, y0 + h * v, -12.7 + sin(t) * q] }, i % 2 ? pine2 : pine)
    // 枝头积雪与彩色圣诞发光球
    D.grid(26, 2, (u, v) => { const t = u * TAU, q = mix(r0 * 1.03, r0 * .78, v) * (1 + .11 * sin(t * 9 + i)); return [cos(t) * q, y0 + .2 + v * 1.8, -12.7 + sin(t) * q] }, snow)
    const nB = max(5, 11 - i); for (let j = 0; j < nB; j++) { const a = (j + i * .5) / nB * TAU; D.ball(cos(a) * (r0 * .88), y0 + 1.1, -12.7 + sin(a) * (r0 * .88), .95 - i * .07, 10, { ...o, ...pal(bCols[(i + j) % 5], '#ffffff'), type: K.glow }) }
  }
  // 树顶金色大五角星！
  const sy = 48.2, sz = -12.7, R1 = 3.9, R2 = 1.65, pts = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? R2 : R1; pts.push([cos(a) * r, sy + sin(a) * r, sz]) }
  for (let i = 0; i < 10; i++) { const a = pts[i], b = pts[(i + 1) % 10]; D.poly([[0, sy, sz + 1.2], a, b], glow); D.poly([[0, sy, sz - 1.2], b, a], gold) }
}
function iceTower (M, x, z, w, h, c, seed, o) {
  const I = { ...o, ...c, type: K.ice, cell: [1.8, 1.2] }, lamp = { ...o, ...pal('#ffffff', '#fff3c0'), type: K.glow }, warm = { ...o, ...pal(['#fff4b0', '#c8fff0', '#e4e8ff'][seed % 3], ['#ffb43a', '#42f0c4', '#a47eff'][seed % 3]), type: K.glow }, snow = { ...o, ...pal('#ffffff', '#cfe0ff') }; let y = 0, k = w
  const P = (a, b, yy, kk) => [x + a * kk, yy, z + b * kk]; for (const f of [.42, .32, .26]) { const t = h * f, b = k * .93; for (const [A, B, n] of [[[-1, 1], [1, 1], [0, 0, 1]], [[1, 1], [1, -1], [1, 0, 0]], [[-1, -1], [-1, 1], [-1, 0, 0]]]) M.poly([P(...A, y, k), P(...B, y, k), P(...B, y + t, b), P(...A, y + t, b)], I, [[0, 0], [k / .9, 0], [k / .9, t / 1.2], [0, t / 1.2]], n)
    const aw = k * .3, ay = y + t * .1, ah = t * .42, zz = z + k + .06, pts = Array.from({ length: 11 }, (_, i) => { const r = i / 10 * PI; return [x + cos(r) * aw, ay + ah + sin(r) * aw, zz] }); M.poly([[x - aw, ay, zz], [x + aw, ay, zz], ...pts], warm, null, [0, 0, 1]); M.tube([[x + aw, ay, zz], ...pts, [x - aw, ay, zz]], .05 * w, 5, lamp)
    for (const s_ of [-1, 1]) M.tube([P(s_, 1, y, k * 1.01), P(s_, 1, y + t, b * 1.01)], .042 * w, 4, lamp); y += t; const e = b * 1.1; M.slab(x - e, y, z - e, x + e, y + .12 * w, z + e, snow); k = b * .66 }
  M.lathe([[k * 1.1, y], [k * .7, y + k * 1.5], [.04, y + k * 4.2]], 8, { ...I, cell: [8, 3] }, x, z); M.ball(x, y + k * 4.3, z, k * .32, 8, warm)
}
const HB_BALL = [-5.6, 6, -68.4], HB_HALF = 1.15, HB_HUB = [-15, 29, -168], HB_R = 17, hbRim = (deg, r = HB_R, z = 1.1) => [HB_HUB[0] + cos(deg * PI / 180) * r, HB_HUB[1] + sin(deg * PI / 180) * r, HB_HUB[2] + z]
const HB_TOP = placed([0, 1.1 + 38, -8], SANTA_AT), HB_LINE = [[6.6, 9.6, 22], [6.4, 8, 13], [5.8, 9.4, 3], [3.4, 8.3, -6], [-.7, 9.8, -14.6], [2.4, 10.1, -26], [6.4, 13, -38], [8.4, 18, -54], HB_TOP, [6, 22, -80.5], [-5, 14.6, -83], [-15, 10.6, -87], [-18.6, 10.4, -116], [-17, 16.5, -146], hbRim(0, 0), [-12, 14.4, -124], [-8, 9.4, -88], [HB_BALL[0], HB_BALL[1] + HB_HALF + .55, HB_BALL[2]], [-2.3, 9.8, -69.6]]
const HB_T = thread(HB_LINE, [4, 8, 14, 17])
function hbBulb (M, p, r, o, len) { M.grid(8, 5, (u, v) => { const t = u * TAU, b = v * PI - PI / 2; return [p[0] + cos(t) * cos(b) * r, p[1] + sin(b) * r, p[2] + sin(t) * cos(b) * r] }, { ...o, type: K.glow }, true, null, () => [.5, len]) }
function hbWheel (M, B, o) {
  const at = (deg, r, z = 0) => hbRim(deg, r, z), A = { ...o, ...pal('#b8fff4', '#46d0ea') }, D = { ...o, ...pal('#ffffff', '#9fe8ff') }; for (let k = 0; k < 6; k++) { const a = k * 60 + 30; M.tube([at(0, 0), at(a, HB_R * .96)], .62, 7, A, .42); for (const [r, l] of [[.36, .22], [.58, .24], [.79, .16]]) for (const s of [1, -1]) { const p = at(a, HB_R * r), e = (a + s * 52) * PI / 180; M.tube([p, V.add(p, [cos(e) * l * HB_R, sin(e) * l * HB_R, 0])], .4, 6, A, .2) } }
  M.ring(HB_HUB, HB_R * .2, .34, D, [1, 0, 0], [0, 1, 0], 24, 6); M.ring(hbRim(0, 0, 0), HB_R * .88, .2, D, [1, 0, 0], [0, 1, 0], 60, 5); for (let i = 0; i < 30; i++) M.tube([at(i * 12, HB_R * .88), at(i * 12 + 6, HB_R)], .12, 4, D); M.ball(...hbRim(0, 0, .6), 1.5, 14, { ...o, ...pal('#fff4b0', '#ffb43a'), type: K.glow })
  const C = ['#58f6c4', '#ffd23f', '#38d8f8', '#9e7aff', '#ff6ac4', '#ff7a4a']; for (let i = 0; i < 18; i++) { const p = at(i * 20 + 10, HB_R + 1.15, -.5); M.ball(...p, .95, 9, { ...o, ...pal(C[i % 6], C[i % 6]) }).ball(p[0], p[1] + .5, p[2], .62, 8, { ...o, ...pal('#ffffff', '#cfe0ff') }) }
  const N = 96; B.grid(6, N, (u, v) => { const d = 18 + v * 360, t = u * TAU, r = HB_R + cos(t) * .42; return hbRim(d, r, sin(t) * .42) }, { ...o, ...pal('#68f4d0', '#7c5af8') }); const L_ = ['#fff6c0', '#ffffff', '#78ffe4']; for (let i = 0; i < 48; i++) hbBulb(B, hbRim(18 + i * 7.5, HB_R, .7), .62, { ...o, ...pal(L_[i % 3], '#58e8d0') }, 0)
}
const hbSpin = q => { const { a, w } = q.hs[2], k = 1 + (a < 0 ? -.05 * w + .012 * shiver(a, w) : .2 * exp(-a * 5) + .05 * spring(a, 3, 12)); return posed(HB_HUB, 0, { rz: a < 0 ? .24 * w * w : .24 - 3.6 * (1 - exp(-a * 1.6)), s: [k, k, 1] }) }
const LAPLAND = {
  step: 192, sway: () => .15,
  sky: ['#b4ffe8', '#42efb8', '#1bb8b8', '#4e48c8', '#1e2074', '#0b0e38'].map(rgb), spread: 1.24, sunDir: V.norm([-.46, .6, .5]), key: [1.08, 1.04, 1.02], shade: [.62, .78, 1.16], glow: rgb('#7effd8'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [70, 330], haze: [...rgb('#3c729c'), .001], shadow: { c: [0, 8, -44], r: 48, h: 48, d: 130 }, snow: { cols: ['#ffffff', '#d8fff4', '#e8f4ff'], rate: 64, size: .055 },
  disc: (t, q) => { const a = q.hs[2].a; return a < 0 ? [-.092, -.12, .06] : [-.092, mix(-.08, .2, outBack(clamp(a / .42), 1.5)), .066 * (1 + .5 * spring(a, 6, 16))] },
  cam: glide([[0, .9, 5.6, 25, 0, 2, 87], [.3, .9, 5.4, 20.2, -.2, 2, 87], [.8, .9, 5, 12, -.8, 2.4, 88], [1.25, 1, 4.6, 4.4, -1.8, 3, 88], [1.63, 1.1, 4.5, -2.6, -2.2, 3.6, 87], [2, 1.3, 4.9, -10.4, -.8, 5, 87], [2.3, 1.2, 5.4, -17, 1.4, 6.2, 87],
    [2.609, .7, 6.1, -24.4, 2.8, 7, 87], [2.95, -.6, 6.8, -32.6, 2.4, 6, 87], [3.3, -2.6, 7.1, -40.8, 1, 4.4, 87], [3.6, -4.2, 6.9, -47.4, .1, 2.6, 87], [3.9, -5.3, 6.4, -53.4, 0, .9, 86], ...thruRows(HB_BALL, HB_HALF, 5.217, -1, .75)], 0, .07),
  acts: {
    yeti: q => { const { a, w } = q.hs[0], sq = a < 0 ? .06 * ss(-.9, -.4, a) + .3 * w : 0, up = a < 0 ? 0 : 5.2 * max(0, sin(min(a * 5.4, PI))), land = a > .582 ? spring(a - .582, 8, 20) : 0; return { pose: posed([YETI.x, 0, YETI.z], YETI.ry, { s: [1 + sq * .5 + .13 * land, 1 - sq - .16 * land + (a > 0 && a < .582 ? .12 : 0), 1 + sq * .5 + .13 * land], d: [.12 * shiver(a, w) * (a < 0), up, 0], rz: a < 0 ? .02 * shiver(a + .4, w) : .1 * sin(a * 9) * exp(-a * 3) }), core: [YETI.x, 5 + up, YETI.z, a < 0 ? 4 * w : 4 + 30 * (1 - exp(-a * 7))], heat: a < 0 ? .5 * w : .5 * exp(-a * 6), hot: [YETI.x + .8, 5 + up, YETI.z + 3, 3], str: a < 0 ? 1 : undefined, pop: .5 } },
    wing: (q, m) => { const { a, w } = q.hs[0], b = LAPLAND.acts.yeti(q), th = a < 0 ? -.5 - .5 * w : 1.15 * (1 - exp(-a * 20)) + .25 * spring(a, 3, 13), p = posed(m.root, YETI.ry, { rz: m.s * th }); return { ...b, pose: times(b.pose, p) } },
    wide: q => q.hs[0].a < 0 ? { gone: 1 } : { ...LAPLAND.acts.yeti(q), pop: 1 }, nap: q => q.hs[0].a < 0 ? LAPLAND.acts.yeti(q) : { gone: 1 },
    dome: q => { const { a, w } = q.hs[1], c = placed([0, 1.1 + DOME_Y, -12.7], SANTA_AT), k = a < 0 ? 1 - .1 * ss(-.9, -.35, a) + .36 * w * w + .02 * shiver(a, w) : 1 + .45 * exp(-a * 5) + .12 * spring(a, 3, 18); return { pose: posed(c, SANTA_AT.ry, { s: [k, a < 0 ? 1 - .18 * ss(-.9, -.35, a) + .42 * w * w : 1 + .38 * exp(-a * 6) + .14 * spring(a, 3, 16), k] }), core: [c[0], c[1] + 5, c[2], a < 0 ? 10 * w : 10 + 68 * (1 - exp(-a * 7))], heat: a < 0 ? .75 * w : .65 * exp(-a * 5), hot: [c[0], c[1] + 10, c[2] + 6, 9], str: a < 0 ? 1 : undefined, pop: .65 } },
    wire: q => ({ burn: HB_T.burn(q, [0, 1, 2, 3]) }),
    wheel: q => { const { a, w, str } = q.hs[2]; return { pose: hbSpin(q), core: [...HB_HUB, a < 0 ? HB_R * 1.1 * w : 900], str: a < 0 ? 1 : str, heat: a < 0 ? .75 * w : .5 * exp(-a * 4), hot: [HB_HUB[0], HB_HUB[1], HB_HUB[2] + 2, HB_R * (.25 + .5 * w)], pop: .5 } },
    lamp: q => { const { a, w } = q.hs[3]; return { heat: a < 0 ? .6 * w : .5 * exp(-a * 4), hot: [...HB_BALL, HB_HALF * (.9 + .4 * w)], pop: .8 } },
    inside: q => ({ mask: 1, pose: posed(HB_BALL, 0, { s: [max(.02, ss(4.2, 4.46, q.t)), max(.02, ss(4.2, 4.46, q.t)), 1] }) })
  },
  build (up) {
    const SN = pal('#ffffff', '#c4dcff'); { const M = new Mesh(); M.grid(40, 40, (u, v) => { const x = mix(-150, 150, u), z = mix(40, -270, v); return [x, .5 * sin(x * .13 + 1) * sin(z * .11) * ss(5, 22, abs(x)) + 1.6 * ss(12, 40, abs(x)), z] }, { group: 0, ...SN, edge: .3 }); for (let i = 0; i < 30; i++) { const x = (i % 2 ? 1 : -1) * (12 + (i * 7 % 11)), z = 16 - i * 3.6; M.grid(12, 5, (u, v) => { const t = u * TAU, b = v * PI / 2, r = 1.6 + (i * 5 % 7) * .34; return [x + cos(t) * cos(b) * r * 1.5, -.2 + sin(b) * r * .7, z + sin(t) * cos(b) * r] }, { group: 0, ...SN }) } up(M.pack()) }
    { // 戴红毛线帽的北欧大雪人
      const o = { group: 0 }, M = new Mesh(), W = new Mesh(), N = new Mesh(), at = [YETI], red = pal('#ff3b30', '#c01f3a'), coal = pal('#2c2a38', '#14121e'); M.ball(0, 3, 0, 3.4, 26, { ...o, ...SN }); M.ball(0, 7.5, .1, 2.35, 24, { ...o, ...SN }); M.tube(Array.from({ length: 21 }, (_, i) => { const t = i / 20 * TAU; return [cos(t) * 2.05, 5.75 + .12 * sin(t * 3), sin(t) * 2.05 + .1] }), .52, 8, { ...o, ...red, type: K.rope }).tube([[1, 5.7, 2], [1.5, 4.4, 3.2], [1.4, 3, 3.6]], .46, 7, { ...o, ...red, type: K.rope }); M.lathe([[2.2, 8.7], [2.36, 9.1, { ...pal('#ffffff', '#ffd8d8'), type: K.rope }], [2.1, 9.5], [1.95, 10.4, { ...red, type: K.flute, cell: [16, 1] }], [1.1, 11.6], [.3, 12.1]], 20, { ...o, ...red }, 0, .1); M.ball(0, 12.4, .1, .62, 12, { ...o, ...pal('#ffffff', '#ffd8d8'), type: K.leafy }); M.tube([[0, 7.5, 2.3], [.1, 7.4, 3.3], [.05, 7.3, 4.3]], .42, 8, { ...o, ...pal('#ff8a24', '#e0541c') }, .06); for (const y of [1.6, 2.9, 4.2]) M.ball(0, y, 3.4 * cos((y - 3) / 3.4) + .02, .27, 9, { ...o, ...coal }); M.tube(Array.from({ length: 9 }, (_, i) => { const t = mix(-.62, .62, i / 8); return [sin(t) * 1.5, 6.62 + .34 * (1 - cos(t * 1.6)) * 1.5, 2.42 + cos(t) * .02 - abs(t) * .3] }), .1, 5, { ...o, ...coal }); up(M.pack(at), 'yeti')
      for (const s of [1, -1]) { W.ball(s * .85, 8.05, 2.12, .4, 12, { ...o, ...coal }).ball(s * .85 + .12, 8.2, 2.46, .13, 8, { ...o, ...pal('#ffffff') }); N.tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6 * PI; return [s * .85 + cos(t) * .42, 8 - sin(t) * .2, 2.36] }), .09, 5, { ...o, ...coal, edge: 1 }); const A = new Mesh(), b = { ...o, ...pal('#8a5a44', '#54303a'), type: K.rock }; A.tube([[s * 2.6, 4.2, .4], [s * 4.2, 4.6, .8], [s * 5.8, 5.2, .9]], .24, 6, b, .15).tube([[s * 5, 4.9, .85], [s * 5.7, 4.6, 1.3]], .13, 5, b, .06); A.ball(s * 6.1, 5.35, .95, .74, 12, { ...o, ...red }).ball(s * 5.75, 5.95, .95, .32, 9, { ...o, ...red }); up(A.pack(at), 'wing', { s, root: placed([s * 2.6, 4.2, .4], YETI) }) } up(W.pack(at), 'wide'); up(N.pack(at), 'nap')
    }
    { const M = new Mesh(), D = new Mesh(); santaChapelTree(M, D, { group: 1 }); up(M.pack([SANTA_AT])); up(D.pack([{ ...SANTA_AT, y: 1.1 * SANTA_AT.s }]), 'dome') }
    { const M = new Mesh(), H = [pal('#58f4d4', '#1f7ae8'), pal('#8e86ff', '#5034d8'), pal('#ffe45a', '#ff8a2a'), pal('#68f0b8', '#149898'), pal('#ff82c4', '#c02a8a')]; [[17, 4, 3.2, 14, 1, 0], [-16, -2, 3.6, 17, 0, 0], [18, -34, 4, 22, 3, 0], [-19, -44, 4.2, 23, 2, 1], [-20, -70, 4.6, 27, 4, 1], [-25, -92, 5, 32, 1, 1]].forEach(([x, z, w, h, c, g], i) => iceTower(M, x, z, w, h, H[c], i + 1, { group: g })); up(M.pack()) }
    { // 极光冰雪城堡、雪花摩天轮与冰墙
      const M = new Mesh(), H = [pal('#58f4d4', '#1f7ae8'), pal('#9286ff', '#5034d8'), pal('#ffe45a', '#ff8a2a'), pal('#68f0b8', '#149898'), pal('#ff82c4', '#c02a8a')], o = { group: 3 }; [[-44, -150, 5, 30, 0], [-58, -176, 6.4, 42, 1], [-74, -152, 5.6, 34, 3], [10, -158, 5.4, 32, 1], [26, -176, 6.4, 44, 0], [42, -150, 5.4, 32, 3], [58, -170, 6.2, 40, 2], [-34, -196, 6.6, 46, 4], [2, -200, 6.4, 44, 2], [-92, -180, 6.4, 42, 2], [78, -186, 6.6, 46, 4], [18, -214, 6.8, 50, 3]].forEach(([x, z, w, h, c], i) => iceTower(M, x, z, w, h, H[c], i, o))
      const G_ = { ...o, ...H[0], type: K.ice, cell: [1.8, 1.2] }, glow = { ...o, ...pal('#fff4b0', '#ffb43a'), type: K.glow }; M.push(-7.5, 0, -144); M.slab(-26, 0, -2.4, 26, 7.2, 0, G_); M.slab(-26.4, 7.2, -2.8, 26.4, 8.2, .4, { ...o, ...pal('#ffffff', '#cfe4ff') }); for (let i = 0; i < 8; i++) { const x = -21 + i * 6, r = 1.7; M.poly([[x - r, 0, .06], [x + r, 0, .06], ...Array.from({ length: 9 }, (_, j) => { const t = j / 8 * PI; return [x + cos(t) * r, 3.2 + sin(t) * r, .06] })], glow, null, [0, 0, 1]) } M.pop(); up(M.pack())
      const L = new Mesh(); for (const k of [1, -1]) for (const s of [1, -1]) L.tube([[HB_HUB[0] + s * 11, 0, HB_HUB[2] + k * 3.4], [HB_HUB[0], HB_HUB[1], HB_HUB[2] + k * 1.2]], .75, 7, { ...o, ...pal('#7aa8ff', '#3a5ad8') }, .5); L.slab(HB_HUB[0] - 14, 0, HB_HUB[2] - 6, HB_HUB[0] + 14, 2.4, HB_HUB[2] + 6, G_); up(L.pack()); const W_ = new Mesh(), R_ = new Mesh(); hbWheel(W_, R_, o); up(W_.pack(), 'wheel', null, true); up(R_.pack(), 'wheel', null, true)
    }
    { const put = (x, z, ry, q) => { const M = new Mesh(); classic(M, { D: 14, ...q }, { group: 1 }); up(M.pack([{ x, z, ry, s: .86 }])) }; put(-29, -26, .9, { W: 20, floors: 3, bays: 6, st: pal('#e45848', '#a82e38'), top: 1 }); put(29, -12, -.9, { W: 22, floors: 3, bays: 7, st: pal('#f4ca78', '#c88e48'), top: 2, arch: 1 }) }
    { const c = ['#58f6c4', '#ffe04a', '#38e0f8', '#ff6ac4', '#ff8a4a'], W_ = new Mesh(), L = HB_T.len, back = HB_T.at(14), ball = HB_T.at(17); W_.tube(Array.from({ length: 321 }, (_, i) => HB_T.route.at(i / 320)), .04, 5, { group: 0, ...pal('#4a5570', '#2f3850') })
      for (let l = 1, i = 0; l < ball - 1.6; i++) { const p = HB_T.route.at(l / L), far_ = max(0, (l > back ? -66 : -14) - p[2]), r = .15 + .0042 * far_; hbBulb(W_, [p[0], p[1] - r * 1.3, p[2]], r, { group: 0, ...pal('#ffffff', c[i % 5]) }, l); l += 1.15 + .021 * far_ } up(W_.pack(), 'wire', null, true)
      const M = new Mesh(); for (const [i, g] of [[0, 0], [2, 0], [4, 0], [6, 1], [11, 1], [18, 1]]) { const [x, y, z] = HB_LINE[i], o = { group: g, ...pal('#c98a54', '#7a4a34') }; M.tube([[x, -.3, z], [x, y + .3, z]], .16, 8, o, .11).ball(x, y + .5, z, .26, 10, { ...o, ...pal('#ffffff', '#cfe0ff') }); M.lathe([[.62, 0], [.5, .5], [.2, .66]], 10, { ...o, ...pal('#ffffff', '#cfe0ff') }, x, z) } up(M.pack())
    }
    { // 晶莹圣诞雪花球：球里藏着下一站威尼斯
      const M = new Mesh(), o = { group: 3 }, [x, y, z] = HB_BALL, r = HB_HALF, ice = { ...o, ...pal('#eafcff', '#7fd4ff') }, white = { ...o, ...pal('#ffffff', '#ffffff'), edge: .2 }, gold = { ...o, ...pal('#ffd24a', '#c98a24'), type: K.gilt }; M.ring([x, y, z], r, .05, ice, [1, 0, 0], [0, 1, 0], 56, 6); M.ring([x, y, z + .05], r * .93, .012, white, [1, 0, 0], [0, 1, 0], 56, 4)
      const arc = (R0, w, a0, a1) => M.poly([...Array.from({ length: 11 }, (_, i) => { const t = mix(a0, a1, i / 10); return [x + cos(t) * R0, y + sin(t) * R0, z + .3] }), ...Array.from({ length: 11 }, (_, i) => { const t = mix(a1, a0, i / 10), k = R0 - w * sin(i / 10 * PI); return [x + cos(t) * k, y + sin(t) * k, z + .3] })], white, null, [0, 0, 1]); arc(r * .86, .13, 1.95, 2.85); arc(r * .84, .06, -.95, -.35); M.disc([x + cos(3.05) * r * .82, y + sin(3.05) * r * .82, z + .3], .045, 10, white)
      M.push(x, y, z); M.lathe([[.34, r - .06], [.36, r + .06], [.24, r + .12], [.2, r + .3], [.06, r + .34]], 14, gold); M.pop(); M.ring([x, y + r + .43, z], .1, .025, gold, [1, 0, 0], [0, 1, 0], 14, 5); up(M.pack(), 'lamp', null, true)
      const I = new Mesh(); I.disc([x, y, z], r * .985, 44, { group: 4 }); up(I.pack(), 'inside', null, true)
    }
  },
  hits: [
    { step: 202, g: 0, dive: 2, leave: 8.6, ...HB_T.leg(0), land: placed([0, 4.6, 3.3], YETI), core: q => { const p = LAPLAND.acts.yeti(q).pose; return carry(p, placed([0, 4.6, 3.3], YETI)) }, burstAt: [[-3.9, 1.5, -18.6]], floor: .1, dry: 1, pour: () => [[[-13.5, 6, -22], .42], [[-10.5, .3, -13], .3], [[-9.5, 15, -28], .2], [[1, .3, -11.5], .3], [[5.2, 3.6, -18], .5], [[1.5, 12, -30], .35]].map(([p, k]) => Object.assign(p, { k })), mid: [0, 0, -14], r0: 8, grow: 70, rate: 2.2, knock: 1.8, r: 8, n: 380, petals: 70, hole: 2.2, cols: ['#ffd84a', '#ff5a5a', '#78f0ff', '#ffffff', '#68f4c8'] },
    { step: 208, g: 1, dive: 2, leave: 4.9, ...HB_T.leg(1), core: () => HB_TOP, floor: .1, dry: 1, pour: () => [[[-16, 21, -66], .5], [[27, 19, -64], .5], [[2, .6, -52], .7], [[19, .6, -51], .7], [[4, 52, -76], .25], [[22, 51, -78], .25]].map(([p, k]) => Object.assign(p, { k })), mid: [SANTA_AT.x, 20, SANTA_AT.z], r0: 6, grow: 90, rate: 2.2, knock: 2.2, r: 13, n: 460, petals: 130, hole: 5, ring: 42, cols: ['#58f4d4', '#ffd84a', '#7ce8ff', '#ffffff', '#ff6a7a'] },
    { step: 218, g: 3, dive: 2, leave: 8.6, ...HB_T.leg(2), core: () => hbRim(0, 0), tail: .06, glint: [1.6, .8], ring: 44, mid: [0, 0, -100], grow: 2800, rate: 2.2, knock: 1.8, r: 34, n: 760, petals: 120, far: 74, cols: ['#58f6c4', '#38e0f8', '#78a8ff', '#ffe04a', '#ffffff'] },
    thruHit(HB_BALL, HB_HALF, 224, ['#8fe4ff', '#ffffff', '#5fb8ff', '#d8fbff', '#68f4d0'], { ...HB_T.leg(3), land: HB_BALL, tail: .12, r: .95, n: 210, petals: 14, hole: .03, pour: [], burstAt: Array.from({ length: 9 }, (_, i) => { const t = (i + .3) / 9 * TAU; return V.add(HB_BALL, [cos(t) * HB_HALF, sin(t) * HB_HALF, .1]) }) })]
}

/* ==================== 六、威尼斯：大运河、贡多拉、圣母安康大教堂与里亚托桥 ==================== */
const GU_IN = [.2, 10.6, 7.6], GU_OUT = [-4, 5, -165.5], GU_HOLE = 8, BIRD = { x: -2.8, y: .72, z: -21, ry: .2, s: 1.75 }, SALUTE = { x: 4.5, y: 0, z: -88, ry: 0, s: 1 }, JADE = ['#0b6a84', '#14989a', '#38c8b4', '#9cf2dc', '#ffffff'].map(rgb), guE = (x, y, z) => [x + SALUTE.x, y, z + SALUTE.z]
function venicePalazzo (M, x, z, w, h, seed, o, flip) { // 威尼斯运河彩色水岸宫殿（哥特尖拱窗 + 陶瓦坡顶 + 条纹拴船柱）
  const R = rng(seed * 7 + 3), wallPal = [pal('#ffd9a8', '#d09472'), pal('#ffbfa8', '#cc706c'), pal('#ffe9a4', '#d8a65a'), pal('#f8d2d0', '#c4808c'), pal('#d8eee6', '#86b8b0'), pal('#f6e4cc', '#c4a48e')][seed % 6]
  const wall = { ...o, ...(o.cap || wallPal), type: flip ? 0 : K.ashlar, cell: [2.2, 1.2] }, roof = { ...o, ...(o.rock || pal('#e26846', '#9e3838')), type: flip ? 0 : K.tile }, trim = { ...o, ...pal('#fff8ec', '#cfc4c0') }
  const put = () => {
    const D = w * 1.15, fl = max(2, min(4, Math.round(h / 5.5))), bw = w * 1.85
    M.push(x, -.4, z)
    if (flip) { M.slab(-bw / 2, 0, -D / 2, bw / 2, h, D / 2, wall) }
    else {
      const hs = []; for (let f = 0; f < fl; f++) { const y = f * (h / fl) + 1.1; for (const a of row(3, -bw * .34, bw * .34, bw * .18, q => q)) hs.push({ x: a, y, w: bw * .18, h: h / fl * .42, arch: 1, d: .45, nx: 2, ny: 3 }) }
      M.push(0, 0, D / 2); block(M, -bw / 2, bw / 2, 0, h, D, hs, [], wall, trim); M.pop()
      // 运河门廊白色石檐与红瓦坡顶
      M.slab(-bw / 2 - .3, h - .2, -D / 2 - .3, bw / 2 + .3, h + .45, D / 2 + .3, trim)
      M.poly([[-bw / 2 - .5, h + .45, D / 2 + .5], [bw / 2 + .5, h + .45, D / 2 + .5], [bw / 2 + .5, h + 3.2, 0], [-bw / 2 - .5, h + 3.2, 0]], roof)
      M.poly([[bw / 2 + .5, h + .45, -D / 2 - .5], [-bw / 2 - .5, h + .45, -D / 2 - .5], [-bw / 2 - .5, h + 3.2, 0], [bw / 2 + .5, h + 3.2, 0]], roof)
      // 河边红白条纹贡多拉拴船木柱 (Pali)
      const ps = x < 0 ? bw / 2 + 1.4 : -bw / 2 - 1.4
      M.tube([[ps, -.6, D * .25], [ps, 3.6, D * .25]], .22, 7, { ...o, ...pal('#ff4a42', '#ffffff'), type: K.rope })
    }
    M.pop()
  }
  return flip ? upside(M, put) : put()
}
function saluteBasilica (B, D, o, flip) { // 圣母安康大教堂（八角巴洛克白大理石主体 + 标志性卷涡扶壁 + 圣马可红砖钟楼）与穹顶(D)
  const W = { ...o, ...(flip ? pal('#2a9aa8', '#16687e') : pal('#fff8ee', '#cbc4c6')), type: flip ? 0 : K.ashlar, cell: [2.4, 1.2] }, T = { ...o, ...(flip ? pal('#32a6b2', '#1a7288') : pal('#fffdf6', '#d8d0d6')) }, DCol = { ...o, ...(flip ? pal('#2e9ca8', '#186a82') : pal('#edf2fa', '#a6b2ce')), type: flip ? 0 : K.flute, cell: [18, 1] }, brick = { ...o, ...(flip ? pal('#2c8896', '#165a70') : pal('#e67652', '#a8423e')), type: flip ? 0 : K.brick, cell: [1.5, .7] }, gold = { ...o, ...pal('#ffd854', '#c88c24'), type: K.gilt }
  const putBody = () => {
    // 临水宽石阶与八角教堂下层
    B.slab(-12, -2, -14, 24, 1.8, 12, W)
    B.lathe([[15.5, 1.8], [15.5, 15.5, W], [16.4, 16.4, T], [13.5, 16.8], [13.5, 22.8, W], [14.4, 23.6, T]], 8, W, 6, -1)
    // 正面三角形山花大门廊
    B.push(6, 1.8, 12.2); for (const x of [-4.5, -1.8, 1.8, 4.5]) column(B, x, 0, 0, 12, .55, T, 10)
    B.slab(-6, 12, -1.6, 6, 13.4, .9, T); B.poly([[-6.4, 13.4, .8], [6.4, 13.4, .8], [0, 17.8, .8]], T); B.pop()
    // 标志性巴洛克大卷涡扶壁（左右四处）
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; B.tube([[6 + cos(a) * 15, 14.5, -1 + sin(a) * 15], [6 + cos(a) * 14.2, 19.5, -1 + sin(a) * 14.2], [6 + cos(a) * 12, 22.4, -1 + sin(a) * 12]], 1.4, 8, T, .8) }
    // 右后方高耸的威尼斯圣马可红砖钟楼 (Campanile，确保穹顶与钟楼同框完整入画！)
    const cx = 16.5, cz = -10
    B.slab(cx - 4.8, -2, cz - 4.8, cx + 4.8, 36, cz + 4.8, brick)
    B.slab(cx - 5.2, 36, cz - 5.2, cx + 5.2, 37.2, cz + 5.2, T)
    for (const sx of [-3.6, 0, 3.6]) for (const sz of [-3.6, 3.6]) B.slab(cx + sx - .45, 37.2, cz + sz - .45, cx + sx + .45, 44.5, cz + sz + .45, T)
    B.slab(cx - 5.1, 44.5, cz - 5.1, cx + 5.1, 46.2, cz + 5.1, T)
    B.lathe([[4.6, 46.2], [2.4, 52.5], [.2, 58.6]], 4, { ...o, ...pal('#e67652', '#a8423e'), type: flip ? 0 : K.tile }, cx, cz)
    B.ball(cx, 59.4, cz, 1.05, 10, gold)
  }
  const putDome = () => { // 标志性洁白巴洛克大穹顶与金色圣灯塔顶
    const domeProf = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * 1.48; domeProf.push([12.2 * cos(t), 23.4 + 13.8 * sin(t)]) }
    D.lathe(domeProf, 28, DCol, 6, -1)
    D.lathe([[2.8, 36.8], [2.8, 41.2, T], [3.2, 41.6], [2.2, 43.4, DCol], [.6, 44.8, gold], [.12, 47.4]], 14, T, 6, -1)
  }
  if (flip) { upside(B, () => { putBody(); putDome() }); return }
  putBody(); putDome()
}
function M_tail (M, o, c) { for (let i = 0; i < 5; i++) { const k = i - 2; M.poly([[k * .07, .72, -.42], [k * .07 + .09, .72, -.42], [k * .15 + .1, .1, -.95], [k * .15 - .1, .1, -.95]], { ...o, ...c, type: K.feather }) } }
function gondola (M, o) { // 威尼斯经典黑漆金边贡多拉（弯翘铁质船头饰 Ferro + 红丝绒座椅）
  const blk = { ...o, ...pal('#2c2a3c', '#141220') }, red = { ...o, ...pal('#e8364a', '#a01830') }, gold = { ...o, ...pal('#ffd44a', '#c88c24'), type: K.gilt }, silv = { ...o, ...pal('#eaf2ff', '#9aa6c4') }
  const at = (u, v, s) => { const z = (u - .5) * 10.6, w = 1.05 * pow(sin(PI * clamp(u)), .72) * (.45 + .55 * v), y = .12 + 1.55 * pow(abs(u - .5) * 2, 3.2) * (u > .5 ? 1.15 : .85) + v * .65; return [s * w, y - .3, z] }
  for (const s of [1, -1]) M.grid(16, 4, (u, v) => at(u, v, s), blk)
  M.grid(14, 1, (u, v) => { const p = at(u, .25, 1); return [mix(-p[0], p[0], v), p[1], p[2]] }, { ...o, ...pal('#a86842', '#6a3e2a'), type: K.plank })
  M.slab(-.72, .25, -1.6, .72, .95, .6, red).slab(-.76, .85, -1.65, .76, 1.45, -1.3, red) // 红丝绒靠背椅
  for (const s of [-1, 1]) M.tube([[s * .76, .7, -1.6], [s * .76, .85, .6]], .08, 6, gold)
  // 标志性银色 S 形船首饰 (Ferro)
  M.tube([[0, 1.4, 5.1], [0, 2.25, 5.55], [0, 2.95, 5.35], [0, 3.15, 5.85]], .1, 6, silv, .06)
  for (let i = 0; i < 4; i++) M.slab(-.05, 1.9 + i * .26, 5.38, .05, 2.02 + i * .26, 5.85, silv)
}
function gondolier (M, o) { // 戴红丝带草帽、穿蓝白条纹衫的威尼斯船夫
  M.lathe([[.42, .4], [.52, .7], [.46, 1.75], [.32, 2.35], [.2, 2.5]], 12, { ...o, ...pal('#ffffff', '#2c6ce0'), type: K.flute, cell: [8, 1] }, -.2, -3.4)
  M.ball(-.2, 2.75, -3.4, .28, 12, { ...o, ...pal('#ffd8b2', '#e0a278') })
  M.lathe([[.72, 2.86], [.7, 2.92], [.4, 2.95, pal('#ff3b3a', '#c01a28')], [.38, 3.12], [.34, 3.24, pal('#ffe488', '#d4a046')], [.04, 3.26]], 16, { ...o, ...pal('#ffe488', '#d4a046') }, -.2, -3.4)
  M.tube([[-1.2, 5.8, -2.8], [-.85, 1.7, -3.1], [-1.3, -.6, -3.8]], .055, 5, { ...o, ...pal('#c98a4a', '#7a4a34') })
}
const guDown = K_ => { const f = K_.map(([z, v]) => [-z, v]); return z => { const Z = -z; let i = 0; while (i < f.length - 2 && Z > f[i + 1][0]) i++; return mix(f[i][1], f[i + 1][1], ss(f[i][0], f[i + 1][0], Z)) } }
const guMid = guDown([[92, 0], [-60, 0], [-120, -3.5], [-287, -4], [-407, -4.5], [-577, -9.5], [-757, -15.5], [-800, -16]]), guHalf = guDown([[92, 18], [-50, 17], [-85, 15.5], [-110, 21], [-169, 25], [-219, 18], [-287, 11.5], [-403, 13], [-577, 18], [-800, 32]])
const GU_NEAR = [[-28, -38, 8.2, 16], [-30, -60, 9.2, 20], [-28, -84, 8.4, 18], [-32, -110, 9.6, 22], [-30, -142, 8.8, 19], [28, -42, 8.2, 17], [32, -62, 8.8, 21], [36, -138, 9.2, 22], [38, -162, 9.5, 24]]
const GU_PAN = [
  [-29, -184, 9, 20, 0], [26, -188, 9.2, 22, 0], [-30, -216, 9.4, 24, 1], [-48, -228, 10, 26, 1], [24, -214, 9.4, 23, 1], [42, -228, 10, 27, 1],
  [-26, -258, 9.2, 22, 2], [-44, -276, 10.6, 28, 2], [20, -262, 9.2, 24, 2], [38, -280, 10.6, 29, 2],
  [-28, -320, 10, 25, 3], [-50, -342, 11.4, 30, 3], [22, -324, 10, 26, 3], [44, -346, 11.4, 31, 3]]
const GU_LEAP = [[[7, .1, -8], [4.6, 3.7, -13.4], [1.5, .05, -18.4], [-1, 5.2, -20.6], placed([0, 1.55, .5], BIRD)],
  [placed([0, 3.06, 1.1], BIRD), [2, 7.4, -40], [4.6, 5.6, -63], guE(-4, 12, 6)], [guE(-4, 28, 4), [-2.6, 22, -122], [-3.4, 12, -190], [-4, 18, -430], [-4.6, 40, -820]]], guLeg = k => ({ from: GU_LEAP[k][0], way: GU_LEAP[k].slice(1, -1), land: GU_LEAP[k][GU_LEAP[k].length - 1] })
const guAt = (pts, k) => { const r = route(pts); let b = 0, d = 1e9; for (let i = 0; i <= 200; i++) { const e = hypot(...V.sub(r.at(i / 200), pts[k])); if (e < d) { d = e; b = i / 200 } } return b }
const guTo = (x, y, z, k) => Object.assign([x, y, z], { k })

function rialtoBridge (M, o, dip) { // 威尼斯标志性白色大理石里亚托桥（大跨拱洞 + 阶梯长廊 + 顶部山花亭）
  const [X, Y, Z] = GU_OUT, r0 = GU_HOLE + .55, W = { ...o, ...(dip || pal('#fffaf0', '#d2cad2')), type: dip ? 0 : K.ashlar, cell: [2, 1] }, trim = { ...o, ...(dip || pal('#fff4e2', '#c8bcb8')) }, roof = { ...o, ...(dip || pal('#e26846', '#9e3838')), type: dip ? 0 : K.tile }
  const put = () => {
    const N = 32, th = i => mix(-.56, PI + .56, i / N), topH = x => Y + r0 + 2.8 + 4.4 * max(0, 1 - abs(x) / 17.5)
    // 拱圈底面与前后大理石拱墙
    M.grid(N, 2, (u, v) => { const t = mix(-.56, PI + .56, u); return [X + cos(t) * r0, Y + sin(t) * r0, Z + mix(4.2, -4.2, v)] }, W)
    for (const s of [1, -1]) {
      const zf = Z + s * 4.2
      for (let i = 0; i < N; i++) {
        const t0 = th(i), t1 = th(i + 1), x0 = cos(t0) * r0, y0 = Y + sin(t0) * r0, x1 = cos(t1) * r0, y1 = Y + sin(t1) * r0
        const H0 = topH(x0), H1 = topH(x1); if (y0 < -.2 && y1 < -.2) continue
        M.poly(s > 0 ? [[X + x0, y0, zf], [X + x1, y1, zf], [X + x1, H1, zf], [X + x0, H0, zf]] : [[X + x1, y1, zf], [X + x0, y0, zf], [X + x0, H0, zf], [X + x1, H1, zf]], W, null, [0, 0, s])
      }
    }
    // 两翼阶梯石拱长廊（连续石栏杆 + 立柱 + 完整檐梁与双坡红瓦长廊屋顶）与中央三角形山花门亭
    if (!dip) {
      for (const s of [-1, 1]) {
        const b1 = topH(s * 3.4), b2 = topH(s * 14.5)
        for (const zf of [Z + 3.8, Z - 3.8]) {
          M.poly([[X + s * 3.4, b1, zf + .35], [X + s * 14.6, b2, zf + .35], [X + s * 14.6, b2 + 1.05, zf + .35], [X + s * 3.4, b1 + 1.05, zf + .35]], trim)
          M.poly([[X + s * 3.4, b1 + 3.2, zf + .45], [X + s * 14.6, b2 + 3.2, zf + .45], [X + s * 14.6, b2 + 3.9, zf + .45], [X + s * 3.4, b1 + 3.9, zf + .45]], trim)
        }
        for (let i = 1; i <= 4; i++) { const bx = s * (3.6 + i * 2.5), by = topH(bx); M.slab(X + bx - .42, by, Z + 3.4, X + bx + .42, by + 3.6, Z + 4.2, trim); M.slab(X + bx - .42, by, Z - 4.2, X + bx + .42, by + 3.6, Z - 3.4, trim) }
        M.poly([[X + s * 3.2, b1 + 3.8, Z + 4.4], [X + s * 14.6, b2 + 3.8, Z + 4.4], [X + s * 14.6, b2 + 5.1, Z], [X + s * 3.2, b1 + 5.1, Z]], roof)
        M.poly([[X + s * 14.6, b2 + 3.8, Z - 4.4], [X + s * 3.2, b1 + 3.8, Z - 4.4], [X + s * 3.2, b1 + 5.1, Z], [X + s * 14.6, b2 + 5.1, Z]], roof)
      }
      const cy = topH(0)
      M.slab(X - 3.6, cy, Z + 3.3, X - 2.6, cy + 5.4, Z + 4.3, trim).slab(X + 2.6, cy, Z + 3.3, X + 3.6, cy + 5.4, Z + 4.3, trim).slab(X - 4, cy + 5.2, Z - 4.3, X + 4, cy + 6.1, Z + 4.4, trim)
      M.poly([[X - 4.3, cy + 6.1, Z + 4.4], [X + 4.3, cy + 6.1, Z + 4.4], [X, cy + 8.8, Z + 4.4]], trim, null, [0, 0, 1])
      M.poly([[X - 4.3, cy + 6.1, Z + 4.4], [X, cy + 8.8, Z + 4.4], [X, cy + 8.8, Z - 4.4], [X - 4.3, cy + 6.1, Z - 4.4]], roof)
      M.poly([[X + 4.3, cy + 6.1, Z + 4.4], [X + 4.3, cy + 6.1, Z - 4.4], [X, cy + 8.8, Z - 4.4], [X, cy + 8.8, Z + 4.4]], roof)
    }
  }
  return dip ? upside(M, put) : put()
}

const VENICE = {
  step: 224, sway: t => .15 + .35 * ss(1, 2, t) * (1 - ss(3.4, 4.1, t)), glass: 0,
  mirror: q => [[SALUTE.x + 6, SALUTE.z + 6, 22 * (q.hs[1].a < 0 ? 0 : 1 - exp(-q.hs[1].a * 4)), q.hs[1].str], [BIRD.x, BIRD.z, 9 * (q.hs[0].a < 0 ? 0 : 1 - exp(-q.hs[0].a * 5)), q.hs[0].str]], mirrorC: [...rgb('#ffe4c4'), ...rgb('#ff9c78')],
  sky: ['#fffbe0', '#ffe88a', '#ffc298', '#9ae4dc', '#4fc0dc', '#3282d6'].map(rgb), spread: 1.35, sunDir: V.norm([-.4, .66, .52]), key: [1.16, 1.02, .82], shade: [.74, .82, .98], glow: rgb('#fff0b0'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), sea: JADE, gold: ['#ffd84a', '#fff8c8'].map(rgb), amp: [.05, .08, 40, 120], level: 0, wake: .3, flow: .3, far: [120, 640], haze: [...rgb('#d4eef2'), .0016], shadow: { c: [4, 10, -72], r: 104, h: 104, d: 290 },
  disc: (t, q) => { const a = q.hs[2].a; return a < 0 ? [-.01, -1.1, .07] : [-.01, mix(-.06, .33, outBack(clamp(a / .4), 1.6)), .084 * (1 + .5 * spring(a, 6, 16))] },
  cam: glide([...thruRows(GU_IN, 1.15, 0, -1, .75), [1, .3, 10.7, 5.7, -.1, -1.4, 86], [1.25, .5, 10.7, 3, -.4, -3.6, 86], [1.45, .6, 10.6, .1, -.6, -5.2, 86], [1.63, .7, 10.3, -3.2, -.8, -6, 86], [1.9, 1.4, 8.7, -9.6, -.2, -4.2, 86], [2.25, 1.9, 7, -19.8, .8, -.4, 86], [2.609, 1.2, 6.8, -31, .8, 2.8, 86],
    [3, -.5, 7.4, -45.2, .2, 2.8, 86], [3.4, -2.6, 7.8, -62, 0, 2, 86], [3.8, -3.8, 7.1, -79, 0, .9, 86], [4.05, -4, 6, -89.4, 0, .3, 86], ...thruRows(GU_OUT, GU_HOLE, 5.217, -1, .75)], -99, .07),
  acts: {
    bod: q => { const { a, w } = q.hs[0], sq = a < 0 ? .07 * ss(-.95, -.45, a) + .24 * w : 0, up = a < 0 ? 0 : .55 * max(0, sin(min(a * 7, PI))); return { pose: posed([BIRD.x, BIRD.y, BIRD.z], BIRD.ry, { s: [1 + sq * .6, 1 - sq + kick(a, 6, 16) * .16, 1 + sq * .6], d: [.05 * shiver(a, w) * (a < 0), up, 0] }), core: [BIRD.x, BIRD.y + 2.4 + up, BIRD.z, a < 0 ? 2.4 * w : 2.4 + 24 * (1 - exp(-a * 7))], heat: a < 0 ? .6 * w : .5 * exp(-a * 6), hot: [BIRD.x, BIRD.y + 2.4, BIRD.z + .8, 1.6], str: a < 0 ? 1 : undefined, pop: .5 } },
    neck: q => { const b = VENICE.acts.bod(q), { a, w } = q.hs[0], k = a < 0 ? 1 - .2 * ss(-.95, -.45, a) - .42 * w : 1 + .38 * exp(-a * 5) + .16 * kick(a, 4, 14); return { ...b, pose: times(b.pose, posed(placed([0, 1.75, .1], BIRD), BIRD.ry, { s: [1 + (1 - k) * .3, k, 1 + (1 - k) * .3], rx: a < 0 ? -.12 * w : .1 * kick(a, 4, 12) })) } },
    wing: (q, m) => { const b = VENICE.acts.bod(q), { a, w } = q.hs[0], op = a < 0 ? .1 - .1 * w : 1 - exp(-a * 17) + .22 * kick(a - .06, 2.6, 15) * ss(.03, .1, a); return { ...b, pose: times(b.pose, posed(placed([m.s * .34, 1.72, -.05], BIRD), BIRD.ry, { rz: -m.s * 1.72 * (1 - op), s: [mix(.42, 1, op), mix(.95, 1, op), 1] })) } },
    saluteDome: q => { const { a, w } = q.hs[1], sq = a < 0 ? .08 * w : 0, pop = kick(a, 4.5, 15); return { pose: posed(guE(6, 23, -1), 0, { s: [1 + sq + .18 * exp(-max(0, a) * 5) * (a >= 0) + .08 * pop, 1 - sq * 1.4 + .32 * exp(-max(0, a) * 4.5) * (a >= 0) + .14 * pop, 1 + sq + .18 * exp(-max(0, a) * 5) * (a >= 0)], d: [a < 0 ? .24 * shiver(a, w) : 0, 0, 0] }), core: [...guE(6, 28, 2), a < 0 ? 12 * w : 12 + 72 * (1 - exp(-a * 6))], heat: a < 0 ? .8 * w : .45 * exp(-a * 5), hot: [...guE(6, 28, 8), 10], str: a < 0 ? 1 : undefined, pop: .55 } },
    hill: q => { const { a, w } = q.hs[1]; return { pose: posed(guE(14, 0, 0), 0, { s: a < 0 ? [1 + .04 * w, 1 - .06 * w, 1] : [1 + .05 * kick(a, 5, 13), 1 + .08 * kick(a, 5, 13), 1] }), core: [...guE(6, 14, 0), a < 0 ? 0 : 8 + 90 * (1 - exp(-a * 4.4))], pop: .4 } },
    guelm: () => ({ gone: 1 }), gumir: () => ({ gone: 1 }),
    ...fishActs('gufish', [0, 1, 2], { s: 3.1, early: .25, after: .1, lift: .3, keep: .085 }),
    guarch: q => { const { a, w, str } = q.hs[3]; return { core: [...GU_OUT, a < 0 ? GU_HOLE - .6 + 3 * w : GU_HOLE + 2.4 + 50 * (1 - exp(-a * 4.5))], heat: a < 0 ? .5 * w : .45 * exp(-a * 5), hot: [...GU_OUT, GU_HOLE + 1 + 2 * w], str: a < 0 ? 1 : str, pop: .4 } }, guhole: () => ({ mask: 1 }),
    gudrop: (q, m) => { const a = passed(q, m.k || 0, m.at); return a < 0 || a > .95 ? { gone: 1 } : { pose: posed(m.c, 0, { s: [.5 + a * m.v, 1 - a, .5 + a * m.v] }), core: m.lit ? [...m.c, 1e3] : NONE, str: 1 } }
  },
  build (up) {
    { // 优雅雪白威尼斯天鹅（停在贡多拉船头）
      const o = { group: 0 }, W = pal('#ffffff', '#dce4f6'), B = new Mesh(), H = new Mesh(), at = [BIRD]; lump(B, 0, 1.15, -.06, .52, .92, .56, 2, { ...o, ...W, type: K.feather }, .02, 20); M_tail(B, o, W); for (const s of [1, -1]) { B.tube([[s * .2, .42, .06], [s * .24, .06, .12]], .07, 6, { ...o, ...pal('#ff9228', '#d05818') }); for (const a of [-.5, 0, .5]) B.tube([[s * .24, .05, .12], [s * .24 + sin(a) * .34, .03, .12 + cos(a) * .36]], .05, 5, { ...o, ...pal('#ff9228', '#d05818') }, .02) } up(B.pack(at), 'bod')
      H.tube([[0, 1.7, .08], [0, 2.08, .32], [0, 2.46, .3], [0, 2.8, .12], [0, 3.06, .18]], .23, 12, { ...o, ...W, type: K.feather }, .16); H.ball(0, 3.16, .24, .26, 16, { ...o, ...W }); H.tube([[0, 3.16, .44], [0, 3.14, .82], [0, 3.06, 1.12]], .1, 8, { ...o, ...pal('#ff9228', '#d8581c') }, .035); for (const s of [1, -1]) peep(H, null, [s * .17, 3.22, .42], .085, o, V.norm([s * .72, .1, .7]), [0, 0]); up(H.pack(at), 'neck')
      for (const s of [1, -1]) { const W_ = new Mesh(); for (let i = 0; i < 11; i++) { const u = i / 10, id = newId(), x0 = s * (.3 + u * 2.1), y0 = 1.78 + .62 * sin(u * 2), l = (.95 + .55 * sin(u * 2.6 + .2)) * (1 - .12 * u), a = s * (.12 + 1.05 * pow(u, 1.4)), d = [sin(a), -cos(a)], n = [cos(a), sin(a)], w = .19; W_.grid(4, 6, (p, v) => { const k = (p * 2 - 1) * w * pow(1 - pow(v, 3.4), .5) * (1.05 - .1 * v); return [x0 + d[0] * l * v + n[0] * k, y0 + d[1] * l * v + n[1] * k, -.06 - .03 * (i % 2) - .16 * u * v] }, { ...o, ...pal(i % 2 ? '#ffffff' : '#eef4ff', '#c4d2f0'), type: K.feather, cell: [2, 4], id }) } W_.tube(Array.from({ length: 8 }, (_, i) => { const u = i / 7; return [s * (.26 + u * 2.24), 1.8 + .64 * sin(u * 2), 0] }), .17, 8, { ...o, ...W, type: K.feather }, .08); up(W_.pack(at), 'wing', { s }) }
    }
    { const M = new Mesh(), A = new Mesh(); gondola(M, { group: 0 }); up(M.pack([{ x: BIRD.x + .1, y: -.1, z: BIRD.z - 4.4, s: 1.35, ry: .08 }, { x: 5.6, y: -.1, z: -136, s: 1.25, ry: .9, group: 3 }])); gondolier(A, { group: 0 }); up(A.pack([{ x: 5.6, y: -.1, z: -136, s: 1.25, ry: .9, group: 3 }])) }
    { // 圣母安康大教堂 + 圣马可钟楼 + 无黑边柔和碧波倒影（id:3 与水面同 ID 杜绝轮廓黑边！）
      const o = { group: 1 }, B = new Mesh(), D = new Mesh(), F = new Mesh(), at = [SALUTE]; saluteBasilica(B, D, o); up(B.pack(at), 'hill'); up(D.pack(at), 'saluteDome'); saluteBasilica(F, F, { ...o, tone: .45, edge: 0, id: 3 }, true); up(F.pack(at), 'guelm', null, true)
    }
    { // 大运河两岸彩色威尼斯宫殿、石砌堤岸与柔和无黑边水面倒影
      const M = new Mesh(), F = new Mesh(), W = pal('#2292a0', '#12647c'), wet = c => ({ a: c.a.map((v, i) => mix(v, W.a[i], .68)), b: c.b.map((v, i) => mix(v, W.b[i], .68)) })
      GU_NEAR.forEach(([x, z, w, h], i) => { venicePalazzo(M, x, z, w, h, i + 1, { group: 3 }); venicePalazzo(F, x, z, w, h, i + 1, { group: 3, cap: wet(pal('#f4cfa8', '#c88e7c')), rock: wet(pal('#d06a50', '#964044')), tone: .36, edge: 0, id: 3 }, true) })
      GU_PAN.forEach(([x, z, w, h, j], i) => { venicePalazzo(M, x, z, w, h, i + 40, { group: 3 }); if (j < 3) venicePalazzo(F, x, z, w, h, i + 40, { group: 3, cap: wet(pal('#f2d6b8', '#c4968c')), rock: wet(pal('#ce705a', '#944a50')), tone: .36, edge: 0, id: 3 }, true) })
      // 运河石质河堤与远处浅蓝阿尔卑斯远影
      for (const s of [1, -1]) M.grid(4, 34, (u, v) => { const z = mix(60, -420, v), x = guMid(z) + s * (guHalf(z) + 1.2 + u * 62); return [x, .45, z] }, { group: 3, ...pal('#f2e2c8', '#bfa898'), type: K.ashlar, cell: [20, 90], edge: .4 })
      ;[[-160, -560, 140, 60, 74, 2], [180, -580, 150, 60, 82, 5], [0, -640, 190, 60, 66, 8]].forEach(m => mound(M, m, { group: 3, ...pal('#c6d8f6', '#8ca4dc'), type: K.snow, edge: .5 }, 24))
      up(M.pack()); up(F.pack(), 'gumir', null, true)
    }
    { fishKit(up, 'gufish', {}, pal('#ff8a2a', '#f0401f'))
      const o = { group: 3, ...pal('#ffffff', '#c8f0f0') }; for (const [k, i, at] of [[0, 2, guAt(GU_LEAP[0], 2)], [1, 3, .98]]) { const M = new Mesh(), c = [GU_LEAP[k][i][0], .13, GU_LEAP[k][i][2]]; M.ring(c, 1, .035, o, [1, 0, 0], [0, 0, 1], 26, 4); up(M.pack(), 'gudrop', { k, at, v: k ? 7 : 3.2, c }, true) }
    }
    { // 运河尽头：威尼斯里亚托桥（从白大理石大拱洞正中贴水穿过，水下倒影同色柔和无黑边）
      const A = new Mesh(), F = new Mesh(), H_ = new Mesh(), [x, y, z] = GU_OUT, r = GU_HOLE + .7, k = Math.asin((y - .1) / r); rialtoBridge(A, { group: 5 }); up(A.pack(), 'guarch'); rialtoBridge(F, { group: 3, tone: .34, edge: 0, id: 3 }, pal('#2894a4', '#146880')); up(F.pack(), 'gumir', null, true)
      H_.poly(Array.from({ length: 45 }, (_, i) => { const t = mix(-k, PI + k, i / 44); return [x + cos(t) * r, y + sin(t) * r, z] }), { group: 4 }, null, [0, 0, 1]); H_.poly([[x - 10, .14, z + 4.1], [x + 10, .14, z + 4.1], [x + 7.4, .14, z], [x - 7.4, .14, z]], { group: 4 }, null, [0, 1, 0]); up(H_.pack(), 'guhole', null, true)
    }
  },
  hits: [
    { step: 234, g: 0, dive: 2, leave: 8.6, tail: .08, ...guLeg(0), core: q => { const p = VENICE.acts.bod(q).pose; return carry(p, placed([0, 1.55, .5], BIRD)) }, floor: .3, mid: [BIRD.x, 0, BIRD.z], r0: 3, grow: 46, rate: 2.2, s0: 3, sea: 44, sc: [BIRD.x, BIRD.z], knock: 1.5, r: 4.6, n: 380, petals: 60, hole: 1.3, cols: ['#ff6a4a', '#ffd84a', '#42d8cc', '#ffffff', '#2f7af0'], pour: [guTo(-8.4, .3, -15.6, .6), guTo(3, .3, -15, .6), guTo(-11.4, 1, -32, 1), guTo(5.6, .6, -34, 1), guTo(-5.8, 9.6, -24.6, .4), guTo(1.2, 9, -23.6, .4)] },
    { step: 240, g: 1, dive: 2, leave: 5.2, tail: .12, ...guLeg(1), core: () => guE(6, 28, 4), burstAt: [guE(6, 36, 2)], floor: .2, mid: guE(0, 0, 6), r0: 10, grow: 120, rate: 2, s0: 8, sea: 140, sc: [SALUTE.x - 4, SALUTE.z + 6], knock: 1.9, quake: 1.4, r: 21, n: 620, petals: 60, pud: .5, blow: [.2, .5, .25], cols: ['#ffd84a', '#fff6dc', '#ff7a5a', '#42d8cc', '#ffffff'], pour: [guTo(-17, 26, -113, .4), guTo(-11, .4, -66, .7), guTo(3, .3, -56, .75), guTo(18, .3, -60, .8), guTo(25, 22, -84, .55), guTo(34, 48, -104, .3)] },
    { step: 250, g: 3, dive: 2, leave: 8.6, tail: .06, ...guLeg(2), core: () => [-10, 345, -1000], glint: [1.6, .8], ring: 42, mid: [-4, 0, -108], grow: 2600, rate: 2.2, sea: 2600, sc: [-4, -104], knock: 1.7, r: 26, n: 560, petals: 70, far: 74, cols: ['#ffd84a', '#ff9a5a', '#42d8cc', '#fff3a8', '#ffffff'],
      get pools () { const a = [-4, 9, -152], c = [['#ff8a6a', '#ffe0b0', '#ff5a4a'], ['#ffd84a', '#fff3a8', '#ff9a3a'], ['#4fd8d0', '#d0fff8', '#1f9ac8'], ['#ff9ab8', '#ffe4ee', '#d84a7a']], T = [[-28, 22, -184, .5], [24, 22, -188, .5], [-34, 26, -240, .3], [32, 26, -244, .3], [-24, 14, -142, .7], [22, 14, -142, .7]], D = 75, o = []; T.forEach(([x, y, z, k], i) => { const b = [x, y, z], L = .36 + .03 * i, q = c[i % 4]; comet(a, b, 24 * k, q, now + i * .012, L, 190, 1.1); landing(b, 10, q, now + L, D, 44); o.push({ p: b, r: 17, d: L }) }); return o } },
    thruHit(GU_OUT, GU_HOLE, 256, ['#fff6dc', '#ffd84a', '#42d8cc', '#ff8a6a', '#ffffff'], { from: [-10, 190, -560], way: [[-8, 84, -350], [-5, 26, -225]], tail: .3, r: 8, n: 230, petals: 16, hole: .3, pour: [], burstAt: Array.from({ length: 9 }, (_, i) => { const t = -.12 + (i + .2) / 8.4 * (PI + .24); return V.add(GU_OUT, [cos(t) * 9.4, sin(t) * 9.4, 4]) }) })]
}


/* ==================== 七、秘鲁·马丘比丘：安第斯印加石阶、太阳神庙与瓦伊纳比丘 ==================== */
const WA_IN = [0, 22, 10], WA_OUT = [0, 27, -109.6]
const WAY = bezierRow([[4.4, 6, 16], [3.6, 6.4, 2], [3, 6.7, -8], [1.6, 7.4, -20], [-2.4, 8.3, -32], [-7, 9.4, -45], [-9, 10, -56], [-4, 13, -67], [4.5, 15.9, -77], [10, 18, -86], [16.5, 22.6, -97], [20, 27, -108], [24, 29.5, -128], [23, 34, -151], [-3, 41, -168], [-25, 46, -185], [-46, 57, -227], [-20, 69, -256], [22, 80, -282], [62, 97, -325], [49, 136, -387], [0, 156, -414], [-58, 177, -442], [-38, 232, -505], [24, 274, -557]], 900)
const WAYLEN = WAY.reduce((a, p, i) => { a.push(i ? a[i - 1] + hypot(...V.sub(p, WAY[i - 1])) : 0); return a }, []), WAY_ALL = WAYLEN[WAYLEN.length - 1]
const wayAt = s => { let a = 0, b = WAY.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (WAYLEN[m] <= s) a = m; else b = m } const t = clamp((s - WAYLEN[a]) / (WAYLEN[b] - WAYLEN[a])), p = lerp3(WAY[a], WAY[b], t), q = V.sub(WAY[min(a + 3, WAY.length - 1)], WAY[max(0, a - 3)]), l = hypot(q[0], q[2]) || 1; return { p, r: [-q[2] / l, 0, q[0] / l], ry: atan2(-q[0], -q[2]) } }
const wayZ = z => { let a = 0, b = WAY.length - 1; if (z >= WAY[0][2]) return [WAY[0][0], WAY[0][1]]; while (b - a > 1) { const m = (a + b) >> 1; if (WAY[m][2] >= z) a = m; else b = m } const t = clamp((WAY[a][2] - z) / (WAY[a][2] - WAY[b][2])); return [mix(WAY[a][0], WAY[b][0], t), mix(WAY[a][1], WAY[b][1], t)] }
const waK = z => 1 + 1.3 * ss(-120, -480, z), waOff = (s, a, y) => { const f = wayAt(s), k = waK(f.p[2]); return [f.p[0] + f.r[0] * a * k, f.p[1] + y * k, f.p[2] + f.r[2] * a * k] }
const waS = z => { let a = 0, b = WAY_ALL; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (wayAt(m).p[2] > z) a = m; else b = m } return a }
const slope = (x, z) => { const [wx, wy] = wayZ(z), d = abs(x - wx), n = 7 * sin(x * .05 + z * .021) * sin(z * .043 + 1) + 3 * sin(x * .13 + z * .09) + 1.3 * sin(x * .31 - z * .23); const g = wy - 5.2 - .6 * pow(d, 1.06) * (1 - .35 * ss(40, 150, d)) + n * ss(8, 46, d) - 2 * ss(3, 10, d), rz = z - WA_OUT[2], c = WA_OUT[1] - 6.8 + .19 * min(45, abs(x)) - .5 * max(0, abs(x) - 45) - .45 * max(0, rz - 13) - 6.4 * (1 - ss(1.8, 5.4, rz)) - .4 * max(0, -rz); return max(g, c) + 1.5 * exp(-abs(g - c) * .5) }
const FORTS = [[-9, 10, -56, .3], [10, 18, -86, -.3]], FAR_FORTS = [[-25, 46, -185], [-46, 57, -227], [22, 80, -282], [62, 97, -325], [49, 136, -387], [-58, 177, -442], [-38, 232, -505], [24, 274, -555]]
const waFort = k => ({ x: FORTS[k][0], y: FORTS[k][1], z: FORTS[k][2], ry: FORTS[k][3], s: 1 }), waBowl = k => placed([0, 11.1, 2.7], waFort(k))
const INCA_ST = pal('#e8dfd0', '#9c929a'), INCA_DK = pal('#d4c8b8', '#7d7484'), INCA_TOP = pal('#f6eedc', '#baa898'), INCA_THATCH = pal('#e6be62', '#a8783a'), WA_DARK = { a: rgb('#3b2844'), b: rgb('#22162e') }
const waTo = (x, z, k, up = .3) => Object.assign([x, slope(x, z) + up, z], { k }), waUp = (x, y, z, k) => Object.assign([x, y, z], { k })

function incaTemple (M, o, fine = true) { // 马丘比丘印加三层绿意农耕梯田底座 + 标志性梯形门窗花岗岩太阳神殿 (Casa del Guardián) + 金黄茅草人字屋顶 + 黄金太阳祭坛
  const ST = { ...o, ...INCA_ST, type: K.ashlar, cell: [1.5, .8] }, DK = { ...o, ...INCA_DK, type: K.ashlar, cell: [1.9, .95] }, CP = { ...o, ...INCA_TOP }, TH = { ...o, ...INCA_THATCH, type: K.tile, cell: [6, 3] }, GR = { ...o, ...pal('#68d864', '#227e4c'), type: K.grass }, WD = { ...o, ...pal('#8e5c3e', '#58362a') }, AU = { ...o, ...pal('#ffd84a', '#c88420'), type: K.gilt }
  // 三层阶梯式翡翠绿意印加农耕石梯田 (Andenes)
  const tiers = [[7.4, -7.2, .2], [6.1, .2, 3.8], [5.1, 3.8, 7.2]]
  for (const [r, y0, y1] of tiers) {
    for (let k = 0; k < 4; k++) { M.push(0, 0, 0, k * PI / 2); M.poly([[-r, y0, r], [r, y0, r], [r - .35, y1, r - .35], [-(r - .35), y1, r - .35]], DK, [[0, 0], [r, 0], [r, y1 - y0], [0, y1 - y0]]); M.pop() }
    M.poly([[-(r - .32), y1 + .04, r - .32], [r - .32, y1 + .04, r - .32], [r - .32, y1 + .04, -(r - .32)], [-(r - .32), y1 + .04, -(r - .32)]], GR, null, [0, 1, 0])
  }
  // 宽阔低矮的印加梯形门窗神殿主体（完全告别方形敌楼！）
  M.push(0, 7.2, -.4)
  const W = 4.6, H = 3.2, D = 3.8
  for (const s of [-1, 1]) {
    M.poly([[s * W, 0, D], [s * W, 0, -D], [s * (W - .28), H, -D], [s * (W - .28), H, D]], ST, null, [s, 0, 0])
    M.poly([[s * (W - .28), H, D], [s * (W - .28), H, -D], [s * (W - .45), H + 3.2, 0]], ST, null, [s, 0, 0])
  }
  M.poly([[-W, 0, -D], [W, 0, -D], [W - .28, H, -D], [-(W - .28), H, -D]], ST, null, [0, 0, -1])
  M.poly([[-W, 0, D], [W, 0, D], [W - .28, H, D], [-(W - .28), H, D]], ST, null, [0, 0, 1])
  // 三座经典上窄下宽印加梯形神殿门龛！
  for (const x of [-2.4, 0, 2.4]) {
    const bw = x === 0 ? 1.05 : .78, tw = bw * .68, hh = x === 0 ? 2.55 : 2.15
    M.poly([[x - bw, .05, D + .08], [x + bw, .05, D + .08], [x + tw, hh, D - .02], [x - tw, hh, D - .02]], { ...o, ...WA_DARK }, null, [0, 0, 1])
    if (fine) M.slab(x - bw * 1.15, hh - .05, D - .12, x + bw * 1.15, hh + .38, D + .24, CP)
  }
  // 陡峭金黄色安第斯伊丘草人字大斜屋顶（马丘比丘标志性守望者小屋剪影！）
  for (const s of [1, -1]) M.grid(8, 5, (u, v) => { const x = mix(-W - .85, W + .85, u); return [x, H - .25 + 3.45 * v, s * mix(D + 1.05, 0, v)] }, TH)
  M.tube([[-W - .95, H + 3.22, 0], [W + .95, H + 3.22, 0]], .24, 6, WD)
  M.pop()
  if (!fine) return
  // 前方露台上的黄金印加太阳神圣火祭坛（正对 waBowl = [0, 11.1, 2.7]）
  M.slab(-1.25, 7.2, 2.0, 1.25, 10.1, 3.85, DK)
  M.lathe([[.6, 10.1], [.8, 10.26], [1.4, 10.6], [1.62, 11.15], [1.68, 11.22], [1.45, 11.18], [1.1, 10.75], [.1, 10.6]], 18, AU, 0, 2.7)
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; M.tube([[cos(a) * 1.45, 10.9, 2.7 + sin(a) * 1.45], [cos(a) * 2.05, 11.15, 2.7 + sin(a) * 2.05]], .08, 5, AU, .02) }
  for (let i = 0; i < 5; i++) { const t = i * 1.257; M.tube([[cos(t) * 1.1, 10.75, 2.7 + sin(t) * 1.1], [cos(t + 2.6) * .7, 11.75, 2.7 + sin(t + 2.6) * .7]], .13, 5, WD) }
}
function waTooth (M, s, side, L, o, full = true) { // 印加古道低矮金石梯田界碑石（无城墙锯齿垛口）
  const p = (d, a, y) => waOff(s + d, side * a, y), ST = { ...o, ...INCA_ST, type: K.ashlar }, AU = { ...o, ...pal('#ffd85a', '#c88c28'), type: K.gilt }
  const c = [p(0, 3.05, .58), p(L * .55, 3.05, .58), p(L * .55, 2.62, .58), p(0, 2.62, .58)]
  const t = [p(.08, 2.98, 1.28), p(L * .47, 2.98, 1.28), p(L * .47, 2.68, 1.28), p(.08, 2.68, 1.28)]
  for (let k = 0; k < 4; k++) M.poly([c[k], c[(k + 1) % 4], t[(k + 1) % 4], t[k]], ST)
  M.poly(t, full ? AU : ST)
}
const WA_GAP = 2.42, WA_L = 1.52, WA_SPAN = [[waS(-11), waS(-48.5)], [waS(-63.5), waS(-78)]], waPops = WA_SPAN.flatMap(([a, b], k) => Array.from({ length: Math.floor((b - a) / WA_GAP) + 1 }, (_, i) => ({ k, s: a + i * WA_GAP })))
const waClimb = k => [[5.2, 5.4, 5.6], [5.2, 10.6, 5.6], [3.2, 12.6, 4.6]].map(p => placed(p, waFort(k))), waEdge = (k, n) => Array.from({ length: n }, (_, i) => waOff(mix(WA_SPAN[k][0] + .7, WA_SPAN[k][1] + .7, i / (n - 1)), 2.85, 2.25))
const WA_RUN = [[...waEdge(0, 11), ...waClimb(0)], [waBowl(0), placed([5, 12, -3.4], waFort(0)), placed([5.4, 6, -6], waFort(0)), ...waEdge(1, 6), ...waClimb(1)]]
function incaTrail (M, from, to, near, g) { // 马丘比丘印加古道石阶 + 两侧翠绿层叠农耕石梯田（彻底去除锯齿城墙垛口！）
  const o = { group: g }, ST = { ...o, ...INCA_ST, type: K.ashlar }, DK = { ...o, ...INCA_DK, type: K.ashlar }, CP = { ...o, ...INCA_TOP }, GR = { ...o, ...pal('#74de66', '#248252'), type: K.grass }, m = Math.ceil((to - from) / (near ? 1.9 : 3.4)), run = (a0, y0, a1, y1, q, c = [1.4, .7]) => { const h = hypot(a1 - a0, y1 - y0); M.grid(1, m, (u, v) => waOff(mix(from, to, v), mix(a0, a1, u), mix(y0, y1, u)), { ...q, id: newId() }, true, null, (u, v) => [mix(from, to, v) / c[0], u * h / c[1]]) }
  // 两侧层叠印加农耕绿梯田 + 低矮花岗岩矮栏
  for (const s of [1, -1]) {
    run(s * 9.5, -7.8, s * 8.6, -4.6, DK, [2.1, 1.0]); run(s * 8.6, -4.6, s * 6.2, -4.5, GR)
    run(s * 6.2, -4.5, s * 5.6, -2.0, ST, [1.8, .9]); run(s * 5.6, -2.0, s * 3.4, -1.9, GR)
    run(s * 3.4, -1.9, s * 3.1, .55, ST); run(s * 2.6, .55, s * 2.6, -.05, ST); run(s * 2.55, .55, s * 3.15, .55, CP)
  }
  if (near) {
    const h = .34, W = 2.6, yAt = s => wayAt(s).p[1], S0 = [from]; for (let y = Math.ceil((yAt(from) + .02) / h) * h; y < yAt(to); y += h) { let a = from, b = to; for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (yAt(c) < y) a = c; else b = c } S0.push(a) } S0.push(to); const flat = (s, a, y) => { const f = wayAt(s); return [f.p[0] + f.r[0] * a, y, f.p[2] + f.r[2] * a] }
    for (let i = 0; i < S0.length - 1; i++) { const a = S0[i], b = S0[i + 1], y = i ? (Math.ceil((yAt(from) + .02) / h) + i - 1) * h : yAt(from), n = max(1, Math.ceil((b - a) / 3)); if (b - a > .02) M.grid(1, n, (u, v) => flat(mix(a, b, v), mix(-W, W, u), y), { ...o, ...pal('#f2e6d0', '#b8a898'), type: K.ashlar, id: newId(), edge: .7 }, true, () => [0, 1, 0], (u, v) => [u * 5.2 / 1.3, mix(a, b, v) / .7]); if (i < S0.length - 2) M.poly([flat(b, -W, y), flat(b, W, y), flat(b, W, y + h), flat(b, -W, y + h)], { ...o, ...INCA_DK, tone: .62, edge: .8 }) }
  } else run(-2.6, 0, 2.6, 0, { ...o, ...pal('#f2e6d0', '#b8a898'), type: K.ashlar }, [.9, 1.3])
}
function andeanTree (M, seed, c) { const R = rng(seed); M.tube([[0, -.5, 0], [.08, 1.4, 0]], .17, 5, pal('#8f5e42', '#523432'), .1); for (let i = 0; i < 3; i++) lump(M, (i - 1) * .55, 1.6 + i * .55, (R() - .5) * .4, 1.15 - i * .12, .72, 1.1, seed + i, { ...c, type: K.leafy, edge: .7 }, .14, 10) }
const torch = (q, k, c, big) => { const { a, w } = q.hs[k]; if (a < 0) return { gone: w < .02 ? 1 : 0, pose: posed(c, 0, { s: [.16 + .2 * w, .1 + .14 * w + .02 * shiver(a, w), .16 + .2 * w] }), core: [...c, 20], str: 1, pop: 1 }; const f = 1 + .06 * sin(q.wall * 13) + .04 * sin(q.wall * 23); return { pose: posed(c, 0, { s: [1, 1, 1].map((_, i) => big * (i === 1 ? f * (1 + 1.1 * exp(-a * 5)) : (1 + .5 * exp(-a * 7)) / sqrt(f)) * (1 - exp(-a * 30))) }), core: [...c, 60], str: q.hs[k].str, pop: 1 } }
const beacon = (q, k, p) => { const { a, w } = q.hs[k], b = waBowl(k), sq = a < 0 ? .03 * ss(-.95, -.4, a) + .12 * w : 0; return { pose: posed([p[0], p[1] - 4, p[2]], 0, { s: [1 + sq * .7 + .07 * kick(a, 6, 17), 1 - sq + .15 * kick(a, 5.4, 17), 1 + sq * .7], d: [.1 * shiver(a, w) * (a < 0), 0, 0] }), core: [b[0], b[1] - 3, b[2], a < 0 ? 6.5 * w : 7 + 60 * (1 - exp(-a * 5))], heat: a < 0 ? .8 * w : .45 * exp(-a * 4), hot: [b[0], b[1] + .4, b[2] + .6, 5], str: a < 0 ? 1 : undefined, pop: .35 } }
const waHeart = (q, k) => { const { a, w } = q.hs[k], b = waBowl(k); return [b[0], b[1] + 1.1 - 1.8 * w * (a < 0), b[2] + .4] }
const waSink = q => ss(4.66, 5.58, q.t), waDown = q => posed([0, 0, 0], 0, { d: [0, -152 * waSink(q), 0] })
const waFarTop = p => [p[0], p[1] + 10.4 * waK(p[2]), p[2]], WA_CREST = [waBowl(1), placed([5.2, 8, -6], waFort(1)), ...[-95, -108, -128, -151, -168].map(z => waOff(waS(z), 0, 2.6)), ...FAR_FORTS.flatMap((p, i) => i < FAR_FORTS.length - 1 ? [waFarTop(p), waOff(waS((p[2] + FAR_FORTS[i + 1][2]) / 2), 0, 2.6)] : [waFarTop(p)])], WA_SUN = [20, 322, -562], WA_L0 = waS(-93), waNear = (r, p) => { let b = 0, m = 1e9; for (let i = 0; i <= 200; i++) { const d = hypot(...V.sub(r.at(i / 200), p)); if (d < m) { m = d; b = i / 200 } } return b }

const MACHUPICCHU = {
  step: 256, lift: t => .13 * ss(3.3, 3.9, t) * (1 - ss(4.5, 4.95, t)),
  sky: ['#fff8cc', '#ffd84a', '#ffaa48', '#f26a7a', '#7c62d8', '#2a56c4'].map(rgb), spread: 1.3, sunDir: V.norm([-.45, .6, .55]), key: [1.15, 1.02, .84], shade: [.74, .8, .96], glow: rgb('#ffd88a'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [80, 340], haze: [...rgb('#ffd4b0'), .0012], shadow: { c: [0, 14, -56], r: 78, h: 72, d: 200 },
  disc: (t, q) => { const a = q.hs[2].a; return a < 0 ? [.03, .1, .08] : [.03, mix(.1, .62, outBack(clamp(a / .5), 1.4)), .085 * (1 + .45 * spring(a, 6, 16))] },
  cam: glide([...thruRows(WA_IN, 8, 0, -1, .75), [1.42, .2, 19.9, -9.4, -1, -4.6, 86], [1.63, .5, 19.3, -13.6, -2, -3.4, 86], [1.95, .9, 20, -21.2, -1.2, -1, 86], [2.28, .8, 21, -30, .8, 1.2, 86], [2.61, .4, 22.6, -39, 2, 2.4, 86],
    [3.1, .1, 25.8, -50.4, .8, 4.6, 86], [3.55, 0, 28.6, -61, 0, 6.2, 86], [3.9, 0, 29.6, -69.2, 0, 6.6, 86], [4.24, 0, 28.8, -77.2, 0, 6.4, 86], [4.55, 0, 25.4, -85.2, 0, 4.8, 86], ...overRows(WA_OUT, 5.217, -.4, 1.2)], -99, .07),
  acts: {
    fort1: q => beacon(q, 0, FORTS[0]), fort2: q => beacon(q, 1, FORTS[1]), fire1: q => torch(q, 0, waBowl(0), 1), fire2: q => torch(q, 1, waBowl(1), 1.12),
    out: ridgeOut(3), far: q => waSink(q) > 0 ? { pose: waDown(q) } : null,
    tooth: (q, m) => { const a = passed(q, m.k, m.at); if (a < 0) return null; const k = kick(a, 6.5, 17); return { pose: posed(m.c, 0, { s: [1 + .1 * k, 1 + .55 * k, 1 + .1 * k] }), core: [...m.c, 3.4], str: 1, pop: .45, heat: exp(-a * 4), hot: [...m.c, 2.2] } },
    line: q => { const S = spot(hitOf(q, 2), q); return S.u <= 0 ? { gone: 1 } : { pose: waDown(q), burn: S.u >= 1 ? 1e4 : max(0, waS(S.p[2]) - WA_L0) } },
  },
  build (up) {
    ridge(up, 'wall', WA_OUT, { name: 'out' })
    const Z1 = waS(-60), Z2 = waS(-101); for (const [g, a, b, near] of [[0, 0, Z1, true], [1, Z1, Z2, true], [1, Z2, WAY_ALL - .5, false]]) { const M = new Mesh(); incaTrail(M, a, b, near, g); up(M.pack(), near ? null : 'far') }
    const run = WA_RUN.map((r, k) => route([...r, waBowl(k)])); waPops.forEach(({ s, k }) => { const M = new Mesh(), c = waOff(s + WA_L / 2, 2.85, .93); waTooth(M, s, 1, WA_L, { group: k }); up(M.pack(), 'tooth', { k, c, at: waNear(run[k], waOff(s + WA_L / 2, 2.85, 2.25)) }) })
    FORTS.forEach((p, k) => { const o = { group: k }, F = new Mesh(), H = new Mesh(), c = waBowl(k); incaTemple(F, o); up(F.pack([waFort(k)]), 'fort' + (k + 1)); flame(H, c[0], c[1] - .2, c[2], 2.2, 8.6, o); up(H.pack(), 'fire' + (k + 1), null, true) })
    { const M = new Mesh(); incaTemple(M, { group: 3 }, false); up(M.pack(FAR_FORTS.map(([x, y, z]) => ({ x, y, z, ry: wayAt(waS(z)).ry + .3, s: 1.05 * waK(z) }))), 'far'); const L = new Mesh(), n = 190; L.tube(Array.from({ length: n + 1 }, (_, i) => waOff(mix(WA_L0, WAY_ALL - 3, i / n), 0, 1.95)), .24, 5, { group: 3, ...pal('#ffe27a', '#ff9a2a'), edge: .2, type: K.glow }, 2.6); up(L.pack(), 'line', null, true) }
    { // 翠绿安第斯群峰、标志性瓦伊纳比丘尖峰与印加农耕石梯田
      const M = new Mesh(), Y = new Mesh(), id = newId(), zs = [[26, -60, 1, 24], [-60, -128, 1, 44], [-128, -640, 1, 40]]; zs.forEach(([z0, z1, g, m], i) => land(i < 2 ? M : Y, 52, m, (u, v) => { const z = i === 2 ? mix(z0, z1, pow(v, 1.3)) : mix(z0, z1, v), w = 60 + max(0, -z) * .62, k = u * 2 - 1, x = wayZ(z)[0] * (1 - abs(k)) + sign(k) * pow(abs(k), 1.6) * w; return [x, slope(x, z), z] }, { group: g, ...(i < 2 ? pal('#78dc6a', '#247e54') : pal('#5ec27c', '#2a6a6e')), id })); up(M.pack()); up(Y.pack(), 'far')
      // 瓦伊纳比丘 (Huayna Picchu) 标志性陡峭绿锥峰 + 左右安第斯山脊梯田
      const S = new Mesh(), spur = (pts, w, o, seed) => { const f = bezier(pts), R = seed; S.grid(30, 10, (u, v) => { const p = f(u), a = (v * 2 - 1), q = f(min(1, u + .02)), r = f(max(0, u - .02)), d = V.norm([q[0] - r[0], 0, q[2] - r[2]]); return [p[0] - d[2] * a * w, p[1] - abs(a) * w * .7 + 5 * sin(u * 19 + a * 5 + R) * abs(a), p[2] + d[0] * a * w] }, { type: K.grass, edge: .7, ...o }) }, terrace = (pts, o) => { const f = bezier(pts), n = 40; S.grid(n, 1, (u, v) => V.add(f(u), [0, v * 6.5 - 2, 0]), { ...o, ...INCA_ST, type: K.ashlar, cell: [60, 5] }, true, () => [0, 0, 1]) }
      const L1 = [[-300, -95, -270], [-240, 26, -335], [-190, 84, -400], [-150, 78, -470], [-120, 124, -560]], L2 = [[310, -95, -270], [245, 36, -345], [190, 98, -420], [150, 88, -500], [120, 130, -600]]; spur(L1, 90, { group: 3, ...pal('#68ca72', '#266c5c') }, 2); spur(L2, 100, { group: 3, ...pal('#5cc07a', '#246068') }, 5); terrace(L1, { group: 3 }); terrace(L2, { group: 3 })
      // 瓦伊纳比丘主峰（峭壁 + 翡翠绒绿山顶）
      S.grid(32, 12, (u, v) => { const t = u * TAU, r = 92 * pow(1 - v, .82) * (1 + .16 * sin(t * 5 + 1.2) * (1 - v * .3)); return [-18 + cos(t) * r, -10 + 258 * pow(v, .92), -465 + sin(t) * r * .76] }, { group: 3, ...pal('#54bc74', '#226468'), type: K.cliff, edge: .85 })
      up(S.pack(), 'far', null, true)
      const T = new Mesh(); incaTemple(T, { group: 3 }, false); up(T.pack([[L1, .3], [L1, .52], [L1, .75], [L2, .3], [L2, .52], [L2, .75]].map(([l, u], i) => { const p = bezier(l)(u); return { x: p[0], y: p[1] + 1, z: p[2], s: 1.3, ry: i * .7 } })), 'far', null, true)
      const B = new Mesh(); [[-760, 160, 70, 3, '#7aa0e8', '#3c52a8'], [-930, 220, 90, 8, '#96a8ee', '#5862be'], [-1120, 260, 110, 13, '#c4b8f4', '#8684d8']].forEach(([z, h, a, k, c, d]) => B.grid(70, 3, (u, v) => { const x = (u * 2 - 1) * (-z * .95), y = h * (.42 + .3 * abs(sin(u * 9 + k)) + .18 * abs(sin(u * 23 + k * 2)) + .1 * sin(u * 57 + k)); return [x, mix(-90, y, v), z + (1 - v) * a] }, { group: 3, ...pal(c, d), type: K.grass, edge: .85 })); up(B.pack(), 'far', null, true)
    }
    { // 安第斯云雾森林乔木、热带红金凤梨灌木与山谷云海
      const R = rng(9), kinds = [[pal('#48c868', '#146e52'), 0], [pal('#6cd86a', '#1e8452'), 0], [pal('#ff8c3a', '#d03a40'), 1], [pal('#ffd84a', '#e08624'), 1], [pal('#38b878', '#146a5a'), 1]], put = kinds.map(() => []); for (let i = 0; i < 660; i++) { const near = i >= 600, z = near ? WA_OUT[2] + 11 + 22 * R() : -14 - 380 * pow(R(), 1.35), [wx] = wayZ(z), s = R() < .5 ? 1 : -1, d = 5.4 + (9 + abs(z) * .2) * pow(R(), 1.5) * 2.6, x = near ? s * (5 + 26 * R()) : wx + s * d, rz = z - WA_OUT[2], y = slope(x, z), k = R() < .55 ? R() * 2 | 0 : 2 + (R() * 3 | 0); if (FORTS.some(f => hypot(x - f[0], z - f[2]) < 8.4)) continue; if (z > -17 || (rz > -14 && rz < 11 && abs(x) < 48) || (rz >= 11 && rz < 36 && abs(x) < 4.6) || abs(x - wx) < 5) continue; put[k].push({ x, y: y - .25, z, s: (kinds[k][1] ? .75 + .9 * R() : .85 + .95 * R()) * (1 + max(0, -z - 130) * .0035), ry: R() * 6, group: 1 }) }
      { const Q = rng(23); for (let i = 0; i < 46; i++) { const z = 12 - 28 * Q(), s = i % 2 ? 1 : -1, x = wayZ(z)[0] + s * (6 + 30 * pow(Q(), 1.3)), k = Q() < .6 ? Q() * 2 | 0 : 2 + (Q() * 3 | 0); put[k].push({ x, y: slope(x, z) - .25, z, s: kinds[k][1] ? .75 + .9 * Q() : .85 + .8 * Q(), ry: Q() * 6, group: 1 }) } }
      kinds.forEach(([c, bush], i) => { for (const [far, name] of [[false, null], [true, 'far']]) { const M = new Mesh(); if (bush) { lump(M, 0, .7, 0, 1.25, 1.05, 1.2, i + 3, { ...c, type: K.leafy }, .16, 11); lump(M, .8, .45, .4, .75, .65, .7, i + 9, { ...c, type: K.leafy }, .16, 9) } else andeanTree(M, i + 2, c); up(M.pack(put[i].filter(t => (t.z < -127) === far)), name) } })
      const C = new Mesh(); clouds(C, [[-.26, .52, .12, 6], [.24, .6, .14, 11], [.02, .82, .15, 35], [.5, .42, .1, 17]], { group: 3, ...pal('#fff4dc', '#ffb8b0') }); up(C.pack(), null, null, true); const F = new Mesh(); [[-74, 14, -236, 26, 7], [70, 14, -214, 24, 6], [104, 30, -330, 36, 9], [-122, 38, -372, 40, 10], [70, 54, -452, 44, 10]].forEach(([x, y, z, r, h], i) => { const id = newId(); for (let j = 0; j < 4; j++) lump(F, x + (j - 1.5) * r * .62, y + (j % 2) * h * .4, z + (j % 3) * 4, r * .55, h * (.8 + .25 * (j % 2)), r * .3, i * 4 + j, { group: 3, ...pal('#ffffff', '#d8ecee'), type: K.cloud, id, edge: .7 }, .1, 14) }); up(F.pack(), 'far', null, true)
    }
  },
  hits: [
    { step: 266, g: 0, dive: 2, leave: 8.6, from: WA_RUN[0][0], way: WA_RUN[0].slice(1), core: q => waHeart(q, 0), mid: [-5, 8, -42], r0: 8, grow: 78, rate: 2, knock: 1.7, quake: 1.3, r: 11, n: 460, petals: 60, blow: [0, .5, 0], floor: 9.6, pud: 1, cols: ['#ff9d1f', '#ffd84a', '#58dc6a', '#ff5a3a', '#fff4c8'], pour: [waUp(-5.6, 11.4, -40, .55), waTo(-18, -45, .5), waTo(5, -47, .6), waUp(-8.2, 16, -49.6, .1), waTo(-21, -62, .8), waUp(-2, 15.4, -70, .9)] },
    { step: 272, g: 1, dive: 2, leave: 4.6, from: WA_RUN[1][0], way: WA_RUN[1].slice(1), core: q => waHeart(q, 1), mid: [6, 15, -76], r0: 8, grow: 104, rate: 2, knock: 1.9, quake: 1.3, r: 12, n: 500, petals: 70, blow: [0, .5, 0], floor: 17.6, pud: 1, tail: .3, cols: ['#ffd23f', '#ff7a28', '#50dc78', '#ff3a6a', '#fff0b8'], pour: [waUp(1.6, 16.8, -72, .55), waTo(-5, -80, .6), waTo(21, -78, .5), waUp(8, 23, -79.6, .1), waTo(24, -94, .8), waUp(14, 23, -94, .95)] },
    { step: 282, g: 3, dive: 2, leave: 8.6, from: WA_CREST[0], way: WA_CREST.slice(1), tail: .1, core: () => WA_SUN, glint: [1.7, .8], ring: 44, mid: [0, 10, -130], grow: 2900, rate: 2.1, knock: 1.8, r: 34, n: 760, petals: 90, far: 74, cols: ['#ffd23f', '#ff8a34', '#58dc78', '#fff3a8', '#ff5a8a'] },
    ridgeHit(WA_OUT, 288, ['#ffd23f', '#ff8a3c', '#ffffff', '#68dc78', '#ffe9a8'], { from: [6, 180, -288], way: [[4, 110, -206], [1.5, 50, -136]], tail: .3 })]
}

/* ==================== 八、法国·巴黎：左岸花园、贝雷帽白猫、埃菲尔铁塔与凯旋门 ==================== */
const CD_IN = [0, 11.5, 9.7], CD_OUT = [-3, 13, -78], CDWIN = 1.9
const CDPANDA = { x: -3.8, y: 0, z: -22, ry: .34, s: 1.46 }, CDACTOR = { x: 12, y: 1.7, z: -51, ry: -.38, s: 1.3 }
const CDC = { fur: pal('#fffaf5', '#f4e6e4'), dark: pal('#3b395c', '#262442'), pink: pal('#ffa8c2', '#f0789e'), slate: pal('#62749c', '#3c486c'), ridge: pal('#485678', '#2c3450'), wall: pal('#fff6e4', '#e8d4bc'), iron: pal('#a87250', '#663f34'), red: pal('#e8364a', '#a81c36'), gold: pal('#ffd652', '#d89226'), blue: pal('#3694d8', '#1e58a4'), leaf: pal('#7ad862', '#3aa454') }
const cdLane = z => 2.6 * ss(-4, -17, z) - 1 * ss(-28, -40, z)
const cdJust = a => a >= 0 && a < .013
const cdTo = (x, y, z, k) => Object.assign([x, y, z], { k })

/* ---------- 巴黎贴画（第 4、5 行，与其余各行零重叠） ---------- */
const paBanner = (text, bg, ink, rim) => (g, w, h) => { g.fillStyle = rim; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(h * .09, h * .09, w - h * .18, h - h * .18); g.strokeStyle = rim; g.lineWidth = h * .035; g.strokeRect(h * .16, h * .16, w - h * .32, h - h * .32); g.font = `900 ${h * .30}px "Trebuchet MS",Georgia,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(text, w / 2, h * .53) }
decal('paCafe', 0, 4, 2, .65, paBanner('CAFÉ DE PARIS', '#1b2b52', '#ffe07a', '#e8a832'))
decal('paArc', 0, 4.65, 2, .55, paBanner('PARIS · 2027', '#f5e8cc', '#5a4438', '#c8a678'))
decal('paAwning', 2, 4, 2, .6, (g, w, h) => { const n = 10; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff6e4' : '#dc3242'; g.fillRect(i * w / n, 0, w / n + 1, h) } g.fillStyle = '#ffd24a'; g.fillRect(0, h * .86, w, h * .14) })
decal('paRose', 2, 4.6, 1.2, 1.2, (g, w) => { const m = w / 2; g.fillStyle = '#1b2b52'; g.beginPath(); g.arc(m, m, w * .46, 0, TAU); g.fill(); g.strokeStyle = '#ffd652'; g.lineWidth = w * .04; g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.save(); g.translate(m + cos(a) * w * .2, m + sin(a) * w * .2); g.rotate(a); g.fillStyle = i % 2 ? '#ff587a' : '#ff98b0'; g.beginPath(); g.ellipse(0, 0, w * .13, w * .08, 0, 0, TAU); g.fill(); g.restore() } g.fillStyle = '#ffd652'; g.beginPath(); g.arc(m, m, w * .1, 0, TAU); g.fill() })
decal('paWin', 4.5, 4, .75, 1, (g, w, h) => { g.fillStyle = '#388ad0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff1be'; g.fillRect(w * .14, h * .08, w * .72, h * .84); g.strokeStyle = '#ffffff'; g.lineWidth = w * .06; g.strokeRect(w * .14, h * .08, w * .72, h * .84); g.lineWidth = w * .035; g.beginPath(); g.moveTo(w / 2, h * .08); g.lineTo(w / 2, h * .92); for (let i = 1; i < 4; i++) { g.moveTo(w * .14, h * (.08 + i * .21)); g.lineTo(w * .86, h * (.08 + i * .21)) } g.stroke(); g.strokeStyle = '#262b42'; g.lineWidth = w * .032; g.strokeRect(w * .08, h * .66, w * .84, h * .28); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(w * (.08 + i * .168), h * .66); g.lineTo(w * (.08 + i * .168), h * .94); g.stroke() } })
decal('paDoor', 5.25, 4, .75, 1, (g, w, h) => { g.fillStyle = '#f5e8d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2458a8'; g.beginPath(); g.moveTo(w * .1, h); g.lineTo(w * .1, h * .34); g.arc(w / 2, h * .34, w * .4, PI, 0); g.lineTo(w * .9, h); g.closePath(); g.fill(); g.fillStyle = '#ffe9a4'; g.beginPath(); g.arc(w / 2, h * .34, w * .31, PI, 0); g.closePath(); g.fill(); g.strokeStyle = '#ffd24a'; g.lineWidth = w * .03; g.strokeRect(w * .18, h * .44, w * .26, h * .46); g.strokeRect(w * .56, h * .44, w * .26, h * .46); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(w * .45, h * .68, w * .035, 0, TAU); g.arc(w * .55, h * .68, w * .035, 0, TAU); g.fill() })
decal('paFan', 6, 4, 2, 1, (g, w, h) => { g.fillStyle = '#fff5e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8364a'; g.lineWidth = h * .07; g.strokeRect(h * .04, h * .04, w - h * .08, h - h * .08); g.fillStyle = '#e8364a'; g.font = `900 ${h * .36}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BONJOUR PARIS', w / 2, h * .52); for (let i = 0; i < 6; i++) { const x = mix(w * .1, w * .9, i / 5); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, h * .2, h * .055, 0, TAU); g.arc(x, h * .82, h * .055, 0, TAU); g.fill() } })

const cdFur = (M, x, y, z, rx, ry, rz, o, seg = 18, tilt = 0) => M.grid(seg, seg >> 1, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, X = cos(t) * cos(b) * rx, Y = sin(b) * ry; return [x + X * cos(tilt) - Y * sin(tilt), y + X * sin(tilt) + Y * cos(tilt), z + sin(t) * cos(b) * rz] }, { type: K.fur, ...o }, true, null, (u, v) => [u * TAU * rx * .8, v * PI * ry * .8])
function cdTuft (M, x, y, z, rx, ry, rz, n, o, len = .26, w = .09) { for (let i = 0; i < n; i++) { const Y = 1 - 2 * (i + .5) / n, q = sqrt(1 - Y * Y), a = i * 2.39996, d = [cos(a) * q, Y, sin(a) * q], p = [x + d[0] * rx * .985, y + d[1] * ry * .985, z + d[2] * rz * .985], N = V.norm([d[0] / rx, d[1] / ry, d[2] / rz]), dn = V.norm([N[0] * N[1], N[1] * N[1] - 1, N[2] * N[1]]), sd = V.norm(V.cross(N, dn)), l = len * (.7 + .6 * ((i * 37 % 11) / 11)); M.poly([V.add(p, V.mul(sd, w)), V.sub(p, V.mul(sd, w)), V.add(p, V.add(V.mul(N, l * .62), V.mul(dn, l * .8)))], { type: K.fur, ...o }, [[0, 0], [.2, 0], [.1, .4]], N) } }
const cdOval = (M, c, rx, ry, n, o, turn = 0, seg = 18) => { const a = V.norm(V.cross([0, 1, 0], n)), b = V.cross(n, a), ps = []; for (let i = 0; i < seg; i++) { const t = i / seg * TAU, X = cos(t) * rx, Y = sin(t) * ry, x = X * cos(turn) - Y * sin(turn), y = X * sin(turn) + Y * cos(turn); ps.push(V.add(c, V.add(V.mul(a, x), V.mul(b, y)))) } return M.poly(ps, o, null, n) }

/* ---------- 戴红贝雷帽的软萌巴黎白猫（睡着 → 喷嚏惊醒举起红玫瑰！） ---------- */
function parisBeret (M, cx, cy, cz, s, o) { // 歪戴在猫头上的巴黎大红法式贝雷帽
  const red = { ...o, ...CDC.red, type: K.fur }
  M.push(cx, cy, cz, .12, s, -.16, -.26)
  M.lathe([[1.42, -.1], [1.95, .28], [1.85, .86], [1.22, 1.15], [.18, 1.24]], 24, red)
  M.tube([[0, 1.2, 0], [.12, 1.54, -.06]], .085, 6, { ...o, ...pal('#b81c2e', '#7a1026') }, .05)
  M.pop()
}
function parisCatRoll (M, o) { // 团成雪白毛球打盹的巴黎猫
  const W = { ...o, ...CDC.fur, id: newId(), tone: .36 }, H = { ...W, id: newId() }, P = { ...o, ...CDC.pink, tone: .2 }, D = { ...o, ...CDC.dark, tone: .8 }
  cdFur(M, 0, 2.2, -.3, 2.7, 2.25, 2.4, W, 28); cdTuft(M, 0, 2.2, -.3, 2.7, 2.25, 2.4, 120, W, .24)
  cdFur(M, 0, 3.0, .86, 1.98, 1.6, 1.56, H, 26); cdTuft(M, 0, 3.0, .86, 1.98, 1.6, 1.56, 95, H, .22)
  // 尖尖的粉白三角猫耳 + 歪戴大红法式贝雷帽
  for (const s of [1, -1]) {
    M.poly([[s * .78, 4.18, .92], [s * 1.72, 4.02, .72], [s * 1.38, 5.25, .82]], H, null, [0, .2, 1])
    M.poly([[s * .95, 4.22, 1.02], [s * 1.54, 4.12, .9], [s * 1.34, 4.98, .94]], P, null, [0, .2, 1])
    M.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * PI; return [s * .74 - cos(t) * .28, 3.24 - sin(t) * .15, 2.48] }), .055, 5, D)
    cdOval(M, [s * 1.36, 2.66, 2.18], .34, .22, V.norm([s * .5, 0, .86]), { ...P, edge: .25 })
    for (const k of [-.14, .06, .26]) M.tube([[s * .95, 2.86 + k, 2.4], [s * 2.05, 2.82 + k * 1.6, 2.1]], .032, 4, D, .016)
    M.tube([[s * 2.2, 2.8, .1], [s * 2.25, 1.9, 1.2], [s * 1.5, 1.2, 2.1], [s * .7, 1.2, 2.5]], .56, 12, W, .48)
    cdFur(M, s * .65, 1.25, 2.62, .58, .48, .46, W, 14)
  }
  parisBeret(M, .32, 4.28, .82, .96, o)
  M.tube([[0, 1.5, -2.5], [1.9, 1.4, -2.1], [2.75, 1.6, -.6], [2.5, 2.15, .95]], .42, 10, W, .34) // 卷在身边的蓬松长尾
  cdFur(M, 0, 2.75, 2.25, .66, .45, .4, { ...W, id: newId() }, 16); cdFur(M, 0, 3.04, 2.64, .24, .17, .14, P, 12)
  for (const s of [1, -1]) M.tube([[0, 2.86, 2.68], [s * .14, 2.68, 2.66], [s * .32, 2.72, 2.58]], .035, 5, D)
}
function parisCatSit (M, o) { // 惊喜坐起的巴黎贝雷帽白猫（系蓝红法式丝巾）
  const W = { ...o, ...CDC.fur, tone: .36, id: newId() }, H = { ...W, id: newId() }, P = { ...o, ...CDC.pink, tone: .2 }, D = { ...o, ...CDC.dark, tone: .8 }, red = { ...o, ...CDC.red }
  cdFur(M, 0, 1.98, -.12, 2.15, 2.08, 1.82, W, 28); cdTuft(M, 0, 1.98, -.12, 2.15, 2.08, 1.82, 95, W, .24)
  // 颈间红色法式小丝巾与飘带
  M.ring([0, 3.65, .15], 1.42, .26, red, [1, 0, 0], [0, 0, 1], 22, 7)
  M.tube([[.45, 3.55, 1.55], [.95, 2.75, 1.85], [1.15, 2.2, 1.75]], .22, 7, red, .1)
  for (const s of [1, -1]) {
    cdFur(M, s * 1.38, .98, .92, .95, .92, 1.35, W, 18); cdFur(M, s * 1.88, 1.08, 2.5, .86, .96, .58, W, 18)
    cdOval(M, [s * 1.88, 1.02, 3.1], .44, .36, [0, 0, 1], P)
    M.poly([[s * .82, 6.08, .48], [s * 1.92, 5.82, .22], [s * 1.55, 7.35, .36]], H, null, [0, .2, 1])
    M.poly([[s * 1.02, 6.1, .6], [s * 1.72, 5.95, .42], [s * 1.5, 7.04, .52]], P, null, [0, .2, 1])
    cdOval(M, [s * 1.46, 4.4, 1.66], .36, .24, V.norm([s * .66, -.08, .74]), { ...P, edge: .25 })
    peep(M, null, [s * .84, 5.14, 1.98], .36, o, V.norm([s * .18, .02, 1]), [0, .04])
    for (const k of [-.14, .06, .26]) M.tube([[s * 1.05, 4.58 + k, 1.92], [s * 2.3, 4.54 + k * 1.7, 1.68]], .036, 4, D, .018)
  }
  cdFur(M, 0, 5.0, .28, 2.22, 1.8, 1.7, H, 30); cdTuft(M, 0, 5.0, .28, 2.22, 1.8, 1.7, 130, H, .24)
  parisBeret(M, .35, 6.38, .35, 1.08, o)
  M.tube([[0, 1.4, -1.9], [1.9, 1.8, -1.8], [2.75, 3.1, -1.0], [2.35, 4.2, -.2]], .38, 10, W, .3)
  cdFur(M, 0, 4.46, 1.86, .74, .5, .42, { ...H, id: newId() }, 18); cdFur(M, 0, 4.78, 2.24, .26, .18, .14, P, 14)
  M.poly([[-.42, 4.38, 2.26], [-.28, 4.06, 2.22], [0, 3.92, 2.18], [.28, 4.06, 2.22], [.42, 4.38, 2.26]], { ...o, ...pal('#ff587a', '#d82850'), tone: .6 }, null, [0, 0, 1])
  for (const s of [1, -1]) M.tube([[0, 4.62, 2.32], [s * .16, 4.44, 2.32], [s * .44, 4.44, 2.24], [s * .56, 4.54, 2.14]], .04, 5, D)
}
function parisCatPaw (M, s, o) { // 欢呼举起的小猫爪；右手高举一朵盛开的巴黎红玫瑰！
  const W = { ...o, ...CDC.fur, tone: .36, id: newId() }, P = { ...o, ...CDC.pink, tone: .2 }
  M.tube([[s * 1.32, 3.1, .05], [s * 2.02, 3.95, .3], [s * 2.38, 5.1, .5], [s * 2.48, 5.9, .6]], .72, 14, W, .62)
  cdFur(M, s * 2.52, 6.12, .62, .74, .72, .62, W, 16); cdOval(M, [s * 2.52, 6.22, 1.24], .38, .34, [0, 0, 1], P)
  if (s > 0) { // 内侧高举的猫爪（稳居画面中轴！）攥着一枝盛开的巴黎红玫瑰
    const grn = { ...o, ...CDC.leaf }, rose = { ...o, ...pal('#ff2e4c', '#b40e2e') }, r2 = { ...o, ...pal('#ff6884', '#d82246') }
    M.tube([[1.8, 5.3, 1.35], [2.55, 6.3, 1.44], [3.15, 7.6, 1.36]], .1, 6, grn, .06)
    for (const [lx, ly, la] of [[2.4, 6.1, .75], [2.75, 6.65, 2.35]]) M.poly([[lx, ly, 1.4], [lx + cos(la) * .55, ly + sin(la) * .55 + .22, 1.44], [lx + cos(la) * 1.05, ly + sin(la) * 1.05, 1.4], [lx + cos(la) * .55, ly + sin(la) * .55 - .22, 1.38]], grn)
    M.ball(3.2, 7.85, 1.38, .58, 14, rose)
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.ball(3.2 + cos(a) * .48, 7.9 + sin(a) * .46, 1.44 + .1 * (i % 2), .44, 10, i % 2 ? rose : r2) }
    M.ball(3.2, 7.92, 1.74, .28, 10, { ...o, ...pal('#ff8ca4', '#e02848') })
  }
}

/* ---------- 巴黎地标：埃菲尔铁塔（含整点香槟金闪烁灯光）、凯旋门、奥斯曼建筑与左岸咖啡桌 ---------- */
function eiffelTower (B, C, S, o) { // B: 塔座+弧形铁拱+一二层平台(actor)；C: 尖塔与金顶灯塔(crest)；S: 整点闪耀香槟金星光(after)
  const iron = { ...o, ...CDC.iron, type: K.lattice, cell: [1.4, 1.4] }, bar = { ...o, ...pal('#945f42', '#52302a') }, deck = { ...o, ...pal('#c68c60', '#7c4c3a') }, gold = { ...o, ...CDC.gold, type: K.gilt }, glow = { ...o, ...pal('#fff8c4', '#ffd042'), type: K.glow }, st = { ...o, ...pal('#efe0c8', '#b89e8c'), type: K.ashlar, cell: [1.6, .8] }
  // 战神广场花岗岩塔基四脚墩
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.slab(sx * 4.4 - 1.25, -1.6, sz * 4.4 - 1.25, sx * 4.4 + 1.25, .6, sz * 4.4 + 1.25, st)
  // 标志性四条内收弧形钢铁塔腿 (y = 0..10.4)
  const legAt = (sx, sz, v) => { const r = mix(4.65, 1.65, pow(v, .78)); return [sx * r, v * 10.4, sz * r] }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.tube(Array.from({ length: 13 }, (_, i) => legAt(sx, sz, i / 12)), .66, 8, bar, .32)
    // 塔腿内斜撑桁架
    for (let i = 0; i < 6; i++) { const p0 = legAt(sx, sz, i / 7), p1 = legAt(sx, sz, (i + 1) / 7); B.tube([p0, [p1[0] * .76, p1[1], p1[2] * .76]], .16, 5, bar) }
  }
  // 四面标志性半圆钢铁大拱门 + 一层、二层镂空观景平台
  for (let k = 0; k < 4; k++) {
    B.push(0, 0, 0, k * PI / 2)
    B.tube(Array.from({ length: 15 }, (_, i) => { const t = mix(.08, .92, i / 14) * PI; return [cos(t) * 3.55, .4 + sin(t) * 3.55, 3.6 - sin(t) * .65] }), .28, 7, bar)
    B.grid(10, 2, (u, v) => { const t = mix(.08, .92, u) * PI, y0 = .4 + sin(t) * 3.55; return [cos(t) * mix(3.55, 3.15, v), mix(y0, 4.45, v), mix(3.55 - sin(t) * .65, 3.05, v)] }, iron)
    // 一层至二层镂空塔身斜墙
    B.grid(8, 4, (u, v) => { const r = mix(2.9, 1.78, v); return [mix(-r, r, u), mix(5.2, 9.8, v), r] }, iron)
    B.pop()
  }
  // 一层观景台 (y=4.4..5.3) 与二层观景台 (y=9.6..10.5)
  B.slab(-3.45, 4.4, -3.45, 3.45, 5.25, 3.45, deck).slab(-3.65, 5.25, -3.65, 3.65, 5.55, 3.65, gold)
  B.slab(-2.25, 9.6, -2.25, 2.25, 10.35, 2.25, deck).slab(-2.42, 10.35, -2.42, 2.42, 10.62, 2.42, gold)
  // 上半部修长尖塔、顶层观景灯笼与天线 (放进 C: crest)
  for (let k = 0; k < 4; k++) {
    C.push(0, 0, 0, k * PI / 2)
    C.grid(6, 7, (u, v) => { const r = mix(1.55, .44, pow(v, .82)); return [mix(-r, r, u), mix(10.6, 18.8, v), r] }, iron)
    C.pop()
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.tube(Array.from({ length: 10 }, (_, i) => { const v = i / 9, r = mix(1.62, .46, pow(v, .82)); return [sx * r, mix(10.6, 18.8, v), sz * r] }), .28, 6, bar, .1)
  C.slab(-.95, 18.6, -.95, .95, 19.35, .95, deck).slab(-1.1, 19.35, -1.1, 1.1, 19.62, 1.1, gold)
  C.lathe([[.68, 19.6], [.58, 20.6, glow], [.65, 20.8, gold], [.18, 21.5], [.05, 23.6]], 14, gold)
  // 巴黎铁塔整点闪耀的香槟金星灯群（放进 S: after，拍子一落满塔绽放！）
  const R = rng(31)
  for (let i = 0; i < 42; i++) {
    const v = .08 + .88 * (i / 41), y = v * 19.2, r = v < .52 ? mix(4.3, 1.75, v / .52) : mix(1.65, .52, (v - .52) / .48), a = i * 2.39996
    S.ball(cos(a) * r * 1.12, y, sin(a) * r * 1.12, .24 + .14 * R(), 8, glow)
  }
  S.ball(0, 20.2, 0, .95, 14, glow)
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; S.tube([[0, 20.2, 0], [cos(a) * 4.4, 20.2 + sin(a) * 3.8, .3]], .12, 5, glow, .02) }
}
const CDHINGE = [0, 4.1, 2.8]
function parisFan (M, o) { // 浪漫的巴黎红金丝绒揭幕扇（拍子前展开蓄力，落拍甩开点亮整座铁塔！）
  const a0 = .16, a1 = PI - .16, n = 16, at = (u, r, d = 0) => { const t = mix(a1, a0, u); return [CDHINGE[0] + cos(t) * r, CDHINGE[1] + sin(t) * r, CDHINGE[2] + (abs((u * n) % 1 - .5) - .25) * .3 * r / 4.6 + d] }
  M.grid(n * 2, 3, (u, v) => at(u, mix(1.55, 4.15, v)), { ...o, ...pal('#fff8ec', '#ffe8cc'), type: K.flute, cell: [n, 1] })
  M.grid(n * 2, 1, (u, v) => at(u, mix(4.15, 4.82, v)), { ...o, ...CDC.red, type: K.flute, cell: [n, 1] })
  M.grid(n * 2, 1, (u, v) => at(u, mix(4.02, 4.2, v), .05), { ...o, ...CDC.gold })
  patch(M, 'paFan', (u, v) => at(mix(.06, .94, u), mix(1.85, 3.95, v), .1), o, 24, 5)
  for (let i = 0; i <= n; i++) { const t = mix(a1, a0, i / n); M.tube([CDHINGE, V.add(CDHINGE, [cos(t) * 1.75, sin(t) * 1.75, 0])], .055, 4, { ...o, ...CDC.gold, type: K.gilt }) }
  M.ball(...V.add(CDHINGE, [0, 0, .14]), .18, 10, { ...o, ...CDC.gold, type: K.gilt })
}
function parisArch (M, o) { // 巴黎凯旋门 (Arc de Triomphe)：奶油石灰岩巨拱 + 经典雕刻飞檐 + PARIS 铭文
  const S = { ...o, ...pal('#f6ead2', '#c8b298'), type: K.ashlar, cell: [1.4, .7] }, T = { ...o, ...pal('#fff4df', '#d8c4a8') }, G = { ...o, ...CDC.gold, type: K.gilt }
  for (const s of [-1, 1]) {
    M.slab(s * 5.2 - 2.3, 0, -2.5, s * 5.2 + 2.3, 1.1, 2.5, T)
    M.slab(s * 5.2 - 2.05, 1.1, -2.2, s * 5.2 + 2.05, 10.6, 2.2, S)
    M.slab(s * 5.2 - 2.25, 6.2, -2.35, s * 5.2 + 2.25, 6.85, 2.35, T) // 拱脚线脚
    board(M, 'paRose', s * 5.2 - 1.1, 2.4, s * 5.2 + 1.1, 4.6, 2.26, o)
  }
  // 中央半圆大穹拱顶墙与拱圈
  M.grid(18, 2, (u, v) => { const t = mix(PI, 0, u), x = cos(t) * 3.15, y0 = 6.2 + sin(t) * 3.15; return [x, mix(y0, 10.6, v), 2.2] }, S, true, () => [0, 0, 1])
  M.grid(18, 2, (u, v) => { const t = mix(PI, 0, u); return [cos(t) * 3.15, 6.2 + sin(t) * 3.15, mix(2.2, -2.2, v)] }, T)
  M.slab(-7.65, 10.6, -2.5, 7.65, 11.4, 2.5, T).slab(-7.3, 11.4, -2.3, 7.3, 13.7, 2.3, S).slab(-7.75, 13.7, -2.6, 7.75, 14.4, 2.6, T)
  board(M, 'paArc', -5.4, 11.6, 5.4, 13.5, 2.36, o)
}
function parisHouse (M, w, d, h, o, lvl) { // 巴黎奥斯曼风格奶油石灰岩公寓 + 蓝灰法式孟莎斜屋顶 (Mansard)
  const W_ = { ...o, ...CDC.wall, type: lvl ? K.ashlar : 0, cell: [1.5, .75], edge: lvl ? .9 : .2 }, SL = { ...o, ...CDC.slate, type: lvl ? K.tile : 0 }, T = { ...o, ...pal('#fffaf0', '#dfd0c0') }
  const mh = d * .32
  M.slab(-w / 2, 0, -d / 2, w / 2, h, d / 2, W_)
  // 标志性深蓝灰色孟莎斜屋顶 + 白色老虎窗
  M.poly([[-w / 2 - .25, h, d / 2 + .25], [w / 2 + .25, h, d / 2 + .25], [w / 2 - .85, h + mh, d / 2 - .85], [-w / 2 + .85, h + mh, d / 2 - .85]], SL)
  M.poly([[w / 2 + .25, h, -d / 2 - .25], [-w / 2 - .25, h, -d / 2 - .25], [-w / 2 + .85, h + mh, -d / 2 + .85], [w / 2 - .85, h + mh, -d / 2 + .85]], SL)
  M.poly([[-w / 2 - .25, h, -d / 2 - .25], [-w / 2 - .25, h, d / 2 + .25], [-w / 2 + .85, h + mh, d / 2 - .85], [-w / 2 + .85, h + mh, -d / 2 + .85]], SL)
  M.poly([[w / 2 + .25, h, d / 2 + .25], [w / 2 + .25, h, -d / 2 - .25], [w / 2 - .85, h + mh, -d / 2 + .85], [w / 2 - .85, h + mh, d / 2 - .85]], SL)
  M.poly([[-w / 2 + .85, h + mh, d / 2 - .85], [w / 2 - .85, h + mh, d / 2 - .85], [w / 2 - .85, h + mh, -d / 2 + .85], [-w / 2 + .85, h + mh, -d / 2 + .85]], { ...o, ...CDC.ridge })
  if (!lvl) return M
  M.slab(-w / 2 - .22, h - .25, -d / 2 - .22, w / 2 + .22, h + .14, d / 2 + .22, T)
  const n = max(2, Math.round(w / 3.2)), z = d / 2 + .06
  if (lvl > 1) {
    for (let i = 0; i < n; i++) {
      const a = mix(-w / 2 + .35, w / 2 - .35, i / n) + .22, b = mix(-w / 2 + .35, w / 2 - .35, (i + 1) / n) - .22, dr = i === n >> 1
      board(M, dr ? 'paDoor' : 'paWin', a, dr ? .05 : h * .18, b, h * .76, z, o)
    }
    board(M, 'paAwning', -w / 2 + .4, h * .46, w / 2 - .4, h * .64, z + .24, o)
  }
  return M
}
function parisParkTree (M, h, seed, o) { // 巴黎香榭丽舍林荫板栗树与粉白花树
  const R = rng(seed), c = [pal('#72d65e', '#329648'), pal('#92e26a', '#48aa50'), pal('#ffb0ca', '#e46c98')][seed % 3], bark = { ...o, ...pal('#8e644c', '#583c36') }
  M.tube([[0, -.3, 0], [(R() - .5) * .6, h * .34, (R() - .5) * .4], [0, h * .56, 0]], .36, 7, bark, .22)
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + R(), r = 1.65 + .6 * R(); lump(M, cos(a) * 1.35, h * (.62 + .18 * (i % 3) / 2), sin(a) * 1.35, r, r * .92, r, seed * 7 + i, { ...o, ...c, type: K.leafy, edge: .7 }, .11, 10) }
}
function parisCafe (M, o) { // 巴黎左岸露天小圆咖啡桌（配两把藤椅与咖啡杯牛角包）
  const B = { ...o, ...pal('#f2d6a4', '#c89a64') }, I = { ...o, ...pal('#2d334c', '#181c30') }, W = { ...o, ...pal('#ffffff', '#e6ecfa') }
  M.lathe([[.36, 0], [.36, .08], [.08, .1], [.07, 1.02]], 10, I); M.disc([0, 1.04, 0], .68, 16, W, [1, 0, 0], [0, 0, 1]); M.ring([0, 1.04, 0], .68, .04, { ...o, ...CDC.gold }, [1, 0, 0], [0, 0, 1], 16, 5)
  M.lathe([[.1, 1.05], [.16, 1.2], [.18, 1.24]], 8, W, .18, .1); M.ball(-.2, 1.12, -.05, .14, 8, { ...o, ...pal('#f2b44c', '#c87c24') })
  for (const s of [1, -1]) { M.push(s * 1.32, 0, 0, s > 0 ? -PI / 2 : PI / 2); M.disc([0, .58, 0], .4, 12, B, [1, 0, 0], [0, 0, 1]); for (const x of [-.34, .34]) { M.tube([[x, 0, .32], [x, .58, .32]], .04, 5, I); M.tube([[x, 0, -.32], [x, .58, -.32], [x * .9, 1.38, -.46]], .045, 5, I) } M.tube([[-.32, 1.38, -.46], [0, 1.5, -.5], [.32, 1.38, -.46]], .045, 5, I); M.pop() }
}
/* ---------- 巴黎奥斯曼推窗立面（推开两扇青蓝法式百叶窗，直望瑞士雪山！） ---------- */
const FRBLUE = pal('#2b96c8', '#165a96'), FRGLASS = pal('#fff4c4', '#ffd478')
const cdLight = q => { const { a, w, str } = q.hs[3], [x, y, z] = CD_OUT; return { core: [x, y, z, a < 0 ? .75 * w : .75 + 50 * (1 - exp(-a * 4.6))], heat: a < 0 ? .7 * w : .5 * exp(-a * 3.8), hot: [x, y, z + .3, 3.4], str: a < 0 ? 1 : str, pop: .45 } }
const cdSwing = (c, a) => { const C = cos(a), S = sin(a); return new Float32Array([C, 0, -S, 0, 0, 1, 0, 0, S, 0, C, 0, c[0] - C * c[0] - S * c[2], 0, c[2] + S * c[0] - C * c[2], 1]) }
function frenchLeaf (M, s, o) { // 一扇法式青蓝描金落地花窗
  const B = { ...o, ...FRBLUE }, G = { ...o, ...CDC.gold, type: K.gilt }, W = { ...o, ...pal('#fffdf6', '#dce2ee') }, H = CDWIN, X = a => s * (H - a), bar = (a, y0, b, y1, d, q = B) => M.slab(min(X(a), X(b)), y0, -d, max(X(a), X(b)), y1, d, q), m = .95
  bar(.015, -H + .015, .2, H - .015, .075); bar(1.7, -H + .015, 1.888, H - .015, .075); for (const [a, b] of [[-H + .015, -1.7], [-.96, -.82], [1.7, H - .015]]) bar(.2, a, 1.7, b, .065)
  M.poly([[X(.2), -.82, 0], [X(1.7), -.82, 0], [X(1.7), 1.7, 0], [X(.2), 1.7, 0]], { ...o, ...FRGLASS, type: K.glow, edge: .3 }, [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 1])
  for (const y of [-.2, .45, 1.08]) bar(.2, y - .032, 1.7, y + .032, .048, W)
  bar(m - .032, -.82, m + .032, 1.7, .048, W)
  bar(.2, -1.7, 1.7, -.96, .04, { ...o, ...pal('#247eb0', '#124a80') })
  M.ring([X(m), -1.33, .045], .26, .03, G, [1.8, 0, 0], [0, .9, 0], 18, 5)
  for (const y of [-1.35, .42, 1.55]) bar(.015, y - .09, .2, y + .09, .083, G)
  M.disc([X(1.795), .04, .085], .085, 14, G); M.ring([X(1.795), -.08, .1], .11, .022, G, [1, 0, 0], [0, 1, 0], 16, 5)
}
function parisHall (M, o) { // 巴黎左岸奥斯曼奶油石立面（带 CAFÉ DE PARIS 招牌、红白条纹遮阳篷、雕花铁艺阳台与中央法式花窗）
  const c = CD_OUT[1], H = CDWIN, E = 12.5, y1 = c + 3.4, P = [-12.5, -9.2, -5.9, -2.6, 2.6, 5.9, 9.2, 12.5], W_ = { ...o, ...CDC.wall, type: K.ashlar, cell: [1.5, .75], id: newId() }, T = { ...o, ...pal('#fffaf0', '#d8c4ae') }, I = { ...o, ...pal('#282e46', '#161a2c') }, G = { ...o, ...CDC.gold, type: K.gilt }, SL = { ...o, ...CDC.slate, type: K.tile }
  for (const [x0, a, x1, b] of [[-E, 0, E, c - H], [-E, c + H, E, y1], [-E, c - H, -H, c + H], [H, c - H, E, c + H]]) M.poly([[x0, a, 0], [x1, a, 0], [x1, b, 0], [x0, b, 0]], W_, null, [0, 0, 1])
  for (const x of P) M.slab(x - .24, 0, 0, x + .24, y1, .22, T, 'b')
  for (const [y, h, z] of [[6.2, .45, .36], [9.6, .5, .44], [c + H, .4, .34], [y1 - .4, .45, .45]]) M.slab(-E - .35, y, 0, E + .35, y + h, z, T, 'b')
  for (let i = 0; i < 7; i++) {
    const a = P[i] + .3, b = P[i + 1] - .3, mid = i === 3
    board(M, mid || i % 2 ? 'paDoor' : 'paWin', a, mid || i % 2 ? .45 : 1.5, b, 5.85, .06, o)
    if (!mid) board(M, 'paWin', a, c - H + .04, b, c + H - .04, .06, o)
    // 黑色锻铁巴黎阳台栏杆
    M.slab(a - .1, 10.65, .46, b + .1, 10.8, .64, I); M.slab(a - .1, 9.65, .46, b + .1, 9.8, .64, I)
    const k = Math.round((b - a) / .44); for (let j = 1; j < k; j++) { const x = mix(a, b, j / k); M.slab(x - .03, 9.8, .51, x + .03, 10.65, .58, I, 'td') }
  }
  // 招牌与红白条纹巴黎咖啡馆斜遮阳篷
  board(M, 'paCafe', -5.4, 7.6, 5.4, 9.45, .48, o)
  const at = (x, v) => [x, 7.45 - 1.3 * v, .1 + 2.35 * v]; M.grid(16, 2, (u, v) => at(mix(-E - .6, E + .6, u), v), { ...o, ...CDC.red }, true)
  board(M, 'paAwning', -E - .5, 6.2, E + .5, 7.42, 1.35, o)
  // 顶部蓝灰孟莎斜坡屋顶
  M.poly([[-E - .6, y1, .4], [E + .6, y1, .4], [E - 1.4, y1 + 3.6, -2.8], [-E + 1.4, y1 + 3.6, -2.8]], SL)
  // 中央主花窗奶油石描金窗框
  for (const s of [1, -1]) { M.slab(min(s * H, s * (H + .36)), c - H - .1, -.13, max(s * H, s * (H + .36)), c + H + .1, .34, T); M.slab(min(s * (H + .05), s * (H + .11)), c - H - .08, .34, max(s * (H + .05), s * (H + .11)), c + H + .08, .38, G) }
  M.slab(-H - .72, c + H, -.13, H + .72, c + H + .46, .48, T); M.slab(-H - .62, c - H - .36, -.13, H + .62, c - H, .52, T); M.slab(-H - .12, c + H + .04, .48, H + .12, c + H + .1, .52, G)
}
function cdPeaks (M, o) { // 巴黎远方柔和低矮的法瑞丘陵与淡紫云雾天际线（不喧宾夺主抢巴黎铁塔风头）
  const P = [[-120, -1020, 185, 420, 1], [-420, -1060, 155, 360, 4], [280, -1040, 145, 340, 7], [560, -1080, 160, 380, 2], [-720, -1080, 140, 380, 9]], H = (x, z) => { let y = 0; for (const [a, b, h, w, s] of P) { const dx = x - a, dz = z - b, d = hypot(dx, dz) / w; if (d >= 1) continue; const g = atan2(dz, dx), r = .68 + .26 * abs(sin(g * 3 + s)); y = max(y, h * pow(1 - d, 1.2) * mix(1, r, ss(0, .3, d))) } return y - 6 }
  M.grid(90, 20, (u, v) => { const x = mix(-1150, 1150, u), z = mix(-740, -1130, v); return [x, H(x, z), z] }, { ...o, ...pal('#e6dff8', '#9aa8e0'), edge: .45, tone: .55 })
}
function paGrove () {
  const R = rng(17), L = [[], [], []]; for (let i = 0; i < 88; i++) {
    const z = -2 - 44 * R(), s = i % 2 ? 1 : -1, x = cdLane(z) + s * (5.2 + 19 * pow(R(), 1.2)); if (hypot(x - CDPANDA.x, z - CDPANDA.z) < 9.5) continue
    if (x > -13 && x < 4.8 && z > -15) continue; if (x < 0 && x > -14 && z < -23) continue; if (z > -28 && x > -2 && x < 18) continue; if (z < -17 && x > -2 && x < 14 + (-17 - z) * .5) continue
    L[i % 3].push({ x, y: 0, z, ry: R() * 6, s: min(.78 + .36 * R(), (8 + .262 * (19.4 - z)) / (14 + (i % 3) * 1.4)) })
  } return L
}

const PARIS = {
  step: 288,
  sky: ['#fffbd8', '#ffec98', '#ffd0c4', '#ff98be', '#9ad4ee', '#3886dc'].map(rgb), spread: 1.02, sunDir: V.norm([-.45, .6, .55]), key: [1.15, 1.01, .84], shade: [.77, .78, .96], glow: rgb('#ffe8b4'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [80, 420], haze: [...rgb('#ffdcd8'), .00034], shadow: { c: [2, 8, -48], r: 68, h: 66, d: 190 },
  disc: (t, q) => { const a = q.hs[2].a; return a < 0 ? [.13, .16, .08] : [.13, mix(.16, .52, outBack(clamp(a / .5), 1.5)), .08 * (1 + .45 * spring(a, 6, 16))] },
  cam: glide([...overRows(CD_IN, 0, 0, 1.2), [1.42, .2, 14.6, 8, -1.8, -8, 86], [1.63, .5, 12.8, 3.8, -3.6, -9.4, 86], [1.95, 1, 11.4, -2.2, -2.4, -8.4, 86], [2.28, 1.3, 10.6, -9, 3.2, -5.2, 86], [2.61, 1.2, 10.5, -16.6, 8.2, -1.6, 86],
    [2.95, .2, 12.5, -23.8, 8, .8, 86], [3.35, -2.5, 16.4, -33.8, 4, 3.6, 86], [3.7, -3.9, 19.2, -43.2, 1, 5.6, 86], [3.95, -3.9, 20.3, -50, .2, 6.4, 86], [4.24, -3.4, 19.9, -57.6, 0, 6.4, 86], ...thruRows(CD_OUT, CDWIN, 5.217, -.4, .75)], -99, .07),
  acts: {
    roll: q => { const { a, w } = q.hs[0]; if (a >= 0) return { gone: 1 }; const calm = ss(-.62, -.34, a), r = .06 * sin((a + 1.6) * 3.2) * (1 - calm), sq = .05 * calm + .17 * w; return { pose: posed([CDPANDA.x, 0, CDPANDA.z], CDPANDA.ry, { rz: -r + .03 * shiver(a, w), rx: -.1 * w, s: [1 - .05 * calm + sq * .5, 1 + .035 * sin(q.t * 5) * (1 - calm) - sq, 1 - .05 * calm + sq * .5], d: [.12 * shiver(a, w), 0, 0] }), core: [CDPANDA.x + .8, 3, CDPANDA.z + 2.4, 8 * w], heat: .3 * w, hot: [CDPANDA.x + 1.3, 4.4, CDPANDA.z + 4, 1.9], str: 1, pop: .5 } },
    sit: q => { const { a } = q.hs[0]; if (a < 0) return { gone: 1 }; const hop_ = 1.7 * max(0, sin(min(a * 6.6, PI))), land = a > .476 ? spring(a - .476, 8, 20) : 0, j = exp(-a * 4) * sin(a * 15); return { pose: posed([CDPANDA.x, 0, CDPANDA.z], CDPANDA.ry, { s: [1 + .3 * exp(-a * 20) - .08 * j + .09 * land, 1 - .48 * exp(-a * 20) + .16 * j - .12 * land, 1 + .3 * exp(-a * 20) - .08 * j + .09 * land], d: [0, hop_, 0], rz: .05 * sin(a * 8) * exp(-a * 2.4) }), core: [CDPANDA.x, 5 + hop_, CDPANDA.z, 9 + 30 * (1 - exp(-a * 8))], pop: .55 } },
    paw: (q, m) => { const b = PARIS.acts.sit(q), { a } = q.hs[0]; if (b.gone) return b; return { ...b, pose: times(b.pose, posed(placed([m.s * 1.35, 3.1, .05], CDPANDA), CDPANDA.ry, { rz: -m.s * (1.9 * exp(-a * 15) - .34 * kick(a - .05, 2.8, 13) * ss(.03, .1, a)) })) } },
    bf: q => cdFly(q), bfR: q => cdFly(q, 1), bfL: q => cdFly(q, -1),
    actor: q => { const { a, w } = q.hs[1], sq = a < 0 ? .03 * ss(-1, -.45, a) + .1 * w : 0; return { pose: posed([CDACTOR.x, CDACTOR.y, CDACTOR.z], CDACTOR.ry, { s: [1 + sq * .5 - .04 * kick(a, 5.5, 16), 1 - sq + .12 * kick(a, 5.5, 16), 1 + sq * .5], d: [.06 * shiver(a, w) * (a < 0), 0, 0], rz: a < 0 ? .045 * ss(-1, -.45, a) : -.04 * kick(a, 3.4, 10) }), core: [CDACTOR.x, CDACTOR.y + 8.4, CDACTOR.z + 1, a < 0 ? 5 * w : 9 + 55 * (1 - exp(-a * 7))], heat: a < 0 ? .35 * w : 0, hot: [CDACTOR.x - .5, CDACTOR.y + 8.6, CDACTOR.z + 3, 4], str: a < 0 ? 1 : undefined, pop: .55 } },
    crest: q => { const b = PARIS.acts.actor(q), { a, w } = q.hs[1]; return { ...b, pose: times(b.pose, posed(placed([0, 10.4, 0], CDACTOR), CDACTOR.ry, { rz: a < 0 ? .02 * shiver(a + .3, w) : .08 * kick(a, 2.6, 13), s: [1 + .06 * kick(a, 4, 17), 1 + .14 * kick(a, 4, 17), 1] })) } },
    after: q => q.hs[1].a < 0 ? { gone: 1 } : { ...PARIS.acts.actor(q), heat: 0, pop: 1 },
    fan: q => {
      const b = PARIS.acts.actor(q), { a, w } = q.hs[1], rest = [3.4, -3.1, .1, -.5, .34], whip = [5.2, .4, .6, -1.35, .8], k = a < 0 ? easeIO((a + .86) / .4) : exp(-a * 24), back = a < 0 ? 0 : ss(.4, 1, a), v = rest.map((r, i) => { const c = i === 4 ? 1 : 0; return a < 0 ? mix(r, c, k) : mix(mix(whip[i], r, back), c, k) }); return { ...b, heat: a < 0 ? .4 * w : 0, pose: times(b.pose, posed(placed(CDHINGE, CDACTOR), CDACTOR.ry, { d: [v[0] + .05 * shiver(a, w) * (a < 0), v[1] + (a < 0 ? .5 * sin(k * PI) : 0), v[2]], rz: v[3] + (a < 0 ? .05 * shiver(a + .2, w) : 0), s: [v[4] * (a < 0 ? 1 + .06 * w : 1), a < 0 ? 1 + .05 * w : 1, 1] })) }
    },
    ridge: ridgeIn, peaks: q => { const k = 1 - ss(.42, 1.45, q.t); return k > 0 ? { pose: posed([0, 0, 0], 0, { d: [0, -264 * k, 0] }) } : null },
    hall: q => cdLight(q), hole: q => q.hs[3].a < -.3 ? { gone: 1 } : { mask: 1 },
    leaf: (q, m) => { const { a, w } = q.hs[3]; return { ...cdLight(q), pose: cdSwing([CD_OUT[0] + m.s * CDWIN, 0, CD_OUT[2] + .27], m.s * (a < 0 ? .03 * w + .02 * w * w * sin(q.wall * 88) : mix(.03, 1.92, outBack(pow(clamp(a / .32), 1.35), 1.6)))) } },
    high: q => q.pal ? { core: [...V.mul(q.all.slice(0, 3), 1500), 3000 * sin(min(PI, q.all[3]) / 2)], str: q.str[3] } : null
  },
  build (up) {
    ridge(up, 'wall', CD_IN)
    { // 戴红贝雷帽的巴黎白猫与玫瑰金蝴蝶
      const o = { group: 0 }, R = new Mesh(), S = new Mesh(), at = [CDPANDA]; parisCatRoll(R, o); up(R.pack(at), 'roll'); parisCatSit(S, o); up(S.pack(at), 'sit', null, true); for (const s of [1, -1]) { const P_ = new Mesh(); parisCatPaw(P_, s, o); up(P_.pack(at), 'paw', { s }, true) } flutterKit(up, 'bf', { group: 0 }, pal('#ff7898', '#e83664'))
    }
    { // 战神广场林荫花树、巴黎路灯与鹅卵石小径
      const L = paGrove(), R = rng(8); L.forEach((at, k) => { const M = new Mesh(); parisParkTree(M, 13.5 + k * 1.6, 3 + k * 4, { group: 0 }); up(M.pack(at)) })
      const G_ = new Mesh(); land(G_, 26, 34, (u, v) => { const z = mix(18, -43, v), x = mix(-46, 46, u), d = abs(x - cdLane(z)); return [x, -.12 + .45 * sin(x * .24 + 1) * sin(z * .19) * ss(3, 9, d) * ss(6, 13, hypot(x - CDPANDA.x, z - CDPANDA.z)) + 2.2 * ss(12, 40, d), z] }, { group: 0, ...pal('#9ae274', '#52b862') }); G_.grid(2, 44, (u, v) => { const z = mix(5, -43, v); return [cdLane(z) + (u - .5) * (3 + .4 * sin(z * .7)), .03, z] }, { group: 0, ...pal('#f5ead4', '#dcc8b0'), type: K.ashlar, cell: [2, 18], edge: .7 }); up(G_.pack())
      const LP = new Mesh(); streetLamp(LP, 0, 0, { group: 0 }); up(LP.pack([[-3.5, 0, -6, .8], [4.2, 0, -14, .8], [-9.2, 0, -28, .8], [5.8, 0, -34, .8]].map(([x, y, z, s]) => ({ x, y, z, s }))))
    }
    { // 埃菲尔铁塔 + 整点香槟金星灯 + 浪漫揭幕扇
      const o = { group: 1 }, B = new Mesh(), C = new Mesh(), S = new Mesh(), F = new Mesh(), at = [CDACTOR]
      eiffelTower(B, C, S, o); up(B.pack(at), 'actor'); up(C.pack(at), 'crest'); up(S.pack(at), 'after', null, true)
      parisFan(F, o); up(F.pack(at), 'fan', null, true)
      const G_ = new Mesh(); G_.grid(8, 6, (u, v) => [mix(-60, 60, u), -.14, mix(-42.6, -62, v)], { group: 1, ...pal('#f4e6ce', '#dcc8b0'), type: K.ashlar, cell: [60, 9], edge: .4 }); up(G_.pack())
    }
    { // 巴黎林荫大道：奥斯曼公寓群、凯旋门、左岸露天咖啡座、阿尔卑斯远峰与推窗立面
      const o = { group: 3 }, R = rng(14), Q = [[13.5, 7.4, 7.2], [10.4, 6.8, 6.8], [15.4, 8, 8.2]], near = [[], [], []], mid = [[], [], []], far = [[], [], []], T = [[], [], []], seat = [[-7.2, -47], [-9.4, -60.6]]
      for (let j = 0; j < 6; j++) for (const s of [1, -1]) for (let i = 0; i < 6; i++) {
        const cz = [-46, -62][j] || -62 - (j - 1) * 33, cx = s * (23 + i * 34 + 2 * R()); if (i * 34 > 70 - cz * .75 || (s > 0 && i < 1 && j < 1) || (j > 1 && i < 1)) continue; const L = j < 2 && i < 1 ? near : j < 3 && i < 3 ? mid : far, v = (i + j) % 3, add = (k, x, z, ry) => L[k].push({ x, y: 0, z, ry, s: .94 + .12 * R() }); add(v === 1 ? 0 : 2, cx, cz - 12.5, 0); if (s > 0 && i < 1) continue; add(v ? 1 : 0, cx - 11.2, cz + 1, PI / 2); add(v === 2 ? 0 : 1, cx + 11.2, cz + 1, -PI / 2)
        if (j < 7 && i < 4) { T[(i + j * 2 + (s > 0)) % 3].push({ x: cx + 2.4 - 5 * R(), y: 0, z: cz - 1.5, s: .9 + .4 * R(), ry: R() * 6 }) } if (j < 3 && i < 1) seat.push([cx - s * 4.6, cz + 5.5])
      }
      Q.forEach(([w, d, h], k) => { for (const [L, lvl] of [[near[k], 2], [mid[k], 1], [far[k], 0]]) { if (!L.length) continue; const M = new Mesh(); parisHouse(M, w, d, h, o, lvl); up(M.pack(L)) } })
      ;[pal('#88dc66', '#46aa50'), pal('#ff9ec0', '#e46894'), pal('#ffd868', '#e6a038')].forEach((c, k) => { const M = new Mesh(); parisParkTree(M, 10, 3 + k * 5, { ...o, ...c }); up(M.pack(T[k].filter(t => t.z > -66 || t.z < -92 || abs(t.x - CD_OUT[0]) > 16))) })
      { const M = new Mesh(); M.push(-3.6, 0, -53, 0, .78); parisArch(M, o); M.pop(); up(M.pack()); const S = new Mesh(); parisCafe(S, o); up(S.pack([[1.4, -46.5], ...seat].map(([x, z], i) => ({ x, z, s: 1.7, ry: i * 1.1 })))) }
      const G_ = new Mesh(); G_.grid(10, 12, (u, v) => { const z = mix(-61, -720, v * v); return [mix(-1, 1, u) * (160 + abs(z) * 1.1), -.2, z] }, { ...o, ...pal('#cbe49c', '#9ac684'), type: K.grass, edge: .3 }); G_.grid(2, 8, (u, v) => { const z = mix(-61, CD_OUT[2], v); return [CD_OUT[0] + (u - .5) * 8.6, -.06, z] }, { ...o, ...pal('#f5ead2', '#dfd0b8'), type: K.ashlar, cell: [4, 10], edge: .5 }); [[-250, -430, 150, 60, 54, 2], [40, -500, 190, 60, 66, 5], [290, -450, 160, 60, 58, 8]].forEach((m, i) => mound(G_, m, { ...o, ...pal(['#96d892', '#82caa0', '#a4dc90'][i], ['#64b48a', '#5aa49a', '#74bc88'][i]), edge: .8 }, 28)); up(G_.pack(), null, null, true); const S = new Mesh(); cdPeaks(S, o); up(S.pack(), 'peaks', null, true)
      const C = new Mesh(); clouds(C, [[-.26, .52, .12, 6], [.24, .6, .14, 11], [.02, .82, .15, 35], [.5, .42, .1, 17]], { ...o, ...pal('#ffffff', '#ffc4d4') }); [[-.3, .085, .2, 41], [.28, .08, .22, 43]].forEach(c => clouds(C, [c], { ...o, ...pal('#ffffff', '#ffe4e0'), edge: .5 }, 680)); up(C.pack(), 'high', null, true)
      { const o = { group: 5 }, at = [{ x: CD_OUT[0], y: 0, z: CD_OUT[2] }], F = new Mesh(), Z = new Mesh(); parisHall(F, o); up(F.pack(at), 'hall'); for (const s of [1, -1]) { const L = new Mesh(); frenchLeaf(L, s, o); up(L.pack([{ x: CD_OUT[0], y: CD_OUT[1], z: CD_OUT[2] + .19 }]), 'leaf', { s }) } Z.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * CDWIN, CD_OUT[1] + y * CDWIN, -.1]), { group: 4 }, null, [0, 0, 1]); up(Z.pack(at), 'hole', null, true) }
    }
  },
  hits: [
    { step: 298, g: 0, dive: 2, leave: 8.6, from: [1.2, 8.4, -1], way: [[-1.4, 8.8, -6], [.9, 7.4, -11.4], [-2.2, 5.6, -15.4]], land: q => cdNose(q), core: q => cdJust(q.hs[0].a) ? [1.4, -4.6, -6.5] : q.hs[0].a < 0 ? cdNose(q) : carry(PARIS.acts.sit(q).pose, placed([0, 4.4, 2.4], CDPANDA)), burstAt: [[-4.1, 1.7, -18.2]], pour: [cdTo(-13, 7.5, -27, .5), cdTo(-10.5, .3, -14.5, .5), cdTo(2.4, .3, -13.5, .5), cdTo(3.6, 9, -29, .55), cdTo(-7.4, 15, -27, .3)], floor: 0, dry: 1, mid: [CDPANDA.x, 0, CDPANDA.z + 6], r0: 7, grow: 64, rate: 2.2, knock: 1.7, r: 7.6, n: 420, petals: 170, hole: 2.6, ring: 40, cols: ['#ff5884', '#ffb4cc', '#ffd85a', '#ffffff', '#7fdc6a'] },
    { step: 304, g: 1, dive: 2, leave: 4.6, from: [-3.2, 9.4, -19], way: [[2, 11.6, -28], [7.4, 12.2, -38.5]], land: q => cdPerch(q), core: q => cdJust(q.hs[1].a) ? [10.4, -7, -37] : carry(PARIS.acts.actor(q).pose, placed([0, 7.6, 2.4], CDACTOR)), burstAt: [[10.6, 4.4, -45.4]], pour: [cdTo(3, 16.5, -49, .35), cdTo(19, 17, -43, .35), cdTo(3.4, 1.8, -46.6, .6), cdTo(17.4, 1.8, -41, .6), cdTo(5.4, .2, -40.4, .4), cdTo(13, .2, -37.6, .4)], floor: 1.7, dry: 1, mid: [CDACTOR.x, 0, CDACTOR.z], r0: 8, grow: 85, rate: 2.2, knock: 1.8, r: 8, n: 360, petals: 100, hole: 3, ring: 42, cols: ['#ffd84a', '#fff6c4', '#ff587a', '#ffffff', '#3694d8'] },
    { step: 314, g: 3, dive: 2, leave: 8.4, pace: x => { x = clamp(x); return x * x * (.3 + .7 * x * x) }, tail: .04, from: [9.4, 14.2, -45], way: [[3.2, 18.4, -56], [-.6, 23, -76], [24, 74, -190], [70, 218, -480]], core: () => [110, 436, -930], glint: [1.7, .8], ring: 44, mid: [0, 0, -420], grow: 2900, rate: 2.2, knock: 1.8, r: 34, n: 760, petals: 100, far: 74, cols: ['#fff3a8', '#ffd64a', '#ff98be', '#ffffff', '#6ac8f8'] },
    thruHit(CD_OUT, CDWIN, 320, ['#2b96c8', '#ffd64a', '#ffffff', '#ff6884', '#ffe9a8'], { from: [26, 146, -284], way: [[13, 72, -172], [-1.2, 25.5, -84], [-2.7, 16, -74]], tail: .3, land: V.add(CD_OUT, [0, 0, .4]), r: 1.7, n: 130, petals: 10, hole: .3, pour: [], burstAt: Array.from({ length: 12 }, (_, i) => { const t = (i + .3) / 12 * TAU, e = v => sign(v) * sqrt(abs(v)) * 2.6; return V.add(CD_OUT, [e(cos(t)), e(sin(t)), .6]) }) })]
}
const cdNose = q => carry(PARIS.acts.roll(q).pose || STAY, placed([0, 3.05, 2.86], CDPANDA))
const cdPerch = q => carry(PARIS.acts.fan(q).pose, placed([.5, 8.35, 3.05], CDACTOR))
function cdFly (q, side = 0) {
  const A = hitOf(q, 0), B = hitOf(q, 1), C = hitOf(q, 2); if (!A || !B || !C) return { gone: 1 }; const a = q.hs[0].a, b = q.hs[1].a, S = spot(A, q), Z = spot(B, q), W_ = spot(C, q); let p, d, s = 1.75, rest = 0
  if (a < 0) { if (S.wait > .3) return { gone: 1 }; if (S.gone < 0) { p = S.p; d = S.d } else { p = cdNose(q); d = [.25, .35, 1]; rest = 1 } s *= clamp((.3 - S.wait) / .2) } else if (b < 0) { if (Z.wait > 0) { const u = pow(clamp(a / (a + Z.wait)), .45); p = V.add(lerp3([-3.6, 4.6, -18], roadOf(B, q).at(0), u), [1.6 * sin(u * PI), 2.2 * sin(u * PI), 0]); d = [cos(a * 30), .5, sin(a * 30)] } else if (Z.gone < 0) { p = Z.p; d = Z.d } else { p = cdPerch(q); d = [-.2, .3, 1]; rest = 1 } }
  else if (W_.wait > 0) { const u = ss(0, 1, clamp(b / (b + W_.wait))); p = V.add(lerp3([10.9, 12.8, -47.2], roadOf(C, q).at(0), u), [0, 1.2 * sin(u * PI), 0]); d = V.norm([-.8, .4, mix(1, -.8, u)]) } else { if (W_.gone > .3) return { gone: 1 }; p = W_.p; d = W_.d; const c = lens(STOPS[q.stop], q.T).eye; s = max(s, .05 * hypot(...V.sub(p, c))) * (1 - ss(.05, .3, W_.gone)) }
  const bob = rest ? 0 : .12 * s * sin(now * 17), pose = steer(V.add(p, [0, .12 + bob, 0]), d, s, rest ? 0 : .3 * sin(now * 9)), r = { pose, core: [...p, 1e3], str: 1, pop: .7 }; return side ? { ...r, pose: times(pose, posed([0, 0, 0], 0, { rz: side * (rest ? .75 + .35 * sin(now * 9) : .3 + .95 * sin(now * 23)) })) } : r
}

/* ==================== 九、瑞士·马特洪峰：阿尔卑斯花斑奶牛、瑞士红白旗与日照金峰 ==================== */
const ML_IN = [2.7, 9.6, 6.1], ML_FLAG = [4.6, 3.7, -55.5]
const swissEmblem = (g, w, h) => { // 瑞士红白十字阿尔卑斯大旗 + 四角金色雪绒花纹框（分成4格清晰绘制）
  g.fillStyle = '#e4242c'; g.fillRect(0, 0, w, h)
  g.strokeStyle = '#ffd85a'; g.lineWidth = w * .018; g.strokeRect(w * .06, h * .06, w * .88, h * .88)
  g.lineWidth = w * .007; g.strokeRect(w * .095, h * .095, w * .81, h * .81)
  // 居中雪白瑞士正十字
  g.fillStyle = '#ffffff'
  g.fillRect(w * .41, h * .22, w * .18, h * .56)
  g.fillRect(w * .22, h * .41, w * .56, h * .18)
  // 四角金色阿尔卑斯雪绒花
  for (const cx of [.175, .825]) for (const cy of [.175, .825]) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.save(); g.translate(cx * w + cos(a) * w * .036, cy * h + sin(a) * h * .036); g.rotate(a); g.fillStyle = '#fff5cc'; g.beginPath(); g.ellipse(0, 0, w * .026, w * .011, 0, 0, TAU); g.fill(); g.restore() }
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(cx * w, cy * h, w * .018, 0, TAU); g.fill()
  }
}
for (let i = 0; i < 4; i++) decal('chH' + i, i, 6, 1, 1, (g, w, h) => { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(-(i % 2) * w, -(i >> 1) * h); swissEmblem(g, 2 * w, 2 * h); g.restore() })
function mlBanner (up, at, name) {
  const M = new Mesh(), id = newId(), o = { group: 3, id, ...pal('#e82c32', '#b81828') }, f = (u, v) => [mix(-2.4, 2.4, u), 2.4 - 4.8 * v, pow(sin(PI * clamp(u)), .8) * sin(PI * (.03 + .76 * v)) + .07 * sin(u * 15 + v * 6) * v], nf = (u, v) => { const p = f(u, v); return V.norm(V.cross(V.sub(f(u, v + .01), p), V.sub(f(u + .01, v), p))) }
  for (let i = 0; i < 4; i++) { const uv = decalUV('chH' + i), a = i % 2, b = i >> 1; M.grid(12, 12, (u, v) => f((a + u) / 2, (b + v) / 2), { ...o, type: K.decal }, true, (u, v) => nf((a + u) / 2, (b + v) / 2), (u, v) => uv(u, 1 - v)) }
  const hem = { ...o, ...pal('#ffd84a', '#e8961f'), id: newId() }, e = .05, g = (u0, u1, v0, v1, n, m) => M.grid(n, m, (u, v) => { const p = f(mix(u0, u1, u), mix(v0, v1, v)); p[2] += .03; return p }, hem, true, (u, v) => nf(mix(u0, u1, u), mix(v0, v1, v)), (u, v) => [mix(u0, u1, u) * .5, v]); g(0, 1, 0, e, 24, 1); g(0, 1, 1 - e, 1, 24, 1); g(0, e, 0, 1, 1, 24); g(1 - e, 1, 0, 1, 1, 24)
  up(M.pack([{ x: at[0], y: at[1], z: at[2] }]), name, { at }, true)
}
const mlBannerAt = (at, k, deep, th = 0) => times(posed([at[0], at[1] + 2.4 * k, at[2]], 0, { rx: th }), posed(at, 0, { s: [k, k, deep] }))
const mlBannerIn = (q, m) => { const c = q.t; if (c > 1.12) return { gone: 1 }; const x = ss(.47, 1, c); return { pose: mlBannerAt(m.at, 1.28, mix(1.25, -.4, ss(.5, .74, c)) + .7 * ss(.72, .98, c), 1.95 * pow(x, .85) + .07 * sin(c * 19) * x), core: [...m.at, 1e4], str: force(DOORS[q.stop - 1].h), lit: STOPS[q.stop - 1].sc, org: m.at } }
const mlYAK = { x: -.7, y: .05, z: -19, ry: .46, s: 2.3 }, mlTOP = [0, 196, -330], mlSUN = [185, 232, -911]
const CH_FLAGS = [pal('#ec2c34', '#b81828'), pal('#ffffff', '#d8e4f6'), pal('#ec2c34', '#b81828'), pal('#ffd84a', '#e09622')]
const mlGround = (x, z) => .3 * sin(x * .21 + 1) * sin(z * .17) * ss(3, 14, abs(x)) + 1.5 * ss(13, 36, abs(x)) - 46 * ss(64, 92, -z)
function matterhornPeak (M, q, o, C, split, horn = false) { // 马特洪峰：标志性锐利四面金字塔雪角 + 清晰向右弯曲的经典鹰嘴尖峰 + 干净水粉金雪/冰蓝明暗分界！
  const R = rng(q.seed), n = q.n || 46, m = q.m || 14, id = newId(), w = q.seed * 1.9, near = (t, a) => abs(((t - a) % TAU + TAU * 1.5) % TAU - PI), J = Array.from({ length: (n + 1) * (m + 1) }, () => [R() - .5, R() - .5]), rid = q.rid || [1.1 + .7 * R(), 2.7 + .3 * R(), .1 + .3 * R(), 4.7]
  const at = (i, j) => {
    const k = pow(j / m, horn ? 1.32 : 1.12), t0 = (i % n) / n * TAU, t = t0 + .12 * sin(k * 6 + w) * (1 - k * .4), e = J[(i % n) * (m + 1) + j]
    let g = 0; rid.forEach(a => { g = max(g, 1 - near(t, a) / (horn ? .52 : .66)) }); if (!horn) for (let s = 0; s < 6; s++) g = max(g, (.48 - near(t, w + s * 1.047 + .3) / .27) * ss(.1, .3, k))
    const r = q.R * k * ((horn ? .38 : .58) + (horn ? .78 : .58) * g) * (1 + (horn ? .035 : .07) * e[0] * (j > 0))
    const bend = horn ? 82 * pow(1 - k, 2.05) - 18 * k : 0 // 标志性向右弯曲的马特洪峰鹰嘴雪角！
    return [q.x + bend + cos(t0) * r, q.y + q.H * (1 - pow(k, horn ? .72 : .84)) + q.H * (horn ? .006 : .014) * e[1] * (j > 0 && j < m), q.z + sin(t0) * r * .74]
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); for (const f of j ? [[a, b, c], [a, c, d]] : [[a, c, d]]) { const y = ((f[0][1] + f[1][1] + f[2][1]) / 3 - q.y) / q.H, hi = y > split + .04 * sin(i * 1.2 + w); let nr = V.norm(V.cross(V.sub(f[1], f[0]), V.sub(f[2], f[0]))); if (nr[1] < 0) nr = V.mul(nr, -1); const dim = horn ? nr[0] > .08 : (nr[0] > .12 || nr[2] < -.22), rock = !horn && j > 4 && sin(i * .6 + w) * sin(j * .9 + w) > .86, k = rock ? 2 : dim ? 1 : 0; M.poly(f, { ...o, ...C[(hi ? 0 : 3) + k], tone: rock ? .66 : dim ? .56 : .30, id }, null, nr) } } return M
}
function swissFlags (M, a, b, sag, n, sz, o, from = 0) { // 红白瑞士十字彩旗串
  const at = u => { const p = lerp3(a, b, u); p[1] -= sag * 4 * u * (1 - u); return p }; M.wire(Array.from({ length: 17 }, (_, i) => at(i / 16)), 1.6, o); for (let i = 0; i < n; i++) { const u = (i + .14) / n, p = at(u), q = at(u + .74 / n), d = V.sub(q, p), nr = V.norm([-d[2], 0, d[0]]), k = sz * (.94 + .12 * sin(i * 2.3)), dn = (e, v) => [e[0], e[1] - k * v, e[2]]; for (let j = 0; j < 2; j++) M.poly([dn(p, j * .5), dn(q, j * .5), dn(q, j * .5 + .5), dn(p, j * .5 + .5)], { ...o, ...CH_FLAGS[(i + from) % 4], type: K.print, mover: MOVE.flag, id: 20 + ((i + from) % 4) * 37 + (i % 2) * 9, edge: .85 }, [[j * .49 + .01, .02], [j * .49 + .01, .98], [j * .49 + .5, .98], [j * .49 + .5, .02]], nr) } return M
}
function swissChalet (M, o) { // 瑞士阿尔卑斯高山木屋驿站：原木小屋 + 积雪坡顶 + 红窗花箱 + 旗杆尖顶
  const W = { ...o, ...pal('#c98652', '#7a4836'), type: K.plank, cell: [1.2, .45] }, base = { ...o, ...pal('#f4ede4', '#c2bcd2') }, snow = { ...o, ...pal('#ffffff', '#cce0ff') }, red = { ...o, ...pal('#ec2c34', '#b41a28') }, glow = { ...o, ...pal('#fff0a4', '#ffb834'), type: K.glow }, G = { ...o, ...pal('#ffd84a', '#d08a24'), type: K.gilt }
  M.slab(-1.85, 0, -1.85, 1.85, 1.5, 1.85, base, 'd')
  M.slab(-1.65, 1.5, -1.65, 1.65, 4.1, 1.65, W)
  M.poly([[-.55, 2.2, 1.68], [.55, 2.2, 1.68], [.55, 3.3, 1.68], [-.55, 3.3, 1.68]], glow, null, [0, 0, 1])
  for (const s of [-1, 1]) M.slab(s * .55 - (s < 0 ? .42 : 0), 2.2, 1.64, s * .55 + (s > 0 ? .42 : 0), 3.3, 1.76, red)
  M.poly([[-2.4, 3.9, 2.2], [0, 6.2, 2.2], [0, 6.2, -2.2], [-2.4, 3.9, -2.2]], snow).poly([[2.4, 3.9, 2.2], [2.4, 3.9, -2.2], [0, 6.2, -2.2], [0, 6.2, 2.2]], snow)
  M.poly([[-1.8, 4.0, 1.7], [1.8, 4.0, 1.7], [0, 6.0, 1.7]], W)
  M.tube([[0, 6.1, 0], [0, 7.6, 0]], .08, 6, W); M.ball(0, 7.72, 0, .2, 8, G)
}
function mlLock (M, p, out, len, w, bulge, o) { const [ox, oz] = out; return M.grid(3, 6, (u, v) => { const k = u * 2 - 1, h = k * w * (1 - pow(v, 2.4) * .9) * (1 + .2 * sin(v * PI)), b = bulge * sin(v * PI * .75) + .07 * (1 - k * k); return [p[0] - oz * h + ox * b, p[1] - len * v, p[2] + ox * h + oz * b] }, { ...o, type: K.fur, id: newId(), edge: .8 }, true, null, (u, v) => [u * 1.1, v * len * 1.3]) }
function swissCow (up) { // 瑞士阿尔卑斯花斑奶牛：奶白皮毛 + 巧克力褐斑块 + 弯角粉鼻 + 红绣带 + 摇晃的金色大牛铃！
  const o = { group: 0 }, W_ = { ...o, ...pal('#fffaf4', '#e0d6dc'), type: K.fur }, BR = { ...o, ...pal('#8e5034', '#522c28'), type: K.fur }, horn = { ...o, ...pal('#f6e2b4', '#bba288') }, dark = { ...o, ...pal('#4c3c52', '#282034') }, red = { ...o, ...pal('#ef2f38', '#b01628') }, gold = { ...o, ...pal('#ffe26a', '#d89020'), type: K.gilt }, at = [mlYAK], B = new Mesh(), H = new Mesh(), W = new Mesh(), N = new Mesh(), T = new Mesh()
  lump(B, 0, 1.52, -.28, .7, .66, 1.24, 3, W_, .02, 24); lump(B, 0, 1.62, -1.04, .56, .58, .5, 6, W_, .02, 18)
  // 标志性瑞士奶牛巧克力色大花斑
  lump(B, .48, 1.72, -.1, .36, .42, .52, 2, BR, .04, 14); lump(B, -.46, 1.64, -.62, .38, .44, .48, 5, BR, .04, 14); lump(B, -.36, 1.78, .42, .34, .36, .38, 7, BR, .04, 12); lump(B, .38, 1.58, -.92, .34, .38, .36, 9, BR, .04, 12)
  for (const [x, z] of [[.34, .66], [-.34, .66], [.36, -.94], [-.36, -.94]]) { B.tube([[x, 1.1, z], [x, .5, z + .02], [x, .15, z]], .18, 9, W_, .14); B.lathe([[.19, 0], [.2, .1], [.15, .22]], 10, dark, x, z) }
  B.tube([[0, 1.68, -1.48], [.08, 1.15, -1.66], [.12, .68, -1.6]], .055, 6, W_, .035); lump(B, .12, .58, -1.58, .12, .18, .12, 4, BR, .08, 8) // 摇晃的牛尾
  up(B.pack(at), 'bod')
  lump(H, 0, 1.56, 1.24, .38, .4, .44, 7, W_, .02, 20); lump(H, .22, 1.66, 1.32, .22, .22, .26, 4, BR, .03, 12)
  lump(H, 0, 1.28, 1.6, .28, .28, .3, 8, W_, .02, 16); lump(H, 0, 1.12, 1.84, .28, .21, .19, 9, { ...o, ...pal('#ffb8c8', '#e6849e') }, .02, 16) // 软萌粉红大牛鼻子
  for (const s of [1, -1]) {
    H.ball(s * .11, 1.15, 2.01, .045, 7, dark)
    H.tube([[s * .22, 1.82, 1.16], [s * .52, 1.98, 1.2], [s * .74, 2.26, 1.3], [s * .68, 2.52, 1.34]], .11, 9, horn, .02)
    H.grid(6, 3, (u, v) => { const k = v * 2 - 1, l = .17 * sin(PI * pow(u, .7)); return [s * (.32 + .48 * u), 1.66 - .18 * u + k * l, 1.14 + .05 * (1 - k * k)] }, s > 0 ? BR : W_)
    peep(W, N, [s * .24, 1.54, 1.66], .13, o, V.norm([s * .5, .1, .86]), [s * -.06, 0])
  }
  // 瑞士传统绣花红牛带 + 花环
  H.ring([0, 1.44, 1.0], .62, .1, red, [1, 0, 0], V.norm([0, .82, -.58]), 24, 7)
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .32; H.ball(sin(a) * .36, 1.92, 1.42 + cos(a) * .2, .11, 8, { ...o, ...pal(i % 2 ? '#ffe44a' : '#ff6a98', '#ffffff'), type: K.leafy }) }
  up(H.pack(at), 'head'); up(W.pack(at), 'wide'); up(N.pack(at), 'nap')
  // 超大闪亮瑞士铜牛铃 (Trychel)！
  T.lathe([[.05, 1.08], [.14, 1.02], [.22, .82], [.28, .62], [.33, .52], [.02, .52]], 16, gold, 0, 1.44); T.ball(0, .48, 1.44, .08, 8, dark); up(T.pack(at), 'bell')
  // 红白彩丝带与阿尔卑斯牧场花穗（复用 hair/bib 动画，跳跃时欢快翻飞！）
  for (const s of [1, -1]) for (const k of [0, 1]) { const L = new Mesh(); for (let i = 0; i < 3; i++) mlLock(L, [s * .56, 1.62 - k * .22, .62 - i * .16], [s, 0], .65 + .12 * i, .1, .12, i % 2 ? { ...o, ...pal('#ffffff', '#dce4f4') } : red); up(L.pack(at), 'hair', { s, k }) }
  { const L = new Mesh(); for (let i = 0; i < 5; i++) { const a = (i - 2) * .26; mlLock(L, [sin(a) * .52, 1.48, .58 + cos(a) * .45], [sin(a), cos(a)], .68, .1, .1, i % 2 ? gold : red) } up(L.pack(at), 'bib') }
}
const mlTo = (x, y, z, k) => Object.assign([x, y, z], { k })
const mlUp = t => -70 * (1 - ss(0, 1.6, t))
const mlHUMP = placed([.05, 3.2, .2], mlYAK), mlSoar = q => { const r = ride(q, [0, 1, 2], { s: 1.15, early: .06, after: .5, rise: 6, bank: 1.2, lift: .8, keep: .05 }); return r.gone ? r : { ...r, pose: times(r.pose, posed([0, 0, 0], 0, { rx: -.62 })) } }
const mlWiggle = a => a < 0 ? 0 : sin(a * 33) * exp(-a * 3.3)

const MATTERHORN = {
  step: 320, sway: () => .35, lift: t => .11 * ss(1.95, 2.4, t) * (1 - ss(2.9, 3.4, t)) - .17 * ss(.95, 1.4, t) * (1 - ss(1.8, 2.1, t)),
  sky: ['#fffdf2', '#ffecb4', '#ffc4c8', '#a6dcff', '#4aa0f8', '#1f58e0'].map(rgb), spread: 1.12, sunDir: V.norm([-.5, .58, .6]), key: [1.2, 1.04, .86], shade: [.72, .8, 1.14], glow: rgb('#ffe8b0'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [140, 760], haze: [...rgb('#cfe6ff'), .0007], shadow: { c: [0, 4, -28], r: 46, h: 46, d: 140 },
  disc: (t, q) => { const a = q.hs[2].a, w = q.hs[2].w; return a < 0 ? [.2, .08 + .05 * w, .085] : [.2, mix(.13, .41, outBack(clamp(a / .45), 1.7)), .09 * (1 + .5 * spring(a, 6, 16))] },
  cam: glide([...thruRows(ML_IN, 1.9, 0, -1, .75), [1.1, 2.7, 9.6, 2, -.6, -2.2, 86], [1.4, 2.7, 9.35, -1.1, -1.6, -4.6, 85.5], [1.63, 2.9, 9.1, -3.6, -2.4, -5.4, 85], [2.1, 3.8, 8.45, -9.4, -1.6, 1.2, 85], [2.61, 4.6, 7.95, -15.6, -.4, 7.2, 85],
    [3.1, 4.9, 7.2, -21.8, .8, 8.4, 85], [3.6, 4.9, 6, -28, 1.8, 7.4, 85], [4, 4.8, 4.5, -32.8, 1.8, 5, 85], [4.24, 4.6, 3.9, -35.3, .9, 2.2, 86], ...thruRows(ML_FLAG, 2.4, 5.217, -.8, .75)], -99, .07),
  acts: {
    bod: q => { const { a, w } = q.hs[0], cr = a < 0 ? ss(-1.05, -.4, a) : 0, up = a < 0 ? 0 : .7 * max(0, sin(min(a * 7.5, PI))); return { pose: posed([mlYAK.x, 0, mlYAK.z], mlYAK.ry, { s: a < 0 ? [1 + .05 * cr + .15 * w * w, 1 - .05 * cr - .1 * w, 1 + .03 * cr + .05 * w] : [1 + .1 * kick(a, 6, 17), 1 + .12 * kick(a, 5, 15), 1], rz: a < 0 ? .012 * shiver(a, w) : .15 * mlWiggle(a), d: [a < 0 ? .07 * shiver(a, w) : 0, up, 0] }), core: [mlYAK.x, 3.4 + up, mlYAK.z, a < 0 ? 3.2 * w : 3.2 + 30 * (1 - exp(-a * 8))], heat: a < 0 ? .45 * w : .5 * exp(-a * 6), hot: [mlYAK.x + 1.6, 3.4, mlYAK.z + 3.4, 2.6], str: a < 0 ? 1 : undefined, pop: .5 } },
    head: q => { const { a, w } = q.hs[0], b = MATTERHORN.acts.bod(q), dn = a < 0 ? .12 * ss(-1.05, -.4, a) + .42 * w : 0; return { ...b, pose: times(b.pose, posed(placed([0, 1.62, .82], mlYAK), mlYAK.ry, { rx: a < 0 ? dn : -.34 * exp(-a * 4) * (1 - exp(-a * 40)) + .42 * exp(-a * 40), rz: a < 0 ? 0 : .3 * mlWiggle(a - .02), s: a < 0 ? [1, 1, 1] : [1 + .1 * kick(a, 6, 17), 1 + .1 * kick(a, 6, 17), 1 + .1 * kick(a, 6, 17)] })) } },
    wide: q => q.hs[0].a < 0 ? { gone: 1 } : { ...MATTERHORN.acts.head(q), pop: 1 }, nap: q => q.hs[0].a < 0 ? MATTERHORN.acts.head(q) : { gone: 1 },
    bell: q => { const h = MATTERHORN.acts.head(q), a = q.hs[0].a; return { ...h, pose: times(h.pose, posed(placed([0, 1.06, 1.44], mlYAK), mlYAK.ry, { rz: a < 0 ? .12 * sin(q.t * 7) : 1.05 * sin(a * 21) * exp(-a * 2.4) })) } },
    hair: (q, m) => { const { a, w } = q.hs[0], b = MATTERHORN.acts.bod(q), th = a < 0 ? .03 * sin(q.t * 3.4 + m.k) + .22 * w * w + .07 * shiver(a + m.k * .01, w) : max(-.1, (1.4 - .3 * m.k) * exp(-a * 2.7) * (1 - exp(-a * 34)) * cos(max(0, a - .05) * (8.6 - m.k)) + .22 * m.s * mlWiggle(a - .03)); return { ...b, pose: times(b.pose, posed(placed([m.s * .52, m.k ? 1.4 : 1.65, .5], mlYAK), mlYAK.ry, { rz: m.s * th })) } },
    bib: q => { const { a, w } = q.hs[0], b = MATTERHORN.acts.bod(q), th = a < 0 ? .16 * w * w + .06 * shiver(a, w) : max(-.05, 1.1 * exp(-a * 2.9) * (1 - exp(-a * 30)) * cos(max(0, a - .05) * 8)); return { ...b, pose: times(b.pose, posed(placed([0, 1.48, .86], mlYAK), mlYAK.ry, { rx: -th, rz: a < 0 ? 0 : .3 * mlWiggle(a - .05) })) } },
    peak: q => { const { a, w } = q.hs[1]; return { pose: posed([0, -26, mlTOP[2]], 0, { s: a < 0 ? [1 + .02 * w, 1 - .045 * ss(-.9, -.35, a) - .02 * w, 1] : [1 - .02 * kick(a, 5, 13), 1 + .07 * kick(a, 5, 13), 1], d: [a < 0 ? .7 * shiver(a, w) : 0, mlUp(q.t), 0] }), core: [mlTOP[0], mlTOP[1] - 4, mlTOP[2] + 4, a < 0 ? 34 * w : 34 + 280 * (1 - exp(-a * 3.1))], heat: a < 0 ? .95 * w : .8 * exp(-a * 3), hot: [mlTOP[0], mlTOP[1] - 4, mlTOP[2] + 6, a < 0 ? 32 * w + 1 : 32 + 80 * a], str: a < 0 ? 1 : undefined, pop: .35 } },
    range: q => ({ pose: posed([0, 0, 0], 0, { d: [0, mlUp(q.t), 0] }) }),
    eagle: mlSoar, eagleR: q => flapOf(mlSoar(q), 1, 9, .4), eagleL: q => flapOf(mlSoar(q), -1, 9, .4),
    flag: (q, m) => { const { a, w, str } = q.hs[3]; return { pose: mlBannerAt(m.at, a < 0 ? 1 + .03 * w : 1 + .28 * ss(0, .4, a), a < 0 ? .3 + .06 * sin(q.wall * 2.6) + .3 * w : mix(.6, 1.25, ss(0, .32, a)), a < 0 ? .05 * sin(q.wall * 1.7) : 0), core: [m.at[0], m.at[1], m.at[2] + .4, a < 0 ? 1.5 * w : 1.5 + 13 * (1 - exp(-a * 6))], heat: a < 0 ? .4 * w : .3 * exp(-a * 6), hot: [...m.at, 1.6], str: a < 0 ? 1 : str, lit: STOPS[q.stop].sc, org: m.at } }
  },
  build (up) {
    swissCow(up); mlBanner(up, ML_FLAG, 'flag')
    { // 翡翠阿尔卑斯牧场草甸、野花簇与高山石块
      const M = new Mesh(), o = { group: 0 }; M.grid(34, 40, (u, v) => { const z = mix(30, -96, v), k = u * 2 - 1, x = sign(k) * pow(abs(k), 1.3) * 74; return [x, mlGround(x, z), z] }, { ...o, ...pal('#a8ee78', '#3da66e'), type: K.grass, edge: .35 }); const R = rng(4); for (let i = 0; i < 28; i++) { const s = i % 2 ? 1 : -1, z = 8 - 66 * R(), x = s * (4.6 + 11 * R()), r = .24 + .4 * R(); if (abs(z + 19) < 5 && abs(x) < 6) continue; if (i % 2) boulder(M, x, mlGround(x, z) + r * .3, z, r, i + 2, { ...o, ...pal('#c8d4ec', '#8290bc') }); else lump(M, x, mlGround(x, z) + .24, z, .45, .3, .45, i, { ...o, ...pal(i % 4 ? '#ffe24a' : '#ff82b8', '#f0a83a'), type: K.leafy }, .15, 8) }
      for (let i = 0; i < 13; i++) { const d = 11.4 + 7.4 * R(), k = (i % 2 ? 1 : -1) * (3.6 + 5.6 * R()), r = .2 + .34 * R(), x = ML_FLAG[0] + k * 1.3, z = ML_FLAG[2] + d; boulder(M, x, mlGround(x, z) + r * .3, z, r, i + 40, { ...o, ...pal('#c8d4ec', '#8290bc') }) }
      up(M.pack())
    }
    { // 牧道两侧的瑞士木屋驿站与红白彩旗串
      const M = new Mesh(), F = new Mesh(), o = { group: 0 }, at = [[[-3.2, -28.5], [-2.8, -36], [-2.5, -43.5]], [[12.2, -25], [12.2, -32.5], [12.0, -40]]]; swissChalet(M, o); up(M.pack(at.flat().map(([x, z]) => ({ x, y: mlGround(x, z) - .1, z, s: .94 })))); at.forEach((r, i) => { for (let k = 0; k < 2; k++) swissFlags(F, [r[k][0], mlGround(...r[k]) + 7.2, r[k][1]], [r[k + 1][0], mlGround(...r[k + 1]) + 7.2, r[k + 1][1]], .8, 7, .8, o, i * 2 + k) }); up(F.pack(), null, null, true)
    }
    { // 垭口瑞士十字大旗杆
      const M = new Mesh(), o = { group: 3 }, wood = { ...o, ...pal('#c08a62', '#6a4a5e') }, [X, Y, Z] = ML_FLAG, top = Y + 2.62; for (const s of [-1, 1]) { const x = X + s * 5.2; M.tube([[x, mlGround(x, Z) - .4, Z], [x, top + .5, Z]], .12, 7, wood, .08).ball(x, top + .62, Z, .18, 9, { ...o, ...pal('#ffd84a', '#d08a24'), type: K.gilt }); swissFlags(M, [x, top + .2, Z], [x + s * 9, mlGround(x + s * 9, Z) + .5, Z + 3], .9, 9, .72, o, s + 1) } M.tube([[X - 5.2, top + .1, Z], [X - 2.4, top - .16, Z], [X, top - .2, Z], [X + 2.4, top - .16, Z], [X + 5.2, top + .1, Z]], .05, 6, { ...o, ...pal('#fff0d0', '#b98a5a'), type: K.rope }); up(M.pack(), null, null, true)
    }
    birdKit(up, 'eagle', 'eagle')
    { // 主角：标志性瑞士马特洪峰 (Matterhorn)！干净金雪日照阳面 + 凛冽冰川蓝影阴面，经典弯曲鹰嘴峰顶！
      const M = new Mesh(); matterhornPeak(M, { x: -16, y: -26, z: mlTOP[2], H: mlTOP[1] + 26, R: 148, seed: 5, n: 72, m: 22, rid: [1.55, 3.05, .12, 4.72] }, { group: 1 }, [pal('#fff4cc', '#ffd074'), pal('#92b2f4', '#5270cc'), pal('#6a7ec2', '#445498'), pal('#eef6ff', '#c2dafc'), pal('#7ea2ee', '#4c6ac4'), pal('#526ac2', '#384aa4')], .34, true); up(M.pack(), 'peak', null, true)
    }
    { // 阿尔卑斯瓦莱群峰、冷杉林与山谷云海
      const M = new Mesh(); [[84, 198, -420, 21], [156, 180, -466, 33]].forEach(([x, y, z, seed]) => matterhornPeak(M, { x, y: -26, z, H: y + 26, R: 148, seed, n: 40, m: 14 }, { group: 3 }, [pal('#ffb93a', '#ff9628'), pal('#f0703a', '#d04a4a'), pal('#9a4a62', '#6a3a68'), pal('#ffe2a8', '#ffc890'), pal('#93aef4', '#6f8ae0'), pal('#6480d4', '#4a5cb4')], .36)); const C = [pal('#fff0c4', '#ffdca8'), pal('#f8a8a4', '#e88aa8'), pal('#b07ac0', '#8a5aa8'), pal('#eaf4ff', '#c4d8ff'), pal('#93aef4', '#6f8ae0'), pal('#6480d4', '#4a5cb4')]; [[-86, -262, 92, 74, 2], [92, -256, 84, 70, 7], [-142, -306, 140, 102, 3], [148, -312, 130, 98, 9], [-238, -350, 158, 116, 4], [244, -356, 152, 112, 11], [-192, -262, 90, 78, 13], [196, -266, 86, 76, 6], [-346, -390, 144, 120, 8], [350, -396, 138, 116, 12]].forEach(([x, z, H, R, seed]) => matterhornPeak(M, { x, y: -26, z, H, R, seed }, { group: 3 }, C, .42)); up(M.pack(), 'range', null, true)
      const F = new Mesh(); [[-34, -168, 46, 20, 25, 3], [30, -160, 40, 18, 19, 5], [66, -176, 44, 22, 31, 8], [-78, -180, 46, 22, 34, 2], [4, -184, 50, 22, 33, 6], [-128, -188, 60, 26, 42, 4], [122, -190, 60, 26, 40, 7], [-196, -196, 60, 28, 50, 9], [190, -200, 60, 28, 46, 1]].forEach((m, i) => mound(F, m, { group: 3, ...pal(['#3ca484', '#2e9078', '#48b28c', '#34987e', '#52ba94'][i % 5], '#1e546e'), type: K.needle, edge: .8 }, 26)); F.disc([0, -36, -240], 420, 30, { group: 3, ...pal('#8fb4f4', '#5a80dc'), edge: 0 }, [1, 0, 0], [0, 0, -1]); up(F.pack(), null, null, true)
      const D = new Mesh(), R = rng(17); for (let i = 0; i < 40; i++) { const k = i / 40, z = -84 - 78 * k, x = (((i * .618) % 1) * 2 - 1) * (30 + abs(z) * .62), s = 5.6 + 3 * R() + 3.4 * k, id = newId(), y = -13 + 5 * k + 2.4 * R(); for (let j = 0; j < 7; j++) { const a = PI * (j - .25) / 5.5, c = j < 6 ? s * (.5 + .24 * R()) : s * 1.1; lump(D, x + (j < 6 ? cos(a) * s * 1.75 : 0), y + (j < 6 ? sin(a) * s * .72 : -.1 * s), z + (R() - .5) * 2, j < 6 ? c : s * 1.8, c * .9, c, i * 7 + j, { group: 3, ...pal('#ffffff', ['#c4d2ff', '#ffd0dc', '#b4dcff'][i % 3]), type: K.cloud, id, edge: .8 }, .05, 12) } } up(D.pack(), null, null, true)
    }
  },
  hits: [
    { step: 330, g: 0, dive: 2, leave: 8.2, from: [2, 2.6, 2.4], way: [[1.6, 6.4, -5], [.9, 8.8, -12]], land: mlHUMP, core: q => carry(MATTERHORN.acts.head(q).pose, placed([0, .8, 1.44], mlYAK)), burstAt: [[-2.9, 6.4, -22.4]], mid: [mlYAK.x, 0, mlYAK.z], floor: .2, dry: 1, r0: 6, grow: 84, rate: 2.2, knock: 1.7, quake: 1.3, r: 5.4, n: 300, petals: 50, hole: 1.2, pour: [mlTo(-8.4, .4, -16.5, .7), mlTo(6.9, .3, -16, 1.1), mlTo(-9.4, 5, -25, .5), mlTo(5.6, 11, -25, .4), mlTo(-6.4, 11, -25, .35), mlTo(9.6, 4, -25, .8)], cols: ['#ffd84a', '#ffffff', '#ff4248', '#58d868', '#48a4f8'] },
    { step: 336, g: 1, dive: 2, leave: 5.1, from: mlHUMP, way: [[5, 16, -50], [-3, 58, -130], [6, 128, -230]], land: V.add(mlTOP, [0, 8, 10]), core: q => { const { a, w } = q.hs[1]; return [mlTOP[0], mlTOP[1] - (a < 0 ? 10 * ss(-.9, -.35, a) + 4.4 * w : 0) - 6, mlTOP[2] + 6] }, mid: mlTOP, floor: 0, grow: 0, rate: 2, knock: 2, quake: 1.4, ring: 40, r: 74, n: 520, petals: 70, blow: [.1, .3, 0], fat: 1.15, pour: [mlTo(-58, 104, -292, .5), mlTo(56, 100, -292, .5), mlTo(-24, 66, -250, .75), mlTo(28, 60, -246, .7), mlTo(-92, 58, -262, .8), mlTo(96, 60, -262, .8)], cols: ['#ffb01f', '#ffe04a', '#ff7a2a', '#ffffff', '#ff9ab0'] },
    { step: 346, g: 3, dive: 2, leave: 8.6, from: V.add(mlTOP, [0, 8, 10]), way: [[52, 212, -430], [112, 220, -640]], core: () => mlSUN, glint: [1.7, .8], ring: 42, mid: [0, 0, -130], grow: 2800, rate: 2.2, knock: 1.8, r: 34, n: 820, petals: 90, far: 74, cols: ['#ffd84a', '#ff9a5a', '#ffffff', '#ffb0b8', '#7fd0ff'] },
    thruHit(ML_FLAG, 2.4, 352, ['#ec2c34', '#ffffff', '#ffd84a', '#ff5a62', '#7fd0ff'], { from: [32, 63, -173], way: [[16, 33, -110]], tail: .3, r: 2.5, floor: .3, pour: [[-3.2, 1.7, .5], [2.5, 2.7, .62], [-2.7, -1.8, .3], [3.4, -.8, .42], [-.6, 3.3, .7], [1.2, -2.6, .22]].map(([x, y, k]) => mlTo(ML_FLAG[0] + x, ML_FLAG[1] + y, ML_FLAG[2] + .5, k)) })]
}


/* ==================== 十、印度·泰姬陵：排灯节鎏金莲灯亭、白色大理石圣殿与金色圣焰 ==================== */
const LS_IN = [38, 9.8, 13.2], LS_FIRE = [51.4, 3.9, -78.6], LS_SPOT = { x: 33.8, y: .9, z: -18, ry: .3, s: 1 }, LS_WHEEL = [LS_SPOT.x, LS_SPOT.y, LS_SPOT.z], LS_FOOT = [26, 1, -104]
const LS_GOLD = pal('#ffd84e', '#dc901e'), LS_RED = pal('#df664c', '#982c38'), LS_DEEP = pal('#a83242', '#641832'), LS_WHITE = pal('#fffdf8', '#d4ddf4'), LS_TEAL = pal('#22b8b4', '#12708c'), LS_WOOD = pal('#d45434', '#8a2630')
const lsTo = (x, y, z, k) => Object.assign([x, y, z], { k })
const LS_CORE0 = placed([0, 2.9, 2.7], LS_SPOT), LS_LINE = thread([[37.4, 3.2, -6.5], [36.2, 3.2, -10.6], LS_CORE0, [39.2, 3.2, -18.4], [37.4, 2.9, -28], [34.4, 2.9, -38.5], [31.5, 2.9, -50], [29, 2.9, -61.5], [27.5, 2.9, -73], [26.5, 2.9, -84.5], [26, 7, -102],
  [31.5, 9.6, -108], [16, 15.6, -114], [30, 21.6, -118], [26, 27.5, -120], [26, 46, -122], [26, 64, -126], [30, 60, -152], [36, 41, -187]], [2, 10, 18])
const lsNear = (r, p) => { let b = 0, d = 1e9; for (let i = 0; i <= 160; i++) { const e = hypot(...V.sub(r.at(i / 160), p)); if (e < d) { d = e; b = i / 160 } } return b }
const LS_LEG = [0, 1, 2].map(j => { const g = LS_LINE.leg(j); return route([g.from, ...g.way, g.land]) }), LS_ROOF = lsNear(LS_LEG[2], [26, 64, -126])
function lsLamp (M, o) { // 印度排灯节鎏金铜油灯 (Diya Pedestal)
  M.lathe([[.02, 0], [.44, .02], [.46, .1], [.2, .24], [.13, .5], [.2, .62], [.13, .74], [.36, .98], [.52, 1.24], [.56, 1.44], [.48, 1.46], [.46, 1.36], [.02, 1.34]], 16, { ...o, ...LS_GOLD, type: K.gilt })
}
const lsSpin = (c, a) => { const C = cos(a), S = sin(a); return new Float32Array([C, 0, -S, 0, 0, 1, 0, 0, S, 0, C, 0, c[0] - C * c[0] - S * c[2], 0, c[2] + S * c[0] - C * c[2], 1]) }
function tajWheel (M, o, fine) { // 排灯节鎏金莲花转灯：上下莲瓣、孔雀蓝宝石纹饰、镂空金灯笼
  const G = { ...o, ...LS_GOLD, type: K.gilt }, T = { ...o, ...LS_TEAL }, R = { ...o, ...LS_RED }, n = fine ? 40 : 18
  M.lathe([[.4, -.4], [.4, 0], [2.2, .04], [2.56, .18], [2.56, .5], [2.3, .64], [2.26, .68, T], [2.26, 1.04], [2.36, 1.08, G], [2.36, 1.24], [2.24, 1.32], [2.24, 4.1], [2.36, 4.18], [2.36, 4.34], [2.26, 4.38, T], [2.26, 4.74], [2.32, 4.78, G], [2.64, 4.92], [2.64, 5.2], [2.2, 5.42], [1.1, 5.95], [.5, 6.15], [.42, 6.5], [.64, 6.74], [.5, 7.05], [.12, 7.5], [.02, 7.8]], n, G)
  const ring = fine ? 22 : 12, at = (t, r, y) => [sin(t) * r, y, cos(t) * r]
  for (let i = 0; i < ring; i++) { const t = i / ring * TAU, h = PI / ring * .92, out = [sin(t), 0, cos(t)]; for (const [y, s] of [[1.32, 1], [4.1, -1]]) M.poly([at(t - h, 2.3, y), at(t + h, 2.3, y), at(t + h * .9, 2.34, y + s * .34), at(t, 2.4, y + s * .62), at(t - h * .9, 2.34, y + s * .34)], { ...G, ...(i % 2 ? pal('#ffe88a', '#f0b03a') : {}), id: newId(), edge: .8 }, null, out) }
  const N = fine ? 8 : 6, k = fine ? 20 : 10; for (let i = 0; i < N; i++) {
    const t = i / N * TAU, side = [cos(t), 0, -sin(t)], c = y => at(t, 2.36, y)
    M.disc(c(2.71), .62, k, i % 2 ? T : R, side); M.ring(c(2.71), .68, .085, G, side, [0, 1, 0], k, fine ? 6 : 4)
    if (fine) M.ball(...c(2.71), .22, 10, { ...o, ...pal('#fff4b4', '#ffc83a'), type: K.glow })
  }
}
function tajMinaret (M, x, y0, z, H, o) { // 泰姬陵标志性修长白色大理石宣礼塔（三层石环阳台 + 顶层圆顶小亭 Chhatri）
  const W = { ...o, ...LS_WHITE, type: K.ashlar, cell: [8, 12] }, T = { ...o, ...LS_WHITE }, G = { ...o, ...LS_GOLD, type: K.gilt }
  M.lathe([[2.65, y0], [2.45, y0 + 2.2, T], [2.15, y0 + 2.5, W], [1.65, y0 + H]], 14, W, x, z)
  for (const frac of [.34, .66, .95]) { const by = y0 + H * frac, r = mix(2.15, 1.65, frac); M.lathe([[r, by - .4], [r + .65, by, T], [r + .65, by + .55], [r, by + .6]], 14, T, x, z) }
  const ty = y0 + H + .5
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.tube([[x + cos(a) * 1.25, ty, z + sin(a) * 1.25], [x + cos(a) * 1.25, ty + 2.6, z + sin(a) * 1.25]], .16, 6, T) }
  M.lathe(onion(1.75, 2.7).map(([r, y]) => [r, ty + 2.5 + y]), 16, T, x, z)
  M.lathe([[.16, ty + 5.1], [.28, ty + 5.4], [.04, ty + 6.4]], 8, G, x, z)
}
function tajChhatri (M, x, y0, z, r, h, o) { // 泰姬陵屋顶四角白色大理石穹顶小亭
  const W = { ...o, ...LS_WHITE }, G = { ...o, ...LS_GOLD, type: K.gilt }
  M.lathe([[r * 1.05, y0], [r * 1.05, y0 + .7]], 12, W, x, z)
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.tube([[x + cos(a) * r * .86, y0 + .7, z + sin(a) * r * .86], [x + cos(a) * r * .86, y0 + h, z + sin(a) * r * .86]], .24, 6, W) }
  M.lathe([[r * 1.08, y0 + h], [r * 1.15, y0 + h + .55], [r * .95, y0 + h + .8]], 16, W, x, z)
  M.lathe(onion(r * 1.06, r * 1.65).map(([rr, yy]) => [rr, y0 + h + .75 + yy]), 18, W, x, z)
  M.lathe([[.18, y0 + h + .75 + r * 1.65], [.32, y0 + h + 1.15 + r * 1.65], [.04, y0 + h + 2.4 + r * 1.65]], 8, G, x, z)
}
function tajMosque (M, o) { // 泰姬陵广场两侧对称的红砂岩莫卧儿清真寺配殿 (Jawab / Mosque)
  const R = { ...o, ...LS_RED, type: K.ashlar, cell: [1.8, .9] }, W = { ...o, ...LS_WHITE }, D = { ...o, ...pal('#3a1c30', '#201022') }, G = { ...o, ...LS_GOLD, type: K.gilt }
  M.slab(-11, -1, -7, 11, 1.5, 7, W).slab(-9.8, 1.5, -5.8, 9.8, 12.2, 5.8, R).slab(-10.2, 12.2, -6.2, 10.2, 13.1, 6.2, W)
  M.slab(-4.2, 1.5, 5.6, 4.2, 14.8, 6.3, R).slab(-4.5, 14.8, 5.5, 4.5, 15.5, 6.4, W)
  for (const [ax, aw, ah] of [[0, 2.5, 9.2], [-6.6, 1.6, 6.8], [6.6, 1.6, 6.8]]) M.poly([[ax - aw, 1.6, 6.36], [ax + aw, 1.6, 6.36], [ax + aw, ah * .7, 6.36], [ax, ah, 6.36], [ax - aw, ah * .7, 6.36]], D, null, [0, 0, 1])
  M.lathe(onion(4.4, 7.6).map(([r, y]) => [r, 13 + y]), 22, W, 0, 0)
  for (const s of [-1, 1]) M.lathe(onion(2.2, 4.2).map(([r, y]) => [r, 13 + y]), 16, W, s * 6.5, 0)
  M.lathe([[.22, 20.5], [.36, 21.1], [.05, 22.8]], 8, G, 0, 0)
}
const lsSlope = y => -106 - y * .78, LS_STEPS = [[28, 0], [38, 5.4], [14, 11.6], [35, 17.4], [26, 21.6]]
function lsStair (M, i, o) {
  const [xa, ya] = LS_STEPS[i], [xb, yb] = LS_STEPS[i + 1], f = (d0, d1, z) => [[xa, ya + d0, lsSlope(ya) + z], [xb, yb + d0, lsSlope(yb) + z], [xb, yb + d1, lsSlope(yb) + z], [xa, ya + d1, lsSlope(ya) + z]]
  M.poly(f(-4.4, 1.3, .3), { ...o, ...LS_WHITE }, null, [0, .1, 1]); M.poly(f(1.3, 2.05, .44), { ...o, ...LS_GOLD, type: K.gilt }, null, [0, .1, 1]); M.poly([[xa, ya + .1, lsSlope(ya) + .2], [xb, yb + .1, lsSlope(yb) + .2], [xb, yb + .1, lsSlope(yb) - 3], [xa, ya + .1, lsSlope(ya) - 3]], { ...o, ...pal('#f4e6d2', '#c8b4a8') }, null, [0, 1, 0])
  M.slab(xb - 2.3, yb - 6, lsSlope(yb) - 3.7, xb + 2.3, yb + 2.7, lsSlope(yb) + 1.3, { ...o, ...LS_WHITE })
}
const LS_TIER = [[0, []], [20, [0]], [20, [0]], [28, [0, 1]], [52, [0, 1, 3]]], LS_TALL = [20, 8, 20, 24, 9], TAJ_X = 26
const lsRise = (q, i) => {
  const { a, w } = q.hs[1], tall = k => { const b = a - k * .045; return a < 0 ? 1 - .05 * ss(-.95, -.4, a) - .15 * w : b <= 0 ? .8 : 1 + exp(-b * 5) * (.2 * sin(b * 17) - .2 * cos(b * 17)) }, [base, under] = LS_TIER[i], y = tall(i), x = a < 0 ? 1 + .06 * w : 1 - .05 * kick(a - i * .045, 5.2, 15), d = under.reduce((n, k) => n + (tall(k) - 1) * LS_TALL[k], 0)
  return { pose: posed([TAJ_X, base, -120], 0, { s: [x, y, 1], d: [a < 0 ? .22 * shiver(a, w) : 0, d, 0] }), core: [...LS_FOOT, a < 0 ? 13 * w : 13 + 95 * (1 - exp(-a * 3.8))], heat: a < 0 ? .8 * w : .5 * exp(-a * 5), hot: [LS_FOOT[0], 5, LS_FOOT[2], 11], str: a < 0 ? 1 : undefined, pop: .45 }
}
const TAJMAHAL = {
  step: 352, sway: () => .3,
  sky: ['#fffdf0', '#ffe48a', '#ffb898', '#8ad2ff', '#3282ea', '#1844b8'].map(rgb), spread: 1.12, sunDir: V.norm([-.42, .62, .6]), key: [1.18, 1.04, .84], shade: [.72, .78, 1.06], glow: rgb('#ffeab2'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [70, 460], haze: [...rgb('#ffe4d4'), .0007], shadow: { c: [26, 14, -72], r: 88, h: 78, d: 210 },
  disc: (t, q) => { const a = q.hs[2].a; return a < 0 ? [-.19, .17 + .03 * q.hs[2].w, .07] : [mix(-.19, -.2, clamp(a / .3)), mix(.19, .585, outBack(clamp(a / .45), 1.7)), .078 * (1 + .5 * spring(a, 6, 16))] },
  cam: glide([...thruRows(LS_IN, 2.4, 0, -1, .75), [1, 38, 9.8, 9.6, -.7, -.9, 86], [1.3, 38.2, 9.7, 5.2, -3, -2.2, 85.5], [1.63, 38.8, 9.5, -.6, -6.4, -3, 85], [2.1, 40.4, 8.8, -10, -9.8, 2, 85], [2.61, 41.8, 8.3, -21, -11.4, 6.4, 85],
    [3.1, 43.2, 8.1, -32.4, -12.4, 7.6, 85], [3.5, 44.6, 7.6, -42.6, -13.2, 7.6, 85], [3.9, 46.2, 6.8, -51.4, -13.4, 6.8, 85], [4.28, 48.2, 5.8, -58.2, -11.6, 5.2, 85], [4.65, 50.6, 4.6, -63.8, -4.6, 2.4, 86], [4.92, 51.3, 4.1, -67.4, -1.2, .9, 86], [5.217, 51.4, 3.9, -70.9, 0, 0, 86], [5.64, 51.4, 3.9, -75.6, 0, 0, 86], [6, 51.4, 3.9, -78, 0, 0, 86]], -99, .07),
  acts: {
    big: q => { const { a, w } = q.hs[0], th = a < 0 ? .3 * ss(-1.1, -.35, a) + 1.05 * w * w + .05 * shiver(a, w) : 1.35 - 17 * (1 - exp(-a * 1.3)), k = kick(a, 5.5, 16), sq = a < 0 ? .04 * ss(-.95, -.4, a) + .12 * w : 0; return { pose: times(posed(LS_WHEEL, LS_SPOT.ry, { s: [1 + sq * .6 + .06 * k, 1 - sq + .1 * k, 1 + sq * .6 + .06 * k], d: [a < 0 ? .06 * shiver(a, w) : 0, 0, 0] }), lsSpin(LS_WHEEL, th)), core: [LS_WHEEL[0], LS_WHEEL[1] + 3, LS_WHEEL[2], a < 0 ? 4.4 * w : 4.4 + 40 * (1 - exp(-a * 9))], heat: a < 0 ? .6 * w : .5 * exp(-a * 6), hot: [...LS_CORE0, 2.6], str: a < 0 ? 1 : undefined, pop: .35 } },
    lamp: (q, m) => { const b = passed(q, m.k, m.at); return { core: [...m.c, b < 0 ? 0 : 5 * (1 - exp(-b * 12))], heat: b < 0 ? 0 : .5 * exp(-b * 4), hot: [m.c[0], m.c[1] + 1.3 * m.s, m.c[2], 1.6 * m.s], str: 1, pop: .5 } },
    lit: (q, m) => { const b = passed(q, m.k, m.at); if (b < 0) return { gone: 1 }; const f = 1 + .08 * sin(q.wall * 13 + m.i * 2) + .05 * sin(q.wall * 23 + m.i), g = outBack(clamp(b / .14), 2.6); return { pose: posed([m.c[0], m.c[1] + 1.2 * m.s, m.c[2]], 0, { s: [g / sqrt(f), g * f * (1 + .5 * exp(-b * 6)), g / sqrt(f)] }), core: [...m.c, 99], str: 1, pop: 1 } },
    flag: (q, m) => mlBannerIn(q, m),
    last: q => { const { a, w, str } = q.hs[3]; return { core: [...LS_FIRE, a < 0 ? 2 * w : 2 + 30 * (1 - exp(-a * 5))], heat: a < 0 ? .7 * w : .5, hot: [...LS_FIRE, 2.2], str: a < 0 ? 1 : str, pop: .5 } },
    fire: q => { const { a, w, str } = q.hs[3]; if (a < 0 && w <= 0) return { gone: 1 }; const f = 1 + .07 * sin(q.wall * 21) + .04 * sin(q.wall * 33), up_ = a < 0 ? .36 * w * f : .36 + 9.6 * ss(0, .36, a), out = a < 0 ? .34 * w / f : .34 + 9 * ss(.03, .4, a); return { pose: posed(LS_FIRE, 0, { s: [out, up_, a < 0 ? .4 * w : .4 + 1.3 * ss(0, .38, a)], d: [0, -.42 * (1 - ss(0, .22, max(0, a))), 0] }), core: [...LS_FIRE, 1e4], str: a < 0 ? 1 : str } },
    foot: q => lsRise(q, 0), low: q => lsRise(q, 1), mid: q => lsRise(q, 2), red: q => lsRise(q, 3), gold: q => { const b = passed(q, 2, LS_ROOF); return { ...lsRise(q, 4), core: [TAJ_X, 60, -130, b < 0 ? 0 : 48 * (1 - exp(-b * 7))], heat: b < 0 ? 0 : .65 * exp(-b * 4), hot: [TAJ_X, 62, -128, 12], str: 1 } }
  },
  build (up) {
    if (typeof mlBanner === 'function') mlBanner(up, LS_IN, 'flag')
    { // 最后一盏巨型排灯铜盏与三层跃动金焰
      const M = new Mesh(), F = new Mesh(), k = c => V.mul(rgb(c), .8); M.push(LS_FIRE[0], 0, LS_FIRE[2], .4, 2.2); lsLamp(M, { group: 5 }); M.pop(); up(M.pack(), 'last')
      ;[['#ff7a2e', '#ff5226', 1, 1], ['#ffa632', '#ff7a28', .84, .87], ['#ffe66c', '#ffd048', .7, .74]].forEach(([a, b, r, h], i) => { const f = tear(.8 * r, 2.4 * h, i * 2); F.grid(26, 20, (u, v) => { const p = f(u, v); return [LS_FIRE[0] + p[0], LS_FIRE[1] - .8 * h + p[1], LS_FIRE[2] + p[2] * .6 + i * .3] }, { group: 5, a: k(a), b: k(b), type: K.glow, edge: i < 2 ? .7 : .4 }, true, null, (u, v) => [.03 + .06 * u, v]) }); up(F.pack(), 'fire', null, true)
    }
    { // 莫卧儿红砂岩与白大理石拼花广场（柔和暖砂岩不刺眼）+ 倒影水池水道
      const M = new Mesh(), G = pal('#e4c09e', '#be8a74'), sheet = (z0, z1, w, g) => M.poly([[-w, 0, z0], [w, 0, z0], [w, 0, z1], [-w, 0, z1]], { group: g, ...G, type: K.ashlar, edge: 0, id: 77 }, [[-w / 2.4, -z0 / 2.4], [w / 2.4, -z0 / 2.4], [w / 2.4, -z1 / 2.4], [-w / 2.4, -z1 / 2.4]], [0, 1, 0]); sheet(40, -40, 160, 0); sheet(-40, -170, 260, 1); sheet(-170, -900, 1100, 3)
      // 泰姬陵正前方标志性的长条大理石镜面水池 (Charbagh Reflecting Pool，与 TAJ_X = 26 严格中轴对齐！)
      M.poly([[TAJ_X - 4.4, .08, -28], [TAJ_X + 4.4, .08, -28], [TAJ_X + 4.4, .08, -118], [TAJ_X - 4.4, .08, -118]], { group: 1, ...pal('#48c8e8', '#1876c4'), edge: .4 }, null, [0, 1, 0])
      for (const s of [-1, 1]) M.slab(TAJ_X + s * 4.4 - .5, 0, -118, TAJ_X + s * 4.4 + .5, .45, -28, { group: 1, ...LS_WHITE })
      up(M.pack())
    }
    { // 排灯节鎏金莲花转灯 + 白大理石莫卧儿圆顶亭
      const o = { group: 0 }, B = new Mesh(), F = new Mesh(), at = [{ x: LS_WHEEL[0], y: LS_WHEEL[1], z: LS_WHEEL[2], ry: LS_SPOT.ry }], W_ = { ...o, ...LS_WHITE }, G = { ...o, ...LS_GOLD, type: K.gilt }
      tajWheel(B, o, true); up(B.pack(at), 'big')
      F.lathe([[3.9, -.9], [3.9, -.55], [3.4, -.5], [3.4, -.1], [3.1, -.06], [.4, -.04]], 8, W_); F.tube([[0, 7.6, 0], [0, 9.2, 0]], .16, 8, G)
      for (const s of [1, -1]) { F.lathe([[.44, -.9], [.44, -.3], [.32, -.2], [.28, 8.2], [.44, 8.55]], 12, W_, s * 3.7, 0); F.slab(s * 3.7 - .9, 8.55, -.42, s * 3.7 + .9, 8.92, .42, { ...o, ...LS_TEAL }) }
      F.slab(-4.8, 8.9, -.65, 4.8, 9.55, .65, W_).slab(-5.1, 9.55, -.85, 5.1, 9.95, .85, G)
      F.lathe(onion(3.4, 4.4).map(([r, y]) => [r, 9.9 + y]), 24, W_, 0, 0)
      F.lathe([[.24, 14.2], [.42, 14.7], [.05, 16.0]], 10, G, 0, 0); up(F.pack(at))
    }
    { // 泰姬陵五重跃升圣殿（中轴严格对齐相机视线 TAJ_X = 26, z = -126，主穹顶+中央尖拱+4座宣礼塔+双红砂岩配殿+倒影池完整对称入画！）
      const o = { group: 1 }, H = new Mesh(), F = new Mesh(), L = new Mesh(), D = new Mesh(), R = new Mesh(), G = new Mesh(), W = { ...o, ...LS_WHITE, type: K.ashlar, cell: [2, 1] }, WP = { ...o, ...LS_WHITE }, DARK = { ...o, ...pal('#3a2444', '#201430') }, TEAL = { ...o, ...LS_TEAL }, AU = { ...o, ...LS_GOLD, type: K.gilt }, cx = TAJ_X
      // Tier 0 (foot): 宽阔红砂岩基座与纯白大理石大露台 + 之字形登殿石阶
      H.slab(cx - 28, -2, -148, cx + 28, 8, -118, { ...o, ...LS_RED, type: K.ashlar, cell: [2.2, 1.1] })
      H.slab(cx - 25.5, 8, -146, cx + 25.5, 20, -120, W).slab(cx - 26, 19.6, -146.6, cx + 26, 20.6, -119.4, WP)
      up(H.pack(), 'foot'); for (let i = 0; i < 4; i++) lsStair(F, i, o); up(F.pack(), 'foot')
      // Tier 1 (low): 泰姬陵左右两侧双层尖拱白大理石翼楼 + 四角修长宣礼塔！
      for (const s of [-1, 1]) {
        L.slab(cx + s * 12.2 - 5.6, 20, -138, cx + s * 12.2 + 5.6, 37.2, -123.5, W)
        L.slab(cx + s * 12.2 - 5.9, 37.2, -138.4, cx + s * 12.2 + 5.9, 38.1, -123.1, WP)
        for (const ay of [20.5, 29.2]) for (const dx of [-2.6, 2.6]) { const ax = cx + s * 12.2 + dx; L.poly([[ax - 1.35, ay, -123.4], [ax + 1.35, ay, -123.4], [ax + 1.35, ay + 5.0, -123.4], [ax, ay + 6.9, -123.4], [ax - 1.35, ay + 5.0, -123.4]], DARK, null, [0, 0, 1]) }
        tajMinaret(L, cx + s * 22.6, 20, -122.5, 26.5, o)
        tajMinaret(L, cx + s * 22.6, 20, -143.5, 23.5, o)
      }
      up(L.pack(), 'low')
      // Tier 2 (mid): 中央高耸方正莫卧儿大门楼 (Pishtaq) 与巨型尖拱凹壁
      D.slab(cx - 7.8, 20, -140, cx + 7.8, 43.0, -122.2, W).slab(cx - 8.2, 43.0, -140.4, cx + 8.2, 44.1, -121.8, WP)
      D.slab(cx - 7.5, 41.6, -122.1, cx + 7.5, 42.7, -121.9, TEAL)
      for (const s of [-1, 1]) { D.slab(cx + s * 7.4 - .32, 20, -122.1, cx + s * 7.4 + .32, 42.6, -121.9, TEAL); D.lathe([[.46, 44.0], [.52, 47.2], [.1, 48.6]], 8, AU, cx + s * 7.4, -122.2) }
      D.poly([[cx - 4.8, 20.2, -122.05], [cx + 4.8, 20.2, -122.05], [cx + 4.8, 33.2, -122.05], [cx, 39.6, -122.05], [cx - 4.8, 33.2, -122.05]], DARK, null, [0, 0, 1])
      D.poly([[cx - 2.2, 20.4, -121.9], [cx + 2.2, 20.4, -121.9], [cx + 2.2, 25.4, -121.9], [cx, 27.6, -121.9], [cx - 2.2, 25.4, -121.9]], { ...o, ...pal('#ffd878', '#e6943a'), type: K.glow }, null, [0, 0, 1])
      up(D.pack(), 'mid')
      // Tier 3 (red): 上层中央圆柱白大理石穹顶鼓座 + 四座对称角亭 (Chhatri)
      R.lathe([[8.6, 38], [8.6, 51.6, W], [9.1, 52.2, WP]], 30, W, cx, -131.5)
      for (const s of [-1, 1]) { tajChhatri(R, cx + s * 11.8, 38.2, -127.5, 2.8, 4.2, o); tajChhatri(R, cx + s * 11.8, 38.2, -137.5, 2.6, 3.8, o) }
      up(R.pack(), 'red')
      // Tier 4 (gold): 举世闻名的泰姬陵珍珠白巨型洋葱穹顶 + 倒莲花金尖 (Kalasha Finial)！
      G.lathe(onion(9.8, 18.2).map(([r, y]) => [r, 51.8 + y]), 32, { ...o, ...pal('#ffffff', '#dce8ff'), type: K.flute, cell: [24, 1] }, cx, -131.5)
      G.lathe([[1.5, 69.5], [.85, 70.5], [1.15, 71.1], [.48, 72.0], [.85, 72.6], [.32, 73.4], [.05, 75.6]], 14, AU, cx, -131.5)
      up(G.pack(), 'gold')
      // 广场两侧红砂岩莫卧儿清真寺配殿 + 莫卧儿花园翠柏树排（围绕水池对称展开）
      const V_ = new Mesh(); tajMosque(V_, o); up(V_.pack([{ x: cx - 34, y: 0, z: -112, ry: .48, s: .78 }, { x: cx + 34, y: 0, z: -112, ry: -.48, s: .78 }]))
      const T = [['#38a85c', '#145a46'], ['#4cc468', '#1d724c']].map((c, i) => { const B = new Mesh(); B.tube([[0, -.3, 0], [0, 1.5, 0]], .2, 6, { ...o, ...pal('#8a5238', '#522c2c') }, .12); lump(B, 0, 5.2, 0, 1.15, 4.4, 1.15, i + 3, { ...o, ...pal(...c), type: K.needle }, .08, 12); return B })
      const put = [[], []]; for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; put[i >> 1 & 1].push({ x: cx + s * 7.2, y: 0, z: -32 - (i >> 1) * 9.5, s: .85 + .15 * (i % 3), ry: i }) }
      T.forEach((B, i) => up(B.pack(put[i])))
    }
    { const M = new Mesh(); [[-330, -760, 190, 80, 108, 2], [70, -900, 260, 90, 120, 5], [390, -780, 200, 80, 114, 8]].forEach(m => mound(M, m, { group: 3, ...pal('#ffe8e0', '#9682ce'), edge: .6 }, 26)); up(M.pack(), null, null, true) }
    { // 一路排灯铜盏：绕过鎏金莲灯亭，沿镜面水池和白大理石台阶一路点亮至泰姬陵洋葱金顶！
      const put = [], a = LS_LINE.at(1) / LS_LINE.len, b = LS_LINE.at(2) / LS_LINE.len, z = LS_LINE.at(10) / LS_LINE.len; for (let i = 0; i < 15; i++) { const u = mix(a, z * .985, i / 14), p = LS_LINE.route.at(u); if (abs(u - b) < .012) continue; put.push({ c: [p[0] + (u < b ? .6 : 0), 0, p[2] + (abs(u - b) < .02 ? .8 : 0)], k: u < b ? 0 : 1, s: 1.12 }) }
      for (let i = 0; i < 4; i++) { const [xa, ya] = LS_STEPS[i], [xb, yb] = LS_STEPS[i + 1], xm = (xa + xb) / 2, ym = (ya + yb) / 2; put.push({ c: [xm, ym + 2.05, lsSlope(ym) + .4], k: 2, s: 1.5 }, { c: [xb, yb + 3.1, lsSlope(yb) - .4], k: 2, s: 1.7 }) }
      put.forEach((m, i) => { const M = new Mesh(), F = new Mesh(); m.i = i; m.at = m.k === 2 ? mix(.02, LS_ROOF * .62, (i - put.length + 8) / 7) : lsNear(LS_LEG[m.k], [m.c[0], 2.9, m.c[2]]); M.push(...m.c, i * .7, m.s); lsLamp(M, { group: 1 }); M.pop(); up(M.pack(), 'lamp', m); F.push(m.c[0], m.c[1] + 1.2 * m.s, m.c[2], 0, m.s * .9); flame(F, 0, .1, 0, .5, 1.9, { group: 1 }); F.pop(); up(F.pack(), 'lit', m, true) })
    }
  },
  hits: [
    { step: 362, g: 0, dive: 2, leave: 7.1, ...LS_LINE.leg(0), core: () => LS_CORE0, burstAt: [placed([0, 7.5, .9], LS_SPOT)], mid: LS_WHEEL, floor: .1, r0: 7, grow: 58, rate: 2.2, knock: 1.6, r: 6.2, n: 420, petals: 30, hole: 1, pour: [lsTo(28.6, .2, -10.4, .9), lsTo(37.6, .2, -9.6, .9), lsTo(26.6, 5.6, -17, .5), lsTo(39.4, .2, -17.6, .6), lsTo(32.4, .2, -7.6, .9), lsTo(34.4, 11.6, -16.6, .5)], cols: ['#ffd84e', '#ff7a28', '#22d0c8', '#ffffff', '#ff4a68'] },
    { step: 368, g: 1, dive: 2, leave: 5.1, ...LS_LINE.leg(1), core: q => { const { a, w } = q.hs[1]; return [TAJ_X, 7.2 - .8 * w * (a < 0), -102] }, mid: LS_FOOT, floor: .1, r0: 15, grow: 175, rate: 2.4, breath: 4, knock: 2, quake: 1.4, r: 15, n: 460, petals: 60, fat: .9, pour: [lsTo(TAJ_X - 19, 34, -124, .5), lsTo(TAJ_X - 6, 54, -126, .35), lsTo(TAJ_X + 8, 54, -126, .35), lsTo(TAJ_X + 21, 34, -124, .5), lsTo(TAJ_X - 24, 5, -104, .8), lsTo(TAJ_X + 24, 5, -104, .8), lsTo(TAJ_X - 9, .2, -84, .9), lsTo(TAJ_X + 11, .2, -84, .9)], blow: [0, .5, 0], cols: ['#ffffff', '#ffd64e', '#ff8a5a', '#22c8c0', '#fff4d4'] },
    { step: 378, g: 3, dive: 2, leave: 8.6, ...LS_LINE.leg(2), core: () => [-121.8, 239.6, -967.5], glint: [1.6, .8], ring: 44, mid: [0, 0, -110], grow: 2900, rate: 2.2, knock: 1.8, r: 34, n: 620, petals: 120, far: 74, cols: ['#ffd83a', '#ff7a4a', '#22c8c0', '#ffffff', '#ff5884'] },
    { step: 384, g: -1, dive: 2, leave: 4.6, from: [26, 88, -186], way: [[40, 40, -126]], land: LS_FIRE, tail: .3, core: () => LS_FIRE, cols: ['#ffd24a', '#ff9a2e', '#fff0b8', '#ff6a2a', '#ffd24a'], r: 3.2, n: 460, petals: 40, floor: .1, hole: .5, knock: 1, door: DOORWAY[384] }]
}

/* ==================== 十一、埃及·吉萨金字塔：撒哈拉沙脊、骆驼、九级跃升大金字塔与狮身人面像 ==================== */
const DH_OUT = [3, 5.35, -72], DH_WET = -.55
const DH_CAMEL = { x: 1.3, y: 0, z: -23, ry: -.92, s: 2.5 }, DH_HALL = { x: 14.5, y: 0, z: -68, ry: -.32, s: .76 }, dhHall = (x, y, z) => placed([x, y, z], DH_HALL)
const DH_SAND = pal('#ffd76c', '#f6a94e'), DH_DEEP = pal('#ffc95c', '#ef9446'), DH_HIP = 1.3, DH_KNEE = .66, DH_FEET = [[.27, .62], [-.27, .62], [.27, -.7], [-.27, -.7]]
const DH_TIER = [4.9, 4.2, 4, 3.8, 3.6, 3.5, 3.3, 3.2, 3.9], DH_FLOOR = DH_TIER.map((_, i) => DH_TIER.slice(0, i).reduce((a, b) => a + b, 0)), GIZA_H = DH_TIER.reduce((a, b) => a + b, 0)
const dhBlob = (M, x, y, z, rx, ry, rz, seed, o, k = .03, seg = 16, fx = 7, fy = 3) => { const w = seed * 1.73; return M.grid(seg, seg >> 1, (u, v) => { const t = u * TAU, b = v * PI - PI / 2, q = 1 + k * (sin(t * 3 + w) + .7 * sin(t * 5 + b * 3 + w * 2)) * cos(b); return [x + cos(t) * cos(b) * rx * q, y + sin(b) * ry * q, z + sin(t) * cos(b) * rz * q] }, o, true, null, (u, v) => [u * fx, v * fy]) }
function dhDune (M, pts, sl, sr, o, foot = 0, n = 44, soft = -1, sides = [-1, 1]) {
  const f = bezier(pts), e = 1 / 500; for (const s of sides) M.grid(n, 9, (u, v) => { const p = f(u), d = V.sub(f(min(1, u + e)), f(max(0, u - e))), l = hypot(d[0], d[2]) || 1, h = max(.03, p[1] - foot), w = h / (s < 0 ? sl : sr) * (1 + .16 * sin(u * 17 + s * 2) * v); return [p[0] - d[2] / l * s * w * v, foot + h * pow(1 - v, s < 0 ? 1.5 : 1.3) - .7 * v, p[2] + d[0] / l * s * w * v] }, { ...o, type: K.sand, id: s === soft && o.id || newId() }); return M
}
const DH_NEAR = [[17, .3, 16], [15, 3, 9.4], [12, 3.9, 3.6], [9.2, 3.8, .4], [5.8, 3.5, -1.5], [3, 3.5, -2.4], [-1.2, 3.4, -3.2], [-6.4, 2.9, -2.6], [-12, 1.6, .8], [-17, .2, 6]], dhNear = bezier(DH_NEAR)
const DH_EDGE = [...[2, 2.5, 3, 3.5, 4].map(i => dhNear(i / 9)), [5.5, 3.5, -4.2], [4.9, 3.2, -7.8], [3.7, 2.5, -11.6], [1.4, 1.5, -15.8], [-1.6, .7, -19.2], [-6.4, 1.6, -23.6], [-6.6, 2.8, -30], [-.6, 3.3, -35.6], [7, 2.9, -39.6], [13, 1.9, -44], [15.4, .8, -50], [10, .8, -49.4], [3.4, .05, -51.8]], DH_LINE = thread(DH_EDGE, [9, 15, 17])
const dhArc = (pts, i) => { const f = bezier(pts), n = 60, x = i / (pts.length - 1) * n; let l = 0, p = f(0); for (let j = 1; j <= x + .5; j++) { const q = f(j / n); l += hypot(...V.sub(q, p)); p = q } return l }
const DH_SUN = [3, 168, -900], DH_LEG = [[...DH_EDGE.slice(2, 10), placed([0, .4, 1.62], DH_CAMEL)], DH_EDGE.slice(9, 16), [...DH_EDGE.slice(15), [3, .1, -58], [3, 6.3, -71.6], [3, 60, -350]]]
function dhFuse (M, o, n = 216, m = 6) {
  const f = bezier(DH_EDGE), P = Array.from({ length: n + 1 }, (_, i) => f(i / n)), L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + hypot(...V.sub(P[i], P[i - 1]))); const k = DH_LINE.len / L[n], a = DH_LINE.at(5), b = DH_LINE.at(9), ix = u => Math.round(u * n), dir = (u, v) => { const i = ix(u), d = V.norm(V.sub(P[min(n, i + 1)], P[max(0, i - 1)])), s = V.norm([-d[2], 0, d[0]]), t = v * TAU; return V.add(V.mul(s, cos(t)), V.mul(V.cross(s, d), sin(t))) }
  return M.grid(n, m, (u, v) => { const i = ix(u), r = mix(.05, .13, ss(a, b, L[i] * k)); return V.add(V.add(P[i], [0, r * .8, 0]), V.mul(dir(u, v), r)) }, o, true, dir, (u, v) => [v, L[ix(u)] * k])
}
const dhPace = (pts, marks) => { const all = dhArc(pts, pts.length - 1), K_ = [[0, 0], ...marks.map(([i, u]) => [u, dhArc(pts, i) / all]), [1, 1]]; return x => { x = clamp(x); let i = 0; while (i < K_.length - 2 && x > K_[i + 1][0]) i++; const a = K_[i], b = K_[i + 1]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)) } }
const dhBurn = q => { const at = [0, 1, 2].map(k => spot(hitOf(q, k), q)), s = DH_LINE.at(2), a = DH_LINE.at(9), b = DH_LINE.at(15); return at[2].u > 0 ? b + at[2].len * at[2].e : at[1].u > 0 ? min(b, a + at[1].len * at[1].e) : at[0].u <= 0 ? 0 : at[0].u >= 1 ? a : min(a, s + at[0].len * at[0].e) }
const dhMoon = (x, z) => min(9.6 - hypot(x - 3, z + 51.3), hypot(x - 3, z + 44.9) - 9.4)
const dhGround = (x, z) => .2 * sin(x * .11 + 2) * sin(z * .13) * ss(14, 30, hypot(x - 3, z + 51)) - clamp(.55 + .5 * dhMoon(x, z), 0, 2.4) - 3 * ss(-60.5, -63, z) * (1 - ss(-80, -84, z)) * (1 - ss(36, 44, abs(x - 3)))
const DH_FAR = [[-34, .4, -171], [-10, 8, -189], [22, 13, -211], [62, 10, -233], [108, .5, -255]], DH_CLOUD = [[-.26, .62, .13, 6], [.27, .74, .14, 11], [.36, .44, .09, 17], [-.38, .4, .09, 27], [-.1, .98, .15, 35]]

function dhCamel (P, o, q = 1) { // 撒哈拉埃及骆驼（带红金埃及织锦鞍毯与铜铃）
  const sg = n => max(6, Math.round(n * q / 2) * 2), F = { ...o, ...pal('#ffbe46', '#e8842a'), type: K.fur }, D = { ...o, ...pal('#d0682c', '#94402c'), type: K.fur }, R = { ...o, ...pal('#f4283c', '#b0103c') }, G = { ...o, ...pal('#ffe05a', '#dc962c'), type: K.gilt }, own = newId(), B = P.B, N = P.N
  const tuft = (M, p, d, l, w, id) => M.tube([p, V.add(p, V.mul(d, l * .55)), V.add(V.add(p, V.mul(d, l)), [0, -l * .2, 0])], w, 5, { ...D, id }, .012)
  dhBlob(B, 0, 1.62, -.02, .47, .46, 1.04, 1, { ...F, id: own }, .015, sg(24)); dhBlob(B, 0, 1.54, .74, .4, .47, .42, 2, { ...F, id: own }, .015, sg(16)); dhBlob(B, 0, 1.66, -.76, .43, .44, .42, 3, { ...F, id: own }, .015, sg(16))
  for (const [z, h, lean] of [[.42, .74, .08], [-.48, .7, -.06]]) { const id = newId(), t0 = newId(); B.grid(sg(18), 8, (u, v) => { const t = u * TAU, r = pow(1 - pow(v, 1.9), .6); return [cos(t) * .32 * r, 1.88 + h * v, z + lean * v + sin(t) * .36 * r] }, { ...F, id }, true, null, (u, v) => [u * 7, v * 3]); for (let i = 0; i < 9 * q; i++) { const t = i * 2.4; tuft(B, [cos(t) * .07, 1.86 + h, z + lean + sin(t) * .08], V.norm([cos(t) * .8, -.55, sin(t) * .8]), .3, .075, t0) } dhBlob(B, 0, 1.86 + h, z + lean, .13, .1, .14, 4, { ...D, id: t0 }, .06, 8) }
  B.tube([[0, 1.74, -1.12], [0, 1.56, -1.3], [0, 1.2, -1.34]], .075, 6, { ...F, id: own }, .04); { const id = newId(); for (let i = 0; i < 4; i++) tuft(B, [0, 1.24, -1.34], V.norm([(i - 1.5) * .12, -1, -.1]), .3, .05, id) }
  B.grid(sg(12), 16, (u, v) => { const f = (v * 2 - 1) * 2.12, k = abs(f), z = mix(-.9, .86, u); return k < PI / 2 ? [sin(f) * .535, 1.64 + cos(f) * .51, z] : [sign(f) * (.535 + .03 * (k - PI / 2)), 1.64 - (k - PI / 2) * .84, z] }, { ...R, type: K.print, cell: [3, 8] })
  for (const s of [1, -1]) { B.tube([[s * .56, 1.18, -.92], [s * .56, 1.18, 0], [s * .56, 1.18, .88]], .045, 6, G); for (let i = 0; i < 8 * q; i++) { const z = mix(-.84, .8, i / (8 * q - 1)); B.tube([[s * .57, 1.17, z], [s * .59, 1.05, z], [s * .59, .93, z]], .035, 5, { ...o, ...(i % 2 ? pal('#ffd84a', '#e0962c') : pal('#f4283c', '#b0103c')) }, .065) } } for (const z of [-.9, .86]) B.tube(Array.from({ length: 13 }, (_, i) => { const f = mix(-2.1, 2.1, i / 12), k = abs(f); return k < PI / 2 ? [sin(f) * .55, 1.64 + cos(f) * .525, z] : [sign(f) * .555, 1.64 - (k - PI / 2) * .84, z] }), .04, 5, G)
  dhBlob(B, 0, 2.17, -.03, .4, .13, .2, 5, { ...o, ...pal('#ffd84a', '#e8942c'), type: K.rope }, 0, sg(14))
  const nid = newId(), spine = [[0, 1.6, .86], [0, 1.44, 1.2], [0, 1.5, 1.52], [0, 1.84, 1.74], [0, 2.26, 1.8], [0, 2.6, 1.86]], at = bezier(spine); N.tube(bezierRow(spine, 11), .29, sg(14), { ...F, id: nid }, .16); { const id = newId(); for (let i = 0; i < 13 * q; i++) { const u = .1 + .82 * i / (13 * q), p = at(u), d = V.norm(V.sub(at(u + .05), at(u - .05))), dn = V.norm([0, -d[2] - .15, d[1] * .9]); for (const x of [-.09, .02, .1]) tuft(N, V.add(p, V.add(V.mul(dn, mix(.18, .09, u)), [x, 0, 0])), V.norm([x * 1.6, -1, .22 * d[1]]), mix(.36, .24, u), .07, id) } }
  dhBlob(N, 0, 2.68, 2, .175, .19, .29, 6, { ...F, id: nid }, .01, sg(16)); dhBlob(N, 0, 2.6, 2.3, .14, .14, .2, 7, { ...F, id: nid }, .01, sg(14)); dhBlob(N, 0, 2.49, 2.3, .11, .07, .16, 8, { ...F, ...pal('#ffd890', '#e8a050') }, .01, sg(12))
  for (const s of [1, -1]) { N.tube([[s * .12, 2.84, 1.86], [s * .2, 2.98, 1.8], [s * .22, 3.06, 1.8]], .06, 6, { ...F, id: newId() }, .015); N.ball(s * .06, 2.63, 2.49, .026, 6, { ...o, ...pal('#7a3428') }); peep(P.O, P.S, [s * .172, 2.76, 2.1], .125, o, V.norm([s * .92, .1, .4]), [.12, 0]) }
  { const id = newId(); for (let i = 0; i < 7 * q; i++) { const t = i * 2.1; tuft(N, [cos(t) * .05, 2.86, 1.9 + sin(t) * .06], V.norm([cos(t) * .5, .5, .4 + sin(t) * .5]), .2, .05, id) } }
  N.ring([0, 2.61, 2.24], .16, .028, R, [1, 0, 0], [0, 1, .15], 14, 5).tube([[.165, 2.62, 2.22], [.185, 2.74, 1.98], [.16, 2.6, 1.78]], .026, 5, R).tube([[-.165, 2.62, 2.22], [-.185, 2.74, 1.98], [-.16, 2.6, 1.78]], .026, 5, R); for (const p of [[0, 2.93, 2.06], [.17, 2.55, 1.8], [-.17, 2.55, 1.8]]) dhBlob(N, ...p, .07, .07, .07, 9, { ...R, type: K.leafy }, .1, 8)
  N.lathe([[.02, 1.22], [.05, 1.2], [.075, 1.12], [.12, 1.02], [.125, .98], [.02, .98]], sg(12), G, 0, 1.5)
  DH_FEET.forEach(([x, z], i) => { const id = newId(), T = P.T[i], L = P.L[i], fr = i < 2; T.tube([[x * .82, DH_HIP + .22, z], [x, DH_HIP - .1, z + .02], [x, DH_KNEE, z]], fr ? .19 : .22, sg(10), { ...F, id }, .115); if (fr) { const t0 = newId(); for (let j = 0; j < 7 * q; j++) { const t = j * 2.3; tuft(T, [x + cos(t) * .13, 1.12 - .04 * (j % 3), z + sin(t) * .13], V.norm([cos(t) * .3, -1, sin(t) * .3]), .3, .065, t0) } } L.tube([[x, DH_KNEE + .03, z], [x, .36, z], [x, .1, z]], .118, sg(10), { ...F, id }, .085); dhBlob(L, x, .08, z + .06, .16, .085, .21, i, { ...F, ...pal('#f0a040', '#b8602c') }, .01, sg(10)) })
}
const dhRise = q => { const { a, w } = q.hs[0], d = max(0, a < 0 ? .78 + .015 * sin(q.t * 5) + .13 * w + .012 * shiver(a, w) : a < .15 ? .91 * exp(-a * 12) * cos(a * 10.4) : a > .46 ? .2 * exp(-(a - .46) * 6.5) * abs(sin((a - .46) * 11)) : 0); return { d, up: a > .09 && a < .46 ? .5 * sin((a - .09) / .37 * PI) : 0, th: Math.acos(clamp((DH_HIP - d) / DH_HIP)) } }
const dhMove = q => { const r = dhRise(q); return [0, (r.up - r.d) * DH_CAMEL.s, 0] }
const dhBody = q => { const { a, w } = q.hs[0], sq = a < 0 ? .13 * w : -.13 * exp(-a * 8) + .08 * kick(a - .46, 6, 14), d = dhMove(q); d[0] = a < 0 ? .09 * shiver(a, w) : 0; return posed(placed([0, 1.3, 0], DH_CAMEL), DH_CAMEL.ry, { s: [1 + .5 * sq, 1 - sq, 1 + .25 * sq], d }) }
const dhNeck = q => { const { a, w } = q.hs[0], nk = a < 0 ? .16 + .2 * ss(-1, -.4, a) + .34 * w + .015 * shiver(a, w) : .7 * exp(-a * 17) - .36 * (1 - exp(-a * 17)) * spring(a, 4, 11); return times(dhBody(q), posed(placed([0, 1.6, .9], DH_CAMEL), DH_CAMEL.ry, { rx: nk })) }
const dhThigh = (q, p) => times(posed(placed([0, 1.3, 0], DH_CAMEL), DH_CAMEL.ry, { d: dhMove(q) }), posed(placed([p[0], DH_HIP, p[1]], DH_CAMEL), DH_CAMEL.ry, { rx: -dhRise(q).th }))
const dhGlow = (q, pose) => { const { a, w } = q.hs[0], c = placed([0, 1.75, .1], DH_CAMEL), y = c[1] + dhMove(q)[1]; return { pose, core: [c[0], y, c[2], a < 0 ? 4.6 * w : 4.6 + 40 * (1 - exp(-a * 7))], heat: a < 0 ? .55 * w : .5 * exp(-a * 6), hot: [c[0], y, c[2] + 1.4, 2.8], str: a < 0 ? 1 : undefined, pop: .45 } }

function gizaTier (M, i, o) { // 吉萨胡夫大金字塔的 9 层石块阶梯（最顶第 9 层为闪耀的纯金尖顶 Pyramidion！）
  const y0 = DH_FLOOR[i], h = DH_TIER[i], cz = -6.5, W0 = 13.8 * (1 - y0 / GIZA_H), W1 = 13.8 * (1 - (y0 + h) / GIZA_H), top = i === 8
  const st = { ...o, ...(top ? pal('#fff07a', '#e4981e') : i % 2 ? pal('#ffd46e', '#d68842') : pal('#ffc85a', '#c87c3c')), type: top ? K.gilt : K.ashlar, cell: [max(1.6, W0 * .4), 1.4] }
  const rim = { ...o, ...pal('#ffe8a0', '#d89a52') }
  M.push(0, y0, cz)
  for (let k = 0; k < 4; k++) {
    M.push(0, 0, 0, k * PI / 2)
    if (top) M.poly([[-W0, 0, W0], [W0, 0, W0], [0, h, 0]], st)
    else M.poly([[-W0, 0, W0], [W0, 0, W0], [W1, h, W1], [-W1, h, W1]], st, [[0, 0], [W0 * .7, 0], [W1 * .7, h * .65], [0, h * .65]])
    M.pop()
  }
  if (!top) M.poly([[-W1, h, W1], [W1, h, W1], [W1, h, -W1], [-W1, h, -W1]], rim, null, [0, 1, 0])
  if (i === 0) { // 大金字塔正面标志性人字石拱入口
    M.poly([[-2.4, 0, W0 + .15], [2.4, 0, W0 + .15], [2.4, 3.6, W0 - .55], [0, 4.9, W0 - .82], [-2.4, 3.6, W0 - .55]], { ...o, ...pal('#4a2838', '#261426') }, null, [0, 0, 1])
    M.tube([[-2.8, 3.3, W0 - .3], [0, 5.2, W0 - .75], [2.8, 3.3, W0 - .3]], .42, 6, rim)
  }
  M.pop()
}
function sphinx (M, o) { // 吉萨狮身人面像：卧狮身躯 + 伸展双前爪 + 蓝金条纹法老头巾 (Nemes) + 威严法老像
  const st = { ...o, ...pal('#f6cc78', '#c68248'), type: K.ashlar, cell: [1.8, .9] }, warm = { ...o, ...pal('#ffe094', '#d49050') }, blue = { ...o, ...pal('#2462d4', '#143898') }, gold = { ...o, ...pal('#ffd84a', '#d89220'), type: K.gilt }
  // 阶梯底座与蹲伏雄狮躯干
  M.slab(-5.5, -1, -13, 5.5, 1.4, 14, st)
  M.slab(-4.2, 1.4, -10.5, 4.2, 7.6, 3.8, st)
  lump(M, 0, 6.2, -9.5, 4.0, 3.4, 3.8, 4, st, .05, 14) // 狮臀
  // 向前伸直的两条标志性巨型狮爪
  for (const s of [-1, 1]) { M.slab(s * 3.1 - 1.35, 1.4, 3.2, s * 3.1 + 1.35, 3.8, 13.4, st); lump(M, s * 3.1, 2.5, 13.2, 1.55, 1.3, 1.5, 2, warm, .04, 12) }
  // 胸口法老记功石碑 (Dream Stele)
  M.slab(-1.2, 1.4, 5.8, 1.2, 4.6, 6.5, { ...o, ...pal('#e68a58', '#9e443c') })
  // 法老头部与标志性蓝金宽阔 Nemes 头巾
  M.slab(-4.4, 7.2, .4, 4.4, 12.6, 4.4, blue)
  for (let i = 0; i < 4; i++) M.slab(-4.5, 7.8 + i * 1.2, .35, 4.5, 8.2 + i * 1.2, 4.46, gold)
  M.ball(0, 10.6, 3.4, 2.55, 16, warm)
  M.lathe([[1.4, 12.6], [.4, 13.8]], 8, gold, 0, 4.5) // 额前黄金圣蛇 (Uraeus)
  M.slab(-.45, 7.2, 5.1, .45, 9.2, 5.9, gold) // 法老礼仪胡须
}
function egyptObelisk (M, o) { // 尼罗河绿洲边的古埃及花岗岩方尖碑与莲花石柱廊
  const st = { ...o, ...pal('#f2c896', '#b87654'), type: K.ashlar, cell: [1.6, 1] }, gold = { ...o, ...pal('#ffe262', '#dc9624'), type: K.gilt }, col = { ...o, ...pal('#fae0b4', '#c8946e'), type: K.flute, cell: [10, 1] }
  M.slab(-6.5, -2, -6.5, 6.5, 1.2, 6.5, st)
  // 中央高耸古埃及方尖碑 + 黄金锥尖
  M.poly([[-1.4, 1.2, 1.4], [1.4, 1.2, 1.4], [.9, 15.6, .9], [-.9, 15.6, .9]], st)
  M.poly([[1.4, 1.2, -1.4], [-1.4, 1.2, -1.4], [-.9, 15.6, -.9], [.9, 15.6, -.9]], st)
  M.poly([[1.4, 1.2, 1.4], [1.4, 1.2, -1.4], [.9, 15.6, -.9], [.9, 15.6, .9]], st)
  M.poly([[-1.4, 1.2, -1.4], [-1.4, 1.2, 1.4], [-.9, 15.6, .9], [-.9, 15.6, -.9]], st)
  for (let k = 0; k < 4; k++) { M.push(0, 15.6, 0, k * PI / 2); M.poly([[-.9, 0, .9], [.9, 0, .9], [0, 2.4, 0]], gold); M.pop() }
  // 四根莲花柱头神庙石柱
  for (const sx of [-4.4, 4.4]) for (const sz of [-4.4, 4.4]) { M.lathe([[.85, 1.2], [.72, 7.6, col], [1.25, 8.6, gold], [.95, 9.1]], 12, col, sx, sz) }
}
const dhStack = q => { const { a, w } = q.hs[1], k = DH_TIER.map((_, i) => { if (a < 0) return .36 - .03 * ss(-.98, -.42, a) - .11 * w * w * (3 - 2 * w) + .012 * shiver(a + i * .017, w); const b = a - .021 * i; return b < 0 ? .22 : 1 - .78 * exp(-b * 8.6) * cos(b * 16.5) }); let y = 0; const r = k.map((v, i) => { const s = { y, k: v }; y += DH_TIER[i] * v; return s }); r.top = y; return r }
function dhReeds (M, o) { const R = rng(4); for (let i = 0; i < 9; i++) { const t = i * 2.4, l = 2 + 1.4 * R(), x = cos(t) * .5 * R(), z = sin(t) * .5 * R(), b = [x + cos(t) * .7, l, z + sin(t) * .5]; M.poly([[x - .13, -.3, z], [x + .13, -.3, z], b], { ...o, ...pal(['#d8e85a', '#a8dc5a', '#f0dc5a'][i % 3], '#8ac04a'), edge: .1, tone: .08 }, null, V.norm([.2, .3, 1])); if (i % 3 === 0) lump(M, b[0], b[1], b[2], .16, .5, .16, i, { ...o, ...pal('#fff0c0', '#e8b870'), edge: .2 }, .1, 6) } }
const dhLamp = k => { const f = v => [v[0], v[1] * (1 + .11 * k), v[2] * (1 + .5 * k)], S = GIZA; return { sunDir: S.sunDir, glow: S.glow, key: f(S.key), shade: f(S.shade) } }

const GIZA = {
  step: 384, sway: () => .3, far: [50, 360],
  sky: ['#fff9dc', '#ffe08e', '#ffb494', '#ff8fae', '#8fdcd8', '#1f9fc8'].map(rgb), spread: 1.75, sunDir: V.norm([-.62, .5, .44]), key: [.94, .82, .54], shade: [.62, .54, .96], glow: rgb('#ffe4a8'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), sea: ['#0f8fc0', '#14b8cc', '#34e0d4', '#a4f8e8', '#ffffff'].map(rgb), gold: ['#ffd86a', '#fff8d4'].map(rgb), amp: [.03, .03, 40, 120], level: DH_WET, flow: .1, haze: [...rgb('#ffd9b4'), .0007], shadow: { c: [6, 8, -48], r: 62, h: 62, d: 190 },
  disc: (t, q) => { const a = q.hs[2].a, w = q.hs[2].w; return a < 0 ? [0, -.1 - .02 * w, .085] : [0, mix(-.06, .37, outBack(clamp(a / .48), 1.7)), .088 * (1 + .5 * spring(a, 6, 16))] },
  cam: glide([[0, 6.4, 1.3, 7.3, 0, -32, 86], [.28, 6.4, 1.3, 7.05, 0, -32, 86], [.42, 6.4, 1.38, 6.7, 0, -31.4, 86], [.55, 6.4, 1.72, 6.2, 0, -28.4, 86], [.7, 6.4, 2.5, 5.5, 0, -22.6, 86], [.85, 6.4, 3.42, 4.65, 0, -16.6, 86], [1, 6.4, 4.2, 3.6, -.1, -11.8, 86], [1.15, 6.4, 4.78, 2.3, -.5, -8.6, 86], [1.3, 6.4, 5.15, .9, -1.3, -6.8, 86], [1.42, 6.4, 5.35, -.35, -2.2, -6, 86], [1.63, 6.5, 5.7, -2.8, -4, -5.4, 86], [2.1, 7.2, 6.7, -9.6, .2, -1.8, 86], [2.609, 8, 8.6, -18.6, 7, 2.2, 86], [3.1, 7.6, 9.8, -28.6, 7, -2, 86], [3.6, 5.6, 7.9, -38.8, 3, -6, 86], [4, 3.8, 4.4, -45.9, .5, -3.6, 86], [4.22, 3.2, 2.6, -48.8, 0, -.8, 86], ...overRows(DH_OUT, 5.217, -.8, 1.2)], -99, .07),
  acts: {
    out: ridgeOut(3),
    slope: q => q.t > 2 ? { gone: 1 } : { core: [6, 0, 0, 1e4], str: force(DOORS[q.stop - 1].h), pop: .4, lit: dhLamp(1 - ss(.45, 1, q.t)), org: [0, 0, 0] },
    crest: q => ({ burn: dhBurn(q), pop: .8 }),
    body: q => dhGlow(q, dhBody(q)), neck: q => dhGlow(q, dhNeck(q)), wide: q => q.hs[0].a < 0 ? { gone: 1 } : { ...dhGlow(q, dhNeck(q)), pop: 1 }, nap: q => q.hs[0].a < 0 ? dhGlow(q, dhNeck(q)) : { gone: 1 },
    thigh: (q, m) => dhGlow(q, dhThigh(q, m.p)), shin: (q, m) => dhGlow(q, times(dhThigh(q, m.p), posed(placed([m.p[0], DH_KNEE, m.p[1]], DH_CAMEL), DH_CAMEL.ry, { rx: 2 * dhRise(q).th }))),
    storey: (q, m) => { const { a, w } = q.hs[1], s = dhStack(q), f = s[m.i], c = dhHall(0, s.top * .5, -4); return { pose: posed(dhHall(0, DH_FLOOR[m.i], -6.5), DH_HALL.ry, { s: [1 + .12 * (1 - f.k), f.k, 1 + .12 * (1 - f.k)], d: [a < 0 ? .13 * shiver(a + m.i * .011, w) : 0, (f.y - DH_FLOOR[m.i]) * DH_HALL.s, 0] }), core: [...c, a < 0 ? 11 * w : 11 + 65 * (1 - exp(-a * 6))], heat: a < 0 ? .7 * w : .5 * exp(-a * 5), hot: [...c, 7.2], str: a < 0 ? 1 : undefined, pop: .45 } }
  },
  build (up) {
    ridge(up, 'dune', DH_OUT, { name: 'out', group: 3 })
    { // 撒哈拉大漠金色沙丘、尼罗河新月绿洲与远方卡夫拉/门卡拉伴随金字塔群
      const gid = newId(), M = new Mesh(), o = { group: 0, ...DH_SAND, type: K.sand, id: gid }, low = (x, z) => x > -4 && x < 10 && z < -47 && z > -61 ? 3 : 0; land(M, 48, 60, (u, v) => { const z = mix(30, -420, pow(v, 1.5)), k = u * 2 - 1, x = 3 + sign(k) * pow(abs(k), 1.5) * 280; return [x, dhGround(x, z) - low(x, z), z] }, o); land(M, 64, 60, (u, v) => { const x = mix(-16, 22, u), z = mix(-33, -75, v); return [x, dhGround(x, z) + .06, z] }, o)
      const N = new Mesh(), w = { ...o, ...pal('#ffba3e', '#ff8826') }; N.grid(72, 16, (u, v) => { const p = dhNear(u), d = V.sub(dhNear(min(1, u + .002)), dhNear(max(0, u - .002))), l = hypot(d[0], d[2]) || 1, k = v * max(5, p[1] * 2.9); return [p[0] + d[2] / l * k, p[1] * (1 - v) * (1 - v), p[2] - d[0] / l * k] }, w); land(N, 20, 18, (u, v) => { const x = mix(-20, 16, u), z = mix(26, 0, v); return [x, dhGround(x, z) + .05, z] }, w); up(N.pack(), 'slope', null, true)
      dhDune(M, DH_NEAR, .5, .6, o, 0, 72, -1, [1]); dhDune(M, DH_EDGE.slice(4), .5, .6, o, 0, 96); dhDune(M, [[-13, .4, -8], [-20, 5, -16], [-27, 8.5, -32], [-29, 7, -48], [-22, .5, -64]], .5, .62, o); dhDune(M, [[24, .4, -12], [31, 4.4, -20], [40, 6, -30], [52, .5, -40]], .52, .6, o); up(M.pack(), null, null, true)
      const F = new Mesh(), q = { ...o, group: 3 }; land(F, 10, 8, (u, v) => [mix(-1700, 1700, u), 0, mix(-416, -2300, v)], q); for (const s of [1, -1]) land(F, 6, 8, (u, v) => [s * mix(284, 1700, u), 0, mix(100, -420, v)], q); dhDune(F, DH_FAR, .5, .5, q, 0, 60); dhDune(F, [[-40, .4, -120], [-62, 15, -160], [-92, 32, -210], [-130, 42, -280], [-190, 24, -360]], .5, .66, { ...q, ...DH_DEEP }); dhDune(F, [[60, .4, -130], [84, 17, -170], [112, 34, -220], [150, 42, -290], [210, 22, -360]], .62, .5, { ...q, ...DH_DEEP })
      // 地平线上巍峨的卡夫拉与门卡拉伴随大金字塔（即使翻越沙丘也满目埃及金字塔群！）
      const pyr = (px, pz, r, h, c) => { for (let k = 0; k < 4; k++) { F.push(px, 0, pz, k * PI / 2 + .35); F.poly([[-r, 0, r], [r, 0, r], [0, h, 0]], { group: 3, ...c, type: K.ashlar, cell: [14, 10] }); F.pop() } }
      pyr(-24, -152, 34, 46, pal('#ffca74', '#c27a58')); pyr(42, -172, 42, 56, pal('#f8be74', '#b46e5e')); pyr(-74, -205, 30, 38, pal('#f0b688', '#a46c72'))
      up(F.pack(), null, null, true)
      const C = new Mesh(); clouds(C, DH_CLOUD, { group: 3, ...pal('#ffffff', '#ffd8b0') }); up(C.pack([{ x: DH_OUT[0], y: DH_OUT[1] - 2.6, z: DH_OUT[2] + 9.7 }]), null, null, true)
    }
    { const M = new Mesh(); dhFuse(M, { group: 0, ...pal('#ffb52e', '#ff7a1a'), type: K.glow, edge: .7 }); up(M.pack(), 'crest', null, true) }
    { const o = { group: 0 }, B = new Mesh(), N = new Mesh(), O = new Mesh(), S = new Mesh(), T = DH_FEET.map(() => new Mesh()), L = DH_FEET.map(() => new Mesh()), at = [DH_CAMEL]; dhCamel({ B, N, O, S, T, L }, o); up(B.pack(at), 'body'); up(N.pack(at), 'neck'); up(O.pack(at), 'wide', null, true); up(S.pack(at), 'nap'); DH_FEET.forEach((p, i) => { up(T[i].pack(at), 'thigh', { p }); up(L[i].pack(at), 'shin', { p }) }) }
    // 主角 2：9 级跃升的吉萨胡夫大金字塔（纯金顶石） + 左侧沙丘迎面守望的狮身人面像（避开镜头航道 x=3）！
    for (let i = 0; i < 9; i++) { const M = new Mesh(); gizaTier(M, i, { group: 1 }); up(M.pack([DH_HALL]), 'storey', { i }) }
    { const SP = new Mesh(); sphinx(SP, { group: 1 }); up(SP.pack([{ x: -4.2, y: .2, z: -61, ry: .48, s: .52 }])) }
    { // 绿洲水畔：古埃及花岗岩方尖碑神庙、撒哈拉椰枣树、芦苇（group:1 随大金字塔同步全彩绽放！）与远方商队驼影
      const M = new Mesh(); egyptObelisk(M, { group: 1 }); up(M.pack([{ x: -3.4, y: 0, z: -70, ry: .25, s: .56 }]))
      const R = rng(17), E = new Mesh(), at = []; dhReeds(E, {}); for (let i = 0; i < 46; i++) { const a = PI * (.08 + .84 * i / 45), out = i % 3 < 1, r = out ? 9.9 : 9.1, z = (out ? -51.3 : -44.9) - sin(a) * r + (R() - .5) * .4, x = 3 - cos(a) * r; if (abs(x - 3) < 4.6 || dhMoon(x, z) > .25 || z < -58) continue; at.push({ x, y: dhGround(x, z), z, s: .34 + .2 * R(), ry: R() * 6, group: 1 }) } up(E.pack(at), null, null, true)
      const P = new Mesh(); saPalm(P, 0, 0, 0, 8.6, 5, { group: 1 }); up(P.pack([[-2.4, dhGround(-2.4, -54), -54, .72, .6], [7.8, dhGround(7.8, -56.5), -56.5, .64, 1.9], [25.5, dhGround(25.5, -62), -62, .68, 3.1]].map(([x, y, z, s, ry]) => ({ x, y, z, s, ry }))), null, null, true)
      const C = new Mesh(), f = bezier(DH_FAR); dhCamel({ B: C, N: C, O: C, S: null, T: [C, C, C, C], L: [C, C, C, C] }, { group: 3, edge: .3 }, .55); up(C.pack([.38, .44, .5, .56, .62].map((u, i) => { const p = f(u), d = V.sub(f(u - .02), f(u + .02)); return { x: p[0], y: p[1] - .3, z: p[2], s: 2.6, ry: atan2(d[0], d[2]) + (i % 2 ? .1 : -.1) } })), null, null, true)
    }
  },
  hits: [
    { step: 394, g: 0, dive: 2, leave: 7, from: DH_LEG[0][0], way: DH_LEG[0].slice(1), pace: dhPace([...DH_LEG[0], placed([.3, 1.75, .12], DH_CAMEL)], [[2, .53], [3, .63], [4, .7], [6, .82], [7, .91]]), core: q => carry(dhBody(q), placed([.3, 1.75, .12], DH_CAMEL)), mid: [0, 0, -20], floor: .1, r0: 6, grow: 90, rate: 2, knock: 1.7, pud: .8, burstAt: [[1.6, 7.4, -23.2]], r: 8, n: 460, petals: 50, hole: 2.4, pour: [[-7.5, .3, -17.5], [9.6, 1.6, -20], [-5.4, .3, -34], [8, .3, -35], [4.4, 2, -14.6], [1, 9.5, -31]].map((p, i) => Object.assign(p, { k: [.55, .55, .8, .75, .4, .3][i] })), cols: ['#f4243c', '#ff8a1f', '#ffd23a', '#fff3d8', '#b0103c'] },
    { step: 400, g: 1, dive: 2, leave: 4.6, from: DH_LEG[1][0], way: DH_LEG[1].slice(1), core: q => dhHall(0, dhStack(q).top * .5, -4), burstAt: [dhHall(0, 32, -8)], mid: dhHall(0, 4, -8), floor: .1, r0: 12, grow: 160, rate: 2, s0: 12, sea: 80, sc: [11, -50], knock: 1.6, r: 9.5, pud: .5, n: 560, petals: 90, hole: 3.4, blow: [0, .5, .1], pour: [[-12, 15, -4], [15, 16, -4], [-9, 7, 2], [14, 6, 4], [8, .3, 10], [18, .3, 12]].map((p, i) => Object.assign(dhHall(...p), { k: [.35, .35, .45, .45, .4, .4][i] })), cols: ['#ffd84a', '#ff9a24', '#2468dc', '#fff6cc', '#e8682c'] },
    { step: 410, g: 3, dive: 2, leave: 8.4, from: DH_LEG[2][0], way: DH_LEG[2].slice(1), pace: dhPace([...DH_LEG[2], DH_SUN], [[2, .34], [3, .56], [4, .84]]), core: () => DH_SUN, glint: [1.7, .8], ring: 44, mid: [3, 0, -54], grow: 3200, rate: 3.4, s0: 0, sea: 2600, sc: [3, -54], knock: 1.4, r: 34, n: 760, petals: 100, far: 74, cols: ['#ffd23a', '#ff6a8a', '#ff8a2a', '#12c4b8', '#ffffff'] },
    ridgeHit(DH_OUT, 416, ['#ffd23a', '#ff8a2a', '#fff0c0', '#f0a850', '#ffffff'], { from: DH_SUN, way: [[3, 60, -340], [3, 18, -145]], tail: .3 })]
}

/* ==================== 十二、希腊·圣托里尼：伊亚白屋悬崖、九重葛花架、幸运石榴、爱琴海手鼓与蓝顶教堂 ==================== */
const KS_IN = [3, 5.266, -13.18], KS_NOW = { t: 9 }, KS_R = 1.95, KS_FC = [-.6, 3.85, -30], KS_TOP = 7.1, KS_DR = 3, KS_DRUM = [5.4, 4.2, -43], KS_DRY = -.24, KS_GATE = [1.2, 31, -106]
const GR_WHITE = [pal('#ffffff', '#dce8fb'), pal('#f8fbff', '#d0e0f8'), pal('#fffdf8', '#dce4f4'), pal('#f4f9ff', '#c6d8f6')], GR_BLUE = [pal('#1e70f4', '#0e3ca6'), pal('#1ebad8', '#0e74a6'), pal('#3888ff', '#1850c2'), pal('#249ee8', '#125ea8')], KS_WOOD = pal('#d4965a', '#8a583c'), KS_RUBY = pal('#ff2f4a', '#b00f34')
const ksSwing = (c, th) => { const a = cos(th), b = sin(th); return new Float32Array([a, 0, -b, 0, 0, 1, 0, 0, b, 0, a, 0, c[0] - a * c[0] - b * c[2], 0, c[2] + b * c[0] - a * c[2], 1]) }
const ksTurn = (p, [x, y, z], th) => { const c = cos(th), k = sin(th), d = 1 - c, R = [c + x * x * d, y * x * d + z * k, z * x * d - y * k, x * y * d - z * k, c + y * y * d, z * y * d + x * k, x * z * d + y * k, y * z * d - x * k, c + z * z * d]; return new Float32Array([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, p[0] - R[0] * p[0] - R[3] * p[1] - R[6] * p[2], p[1] - R[1] * p[0] - R[4] * p[1] - R[7] * p[2], p[2] - R[2] * p[0] - R[5] * p[1] - R[8] * p[2], 1]) }
const ksWhen = (r, p) => { let b = 0, d = 1e9; for (let i = 0; i <= 300; i++) { const q = r.at(i / 300), e = hypot(...V.sub(q, p)); if (e < d) { d = e; b = i / 300 } } return b }
const KS_LINE = [[6.4, 7.8, -26.8], [3.5, 7.75, -27.1], [1.4, 7.35, -28.9], [KS_FC[0], KS_TOP + .2, -30.1], [1.2, 7.2, -33], [3.3, 7.6, -36.2], [5, 8.5, -39.6], [5.5, 8.75, -43.3], [2.4, 9.4, -50.4], [-5.2, 10.6, -60.5], [-13.5, 13.5, -72], [-18.2, 18.8, -81], [-19.4, 25.5, -90], [-15.2, 32.8, -97.5], [-6.8, 38.6, -104]], KS_VINE = thread(KS_LINE, [3, 7, 14])
const KS_LEG = [[[3, 7, -13.4], [5.2, 8.3, -20], ...KS_LINE.slice(0, 4), [KS_FC[0], KS_FC[1] + KS_R + .3, KS_FC[2]], [KS_FC[0], KS_FC[1], KS_FC[2] + KS_R]], [...KS_LINE.slice(3, 8), [KS_DRUM[0], 8, -42.1], [KS_DRUM[0], KS_DRUM[1], -42.1]], [...KS_LINE.slice(7), [KS_GATE[0], KS_GATE[1] + 5.4, KS_GATE[2]]]], KS_ROADS = KS_LEG.map(route)
const ksBurn = q => { const at = [0, 1, 2].map(k => spot(hitOf(q, k), q)), a = KS_VINE.at(3), b = KS_VINE.at(7), d0 = ksWhen(KS_ROADS[0], KS_LINE[0]) * KS_ROADS[0].len; return at[2].u > 0 ? b + at[2].len * at[2].e : at[1].u > 0 ? min(b, a + at[1].len * at[1].e) : at[0].u <= 0 ? 0 : at[0].u >= 1 ? a : clamp(at[0].len * at[0].e - d0, 0, a) }
const KS_CLOUD = [[-.26, .62, .13, 6], [.27, .74, .14, 11], [.36, .44, .09, 17], [-.38, .4, .09, 27], [-.1, .98, .15, 35]]
decal('grDoor', 4, 7, 1, 1, (g, w) => { // 圣托里尼标志性纯白拱框 + 钴蓝百叶木门
  const m = w * .5, arch = q => { g.beginPath(); g.moveTo(m - q, w); g.lineTo(m - q, w * .36); g.arc(m, w * .36, q, PI, 0); g.lineTo(m + q, w); g.closePath() }
  arch(w * .36); g.fillStyle = '#ffffff'; g.fill(); arch(w * .31); g.save(); g.clip(); g.fillStyle = '#1c6ef2'; g.fillRect(0, 0, w, w)
  g.strokeStyle = '#6eb4ff'; g.lineWidth = w * .018; for (let y = w * .12; y < w; y += w * .07) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
  g.strokeStyle = '#ffffff'; g.lineWidth = w * .028; g.strokeRect(m - w * .24, w * .42, w * .2, w * .48); g.strokeRect(m + w * .04, w * .42, w * .2, w * .48)
  g.fillStyle = '#0e42a4'; g.fillRect(m - 3, 0, 6, w); g.restore()
  g.fillStyle = '#ffd854'; g.beginPath(); g.arc(m - w * .05, w * .62, 8, 0, TAU); g.arc(m + w * .05, w * .62, 8, 0, TAU); g.fill()
})
function grFront (M, w, h, k, o) { // 圣托里尼纯白阶梯巷道民居：雪白弧面墙 + 钴蓝拱门 + 悬挑白阳台 + 红花盆
  const W_ = { ...o, ...GR_WHITE[k % 4] }, rv = pal('#c8d8ee', '#8aa2ca'), B = GR_BLUE[k % 4], dx = (k % 2 ? 1 : -1) * w * .2, y2 = h * .48, hw = w / 2
  block(M, -hw, hw, 0, h, 5, [{ x: dx - .85, y: .06, w: 1.7, h: 1.95, arch: 1, d: .34, nx: 2, ny: 4, ...B, type: K.plank }, ...row(2, -hw * .52, hw * .52, 1.25, x => ({ x, y: y2 + .75, w: 1.25, h: 1.5, arch: 1, d: .3, nx: 1, ny: 2, ...GR_BLUE[(k + 1) % 4], type: K.plank }))], [{ x: -.7, y: y2 + .8, w: 1.4, h: 1.5, arch: 1, d: .3, nx: 1, ny: 2, ...B, type: K.plank }], W_, rv)
  board(M, 'grDoor', dx - 1.29, .02, dx + 1.29, 2.94, -.3, { ...o, type: K.stencil, edge: .7 })
  const a = -hw + .35, b = hw - .35; M.slab(a, y2, 0, b, y2 + .2, 1.05, W_); rail(M, a, b, y2 + .2, .95, .85, { ...o, ...B })
  M.slab(-hw - .08, h, -5.08, hw + .08, h + .42, .14, { ...o, ...B }, 'd')
}
function ksBunch (M, p, k, o) { // 爱琴海炽烈玫红九重葛花瀑 + 翠绿藤叶！
  const R = rng(k * 13 + 5), C = [pal('#6ee068', '#229454'), pal('#92ec6a', '#3ea652')], FL = [pal('#ff348c', '#c81268'), pal('#ff66ac', '#e0287c')]
  for (let i = 0; i < 8; i++) { const t = i * 2.4 + k, c = V.add(p, [cos(t) * (.18 + .34 * R()), -.02 - .38 * R(), sin(t) * .32]), r = .26 + .14 * R(), w = R() * TAU, tl = (R() - .5) * .9, P = Array.from({ length: 17 }, (_, j) => { const q = j / 16 * TAU, l = r * (.66 + .34 * pow(abs(cos(q * 2.5)), .7)), x = cos(q + w) * l, y = sin(q + w) * l; return V.add(c, [x, y * .86, y * tl + .06 * cos(q * 2)]) }); M.poly([V.add(c, [0, 0, .05]), ...P], { ...o, ...C[(i + k) % 2], edge: .7 }) }
  for (let i = 0; i < 11; i++) { const t = i * 2.2 + k, q = .16 + .28 * R(); M.ball(p[0] + cos(t) * q, p[1] - .35 - .52 * R(), p[2] + .08 + sin(t) * q, .15 + .07 * R(), 8, { ...o, ...FL[(i + k) % 2], type: K.leafy, edge: .65 }) }
}
const ksTear = f => .98 + .15 * cos(f * 6) + .05 * sin(f * 11 + 1), ksOn = (th, f, k = 1) => { const y = sin(th) * sin(f), sq = 1 - .05 * pow(abs(y), 6); return [KS_FC[0] + sin(th) * cos(f) * KS_R * k, KS_FC[1] + y * KS_R * k * sq, KS_FC[2] + cos(th) * KS_R * k] }
const KS_SKIN = pal('#f42a40', '#b01234'), KS_PITH = pal('#fff2cc', '#ffc890')
function ksRind (M, I, o0) { // 希腊新年传统幸运石榴 (Rodi)：爆裂洒出红宝石石榴籽寓意新年富足美满！
  const o = { ...o0, group: 0 }, q = { ...o0, group: 4 }
  M.grid(60, 18, (u, v) => { const f = -u * TAU; return ksOn(mix(ksTear(f), PI, v), f) }, { ...o, ...KS_SKIN }); for (const [a, b, k0, k1] of [[0, .035, .995, .985], [.035, .02, .985, .82]]) I.grid(60, 2, (u, v) => { const f = -u * TAU; return ksOn(ksTear(f) - mix(a, b, v), f, mix(k1, k0, 1 - v)) }, { ...q, ...KS_PITH, edge: .9 })
  I.grid(60, 4, (u, v) => { const f = -u * TAU; return ksOn(ksTear(f) + .02 + .5 * v, f, .82) }, { ...q, ...pal('#ffd8b0', '#f08a7a') }); for (let i = 0; i < 3; i++) { const f = PI / 2 + i * TAU / 3; I.tube(Array.from({ length: 9 }, (_, j) => ksOn(.02 + (ksTear(f) - .03) * j / 8, f + .1 * sin(j * .8), .86)), .1, 7, { ...q, ...KS_PITH }, .13) } I.ball(...ksOn(0, 0, .84), .17, 10, { ...q, ...KS_PITH })
  const y0 = KS_FC[1] - KS_R * .94; M.lathe([[.34, y0 + .12], [.46, y0 - .16], [.4, y0 - .34]], 16, { ...o, ...KS_SKIN }, KS_FC[0], KS_FC[2]); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * TAU, P = (r, y, d) => [KS_FC[0] + cos(t + d) * r, y, KS_FC[2] + sin(t + d) * r]; for (const e of [0, .03]) M.poly([P(.4 - e, y0 - .28, -.5), P(.4 - e, y0 - .28, .5), P(.66 - e, y0 - .62, .3), P(.86 - e, y0 - .98, 0), P(.66 - e, y0 - .62, -.3)], { ...o, ...(e ? KS_PITH : KS_SKIN) }) } for (let i = 0; i < 7; i++) { const t = i * 2.4; M.tube([[KS_FC[0] + cos(t) * .14, y0 - .3, KS_FC[2] + sin(t) * .14], [KS_FC[0] + cos(t) * .24, y0 - .74, KS_FC[2] + sin(t) * .24]], .025, 4, { ...o, ...pal('#ffd86a', '#e0962c') }) }
}
function ksPeel (M, I, i, o) { const q = { ...o, group: 4 }, f0 = (i + .5) / 6 * TAU, at = (u, v, k) => { const f = f0 + (u * 2 - 1) * TAU / 12 * (1 - .06 * sin(v * 19 + i)); return ksOn(ksTear(f) * (1 - v), f, k) }; M.grid(6, 9, (u, v) => at(1 - u, v, 1.002), { ...o, ...KS_SKIN }); I.grid(6, 9, (u, v) => at(u, v, .9), { ...q, ...KS_PITH }); for (const u of [0, 1]) I.grid(9, 1, (v, w) => at(u, v, mix(.99, .9, w)), { ...q, ...KS_PITH, edge: .8 }) }
function ksBeam (M, z, x0, x1, y, o, r = .1) { M.tube([[x0 - .4, y + .02, z], [(x0 + x1) / 2, y + .1, z + .05], [x1 + .4, y, z]], r, 6, o); for (const x of [x0, x1]) M.tube([[x, -.1, z], [x + .05, y * .5, z], [x, y, z]], r * 1.15, 7, o, r) }
function aegeanDrum (F, S, J, o) { // 爱琴海蓝白金太阳纹饰铃鼓
  const N = 28, R = KS_DR, r0 = R * .88, r1 = R * 1.04, P = (t, r, z) => [cos(t) * r, sin(t) * r, z], C = [pal('#1e72f4', '#0e3ca6'), pal('#ffffff', '#d8e6fc')], gold = pal('#ffd84a', '#dc9020'), turq = pal('#1ec8dc', '#0e7ea8')
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2; F.poly([P(a, r0, .5), P(b, r0, .5), P(b, r1, .42), P(a, r1, .42)], { ...o, ...C[i % 2] }, null, [0, 0, 1]); F.poly([P(a, r1, .42), P(b, r1, .42), P(b, r1, -.75), P(a, r1, -.75)], { ...o, ...C[0], edge: .4 }); F.poly([P(m, r0 + .07, .53), P(m + .055, .96 * R, .52), P(m, r1 - .08, .47), P(m - .055, .96 * R, .52)], { ...o, ...gold }, null, [0, 0, 1]) }
  F.ring([0, 0, .5], r0, .075, { ...o, ...gold, type: K.gilt }, [1, 0, 0], [0, 1, 0], 44, 6); F.slab(-1.25, -R - 1.16, -.95, 1.25, -R - .55, .8, { ...o, ...C[1] }).slab(-1.55, -R - .55, -.75, -.85, -R + .3, .6, { ...o, ...C[1] }).slab(.85, -R - .55, -.75, 1.55, -R + .3, .6, { ...o, ...C[1] })
  const Z = r => .34 + 1 - r * r, nrm = () => [0, 0, 1], skin = (a, b, c, d = 0, e = .8) => S.grid(40, 3, (u, v) => { const r = mix(a, b, v), t = u * TAU; return [cos(t) * r * r0, sin(t) * r * r0, Z(r) + d] }, { ...o, ...c, edge: e }, true, (u, v) => { const r = mix(a, b, v), t = u * TAU; return V.norm([cos(t) * r * .55, sin(t) * r * .55, 1]) })
  skin(0, .18, gold); skin(.18, .25, C[0]); skin(.25, .64, C[1], 0, .3); skin(.64, .71, turq); skin(.71, 1, pal('#f8fbff', '#dce8fb'), 0, .3)
  for (const f of [.03, -.03]) { for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + .2, d = [cos(t), sin(t)], n = [-d[1], d[0]]; S.grid(4, 6, (u, v) => { const r = mix(.27, .6, v), w = (u * 2 - 1) * .085 * pow(sin(PI * mix(.06, 1, v)), .7), x = d[0] * r + n[0] * w, y = d[1] * r + n[1] * w; return [x * r0, y * r0, Z(hypot(x, y)) + f] }, { ...o, ...(i % 2 ? C[0] : gold) }, true, nrm) } for (let i = 0; i < 20; i++) { const t = i / 20 * TAU, q = (r, a) => { const x = cos(t + a) * r, y = sin(t + a) * r; return [x * r0, y * r0, Z(r) + f] }; S.poly([q(.75, -.085), q(.75, .085), q(.88, 0)], { ...o, ...(i % 2 ? C[0] : turq) }, null, [0, 0, 1]) } }
  for (let i = 0; i < 26; i++) { const t = (i + .5) / 26 * TAU, k = R * 1.04 + .23; J.ring([cos(t) * k, sin(t) * k, .2], .2, .055, { ...o, ...pal('#ffe27a', '#d89a2a'), type: K.gilt, edge: .9 }, [1, 0, 0], [0, 1, 0], 10, 5) }
}
const KS_HOMES = [[-17.6, 2.4, -78, 8.4, 8.4, 1], [-9, 2.8, -78.6, 8.2, 7.4, 2], [-.4, 2.4, -77.8, 8.6, 8.2, 3], [8.4, 2.8, -78.6, 8.4, 7.4, 0], [17, 2.4, -78, 8.4, 8.6, 1], [-21.6, 9.4, -84, 8.8, 8.6, 0], [-12.6, 10, -84.6, 8.4, 7.2, 1], [-3.7, 9.6, -83.6, 8.6, 8.4, 2], [5.3, 10.2, -84.4, 8.6, 6.8, 3], [14.3, 9.5, -83.8, 8.6, 8.6, 1], [23.2, 10, -84.6, 8.4, 7.6, 0], [-17.4, 17.4, -92, 9, 8, 3], [-7.6, 18, -92.6, 9, 6.8, 0], [2.4, 17.4, -91.6, 9.2, 8, 1], [12.4, 18, -92.4, 9.2, 7, 2], [21.4, 17.6, -92, 8, 8, 3], [-12.8, 25, -99.6, 8.6, 6.8, 2], [-4.4, 24.8, -99, 7.2, 5.4, 3], [6.8, 24.8, -99, 7.2, 5.4, 0], [15, 25, -99.6, 8.6, 7, 1]]
const KS_WINS = KS_HOMES.flatMap(([x, y, z, w, h, c], i) => abs(x) > 16.5 ? [] : (i % 2 ? [0] : [-1, 1]).map(s => ({ x: x + s * w * .25, y: y + h * .3, z: z + .06, w: s ? 2 : 2.7, h: min(3, h * .46), c: (c + (s > 0 ? 1 : 0)) % 4 })))
function grHome (M, [x, y, z, w, h, c], i, o) { // 圣托里尼层叠纯白火山崖洞屋 + 蓝白栏杆 + 玫红九重葛窗台花
  const S = { ...o, ...GR_WHITE[(c + i) % 4] }, holes = KS_WINS.filter(q => abs(q.z - .06 - z) < .01 && abs(q.x - x) < w / 2).map(q => ({ x: q.x - x - q.w / 2, y: y + h * .3, w: q.w, h: q.h, d: .5, a: rgb('#fff4a8'), b: rgb('#ffb840'), type: K.glow, nx: 1, ny: 1 }))
  M.push(0, 0, z); block(M, x - w / 2, x + w / 2, y - 4, y + h, 8, holes, [], S, pal('#c8d8f0', '#8ea8d2'), false)
  M.slab(x - w / 2 - .12, y + h, -8, x + w / 2 + .12, y + h + .48, .14, { ...o, ...GR_BLUE[(c + i) % 4] }, 'd')
  if (i % 3 === 0) { M.slab(x - w / 2 + .3, y + h * .3 - .45, 0, x + w / 2 - .3, y + h * .3 - .2, 1.3, S); rail(M, x - w / 2 + .3, x + w / 2 - .3, y + h * .3 - .2, 1.2, 1, { ...o, ...GR_BLUE[c % 4] }) }
  else for (const q of holes) { M.slab(x + q.x - .15, q.y - .45, 0, x + q.x + q.w + .15, q.y - .12, .6, S); for (let j = 0; j < 4; j++) lump(M, x + q.x + q.w * (.12 + j * .25), q.y + .02, .4, .34, .3, .3, i + j, { ...o, ...(j % 2 ? pal('#ff348c', '#c81268') : pal('#5fdc6a', '#1f9a5a')), type: K.leafy, edge: .7 }, .14, 8) }
  M.pop()
}
function santoriniChurch (M, G, o) { // 圣托里尼伊亚标志性蓝顶白教堂：雪白礼拜堂 + 三拱钟楼挂金钟 + 耀眼钴蓝大穹顶与纯白十字架！
  const W = { ...o, ...GR_WHITE[0] }, W2 = { ...o, ...GR_WHITE[1] }, B = { ...o, ...pal('#1c6cf8', '#0d3ca8'), type: K.flute, cell: [24, 1] }, B2 = { ...o, ...pal('#2482ff', '#104ac2') }, AU = { ...o, ...pal('#ffd84a', '#c98a24'), type: K.gilt }
  const a = 3.2, sp = 5.2
  // 雪白教堂底座与主立面墙体
  M.slab(-7.4, -3, -15, 7.4, 0, 1.6, W2)
  M.slab(-6.8, 0, -14, 6.8, 13.4, -1.8, W)
  for (const s of [-1, 1]) M.slab(s > 0 ? a : -6.6, 0, -1.8, s > 0 ? 6.6 : -a, 13.4, .5, W)
  // 正面半圆蓝边门拱墙 + 拱内透光金门 (G)
  M.grid(18, 2, (u, v) => { const t = mix(PI, 0, u), x = cos(t) * a, y0 = sp + sin(t) * a; return [x, mix(y0, 13.4, v), .5] }, W, true, () => [0, 0, 1])
  M.tube(Array.from({ length: 17 }, (_, i) => { const t = i / 16 * PI; return [cos(t) * a, sp + sin(t) * a, .56] }), .28, 7, B2)
  G.poly([[-a, 0, -1.6], [a, 0, -1.6], [a, sp, -1.6], ...Array.from({ length: 15 }, (_, i) => { const t = mix(0, PI, (i + 1) / 16); return [cos(t) * a, sp + sin(t) * a, -1.6] }), [-a, sp, -1.6]], { ...o, ...pal('#ffe894', '#ffa83a'), type: K.glow }, null, [0, 0, 1])
  // 经典白色三拱钟楼门楣 (Bell Gable) + 3 口铜钟
  M.slab(-6.4, 13.4, -.5, 6.4, 14.3, .8, B2)
  for (const [bx, bh] of [[-3.4, 3.1], [0, 3.9], [3.4, 3.1]]) {
    M.slab(bx - 1.5, 14.3, -.4, bx - 1.0, 14.3 + bh, .7, W).slab(bx + 1.0, 14.3, -.4, bx + 1.5, 14.3 + bh, .7, W)
    M.tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10 * PI; return [bx + cos(t) * 1.25, 14.3 + bh + sin(t) * 1.25, .15] }), .36, 6, W)
    M.lathe([[.12, 14.3 + bh + .7], [.34, 14.3 + bh - .1], [.56, 14.3 + bh - .85], [.08, 14.3 + bh - .85]], 10, AU, bx, .15)
  }
  // 教堂中央标志性饱满钴蓝巨型半球大穹顶（高耸显眼、越过钟楼完整展露！）+ 纯白十字架！
  M.lathe([[6.4, 13.2], [6.4, 20.6, W], [6.9, 21.1, W], [6.8, 21.8]], 28, W, 0, -6.4)
  const domeProf = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 1.52; domeProf.push([6.65 * cos(t), 21.5 + 8.0 * sin(t)]) }
  M.lathe(domeProf, 30, B, 0, -6.4)
  M.slab(-.32, 29.3, -6.72, .32, 33.4, -6.08, W).slab(-1.45, 31.4, -6.72, 1.45, 32.0, -6.08, W) // 蓝顶纯白大十字架
  // 左右两座对称蓝顶副穹顶（圣托里尼三蓝顶明信片构图！）
  for (const s of [-1, 1]) {
    M.lathe([[3.1, 10], [3.1, 15.2, W], [3.4, 15.6]], 20, W, s * 8.6, -7.8)
    M.lathe(domeProf.map(([r, y]) => [r * .48, 15.4 + (y - 21.5) * .52]), 20, B, s * 8.6, -7.8)
    M.slab(s * 8.6 - .18, 19.4, -8.0, s * 8.6 + .18, 21.8, -7.6, W).slab(s * 8.6 - .82, 20.5, -8.0, s * 8.6 + .82, 20.9, -7.6, W)
  }
}
function santoriniWindmill (M, o) { // 圣托里尼伊亚经典白色悬崖风车（圆柱白塔 + 锥形茅草顶 + 12 翼辐射帆叶）
  const W = { ...o, ...GR_WHITE[0] }, TH = { ...o, ...pal('#e6ba64', '#a4723c'), type: K.tile }, WD = { ...o, ...KS_WOOD }, sail = { ...o, ...pal('#fffef8', '#dce4f4') }
  M.lathe([[3.6, -4], [3.5, 4, W], [3.2, 13.5, W], [3.4, 13.8]], 22, W)
  M.lathe([[3.8, 13.6], [2.2, 16.4], [.12, 19.2]], 20, TH)
  M.tube([[0, 12.6, 2.2], [0, 12.6, 4.4]], .36, 8, WD)
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, dx = cos(a), dy = sin(a), nx = -dy, ny = dx
    M.tube([[0, 12.6, 4.2], [dx * 7.2, 12.6 + dy * 7.2, 4.2]], .11, 5, WD)
    M.poly([[dx * 1.4, 12.6 + dy * 1.4, 4.3], [dx * 7.0, 12.6 + dy * 7.0, 4.3], [dx * 6.4 + nx * 1.4, 12.6 + dy * 6.4 + ny * 1.4, 4.5]], sail, null, [0, 0, 1])
  }
}
const ksTense = h => h.a < 0 ? ss(-.44, -.05, h.a) : 1
const ksBump = h => { const { a, w } = h; return a < 0 ? 1 - .06 * ss(-.95, -.45, a) + .24 * w * w + .02 * shiver(a, w) : 1 + .12 * kick(a, 5, 15) }
const ksHang = q => { const { a, w } = q.hs[0], S = ksBump(q.hs[0]), t = [KS_FC[0], KS_TOP, KS_FC[2]]; return times(posed(t, 0, { rz: a < 0 ? .02 * sin(q.wall * 1.7) + .012 * shiver(a, w) : .16 * kick(a, 1.9, 6.4), rx: a < 0 ? 0 : -.12 * kick(a, 2, 7) }), posed([KS_FC[0], KS_FC[1] + KS_R, KS_FC[2]], 0, { s: [S, a < 0 ? S * (1 - .06 * w) : S, S], d: [.05 * shiver(a, w) * (a < 0), 0, 0] })) }
const ksRed = (q, pose) => { const { a, w } = q.hs[0]; return { pose, core: [...KS_FC, a < 0 ? 2.7 * KS_R * w : 5.4 + 26 * (1 - exp(-a * 7))], heat: a < 0 ? .3 * w : .4 * exp(-a * 7), hot: [KS_FC[0], KS_FC[1], KS_FC[2] + KS_R, 1.9], str: a < 0 ? 1 : undefined, pop: .5 } }
const ksUp = (q, r) => { if (q.t >= .85) return r; const u = posed([0, 0, -90], 0, { s: [1, mix(.3, 1, ss(.42, .85, q.t)), 1] }); return { ...r, pose: r.pose ? times(u, r.pose) : u } }
const KS_SUN = t => [.02 + .03 * ss(4.4, 5.2, t), .64], ksSunward = (t, d) => { const c = SANTORINI.cam(t), s = KS_SUN(t); return [c[0] + sin(s[0]) * cos(s[1]) * d, c[1] + sin(s[1]) * d, c[2] - cos(s[0]) * cos(s[1]) * d] }

const SANTORINI = {
  step: 416, sway: () => .3, lift: t => .1 * ss(3.4, 4.2, t),
  sky: ['#fffbe4', '#ffe478', '#ffb864', '#9ce6ff', '#3ca8f4', '#1462d8'].map(rgb), spread: 1.35, sunDir: V.norm([.46, .64, .5]), get key () { return V.mix([.69, .59, .25], [1.22, 1.06, .84], ss(.5, 1.15, KS_NOW.t)) }, get shade () { return V.mix([.61, .49, .76], [.76, .78, 1.04], ss(.5, 1.15, KS_NOW.t)) },
  glow: rgb('#ffe6a4'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [58, 300], haze: [...rgb('#d8efff'), .0011], shadow: { c: [0, 10, -58], r: 64, h: 66, d: 180 },
  disc: (t, q) => { KS_NOW.t = t; const a = q.hs[2].a, h = q.hs[3], s = KS_SUN(t); return a < 0 ? [s[0], .2, .08] : [s[0], mix(.2, s[1], outBack(clamp(a / .5), 1.5)), .086 * (1 + .45 * spring(a, 6, 16)) * (h.a < 0 ? 1 - .12 * ss(-.95, -.5, h.a) + 1.5 * h.w * h.w + .06 * shiver(h.a, h.w) : 2.4 + 9 * h.a)] },
  cam: glide([...overRows(KS_IN, 0, 0, 1.2), [1.42, 3, 9.3, -13.4, -2.4, -9, 86], [1.63, 3, 8.1, -15.9, -4.8, -10, 86], [2.1, 3.3, 5.7, -22.1, -4.6, -5.6, 86], [2.45, 3.5, 4.8, -27.3, -.8, -1.8, 86], [2.609, 3.4, 4.7, -29.7, 1, -.6, 86], [3.1, 1.6, 6.3, -37.2, 2.6, 3, 86], [3.7, -.5, 12, -45.6, 2, 8, 86], [4.239, -.2, 18.4, -51.9, 1.4, 13, 85], [4.7, .5, 23.4, -56, 1.2, 22, 84], [5.217, 1, 29, -60, 1.2, 32, 82], [5.7, 1.2, 31, -62, 1.4, 35, 80], [6.4, 1.3, 32, -63, 1.4, 36, 79]], -99, .075),
  acts: {
    ridge: ridgeIn, town: q => ksUp(q, {}),
    drift: q => { const I = DOORS[q.stop - 1], c = since(I); if (c >= 1.3) return null; const k = 1 - ss(I.d.cut, 1.2, c); return { core: [KS_IN[0], KS_IN[1] - 2.6 + 1500 * sin(.37), KS_IN[2] + 9.7 - 1500 * cos(.37), 3000 * sin(min(3, 2.1 * pow(k, 1.25)) / 2)], str: force(I.h) } },
    vine: q => ksUp(q, { burn: ksBurn(q) }),
    leaf: (q, m) => { const a = passed(q, m.k, m.at); return a < 0 ? ksUp(q, {}) : ksUp(q, { str: 1, core: [...m.p, 1e3], pop: .45, pose: posed(m.p, 0, { s: [1, 1, 1].map(() => 1 + .45 * kick(a, 6, 15)), rz: .24 * kick(a, 4, 13) }) }) },
    rind: q => ksRed(q, ksHang(q)), pith: q => q.hs[0].w < .02 && q.hs[0].a < 0 ? { gone: 1 } : { pose: ksHang(q), pop: .55 }, peelIn: (q, m) => q.hs[0].w < .02 && q.hs[0].a < 0 ? { gone: 1 } : { pose: SANTORINI.acts.peel(q, m).pose, pop: .5 },
    peel: (q, m) => { const { a, w } = q.hs[0], f = (m.i + .5) / 6 * TAU, th = a < 0 ? .17 * w * w + .03 * shiver(a, w) : [2.05, 2.3, 2.1, 1.8, 2.2, 1.9][m.i] * (1 - exp(-a * 15) * cos(a * 12)); return ksRed(q, times(ksHang(q), ksTurn(ksOn(ksTear(f), f), [-sin(f), cos(f), 0], th))) },
    seed: q => { const { a, w } = q.hs[0]; if (a < 0 && w < .02) return { gone: 1 }; return { pose: ksHang(q), heat: a < 0 ? 1 : .6 * exp(-a * 7), hot: [KS_FC[0], KS_FC[1], KS_FC[2] + 1, KS_R * 1.7], pop: .55 } },
    hop: (q, m) => { const { a } = q.hs[0]; if (a < 0) return { gone: 1 }; const b = a * 1.05, y = max(.26 - m.p[1], m.v[1] * b - 11 * b * b), t = min(a, m.end); return { pose: posed(m.p, m.i, { d: [0, 0, 0], rx: 5 * t, s: [1, 1, 1] }).map((v, i) => i === 12 ? v + m.v[0] * t : i === 13 ? v + y : i === 14 ? v + m.v[2] * t : v), core: [...m.p, 99], str: q.hs[0].str, pop: .7 } },
    frame: q => { const { a } = q.hs[1], w = ksTense(q.hs[1]), g = a < 0 ? 1 - .05 * w : 1 + .13 * exp(-a * 7); return { pose: posed([KS_DRUM[0], .5, KS_DRUM[2]], KS_DRY, { rx: a < 0 ? -.05 * w : .05 * kick(a, 4, 13), s: [g, g, 1], d: [.03 * shiver(a, w) * (a < 0), a < 0 ? 0 : .5 * max(0, sin(min(a * 9, PI))), a < 0 ? -.7 * w : .8 * exp(-a * 7)] }), core: [...KS_DRUM, a < 0 ? KS_DR * 1.05 * w : KS_DR * 1.1 + 40 * (1 - exp(-a * 7))], heat: a < 0 ? .65 * w : .5 * exp(-a * 6), hot: [KS_DRUM[0], KS_DRUM[1], KS_DRUM[2] + 1, 1.7], str: a < 0 ? 1 : undefined, pop: .5 } },
    skin: q => { const { a } = q.hs[1], w = ksTense(q.hs[1]), b = SANTORINI.acts.frame(q), z = a < 0 ? .3 - 1.25 * w * w + .16 * shiver(a, w) : .3 + 1.5 * exp(-a * 4.2) * cos(a * 27); return { ...b, pose: times(b.pose, posed([KS_DRUM[0], KS_DRUM[1], KS_DRUM[2] + .34], KS_DRY, { s: [1, 1, abs(z) < .06 ? .06 : z] })) } },
    jing: q => { const { a } = q.hs[1], w = ksTense(q.hs[1]), b = SANTORINI.acts.frame(q), g = a < 0 ? 1 - .03 * w : 1 + .14 * exp(-a * 4) * abs(cos(a * 31)); return { ...b, pose: times(b.pose, posed(KS_DRUM, KS_DRY, { s: [g, g, 1], rz: a < 0 ? .012 * shiver(a, w) : .09 * sin(a * 52) * exp(-a * 4) })) } },
    flap: (q, m) => { const { a, w } = q.hs[2], b = a - m.i * .3 / KS_WINS.length, th = b < 0 ? .16 * w * abs(sin(q.t * 38 + m.i * 1.9)) : 2.5 * (1 - exp(-b * 16) * cos(b * 13)); return ksUp(q, { pose: ksSwing(m.p, -m.s * th), pop: .3 }) },
    glow: q => { const { a, w } = q.hs[2]; return ksUp(q, { core: [KS_GATE[0], KS_GATE[1] + 6, KS_GATE[2], a < 0 ? 13 * w : 999], str: a < 0 ? 1 : undefined, heat: a < 0 ? w : .8 * exp(-a * 2), hot: [KS_GATE[0], KS_GATE[1] + 5, KS_GATE[2], 13], pop: 1 }) },
    gate: q => { const { a, w } = q.hs[2]; return ksUp(q, { pose: posed(KS_GATE, 0, { s: a < 0 ? [1 + .05 * w, 1 - .07 * w + .008 * shiver(a, w), 1] : [1 - .06 * kick(a, 5, 15), 1 + .13 * kick(a, 5, 15), 1] }), core: a < 0 ? [KS_GATE[0], KS_GATE[1] + 6, KS_GATE[2], 9 * w] : undefined, str: a < 0 ? 1 : undefined, pop: .35 }) }
  },
  build (up) {
    ridge(up, 'dune', KS_IN)
    { // 纯白爱琴海花架与一路爬向蓝顶教堂的玫红九重葛藤蔓
      const o = { group: 0 }, W_ = { ...o, ...GR_WHITE[0] }, P = new Mesh(); ksBeam(P, -27, -7.2, 7.6, 7.6, W_); ksBeam(P, -30.1, -7, 6.2, KS_TOP + .06, W_, .15); ksBeam(P, -36.4, -7.2, 7.2, 7.4, W_); P.tube([[10, 8.5, -43.4], [6, 8.62, -43.4], [3.4, 8.55, -43.4]], .12, 6, { ...W_, group: 1 }).tube([[9.9, 6.4, -43.4], [7.2, 8.5, -43.4]], .08, 5, { ...W_, group: 1 }); up(P.pack(), 'town', null, true)
      const V_ = new Mesh(), r = KS_VINE.route, n = 110, a = KS_VINE.at(3), b = KS_VINE.at(7); V_.tube(Array.from({ length: n + 1 }, (_, i) => r.at(i / n)), .085, 6, { ...o, ...pal('#6ca842', '#3a6a32'), type: K.rope }, .3); up(V_.pack(), 'vine', null, true)
      const S = [.5, 2.2, 3.9, 5.5, 7]; for (let s = a + 2; s < b - .6; s += 2.7) S.push(s); for (let s = b + 3; s < r.len - 1.5; s += 4.6) S.push(s); S.forEach((s, i) => { const L = new Mesh(), p = r.at(s / r.len), k = s < a ? 0 : s < b ? 1 : 2, z = s < b ? 1 : mix(1.15, 3, (s - b) / (r.len - b)); L.push(p[0], p[1], p[2], 0, z); ksBunch(L, [0, 0, 0], i, o); L.pop(); up(L.pack(), 'leaf', { k, at: ksWhen(KS_ROADS[k], p), p }, true) })
    }
    { // 圣托里尼蓝白嵌边石板小巷 + 爱琴海马赛克花砖毯
      const G = new Mesh(); G.grid(1, 34, (u, v) => [mix(-46, 46, u), 0, mix(-6, -76, v)], { group: 0, ...pal('#f4f7fc', '#cad8ec'), type: K.ashlar, edge: .4 }, true, null, (u, v, p) => [p[0] / 1.5, p[2] / .95]); up(G.pack())
      const R = new Mesh(), rug = (x, z, s, c, k, g, ry) => { R.push(x, .05, z, ry); R.poly([[-s, 0, s], [s, 0, s], [s, 0, -s], [-s, 0, -s]], { group: g, ...c, type: K.print }, [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]).poly([[-s * 1.12, -.02, s * 1.12], [s * 1.12, -.02, s * 1.12], [s * 1.12, -.02, -s * 1.12], [-s * 1.12, -.02, -s * 1.12]], { group: g, ...k }, null, [0, 1, 0]); R.pop() }
      rug(KS_FC[0], KS_FC[2] + .4, 3.7, pal('#1e74f4', '#0e42a8'), pal('#ffffff', '#d8e6fc'), 0, .08); rug(KS_DRUM[0], KS_DRUM[2], 4.2, pal('#1ec6dc', '#0e78a8'), pal('#ffd84a', '#dc9224'), 1, -.1); up(R.pack())
    }
    { // 希腊新年幸运石榴与爆裂飞出的红宝石籽
      const o = { group: 0 }, A = new Mesh(), A2 = new Mesh(), S = new Mesh(), at = [], z4 = { group: 4 }; ksRind(A, A2, {}); up(A.pack(), 'rind'); up(A2.pack(), 'pith', null, true); for (let i = 0; i < 6; i++) { const M = new Mesh(), I = new Mesh(); ksPeel(M, I, i, o); up(M.pack(), 'peel', { i }); up(I.pack(), 'peelIn', { i }, true) }
      lump(S, 0, 0, 0, .19, .235, .19, 3, { ...z4, ...pal('#ff2f52', '#c00f3a'), edge: .9 }, .02, 12); S.ball(-.06, .09, .15, .05, 6, { ...z4, ...pal('#ffffff', '#ffe0e4'), edge: .2 }); for (let i = 0; i < 92; i++) { const z = 1 - .5 * (i + .5) / 92, f = i * 2.39996, th = Math.acos(z), d = [0, 1, 2].map(k => abs(atan2(sin(f - PI / 2 - k * TAU / 3), cos(f - PI / 2 - k * TAU / 3)))); if (min(...d) * sin(th) < .11 || th > ksTear(f) - .06 || th < .12) continue; const p = ksOn(th, f, .76); at.push({ x: p[0], y: p[1], z: p[2], s: .94 + .2 * ((i * 7) % 5) / 5 }) } up(S.pack(at), 'seed', null, true)
      const one = (M, p, k) => { lump(M, p[0], p[1], p[2], .25 * k, .34 * k, .25 * k, 4, { ...o, ...pal('#ff2f52', '#c00f3a') }, .02, 12); M.ball(p[0] - .09 * k, p[1] + .14 * k, p[2] + .17 * k, .075 * k, 7, { ...o, ...pal('#ffffff', '#ffd8dc'), edge: .3 }) }; for (let i = 0; i < 15; i++) { const t = i * 2.39996 + .4, M = new Mesh(), p = [KS_FC[0] + cos(t) * .8, KS_FC[1] + sin(t) * .8, KS_FC[2] + 1.5], v = [cos(t) * (3 + 3.4 * ((i * 3) % 5) / 4), 2.4 + 5.4 * ((i * 7) % 6) / 5, 1.6 + 4.4 * ((i * 5) % 7) / 6]; one(M, p, 1); up(M.pack(), 'hop', { p, v, i: 0, end: (v[1] + sqrt(v[1] * v[1] + 44 * (p[1] - .26))) / 22 / 1.05 }, true) }
    }
    { const o = { group: 1 }, F = new Mesh(), S = new Mesh(), J = new Mesh(), at = [{ x: KS_DRUM[0], y: KS_DRUM[1], z: KS_DRUM[2], ry: KS_DRY }]; aegeanDrum(F, S, J, o); up(F.pack(at), 'frame'); up(S.pack(at), 'skin', null, true); up(J.pack(at), 'jing', null, true) }
    { // 巷子两旁蓝白小屋与地中海柏树
      const at = [[], [], []]; for (let i = 0; i < 5; i++) for (const s of [1, -1]) at[(i + (s > 0 ? 1 : 0)) % 3].push({ x: s * (10.4 + .7 * (i % 2)), z: -26 - i * 8.7, ry: -s * PI / 2, s: 1.05 + .1 * ((i * 3) % 4), group: i < 3 ? 0 : 1 }); at.forEach((L, k) => { const M = new Mesh(); grFront(M, 8, 7.2, k + 1, {}); up(M.pack(L), 'town') })
      const T = [pal('#4ec868', '#147a58'), pal('#38b478', '#126a5c')].map((c, i) => { const M = new Mesh(); M.tube([[0, -.2, 0], [.1, 4, 0]], .24, 6, { ...KS_WOOD }, .16); lump(M, 0, 8.6, 0, 1.4, 6.4, 1.4, i + 2, { ...c, type: K.leafy }, .09, 18); return M }); T.forEach((M, i) => up(M.pack([[-12.4, -64, 1], [15.4, -61, 1.1], [-17, -70, 1.2], [19.6, -72, 1.15], [-9.6, -76, .8], [10.4, -77, .85], [-23, -78, 1.2], [25, -78, 1.2]].filter((_, k) => k % 2 === i).map(([x, z, s], k) => ({ x, z, s, group: 3, ry: k * 2 }))), 'town'))
    }
    { // 圣托里尼火山悬崖梯级、满城纯白悬崖小屋与蓝色百叶窗、山顶三蓝顶教堂与伊亚白色风车！
      const o = { group: 3 }, C = new Mesh(); [[42, 0, 3.4, -76.4, 5], [37, 2, 10.4, -82.4, 1], [30, 9, 17.8, -90.4, 2], [23, 16, 25, -98, 3], [17, 24, 31, -103.4, 4]].forEach(([X, y0, y1, zf, s]) => { const P = u => { const t = PI * u, c = cos(t), q = sin(t); return [X * sign(c) * pow(abs(c), .55), zf - 16 * (1 - pow(max(q, 0), .5))] }; C.grid(64, 6, (u, v) => { const p = P(u), n = 1 + .02 * sin(u * 90 + s) * (1 - v) + .04 * (1 - v) + .012 * sin(u * 41 + v * 9); return [p[0] * n, mix(y0 - 1, y1, v), p[1] + (1 - v) * 1.2 + .5 * sin(u * 57 + s) * (1 - v)] }, { ...o, ...pal('#e6ccba', '#a87d76'), type: K.cliff }); C.poly(Array.from({ length: 30 }, (_, i) => { const p = P(i / 29); return [p[0], y1, p[1]] }), { ...o, ...GR_WHITE[2] }, null, [0, 1, 0]) }); up(C.pack(), 'town')
      const H = new Mesh(); KS_HOMES.forEach((h, i) => grHome(H, h, i, o)); up(H.pack(), 'town')
      KS_WINS.forEach((w, i) => { for (const s of [1, -1]) { const M = new Mesh(), hx = w.x - s * w.w / 2, c = { ...o, ...GR_BLUE[w.c] }; M.slab(min(hx, w.x), w.y, w.z, max(hx, w.x), w.y + w.h, w.z + .14, { ...c, type: K.plank, cell: [1, w.h / 4], topType: 0 }); M.slab(min(hx, w.x) + w.w * .1, w.y + w.h * .2, w.z + .14, max(hx, w.x) - w.w * .1, w.y + w.h * .8, w.z + .2, { ...o, ...GR_WHITE[0] }, 'b'); up(M.pack(), 'flap', { i: (i * 5) % KS_WINS.length, s, p: [hx, w.y, w.z] }, true) } })
      const I = new Mesh(), G = new Mesh(), at = [{ x: KS_GATE[0], y: KS_GATE[1], z: KS_GATE[2] }]; santoriniChurch(I, G, o); up(I.pack(at), 'gate'); up(G.pack(at), 'glow', null, true)
      const W_ = new Mesh(); santoriniWindmill(W_, o); up(W_.pack([{ x: -15.4, y: 27.5, z: -103.5, ry: .22, s: .74 }]), 'town')
    }
    { const C = new Mesh(); clouds(C, KS_CLOUD, { group: 3, ...pal('#ffffff', '#dceeff') }); up(C.pack([{ x: KS_IN[0], y: KS_IN[1] - 2.6, z: KS_IN[2] + 9.7 }]), 'drift', null, true) }
  },
  hits: [
    { step: 426, g: 0, dive: 2, leave: 7.4, from: KS_LEG[0][0], way: KS_LEG[0].slice(1, -1), land: KS_LEG[0][KS_LEG[0].length - 1], core: q => carry(ksHang(q), [KS_FC[0], KS_FC[1], KS_FC[2] + (q.hs[0].a < 0 ? KS_R : KS_R * .85)]), burstAt: [[KS_FC[0], KS_FC[1] + KS_R * 1.02, KS_FC[2] + .5]], mid: [KS_FC[0], 0, KS_FC[2]], floor: .1, r0: 5, grow: 46, rate: 2.2, knock: 1.7, quake: 1.2, r: 6.4, n: 440, petals: 60, hole: 2.1, blow: [0, .1, .25], pour: [[-7.6, 4.6, -30.4], [8.2, 4.2, -31.4], [-5.2, .1, -25], [4.6, .1, -25.4], [-4, 8.4, -33.4], [4.8, .1, -37]].map((p, i) => Object.assign(p, { k: [.5, .5, .55, .55, .3, .7][i] })), cols: ['#ff1f55', '#ff4898', '#ffd8e8', '#1e72f4', '#ffe27a'] },
    { step: 432, g: 1, dive: 2, leave: 4.6, from: KS_LEG[1][0], way: KS_LEG[1].slice(1, -1), land: KS_LEG[1][KS_LEG[1].length - 1], core: q => { const { a } = q.hs[1]; return [KS_DRUM[0], KS_DRUM[1], KS_DRUM[2] + 1 - 1.5 * ksTense(q.hs[1]) * (a < 0)] }, mid: [KS_DRUM[0], 0, KS_DRUM[2]], floor: .1, r0: 5, grow: 60, rate: 2.2, knock: 2, quake: 1.6, rings: 3, burstAt: [[KS_DRUM[0], KS_DRUM[1] + 3, KS_DRUM[2] + .4]], r: 7.6, n: 460, petals: 50, hole: 2.6, pour: [[-5.6, 5, -43], [10, 5, -45], [-.3, .1, -36.5], [9.2, .1, -35.6], [.9, 9.6, -46], [9.4, 9.2, -47]].map((p, i) => Object.assign(p, { k: [.5, .5, .6, .6, .3, .3][i] })), cols: ['#1e72f4', '#1ec8dc', '#ffffff', '#ffd84a', '#ff4898'] },
    { step: 442, g: 3, dive: 2, leave: 8.5, from: KS_LEG[2][0], way: KS_LEG[2].slice(1, -1), core: () => [KS_GATE[0], KS_GATE[1] + 5.4, KS_GATE[2]], ring: 42, mid: [0, 20, -98], grow: 2800, rate: 2.2, knock: 1.6, quake: 1.1, r: 30, n: 780, petals: 120, far: 60, cols: ['#1e72f4', '#ffffff', '#ffd84a', '#1ec8dc', '#ff4898'] },
    { step: 448, dive: 2, leave: 4.6, from: [KS_GATE[0], 59, KS_GATE[2] - 8.8], way: [], land: q => ksSunward(q.t, 120), core: q => ksSunward(q.t, 900), ring: 46, breath: 8, knock: .8, r: 30, n: 720, petals: 90, far: 70, floor: 30, pour: [[-13.6, 54, -104], [1.2, 58, -112], [15, 47, -104], [-24, 60, -98], [27, 62, -100], [3, 86, -84]].map((p, i) => Object.assign(p, { k: [.2, .15, .2, .3, .3, .1][i] })), cols: ['#ffc21f', '#fff3b0', '#ff8a1f', '#ffffff', '#ffd84a'], door: DOORWAY[448] }]
}

/* ==================== 十三、家里的窗：2027 新年朝阳与十二座世界地标微缩纪念品 ==================== */
const SILL = { o: 0, to: 0, v: 0, grab: null, open: null, idle: 0, pat: {}, name: '', nameT: -9 }
const SEAT = [0, 1.9, 2.2], SUNAT = [-4.4, 12.6, -90], STRIPES = ['#2f8af0', '#3fae96', '#ff8ab8', '#1fc4cc', '#58e8c0', '#ff8a6a', '#58cc74', '#ff5884', '#ec2c34', '#ffd64e', '#ffa44a', '#1e72f4']
const yard = (x, z) => { const up = ss(-36, -88, z), far = ss(-94, -150, z); return mix(-8.6, 5.2, up) - 9 * far + (1 - .75 * ss(-70, -88, z)) * (1.1 * sin(x * .16 + z * .08) + .6 * sin(x * .37 - z * .19 + 1)) }
const DIGIT = {
  2: [bezierRow([[-3.1, 9.8], [-2.2, 12.2], [.1, 13], [2.5, 12.1], [3.1, 9.7], [2, 7.3]], 11), bezierRow([[2, 7.3], [.6, 5.6], [-1.2, 3.7]], 6), bezierRow([[-1.2, 3.7], [-2.5, 2.4], [-3.3, 1.2]], 5), [[-3.3, 1.2], [0, 1.2], [3.4, 1.2]]],
  7: [[[-3.3, 12.6], [0, 12.6]], [[0, 12.6], [3.3, 12.6]], bezierRow([[3.3, 12.6], [2.2, 9.9], [1, 7]], 6), bezierRow([[1, 7], [.1, 4.2], [-.6, 1.2]], 6)]
}
const borrow = (S, names, c, to, k, ry, send) => S.build((p, name) => { if (!names.includes(name)) return; const v = p.iv, C = cos(ry), Q = sin(ry); for (let o = 0; o < p.inst * 12; o += 12) { const x = (v[o] - c[0]) * k, y = (v[o + 1] - c[1]) * k, z = (v[o + 2] - c[2]) * k, a = v[o + 4], b = v[o + 5]; v[o] = to[0] + x * C + z * Q; v[o + 1] = to[1] + y; v[o + 2] = to[2] - x * Q + z * C; v[o + 3] *= k; v[o + 4] = a * C - b * Q; v[o + 5] = a * Q + b * C; v[o + 8] = 3; v[o + 9] = -1 } send(p) })
const TOYS = [ // 窗外山坡上，十二站世界旅行错落排布、互不遮挡，每一座都可点击弹跳！
  ['悉尼', -8.8, -46, .19, .22, M => sydneyOperaHouse(M, { group: 3 }), STRIPES[0]],
  ['纽约', -11.4, -66, .020, .1, M => statueOfLiberty(M, { group: 3 }, M, M), STRIPES[1]],
  ['富士山', -18.8, -81, .065, 0, M => { mountFuji(M, 0, -2, 0, 86, 72, { group: 3 }); smallSakura(M, -42, 0, 34, 26, 3, { group: 3 }); smallSakura(M, 42, 0, 34, 24, 7, { group: 3 }) }, STRIPES[2]],
  ['马尔代夫', 6.8, -48.5, .54, -.28, M => { mvVilla(M, { group: 3 }); saPalm(M, 3.6, 0, -1, 5.4, 3, { group: 3 }) }, STRIPES[3]],
  ['芬兰', -4.4, -58, .118, -.1, M => santaChapelTree(M, M, { group: 3 }), STRIPES[4]],
  ['威尼斯', 1.8, -72, .132, -.1, M => { M.push(-8, 0, 0); saluteBasilica(M, M, { group: 3 }); M.pop() }, STRIPES[5]],
  ['马丘比丘', 15.8, -84, .42, -.3, M => incaTemple(M, { group: 3 }), STRIPES[6]],
  ['巴黎', -.4, -47, .23, -.2, M => eiffelTower(M, M, M, { group: 3 }), STRIPES[7]],
  ['马特洪峰', -10.2, -56.5, .62, .18, [() => MATTERHORN, ['bod', 'head', 'wide', 'bell', 'hair', 'bib'], [-.7, 0, -19]], STRIPES[8]],
  ['泰姬陵', -6.8, -73, .115, .06, [() => TAJMAHAL, ['low', 'mid', 'red', 'gold'], [26, 19, -131]], STRIPES[9]],
  ['埃及', 6.4, -60, .18, -.24, M => { M.push(0, 0, 6.5); for (let i = 0; i < 9; i++) gizaTier(M, i, { group: 3 }); M.pop() }, STRIPES[10]],
  ['圣托里尼', 11.2, -70, .155, -.1, [() => SANTORINI, ['gate', 'glow'], [1.2, 29, -110]], STRIPES[11]]]
const toyAt = k => { const T = TOYS[k]; return [T[1], yard(T[1], T[2]) - .2, T[2]] }
const HOME = {
  step: 448, indoors: 1, wide: .63, hits: [],
  sky: ['#fffdf0', '#fff0b4', '#ffdca4', '#ffc4b4', '#ecc8ea', '#bcd6fa'].map(rgb), spread: 2, sunDir: V.norm([-.42, .66, .56]), key: [1.14, 1.02, .84], shade: [.8, .78, .98], glow: rgb('#ffe2a0'), pool: ['#ffffff', '#ffffff', '#ffffff'].map(rgb), far: [150, 620], haze: [...rgb('#fff0dc'), .0011], shadow: { c: [0, 0, -56], r: 42, h: 42, d: 130 }, clock: () => 7.6 * TAU, sway: () => .5,
  snow: t => SILL.open === null ? { cols: ['#ffd84a', '#fff0b0', '#ffc02a'], rate: 9, size: .03, fall: .12, z: [1.1, 3.4] } : t > SILL.open + .6 ? { cols: STRIPES, rate: 7, size: .06, fall: .5, wind: .4, z: [5, 26] } : null,
  disc: t => { const a = SILL.open === null ? -1 : t - SILL.open - .35, p = V.sub(SUNAT, SEAT), az = atan2(p[0], -p[2]), el = atan2(p[1], hypot(p[0], p[2])); return a < 0 ? [az, -.09, .072] : [az, mix(-.09, el, outBack(clamp(a / .95), 1.35)), .0725 * (1 + .35 * kick(a - .62, 5, 14))] },
  cam: t => { const e = SILL.open === null ? 0 : easeIO((t - SILL.open - .1) / 2.5), o = SILL.o; return [mix(.02 * sin(t * .5), 0, e), mix(2.32, SEAT[1], e), mix(4.35 - .5 * o - .12 * ss(0, 6, t), SEAT[2], e), 0, mix(1.2, 6, e), mix(58, 60, e)] },
  extra (q, L) {
    const s = SILL, a = s.open === null ? -1 : q.t - s.open, g = max(0, a - .75), out = a < .75 ? 0 : 420 * (1 - exp(-g * 1.05)), hit = new Array(16).fill(0), sun = this.disc(q.t), up = max(0, sun[1]); hit.splice(0, 4, 0, 2.7, -.35, a < 0 ? 0 : 9 * ss(0, 1.6, a)); hit.splice(12, 4, ...SUNAT, s.cover || out); if (s.cover) hit[3] = 0
    const T = homeWords(L), w = a < 0 ? 0 : clamp((a - 1.7) / 3.4); return { hit, str: [1, 1, 1, 1], age: [1, 1, 1, a < .75 ? -1 : g], all: [sin(sun[0]) * cos(up), sin(up), -cos(sun[0]) * cos(up), a < .2 ? .1 + .5 * s.o : .6 + 3.6 * (1 - exp(-(a - .2) * 1.7))], text: w > 0 ? { t: T.t, box: T.box, a: 1, c: rgb('#d8431c'), c2: rgb('#43305e'), show: w } : null }
  },
  acts: {
    left: () => HOME.acts.drape(-1), right: () => HOME.acts.drape(1),
    drape: s => { const o = SILL.o, k = mix(1, .43, o), d = SILL.cover ? -1 : SILL.open === null ? .04 + .42 * o : 3, e = s * (.88 - .872 * k); return { pose: posed([s * .87, 4.32, .092], 0, { s: [k, 1, mix(1, 1.6, o)], rz: s * clamp(SILL.v * .045, -.09, .09) }), core: [e + s * d - s * 2.6, 2.9, .06, o < .01 ? 0 : 2.6], str: 1 } },
    slit: () => SILL.o > .1 || SILL.open !== null ? { gone: 1 } : { str: 1 },
    num: (q, m) => { const a = SILL.open === null ? -1 : q.t - SILL.open - .85 - m.i * .1, p = SILL.pat['n' + m.i], b = p === undefined ? -1 : q.t - p, k = kick(a, 4.6, 13) * (a > 0) + kick(b, 4.6, 14); return { pose: posed(m.c, 0, { s: [1 - .09 * k, 1 + .17 * k, 1 - .09 * k] }) } },
    toy: (q, m) => { const a = SILL.open === null ? -1 : q.t - SILL.open - 1.5 - m.i * .13, p = SILL.pat[m.i], b = p === undefined ? -1 : q.t - p, k = kick(a, 4.8, 14) * (a > 0) + kick(b, 4.4, 14); return { pose: posed(m.c, 0, { s: [1 - .16 * k, 1 + .3 * k, 1 - .16 * k] }) } }
  },
  build (up) {
    const wall = { group: 0, ...pal('#f4c08e', '#e2a06e'), tone: .4 }, wood = { group: 0, ...pal('#eeb06c', '#c67e4c'), type: K.plank }, white = { group: 0, ...pal('#f4e4d0', '#dcbfa8') }
    {
      const M = new Mesh(); M.slab(-7, -1, -.3, -.64, 6.4, 0, wall, 'b').slab(.64, -1, -.3, 7, 6.4, 0, wall, 'b').slab(-.64, 4.22, -.3, .64, 6.4, 0, wall, 'b').slab(-.64, -1, -.3, .64, 1.4, 0, wall, 'bt'); for (const s of [-1, 1]) M.slab(min(s * .62, s * .72), 1.4, -.26, max(s * .62, s * .72), 4.3, .03, white); M.slab(-.72, 4.2, -.26, .72, 4.3, .03, white); M.slab(-1, 1.33, -.3, 1, 1.45, .36, wood).slab(-.92, 1.2, .02, .92, 1.33, .22, { ...wood, ...pal('#d08a52', '#a0603c') })
      M.tube([[-1.02, 4.36, .12], [1.02, 4.36, .12]], .022, 8, { group: 0, ...pal('#ffcf4a', '#b9762c'), type: K.gilt }); for (const s of [-1, 1]) M.ball(s * 1.05, 4.36, .12, .05, 12, { group: 0, ...pal('#ffcf4a', '#b9762c'), type: K.gilt })
      M.slab(-7, -1, 0, 7, .42, .05, { ...white }).slab(-7, .42, 0, 7, .5, .08, wood); for (let i = 0; i < 9; i++) M.slab(-6.6 + i * 1.5, -.7, .05, -5.4 + i * 1.5, .3, .07, { ...white, ...pal('#ead2ba', '#cfa88e') })
      M.push(1.72, 3.3, .02); M.lathe([[0, 0]], 3, white); M.disc([0, 0, .05], .3, 36, { group: 0, ...pal('#fffdf4', '#ffe9c8'), type: K.clock }); M.ring([0, 0, .04], .31, .03, { group: 0, ...pal('#e8573c', '#a82f3c') }, [1, 0, 0], [0, 1, 0], 30, 8); M.pop()
      const F = [[-1.55, 3.35, .5, .36, '#5fc4f0'], [-1.5, 2.72, .36, .48, '#ffb04a'], [-2.05, 2.86, .34, .3, '#8fd86a'], [-2.2, 3.4, .44, .52, '#ff8aa8'], [1.62, 2.55, .52, .38, '#a88af0'], [2.24, 2.9, .4, .54, '#ff9a5a']]; F.forEach(([x, y, w, h, c]) => { M.slab(x - w / 2, y - h / 2, 0, x + w / 2, y + h / 2, .035, wood); M.slab(x - w / 2 + .035, y - h / 2 + .035, .03, x + w / 2 - .035, y + h / 2 - .035, .04, { group: 0, ...pal('#fffaf0', '#f0e4d4') }); M.poly([[x - w * .36, y - h * .32, .045], [x + w * .36, y - h * .32, .045], [x + w * .36, y + h * .32, .045], [x - w * .36, y + h * .32, .045]], { group: 0, ...pal(c, '#fff0c0'), type: K.cloud }, [[-1, -1], [1, -1], [1, 1], [-1, 1]]) })
      up(M.pack(), null, null, true)
      const L_ = new Mesh(); lantern(L_, .47, 1.45, .17, .33, { group: 4 }); up(L_.pack(), null, null, true); const S = new Mesh(); S.poly([[-.03, 1.45, -.02], [.03, 1.45, -.02], [.03, 4.3, -.02], [-.03, 4.3, -.02]], { group: 4, ...pal('#fff2b0', '#ffc83a'), type: K.glow, edge: 0 }, null, [0, 0, 1]); up(S.pack(), 'slit', null, true)
    }
    for (const s of [-1, 1]) { const M = new Mesh(), o = { group: 0, ...pal('#ff9a72', '#ee5c52') }, X = u => s * (.88 - u * .872), Z = (u, v) => .092 + (.02 + .012 * v) * sin(u * 7.5 * TAU + .5 * sin(v * 4)) + .012 * sin(u * 17 + v * 3); M.grid(84, 14, (u, v) => [X(u), mix(4.34, 1.462, v), Z(u, v)], { ...o, cell: [1, 1] }, true); M.grid(84, 1, (u, v) => [X(u), mix(1.52, 1.462, v), Z(u, 1) + .006], { group: 0, ...pal('#ffd45a', '#e0922a') }); for (let i = 0; i < 9; i++) M.ring([X((i + .2) / 8.6), 4.36, .12], .034, .007, { group: 0, ...pal('#ffcf4a', '#b9762c') }, [0, 1, 0], [0, 0, 1], 10, 5); up(M.pack(), s < 0 ? 'left' : 'right', null, true) }
    {
      const M = new Mesh(); land(M, 40, 46, (u, v) => { const z = mix(-14, -190, pow(v, 1.15)), x = (u - .5) * (60 + abs(z) * 1.5); return [x, yard(x, z), z] }, { group: 3, ...pal('#b8ec7a', '#4fb87a') }); [[-130, -430, 90, 60, 66, 2], [-60, -520, 100, 60, 44, 5], [150, -430, 100, 60, 74, 8], [80, -560, 110, 60, 52, 3], [10, -640, 160, 60, 34, 6]].forEach((m, i) => M.grid(30, 10, (u, v) => { const t = u * TAU, r = pow(1 - v, .9) * (1 + .16 * sin(t * 7 + m[5]) * (1 - v * .4)); return [m[0] + cos(t) * m[2] * r, -8 + m[4] * v, m[1] + sin(t) * m[3] * r] }, { group: 3, ...pal('#ffffff', ['#a8b4f0', '#b8b0f0', '#9ab8f4', '#c4b4f0', '#d4c0f0'][i]), type: K.snow, edge: .7 })); up(M.pack(), null, null, true)
      const T = [['#6fdc6a', '#1f9a5a'], ['#ffb86a', '#f0743a'], ['#b0ec5a', '#4fb04a']].map((c, i) => { const B = new Mesh(); B.tube([[0, -.2, 0], [0, 1.05, 0]], .22, 6, { ...pal('#8a583c', '#543228') }, .14); lump(B, 0, 1.48, 0, .78, .82, .78, i + 3, { ...pal(...c), type: K.leafy }, .12, 16); return B }), R = rng(5), put = [[], [], []]; for (let i = 0; i < 120; i++) { const z = -30 - 56 * R(), x = (R() - .5) * (24 + abs(z) * .7); if (TOYS.some(t => hypot(x - t[1], (z - t[2]) * .6) < 5)) continue; put[i % 3].push({ x, y: yard(x, z) - .2, z, s: .8 + R(), ry: R() * 6, group: 3 }) } T.forEach((B, i) => up(B.pack(put[i]), null, null, true))
    }
    [[2, -13], [2, 4.4], [7, 13]].forEach(([d, x], i) => { const M = new Mesh(), c = [x, 5.4, -90]; M.push(c[0], c[1], c[2], 0, .97); DIGIT[d].forEach((p, j) => { const h = STRIPES[i * 4 + j], q = { group: 3, ...pal(h, h), tone: .42, id: newId() }, pts = p.map(([a, b]) => [a, b, 0]); q.b = q.a.map(v => v * .66 + .05); M.tube(pts, 1.42, 16, q); M.ball(...pts[0], 1.42, 16, q); M.ball(...pts[pts.length - 1], 1.42, 16, q) }); M.pop(); up(M.pack(), 'num', { i, c }, true) })
    TOYS.forEach(([, x, z, s, ry, f], i) => { const M = new Mesh(), c = toyAt(i); if (Array.isArray(f)) { try { borrow(f[0](), f[1], f[2], c, s, ry, p => up(p, 'toy', { i, c }, true)) } catch (e) {} return } f(M); up(M.pack([{ x: c[0], y: c[1], z: c[2], s, ry }]), 'toy', { i, c }, true) })
    { const M = new Mesh(); cloudShapes(M, [[-.38, .25, .09, 6], [.32, .26, .085, 11], [.02, .64, .11, 17]], { group: 3, ...pal('#ffffff', '#ffd8d4'), edge: .7 }, 1500); up(M.pack(), null, null, true); up(gulls([[-7, 2.4, -48, 0, .3], [6.6, 1, -44, 1.4, -.4]], { group: 3 }), null, null, true) }
  }
}

/* ==================== 全片的顺序 ==================== */
const FILM = [SYDNEY, NEWYORK, FUJI, MALDIVES, LAPLAND, VENICE, MACHUPICCHU, PARIS, MATTERHORN, TAJMAHAL, GIZA, SANTORINI, HOME]
if (typeof document === 'undefined') self.onmessage = e => { const k = e.data; FILM[k].build((p, name, meta, noShade) => postMessage({ k, p, name, meta, noShade }, [p.vb, p.ib.buffer, p.iv.buffer, p.wv.buffer])); postMessage({ k, done: 1 }) }
