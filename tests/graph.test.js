import test from 'node:test'
import assert from 'node:assert/strict'
import { models } from '../src/graph-models.js'
import { prepare, series, regression, sample, zeros, contour } from '../src/graph-core.js'
test('50 distinct graph models compile and give finite sample values', () => {
  assert.equal(new Set(models.map((r) => JSON.stringify(r.slice(2)))).size, 50)
  for (const [name, , a, ...rows] of models)
    for (const r of rows) {
      const cfg = series(...r),
        f = prepare(cfg).f(a, 0)
      assert.ok(
        [0, 0.5, 1, 2, 3].some((x) => [f(x, x, x)].flat().every(Number.isFinite)),
        name,
      )
    }
})
test('sample rejects chords across poles and jumps', () => {
  for (const [fn, pole] of [
    [(x) => 1 / (x - 0.33), 0.33],
    [Math.tan, Math.PI / 2],
    [(x) => (x < 0 ? 0 : 1), 0],
  ]) {
    const seg = sample((x) => [x, fn(x)], -3, 3, 120, 50)
    assert.ok(seg.length > 30)
    assert.equal(
      seg.some(([[x], [y]]) => x < pole && y >= pole),
      false,
    )
  }
})
test('circle contours, implicit pole', () => {
  const c = contour((x, y) => x * x + y * y - 4, -3, 3, -3, 3, 100, 100)
  assert.ok(c.length > 150 && c.flat().every(([x, y]) => Math.abs(Math.hypot(x, y) - 2) < 0.001))
  assert.equal(contour((x, y) => 1 / (x - 0.35), -1, 1, -1, 1, 20, 20).length, 0)
})
test('roots and residual rejection', () => {
  assert.deepEqual(
    zeros((x) => (x + 2) * (x - 1), -3, 3).map((p) => p.x),
    [-2, 1],
  )
  assert.equal(zeros((x) => 1 / (x - 0.33), -3, 3).length, 0)
})
test('fit and syntax validation', () => {
  assert.deepEqual(
    regression([
      [0, 1],
      [1, 3],
      [2, 5],
    ]),
    {
      p: 2,
      q: 1,
      res: [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
    },
  )
  assert.equal(
    regression([
      [1, 3],
      [1, 6],
    ]),
    undefined,
  )
  for (const r of [
    ['y', 'x+y'],
    ['seq', 'n', 0, 100000],
    ['data', '2,'],
    ['param', 'cos(t)'],
  ])
    assert.throws(() => prepare(series(...r)))
})
import { intersection } from '../src/graph-core.js'
test('3D intersection: sphere-like level sets and oblique planes', () => {
  const { segments, residual } = intersection(
    (x, y) => x * x + y * y,
    () => 4,
    -3,
    3,
  )
  assert.ok(segments.length > 100 && residual < 1e-8)
  for (const [x, y, z] of segments.flat()) {
    assert.ok(Math.abs(z - 4) < 1e-8 && Math.abs(Math.hypot(x, y) - 2) < 1e-8)
  }
  const line = intersection(
    (x, y) => x + y,
    (x, y) => x - y,
    -1,
    1,
  )
  assert.ok(line.segments.length >= 50)
  assert.ok(line.segments.flat().every(([x, y, z]) => y === 0 && z === x))
})
test('3D intersection: reject poles, jumps and disjoint or empty domains', () => {
  for (const f of [(x) => 1 / (x - 0.11), (x) => (x < 0.14 ? 1 : -1), () => 2])
    assert.deepEqual(intersection(f, () => 0, -1, 1).segments, [])
  assert.deepEqual(
    intersection(
      (x) => x,
      () => 0,
      1,
      -1,
    ).segments,
    [],
  )
})

import { crossings, poles } from '../src/graph-core.js'
test('Closed domains, scaled jumps, even and sampled poles, removable holes', () => {
  const left = (x) => x + 1,
    right = Math.cos
  assert.deepEqual(crossings(left, right, 0, 0), [{ x: 0, res: 0 }])
  assert.deepEqual(crossings(left, right, -1, -1), [])
  assert.deepEqual(crossings(left, right, 2, 1), [])
  assert.equal(
    crossings(
      (x) => x,
      (x) => 0,
      0,
      1,
    )[0].x,
    0,
  )
  assert.equal(zeros((x) => (x < 0.007 ? 1e-10 : -1e-10), -1, 1).length, 0)
  assert.equal(
    intersection(
      (x) => (x < 0.007 ? 1e-10 : -1e-10),
      () => 0,
      -1,
      1,
    ).segments.length,
    0,
  )
  for (const [term, x0] of [
    [(x) => 1 / x, 0],
    [(x) => 1 / x ** 2, 0],
    [(x) => 1 / (x - 0.17), 0.17],
  ]) {
    const p = poles(term, -2, 2)
    assert.equal(p.length, 1)
    assert.ok(Math.abs(p[0].x - x0) < 1e-9)
  }
  const tangent = prepare(series('y', 'tan(x)')).f(0, 0)
  const candidates = poles(tangent, -Math.PI, Math.PI)
  assert.equal(candidates.length, 2)
  for (const { x } of candidates) assert.ok(Math.abs(Math.abs(x) - Math.PI / 2) < 1e-10)
  for (const fn of [Math.sin, Math.exp, Math.sqrt, (x) => (x * x - 1) / (x - 1)])
    assert.deepEqual(poles(fn, -5, 5), [])
  for (const pole of [-0.712345, 0, 0.36]) {
    const curves = sample((x) => [x, 1e-6 / (x - pole)], -2, 2, 101, 40)
    assert.ok(curves.length > 90)
    assert.ok(!curves.some(([[l], [r]]) => l < pole && pole < r))
  }
})

test('Implicit inequality fills whole cells from the lower-left using the midpoint sign', () => {
  const cells = []
  contour(
    (x, y) => x + y - 0.5,
    -1,
    1,
    -1,
    1,
    2,
    2,
    (...cell) => cells.push(cell),
  )
  assert.deepEqual(cells, [
    [-1, -1, 1, 1],
    [0, -1, 1, 1],
    [-1, 0, 1, 1],
  ])
})
test('OLS rejects any repeated abscissae-only sample and tolerates large translations', () => {
  for (let n = 2; n <= 25; n++) assert.equal(regression(Array.from({ length: n }, (_, j) => [1, j])), undefined)
  const points = Array.from({ length: 11 }, (_, i) => [1e12 + i, 2 * i + 4])
  const result = regression(points)
  assert.ok(Math.abs(result.p - 2) < 1e-12)
  assert.ok(result.res.every(([, r]) => Math.abs(r) < 1e-10))
})

test('Every graph preset evaluated against independent numerical identities with changed parameters', () => {
  const x = 1.75,
    y = 0.75,
    z = -0.25
  for (const a of [0.5, 1.25]) {
    const b = -0.5,
      pi = Math.PI,
      s = Math.sin,
      c = Math.cos
    const expected = [
      [0.45 * x * x - 2, a * x + 1],
      [a * (x - 2) + 1, 1],
      [Math.abs(x * x - a), x * x - a],
      [a / x],
      [Math.sqrt(x - a)],
      [(x - a) ** 2 - 2],
      [(x + 1) ** 2 + a - 1],
      [x ** 3 + (1 - a) * x * x - a * x],
      [Math.exp(x * Math.log(a))],
      [2 * x + y - a],
      [s(x) * c(a) + c(x) * s(a), s(x)],
      [c(a * x)],
      [s(a * x) / c(a * x)],
      [Math.hypot(x, y) ** 2 - a * a],
      [a * 2 - 3],
      [a ** 2],
      [Math.exp(x) / Math.exp(a), Math.log(x) + a, x],
      [2 + 1 / (x - a), 2],
      [(x * x + a) / x, x],
      [s(x) + c(a * x)],
      [1, c(x)],
      [[3 * c(x), a * s(x)]],
      [[1, 0.5 * (a - 4.9 * 0.5)]],
      [s(x), s(a) + (x - a) * c(a)],
      [s(a * x * x), 0.5 * (1 - c(2 * a * x))],
      [x * ((x * x) / 3 - a), x * x - a],
      [1 / Math.sqrt(2 * pi * Math.exp((x - a) ** 2))],
      [(3 * c(5 * x)) / Math.exp(a * x)],
      [a * Math.log(x)],
      [a * c(x), x],
      [pi / 6],
      [x * x * (x * x - a)],
      [[3 * c(a * x) * c(x), 3 * c(a * x) * s(x)]],
      [[c(x) * (1 + a * s(x)), s(x) * (1 + a * s(x))]],
      [[a * x * c(x), a * x * s(x)]],
      [Math.exp(a * x) + Math.exp(-a * x), Math.exp(a * x) - Math.exp(-a * x)].map((v) => v / 2),
      [[a * x - a * s(x), a - a * c(x)]],
      [[3 * s(a * x), 4 * s(x) * c(x)]],
      [Math.hypot(x, y) ** 4 - a * a * (x - y) * (x + y)],
      [
        [x * c(a), x * s(a)],
        [3 * c(x), 3 * s(x)],
      ],
      [
        [x * x - a * a, 2 * x * a],
        [x, a],
      ],
      [Math.exp(x), (x - a + 1) * Math.exp(a)],
      [(x * x - a * y * y) / 5],
      [(a * x + y) / 2],
      [a * Math.hypot(x, y) ** 2 - 2, b],
      [[2 * c(x), 2 * s(x), a * x]],
      [[c(y) * (2 + a * c(x)), s(y) * (2 + a * c(x)), a * s(x)]],
      [Math.hypot(x, y, z) ** 2 - a * a],
      [
        [a, 1, 0],
        [0, 2, 1],
        [a, 3, 1],
      ],
      [s(a * x) * c(y)],
    ]
    assert.equal(expected.length, models.length)
    models.forEach(([name, , , ...rows], idx) => {
      const got = rows.flatMap((r, j) => {
        const input = r[0] === 'seq' ? 2 : idx === 20 && !j ? 0 : idx === 22 ? 0.5 : idx === 30 ? a / 2 : x
        const cfg = series(...r)
        assert.ok((cfg.lo === '' || input >= cfg.lo) && (cfg.hi === '' || input <= cfg.hi), name)
        return prepare(cfg).f(a, b)(input, y, z)
      })
      const ref = expected[idx].flat()
      assert.equal(got.length, ref.length)
      got.forEach((v, i) =>
        assert.ok(Number.isNaN(ref[i]) ? Number.isNaN(v) : Math.abs(v - ref[i]) < 1e-10, name),
      )
    })
  }
})

test('An off-grid double root, tangent intersection and positive near miss are distinct', () => {
  const f = (x) => (x - 0.315) ** 2
  const t = zeros(f, -1, 1, 19)
  assert.equal(t.length, 1)
  assert.ok(Math.abs(t[0].x - 0.315) < 1e-12)
  const hits = crossings(
    (x) => x * x,
    (x) => 0.63 * x - 0.315 ** 2,
    -1,
    1,
  )
  assert.equal(hits.length, 1)
  assert.ok(Math.abs(hits[0].x - 0.315) < 1e-7)
  assert.deepEqual(
    zeros((x) => f(x) + 1e-14, -1, 1, 19),
    [],
  )
  assert.deepEqual(
    zeros((x) => x, -1, 0, 19),
    [{ x: 0, res: 0 }],
  )
})
