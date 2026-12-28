import { compileReal, parse } from './engine.js'
export const types = {
  y: ['函数', 'Function', 'x^2', 'x'],
  eq: ['隐式 = 0', 'Implicit = 0', 'x^2+y^2-4', 'xy'],
  le: ['区域 ≤ 0', 'Region ≤ 0', 'x^2+y^2-4', 'xy'],
  seq: ['数列', 'Sequence', 'n^2', 'n'],
  param: ['参数 x;y', 'Parametric x;y', 'cos(t);sin(t)', 't'],
  polar: ['极径 r(t)', 'Polar r(t)', '2*sin(3*t)', 't'],
  data: ['散点 x,y', 'Scatter x,y', '-2,-1\n0,1\n3,2', ''],
  z: ['曲面 z', 'Surface z', 'sin(x)*cos(y)', 'xy'],
  curve: ['空间曲线', 'Space curve', 'cos(t);sin(t);t/3', 't'],
  surface: ['参数曲面', 'Param. surface', 'sin(u)*cos(v);sin(u)*sin(v);cos(u)', 'uv'],
  implicit: ['隐式曲面 = 0', 'Implicit 3D = 0', 'x^2+y^2+z^2-4', 'xyz'],
  vector: ['向量', 'Vector', '2;1;3', ''],
}
export const spatial = (k) => ['z', 'curve', 'surface', 'implicit', 'vector'].includes(k)
export function series(k = 'y', s = types[k][2], lo, hi, label = '') {
  const periodic = ['param', 'polar', 'surface'].includes(k)
  return {
    k,
    s,
    lo: lo ?? (periodic || k === 'seq' ? 0 : spatial(k) ? -4 : ''),
    hi: hi ?? (periodic ? 2 * Math.PI : k === 'seq' ? 20 : spatial(k) ? 4 : ''),
    label,
  }
}
export function prepare({ k, s, lo, hi }) {
  if (!Object.hasOwn(types, k)) throw Error()
  if (k === 'data') {
    const points = s
      .trim()
      .split(/\r?\n/)
      .map((row) => {
        const pair = row.trim().split(/[ ,\t;]+/)
        if (pair.length !== 2 || pair.some((p) => !p || !Number.isFinite(+p))) throw Error()
        return pair.map(Number)
      })
    if (points.length > 10000) throw Error()
    return { points, fit: regression(points) }
  }
  const vars = types[k][3]
  const parts = s.split(';')
  if (parts.length !== (k === 'param' ? 2 : ['curve', 'surface', 'vector'].includes(k) ? 3 : 1)) throw Error()
  const fs = parts.map((e) => {
    parse(e).traverse((node, path) => {
      if (node.isSymbolNode && path !== 'fn' && ![...vars, 'a', 'b', 'pi', 'e'].includes(node.name))
        throw Error()
    })
    return compileReal(e)
  })
  const f = (a, b) => {
    const scope = { a, b }
    return (x, y, z) => {
      if (vars) scope[vars[0]] = x
      if (vars.length >= 2) scope[vars[1]] = y
      if (vars.length === 3) scope.z = z
      if (k === 'polar') {
        const r = fs[0](scope)
        return [r * Math.cos(x), r * Math.sin(x)]
      }
      return fs.length === 1 ? fs[0](scope) : fs.map((fn) => fn(scope))
    }
  }
  if (
    !(lo === '' || Number.isFinite(lo)) ||
    !(hi === '' || Number.isFinite(hi)) ||
    (lo !== '' && hi !== '' && lo >= hi)
  )
    throw Error()
  if (
    !['y', 'eq', 'le', 'vector'].includes(k) &&
    (lo === '' || hi === '' || Math.max(Math.abs(lo), Math.abs(hi)) > 1e6)
  )
    throw Error()
  if (k === 'seq' && hi - lo > 5000) throw Error()
  return { f }
}
export function regression(pts) {
  if (pts.length < 2 || pts.every(([x]) => x === pts[0][0])) return
  const n = pts.length,
    x0 = pts[0][0],
    y0 = pts[0][1],
    m = pts.reduce((r, [x]) => r + (x - x0) / n, 0),
    h = pts.reduce((r, [, y]) => r + (y - y0) / n, 0)
  let xx = 0,
    xy = 0
  for (const [x, y] of pts) {
    xx += (x - x0 - m) ** 2
    xy += (x - x0 - m) * (y - y0 - h)
  }
  const p = xy / xx,
    q = y0 - p * x0 + (h - p * m)
  if (Number.isFinite(p) && Number.isFinite(q))
    return { p, q, res: pts.map(([x, y]) => [x, y - y0 - h - p * (x - x0 - m)]) }
}
export const valid = (p) => p.every(Number.isFinite)
// Adaptive chord subdivision with a hard work limit. Unresolved jumps leave a gap.
export function sample(fn, l, r, n, scale) {
  const out = []
  let budget = 12000
  function part(a, b, p, q, d) {
    if (--budget < 0) return
    const m = (a + b) / 2,
      h = fn(m)
    if (valid(p) && valid(h) && valid(q)) {
      const err = Math.max(...p.map((v, i) => Math.abs(v + q[i] - 2 * h[i])))
      // A tiny reciprocal can look flat in pixels while crossing a pole.
      const reversal = p.some(
        (v, i) => v < 0 !== q[i] < 0 && (h[i] < Math.min(v, q[i]) || h[i] > Math.max(v, q[i])),
      )
      if (err * scale < 1 && !reversal) {
        out.push([p, q])
        return
      }
    } else if (!valid(p) && !valid(q) && !valid(h)) return
    if (d > 0) {
      part(a, m, p, h, d - 1)
      part(m, b, h, q, d - 1)
    }
  }
  let a = l,
    p = fn(l)
  for (let i = 1; i <= n && budget > 0; i++) {
    const b = l + ((r - l) * i) / n,
      q = fn(b)
    part(a, b, p, q, 9)
    a = b
    p = q
  }
  return out
}
// Marching triangles. Reject edges whose interpolated point has a large residual.
export function contour(f, x0, x1, y0, y1, n, m, fill, refine = false) {
  const result = [],
    dx = (x1 - x0) / n,
    dy = (y1 - y0) / m
  let prev
  function triangle(a, b, c) {
    if (![a, b, c].every(valid)) return
    const nodes = [a, b, c],
      cuts = []
    for (let k = 0; k < 3; k++) {
      const u = nodes[k],
        v = nodes[(k + 1) % 3]
      if (u[2] <= 0 === v[2] <= 0) continue
      if (refine) {
        const cut = edgeZero(f, u, v)
        if (cut) cuts.push(cut)
        continue
      }
      const t = u[2] / (u[2] - v[2]),
        p = [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]
      if (Math.abs(f(...p)) <= 0.3 * Math.abs(u[2] - v[2])) cuts.push(p)
    }
    if (cuts.length === 2) result.push(cuts)
  }
  for (let j = 0; j <= m; j++) {
    const y = y0 + j * dy,
      row = []
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * dx,
        d = [x, y, f(x, y)]
      row.push(d)
      if (i && j) {
        const a = prev[i - 1],
          b = prev[i],
          c = row[i - 1]
        triangle(a, b, d)
        triangle(a, d, c)
        // Sample at the centre and paint from the lower-left corner of this cell.
        if (fill) {
          const mid = f(x - dx / 2, y - dy / 2)
          if (Number.isFinite(mid) && mid <= 0) fill(x - dx, y - dy, dx, dy)
        }
      }
    }
    prev = row
  }
  return result
}
// Refine a sampled local minimum only. The bracket need not be unimodal,
// so callers must test residuals independently before displaying a result.
function minPoint(value, lower, upper) {
  for (let j = 0; j < 76; j++) {
    const m = (upper - lower) / 3
    const v1 = value(lower + m),
      v2 = value(upper - m)
    if (Number.isNaN(v1) || Number.isNaN(v2)) return NaN
    if (v1 < v2) upper -= m
    else if (v1 > v2) lower += m
    else {
      lower += m
      upper -= m
    }
  }
  return (lower + upper) / 2
}

export function zeros(f, l, r, n = 300, tangencies = true) {
  const out = []
  if (!(l < r)) return out
  let a = l,
    p = f(l),
    previous
  for (let i = 1; i <= n; i++) {
    const b = i === n ? r : l + (i * (r - l)) / n,
      q = f(b)
    if (
      Number.isFinite(p) &&
      Number.isFinite(q) &&
      ((p <= 0 && q > 0) || (p >= 0 && q < 0) || (q === 0 && p !== 0))
    ) {
      let x = a,
        y = b,
        v = p
      for (let k = 0; k < 50; k++) {
        const m = (x + y) / 2,
          z = f(m)
        if (!Number.isFinite(z)) break
        if (v === 0) {
          y = x
          break
        }
        if (z === 0) {
          x = y = m
          break
        }
        if (Math.sign(v) === Math.sign(z)) {
          x = m
          v = z
        } else y = m
      }
      const root = p === 0 ? a : q === 0 ? b : (x + y) / 2,
        res = Math.abs(f(root))
      if (
        res < 1e-8 &&
        res <= Math.max(Math.abs(p), Math.abs(q)) * 1e-5 &&
        (!out.length || Math.abs(out.at(-1).x - root) > 1e-7)
      )
        out.push({ x: root, res })
    } else if (
      tangencies &&
      Number.isFinite(previous) &&
      Number.isFinite(p) &&
      Number.isFinite(q) &&
      Math.sign(previous) === Math.sign(p) &&
      Math.sign(p) === Math.sign(q) &&
      Math.abs(p) <= Math.abs(previous) &&
      Math.abs(p) < Math.abs(q)
    ) {
      const x = minPoint((x) => Math.abs(f(x)), l + ((i - 2) * (r - l)) / n, b)
      const res = Math.abs(f(x))
      // Require many orders of improvement to distinguish a true double
      // root from a shallow positive minimum.
      if (
        Number.isFinite(x) &&
        res < 1e-8 &&
        res <= 1e-20 * Math.max(Math.abs(previous), Math.abs(q)) &&
        (!out.length || Math.abs(x - out.at(-1).x) > 1e-7)
      )
        out.push({ x, res })
    }
    previous = p
    a = b
    p = q
  }
  return out
}

// Refine a bracket along a grid edge. Require a small residual even when the
// bracket contracts; a sign change across a pole alone is insufficient.
function edgeZero(f, u, v) {
  if (u[2] === 0) return u.slice(0, 2)
  if (v[2] === 0) return v.slice(0, 2)
  let a = 0,
    b = 1,
    p,
    r
  for (let j = 0; j < 40; j++) {
    const m = (a + b) / 2
    p = [u[0] + (v[0] - u[0]) * m, u[1] + (v[1] - u[1]) * m]
    r = f(...p)
    if (!Number.isFinite(r)) return
    if (r === 0) break
    if (Math.sign(r) === Math.sign(u[2])) a = m
    else b = m
  }
  if (Math.abs(r) <= 1e-8 && Math.abs(r) <= Math.max(Math.abs(u[2]), Math.abs(v[2])) * 1e-5) return p
}
// Explicit surfaces z=f(x,y) and z=g(x,y), restricted to a common square.
export function intersection(f, g, lo, hi, n = 56) {
  const delta = (x, y) => f(x, y) - g(x, y)
  const segments = []
  let residual = 0
  if (lo < hi)
    for (const [p, q] of contour(delta, lo, hi, lo, hi, n, n, null, true)) {
      if (p[0] === q[0] && p[1] === q[1]) continue
      const a = f(...p),
        b = f(...q)
      const x = (p[0] + q[0]) / 2,
        y = (p[1] + q[1]) / 2
      const err = Math.max(Math.abs(f(x, y) - (a + b) / 2), Math.abs(g(x, y) - (a + b) / 2))
      // Reject a segment that bridges an undefined or poorly resolved region.
      if (!Number.isFinite(err) || err > 0.025 * (1 + Math.abs(a) + Math.abs(b))) continue
      segments.push([
        [...p, a],
        [...q, b],
      ])
      residual = Math.max(residual, Math.abs(delta(...p)), Math.abs(delta(...q)))
    }
  return { segments, residual }
}

// Find sign changes on the actual common domain. Also handle an isolated
// shared endpoint where no two-sided numerical bracket is available.
export function crossings(f, g, left, right) {
  const delta = (x) => f(x) - g(x)
  if (left === right) return delta(left) === 0 ? [{ x: left, res: 0 }] : []
  return zeros(delta, left, right, 180)
}

// Reciprocal sign changes alone miss even-order poles and exact grid poles.
// Search for local minima in |1/f| and require growth on both sides over
// two scales. This remains numerical evidence, not a proof of divergence.
export function poles(f, l, r, n = 180) {
  if (!(l < r)) return []
  const step = (r - l) / n,
    h = step / 30
  const value = (x) => {
    const y = f(x)
    return Number.isFinite(y) ? Math.abs(1 / y) : 0
  }
  const out = []
  let a = value(l),
    b = value(l + step)
  for (let i = 1; i < n; i++) {
    const c = value(l + (i + 1) * step)
    if (b <= a && b <= c && (b < a || b < c)) {
      const x = minPoint(value, l + (i - 1) * step, l + (i + 1) * step)
      if (
        x - h >= l &&
        x + h <= r &&
        value(x) < 1e-8 &&
        [-1, 1].every((sign) => {
          const u = Math.abs(f(x + sign * h)),
            v = Math.abs(f(x + (sign * h) / 100))
          return Number.isFinite(u) && Number.isFinite(v) && v > 10 * Math.max(1, u)
        }) &&
        (!out.length || Math.abs(out.at(-1).x - x) > 1e-7)
      )
        out.push({ x, res: Number.isFinite(f(x)) ? value(x) : null })
    }
    a = b
    b = c
  }
  return out
}
