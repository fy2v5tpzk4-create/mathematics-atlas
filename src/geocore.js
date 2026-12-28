// Directed constructions. Every reference must resolve to an earlier node.
export const ops = {
  P: ['自由点', 'Point', ''],
  S: ['线段', 'Segment', 'pp'],
  L: ['直线', 'Line', 'pp'],
  R: ['射线', 'Ray', 'pp'],
  C: ['圆心、圆上一点', 'Circle', 'pp'],
  A: ['三点圆弧', 'Arc', 'ppp'],
  T: ['三角形', 'Triangle', 'ppp'],
  Q: ['四边形', 'Quadrilateral', 'pppp'],
  a: ['角', 'Angle', 'ppp'],
  X: ['交点 +', 'Intersect +', 'gg'],
  Y: ['交点 −', 'Intersect −', 'gg'],
  M: ['中点', 'Midpoint', 'pp'],
  B: ['中垂线', 'Perp. bisector', 'pp'],
  D: ['垂线', 'Perpendicular', 'pl'],
  F: ['垂足', 'Projection', 'pl'],
  H: ['平行线', 'Parallel', 'pl'],
  I: ['角平分线', 'Bisect angle', 'ppp'],
  J: ['切线 +', 'Tangent +', 'pc'],
  K: ['切线 −', 'Tangent −', 'pc'],
  O: ['外心', 'Circumcentre', 'ppp'],
  c: ['圆心', 'Centre', 'c'],
  G: ['重心', 'Centroid', 'ppp'],
  N: ['内心', 'Incentre', 'ppp'],
  U: ['垂心', 'Orthocentre', 'ppp'],
  E: ['轴反射', 'Reflect', 'pl'],
  V: ['按向量平移', 'Translate', 'ppp'],
  W: ['绕点旋转 °', 'Rotate °', 'pp'],
  Z: ['以点缩放', 'Dilate', 'pp'],
}
const p = (x, y) => ({ k: 'p', x, y }),
  mul = (a, m) => p(a.x * m, a.y * m),
  add = (a, b) => p(a.x + b.x, a.y + b.y),
  sub = (a, b) => add(a, mul(b, -1)),
  mid = (a, b) => mul(add(a, b), 0.5),
  rot = (a) => p(-a.y, a.x)
const dot = (a, b) => a.x * b.x + a.y * b.y,
  cross = (a, b) => dot(rot(a), b),
  len = (a) => Math.hypot(a.x, a.y),
  dis = (a, b) => len(sub(a, b)),
  eps = 1e-9,
  tau = Math.PI * 2
const unit = (a) => {
  if (len(a) < eps) throw Error('zero')
  return mul(a, 1 / len(a))
}
const line = (a, d, type = 'L') => ({ k: 'l', type, a, b: add(a, d), u: unit(d) })
const foot = (P, l) => add(l.a, mul(l.u, dot(sub(P, l.a), l.u)))
const bis = (a, b) => line(mid(a, b), rot(sub(a, b)))
const ll = (l, m) => {
  const d = cross(l.u, m.u)
  if (Math.abs(d) < eps) throw Error('parallel')
  return add(l.a, mul(l.u, cross(sub(m.a, l.a), m.u) / d))
}
const circum = (a, b, c) => ll(bis(a, b), bis(b, c))
const arg = (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
  wrap = (x) => (x + tau) % tau
function inside(P, l) {
  if (l.k === 'c') return !l.arc || wrap(arg(l.a, P) - l.start) <= l.sweep + eps || dis(l.from, P) < eps
  const t = dot(sub(P, l.a), l.u)
  return l.type === 'L' || (t >= -eps && (l.type === 'R' || t <= dis(l.a, l.b) + eps))
}
function meet(l, m, s) {
  if (m.k === 'l' && l.k === 'c') return meet(m, l, s)
  let P
  if (m.k === 'l') P = ll(l, m)
  else {
    let f, u
    if (l.k === 'l') {
      f = foot(m.a, l)
      u = l.u
    } else {
      const d = dis(m.a, l.a),
        v = unit(sub(l.a, m.a))
      f = add(m.a, mul(v, (m.r * m.r - l.r * l.r + d * d) / (2 * d)))
      u = rot(v)
    }
    // Compare lengths with lengths. An absolute tolerance applied to squared
    // distances can produce false intersections for tiny, disjoint circles.
    const distance = dis(m.a, f)
    const tol = 32 * Number.EPSILON * Math.max(m.r, distance, len(m.a), len(f))
    if (distance - m.r > tol) throw Error('empty')
    const h = Math.abs(distance - m.r) <= tol ? 0 : Math.sqrt((m.r - distance) * (m.r + distance))
    P = add(f, mul(u, s * h))
    if (
      l.k === 'c' &&
      Math.abs(dis(l.a, P) - l.r) > 64 * Number.EPSILON * Math.max(l.r, m.r, len(P), len(l.a), len(m.a))
    )
      throw Error('unstable')
  }
  if (!inside(P, l) || !inside(P, m)) throw Error('outside')
  return P
}
function apply({ op, x, y, v }, r) {
  const [a, b, c] = r
  switch (op) {
    case 'P':
      return p(x, y)
    case 'L':
    case 'S':
    case 'R':
      return line(a, sub(b, a), op)
    case 'T':
    case 'Q': {
      let area = 0,
        per = 0
      r.forEach((q, i) => {
        const t = r[(i + 1) % r.length]
        area += cross(sub(q, a), sub(t, a))
        per += dis(q, t)
      })
      if (r.length === 4) {
        if (r.some((q, i) => Math.abs(cross(sub(r[(i + 1) % 4], q), sub(r[(i + 2) % 4], q))) < eps))
          throw Error('flat')
        const side = (a, b, c) => Math.sign(cross(sub(b, a), sub(c, a)))
        const cut = (a, b, c, d) => side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0
        if (cut(a, b, c, r[3]) || cut(b, c, r[3], a)) throw Error('crossed')
      }
      if (Math.abs(area) < eps) throw Error('flat')
      return { k: 'poly', r, area: Math.abs(area / 2), per }
    }
    case 'a': {
      const u = unit(sub(a, b)),
        w = unit(sub(c, b))
      return { k: 'ang', r, theta: Math.atan2(Math.abs(cross(u, w)), dot(u, w)) }
    }
    case 'X':
    case 'Y':
      return meet(a, b, op === 'X' ? 1 : -1)
    case 'B':
      return bis(a, b)
    case 'C':
      if (dis(a, b) < eps) throw Error('point')
      return { k: 'c', a, r: dis(a, b) }
    case 'A': {
      const o = circum(a, b, c),
        u = arg(o, a),
        w = arg(o, c),
        ccw = wrap(arg(o, b) - u) < wrap(w - u)
      return {
        k: 'c',
        arc: true,
        a: o,
        r: dis(o, a),
        start: ccw ? u : w,
        sweep: ccw ? wrap(w - u) : wrap(u - w),
        from: ccw ? a : c,
        to: ccw ? c : a,
      }
    }
    case 'c':
      return a.a
    case 'J':
    case 'K': {
      const d = dis(a, b.a)
      if (d + 16 * Number.EPSILON * Math.max(d, b.r) < b.r || d < eps) throw Error('interior')
      const u = unit(sub(a, b.a)),
        q = b.r / d
      const normal = add(mul(u, q), mul(rot(u), (op === 'J' ? 1 : -1) * Math.sqrt(Math.max(0, 1 - q * q))))
      if (!inside(add(b.a, mul(normal, b.r)), b)) throw Error('arc')
      return line(a, rot(normal))
    }
    case 'H':
      return line(a, b.u)
    case 'D':
      return line(a, rot(b.u))
    case 'I':
      return line(b, add(unit(sub(a, b)), unit(sub(c, b))))
    case 'M':
      return mid(a, b)
    case 'F':
      return foot(a, b)
    case 'E':
      return sub(mul(foot(a, b), 2), a)
    case 'O':
      return circum(a, b, c)
    case 'U':
      return sub(add(add(a, b), c), mul(circum(a, b, c), 2))
    case 'G':
      return mul(add(add(a, b), c), 1 / 3)
    case 'N': {
      if (Math.abs(cross(sub(b, a), sub(c, a))) < eps) throw Error('flat')
      const i = dis(b, c),
        j = dis(a, c),
        k = dis(a, b)
      return mul(add(add(mul(a, i), mul(b, j)), mul(c, k)), 1 / (i + j + k))
    }
    case 'V':
      return add(a, sub(c, b))
    case 'Z':
      return add(b, mul(sub(a, b), v))
    case 'W': {
      const t = (v * Math.PI) / 180,
        u = sub(a, b)
      return add(b, add(mul(u, Math.cos(t)), mul(rot(u), Math.sin(t))))
    }
  }
}
export function evaluate(nodes) {
  const out = []
  for (const n of nodes) {
    try {
      const r = n.refs.map((i) => out[i]),
        k = ops[n.op][2]
      if (k.length !== r.length || r.some((o, i) => !o || !(k[i] === 'g' ? 'cl' : k[i]).includes(o.k)))
        throw Error()
      const g = apply(n, r)
      if (
        g.k === 'p' &&
        (!Number.isFinite(g.x) || !Number.isFinite(g.y) || Math.max(Math.abs(g.x), Math.abs(g.y)) > 1e8)
      )
        throw Error()
      out.push(g)
    } catch {
      out.push(null)
    }
  }
  return out
}
export const label = (i) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '')
export const seed = () =>
  [
    [-3, -1.6],
    [2.5, -1],
    [0.6, 2.3],
  ].map(([x, y]) => ({ op: 'P', refs: [], x, y }))
export function scene(code) {
  return seed().concat(
    code.split(' ').map((s) => ({
      op: s[0],
      refs: [...s.slice(1).split(':')[0]].map((c) => c.charCodeAt(0) - 65),
      v: Number(s.split(':')[1] || 1),
    })),
  )
}
function equal(a, b) {
  if (!a || !b || a.k !== b.k) return false
  if (a.k === 'p') return dis(a, b) < 1e-6
  if (a.k === 'c') return a.arc === b.arc && dis(a.a, b.a) < 1e-6 && Math.abs(a.r - b.r) < 1e-6
  if (a.k === 'l') return a.type === b.type && Math.abs(cross(a.u, b.u)) < 1e-6 && dis(a.a, foot(a.a, b)) < 1e-6
  return false
}
// Samples are evidence only. Ignore extra free points as possible dependencies.
export function check(nodes, code) {
  const ref = scene(code)
  let possible = nodes.map((_, i) => i).slice(3)
  for (let k = 0; k < 12; k++) {
    const inputs = seed().map((p, i) => ({
      ...p,
      x: p.x + 0.6 * Math.sin(3 * k + i),
      y: p.y + 0.6 * Math.cos(k - 2 * i),
    }))
    const goal = evaluate([...inputs, ...ref.slice(3)]).at(-1)
    const result = evaluate([...inputs, ...nodes.slice(3).map((n) => (n.op === 'P' ? null : n))])
    if (!goal) return -1
    possible = possible.filter((i) => equal(goal, result[i]))
  }
  return possible[0] ?? -1
}

// The rotation and dilation demonstrations transform an entire triangle.
// Keep only the original paired vertices linked, not copies or new user objects.
export function transformGroup({ nodes, activity, challenge }, i) {
  const op = activity === 35 ? 'W' : activity === 36 ? 'Z' : null
  if (
    op &&
    !challenge &&
    [4, 5].includes(i) &&
    [4, 5].every((j) => nodes[j]?.op === op && nodes[j].refs[0] === j - 3 && nodes[j].refs[1] === 0) &&
    nodes[6]?.op === 'T' &&
    nodes[6].refs.join(',') === '0,4,5'
  )
    return [4, 5]
  return [i]
}
