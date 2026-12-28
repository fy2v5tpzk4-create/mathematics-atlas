import test from 'node:test'
import assert from 'node:assert/strict'
import { activities } from '../src/geodata.js'
import { scene, evaluate, check, seed } from '../src/geocore.js'
import { measures } from '../src/geo3.js'
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' ≠ ' + y)
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
test('40 distinct scenes evaluate; challenge references match 12 samples and reject empty attempts', () => {
  assert.equal(new Set(activities.map((a) => a[2])).size, 40)
  activities.forEach(([zh, en, c], i) => {
    const nodes = scene(c),
      res = evaluate(nodes)
    assert.ok(res.every(Boolean), en)
    if (i < 30) {
      assert.ok(check(nodes, c) >= 3, en)
      assert.equal(check(seed(), c), -1)
    }
  })
})
test('500 movable triangle configurations retain independent metric invariants', () => {
  let n = 44
  const u = () => ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 2 ** 32) * 10
  for (let i = 0; i < 500; i++) {
    const nodes = scene('OABC UABC GABC NABC LAB LBC LAC FGH')
    for (let j = 0; j < 3; j++) Object.assign(nodes[j], { x: u(), y: u() })
    const [a, b, c, o, h, g, l] = evaluate(nodes)
    near(d(a, o), d(b, o))
    near(d(b, o), d(c, o))
    near((a.x - h.x) * (b.x - c.x) + (a.y - h.y) * (b.y - c.y), 0)
    near(d(o, h), 3 * d(o, g))
    const dist = (p, q) => Math.abs((l.x - p.x) * (q.y - p.y) - (l.y - p.y) * (q.x - p.x)) / d(p, q)
    near(dist(a, b), dist(b, c))
    near(dist(b, c), dist(c, a))
  }
})
test('degeneracy and out-of-segment handling', () => {
  const n = scene('LAA OABC UABC NABC TABC BAB BAC XHI')
  n[2] = { ...n[1] }
  const r = evaluate(n)
  for (const i of [3, 4, 5, 6, 7, 10]) assert.equal(r[i], null)
  assert.equal(evaluate(scene('SAB ZBA:2 DED XDF')).at(-1), null)
})
test('tangency, reflection, dilation, net, traces of angle sum', () => {
  const [a, b, c, , j, k, g, h] = evaluate(scene(activities[32][2]))
  near(d(a, g), d(a, h))
  near(d(c, g), d(c, b))
  near(j.u.x * (c.x - g.x) + j.u.y * (c.y - g.y), 0)
  near(k.u.x * (c.x - h.x) + k.u.y * (c.y - h.y), 0)
  const sceneAt = (i) => evaluate(scene(activities[i][2]))
  near(sceneAt(37)[3].area, sceneAt(37).at(-1).area)
  near(sceneAt(36)[3].area * 0.36, sceneAt(36).at(-1).area)
  near(
    sceneAt(30)
      .slice(-3)
      .reduce((v, x) => v + x.theta, 0),
    Math.PI,
  )
  const q = measures(3, 4, 12)
  near(q.length, 13)
  near(q.volume, 144)
  near(q.area, 192)
})
import { spatial } from '../src/geo3.js'
test('3D editable points, vector, line, plane, projection, sphere and angular measurements', () => {
  const o = [0, 0, 0],
    x = [1, 0, 0],
    y = [0, 1, 0],
    z = [0, 0, 1],
    a = [2, 3, 4],
    b = [2, 3, -1]
  const values = (type, ...ps) => Object.fromEntries(spatial(type, ps).metrics)
  assert.deepEqual(values(0, x, a).v, [1, 3, 4])
  assert.deepEqual(values(1, x, o).u, [-1, 0, 0])
  assert.deepEqual(values(2, o, x, y).n, [0, 0, 1])
  near(values(3, o, z).V, (4 * Math.PI) / 3)
  near(values(4, a, o, x).d, 5)
  assert.deepEqual(values(5, a, o, x, y).H, [2, 3, 0])
  near(values(6, o, x, z, [0, 1, 1]).d, 1)
  near(values(6, o, x, y, [2, 1, 0]).d, 1)
  assert.deepEqual(values(7, a, b, o, x, y)['∩'], [2, 3, 0])
  near(values(7, o, z, o, x, y)['θ°'], 90)
  near(values(7, z, [1, 0, 1], o, x, y).d, 1)
  near(values(8, o, x, y, o, x, z)['θ°'], 90)
  near(values(8, o, x, y, z, [1, 0, 1], [0, 1, 1]).d, 1)
  assert.throws(() => spatial(2, [o, x, [2, 0, 0]]))
  assert.throws(() => spatial(1, [x, x]))
})

import { activityFor } from '../src/geodata.js'
import { transformGroup } from '../src/geocore.js'
test('Thirty challenge targets satisfy independent coordinate and metric criteria under 24 drags', () => {
  const v = (x, y) => ({ x, y }),
    sub = (p, q) => v(p.x - q.x, p.y - q.y)
  const add = (p, q) => v(p.x + q.x, p.y + q.y)
  const mul = (p, t) => v(p.x * t, p.y * t)
  const dot = (p, q) => p.x * q.x + p.y * q.y
  const perp = (p) => v(-p.y, p.x)
  const det = (p, q) => dot(perp(p), q)
  const norm = (p) => Math.hypot(p.x, p.y)
  const mid = (p, q) => mul(add(p, q), 0.5)
  const foot = (x, p, q) => {
    const u = sub(q, p)
    return add(p, mul(u, dot(sub(x, p), u) / dot(u, u)))
  }
  const lineDistance = (x, p, q) => Math.abs(det(sub(x, p), sub(q, p))) / d(p, q)
  const point = (actual, expected) => {
    assert.equal(actual.k, 'p')
    near(d(actual, expected), 0)
  }
  const line = (l, p, dir) => {
    assert.equal(l.type, 'L')
    near(det(l.u, dir), 0)
    near(det(l.u, sub(p, l.a)), 0)
  }
  const circle = (g, x, r) => {
    assert.equal(g.k, 'c')
    point(g.a, x)
    near(g.r, r)
  }
  for (let k = 1; k <= 24; k++) {
    const pts = seed().map((p, j) => ({
      ...p,
      x: p.x + Math.sin(7 * k + j) * 0.41,
      y: p.y + Math.cos(k + 3 * j) * 0.41,
    }))
    const [a, b, c] = pts
    const out = activities.slice(0, 30).map(([, , code]) => evaluate([...pts, ...scene(code).slice(3)]).at(-1))
    assert.ok(out.every(Boolean))
    const u = sub(b, a),
      w = sub(c, a),
      bc = sub(c, b)
    const g = mul(add(a, add(b, c)), 1 / 3)
    const o = add(a, mul(sub(mul(perp(u), dot(w, w)), mul(perp(w), dot(u, u))), 0.5 / det(u, w)))
    const h = sub(mul(g, 3), mul(o, 2)),
      n = mid(o, h),
      radius = d(a, o)
    const ab = mid(a, b),
      ac = mid(a, c),
      mbc = mid(b, c)
    const footC = foot(c, a, b)
    const bisector = (p, q, r) => add(mul(sub(p, q), 1 / d(p, q)), mul(sub(r, q), 1 / d(r, q)))
    point(out[0], g)
    circle(out[1], o, radius)
    const inc = out[2]
    near(inc.r, Math.abs(det(u, w)) / (norm(u) + norm(w) + norm(bc)))
    for (const [p, q] of [
      [a, b],
      [a, c],
      [b, c],
    ])
      near(lineDistance(inc.a, p, q), inc.r)
    point(out[3], h)
    line(out[4], g, sub(o, g))
    point(out[5], n)
    circle(out[6], n, radius / 2)
    line(out[7], c, sub(ab, c))
    line(out[8], ac, u)
    line(out[9], c, perp(u))
    point(out[10], sub(mul(footC, 2), c))
    point(out[11], add(a, bc))
    point(out[12], add(b, w))
    point(out[13], add(a, mul(u, 1 / 3)))
    point(out[14], add(b, u))
    point(out[15], add(ab, mul(perp(u), Math.sqrt(3) / 2)))
    point(out[16], sub(ac, mul(perp(w), 0.5)))
    line(out[17], b, bisector(a, b, c))
    line(out[18], b, perp(bisector(a, b, c)))
    line(out[19], a, bc)
    point(out[20], foot(a, b, c))
    point(out[21], add(a, mul(u, norm(w) / (norm(w) + norm(bc)))))
    near(d(out[22], a), d(out[22], b))
    near(lineDistance(out[22], b, c), 0)
    circle(out[23], ab, norm(u) / 2)
    circle(out[24], c, lineDistance(c, a, b))
    line(out[25], b, perp(bc))
    point(out[26], mid(b, ab))
    point(out[27], sub(mul(ab, 2), c))
    point(out[28], add(a, mul(sub(mbc, a), 1.5)))
    point(out[29], foot(b, a, add(a, bisector(b, a, c))))
  }
  for (const [, , code] of activities.slice(0, 30)) {
    const hits = activities
      .slice(0, 30)
      .filter(([, , other]) => check(scene(code), other) === scene(code).length - 1)
    assert.equal(hits.length, 1, code)
  }
})
test('Challenge 29 archive migration and paired transformation editing', () => {
  const legacy = activityFor({ activity: 28 }, 28)
  assert.match(legacy[1], /Legacy/)
  assert.equal(legacy[2], 'SBC MBC ZEA:2')
  assert.equal(activityFor({ activity: 28, activityVersion: 2 }, 28), activities[28])
  assert.equal(activityFor({ activity: 5 }, 28), activities[28])
  assert.equal(check(scene(legacy[2]), activities[28][2]), -1)
  for (const activity of [35, 36]) {
    const nodes = scene(activities[activity][2])
    for (const v of [-0.5, 1.5, 3.75]) {
      for (const i of transformGroup({ nodes, activity }, 4)) nodes[i].v = v
      const r = evaluate(nodes)
      near(r[6].area, r[3].area * (activity === 35 ? 1 : v ** 2))
    }
    assert.deepEqual(transformGroup({ nodes }, 4), [4])
  }
})
test('Tiny disjoint circles, flat quads, cancellation and near parallel 3D are not valid intersections', () => {
  const p = (x, y) => ({ op: 'P', x, y, refs: [] })
  const obj = (op, ...refs) => ({ op, refs })
  const nodes = [
    p(0, 0),
    p(1e-6, 0),
    p(0, 9e-6),
    p(1e-6, 9e-6),
    obj('C', 0, 1),
    obj('C', 2, 3),
    obj('L', 2, 3),
    obj('X', 4, 5),
    obj('X', 4, 6),
  ]
  const r = evaluate(nodes)
  assert.equal(r[7], null)
  assert.equal(r[8], null)
  nodes[2].y = nodes[3].y = 2e-6
  near(evaluate(nodes)[7].y, 1e-6)
  nodes[2].y = nodes[3].y = 1e-6
  near(evaluate(nodes)[8].x, 0)
  const pts = [p(1e8, 1e8), p(1e8 - 1, 1e8), p(1e8, 1e8 - 1)]
  near(evaluate([...pts, obj('T', 0, 1, 2)]).at(-1).area, 0.5)
  assert.equal(evaluate([...pts, p(1e8, 1e8 - 0.5), obj('Q', 0, 1, 2, 3)]).at(-1), null)
  const o = [0, 0, 0],
    x = [1, 0, 0],
    y = [0, 1, 0],
    p0 = [0, 0, 1],
    p1 = [1, 0, 1 + 1e-12]
  for (const [op, points] of [
    [6, [o, x, p0, p1]],
    [7, [p0, p1, o, x, y]],
    [8, [o, x, y, p0, p1, [0, 1, 1]]],
  ])
    assert.throws(() => spatial(op, points), /near parallel/)
  assert.throws(() => spatial(0, [o, [1, 0, NaN]]))
})
