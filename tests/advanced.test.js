import test from 'node:test'
import assert from 'node:assert/strict'
import Decimal from 'decimal.js'
import { models } from '../src/advancedModels.js'
const D = Decimal.clone({ precision: 50 })
const near = (x, y, tol = 1e-10) => assert.ok(Math.abs(x - y) <= tol * Math.max(1, Math.abs(y)), x + ' vs ' + y)
const run = (id, ...p) => models[id].run(...p)
const result = (id, ...p) => run(id, ...p).values
test('60 unique bilingual models at defaults, parameter corners and deterministic random samples', () => {
  assert.equal(models.length, 60)
  assert.equal(new Set(models.map((m) => m.title)).size, 60)
  assert.equal(new Set(models.map((m) => m.formula)).size, 60)
  let seed = 4153
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const m of models) {
    for (const item of [m.title, m.explanation]) assert.equal(item.split('|').filter(Boolean).length, 2)
    const p = m.params
    for (let j = -1; j < (1 << p.length) + 8; j++) {
      const a = p.map(([, v, l, h, step], k) =>
        j < 0
          ? v
          : j >= 1 << p.length
            ? l + Math.round((random() * (h - l)) / step) * step
            : j & (1 << k)
              ? h
              : l,
      )
      const { values, layers } = m.run(...a)
      assert.ok(Object.keys(values).length && layers.length)
      for (const v of Object.values(values)) assert.ok(Number.isFinite(v), m.title)
      for (const { p } of layers)
        for (const [x, y] of p) assert.ok(Number.isFinite(x) && Number.isFinite(y), m.title)
    }
  }
})
test('Secant slopes, limit bounds, jump, derivative crosschecks, optimization, Newton residual', () => {
  for (const x of [-2, -0.3, 0, 1.5, 2]) {
    near(result(0, x, 0.05).m, ((x + 0.05) ** 2 - x ** 2) / 0.05)
    const h = Math.max(0.001, Math.abs(x / 2))
    assert.ok(result(1, h)['sin x/x'] >= Math.cos(h))
    near(result(2, x)['0⁺'], x)
    for (let i = 3; i <= 8; i++) assert.ok(result(i, x)['|Δ FD|'] < 1e-7)
    near(result(9, h)['mₙ'] * 2 * h, -1)
    const rect = result(10, 8, 0.25)
    near(rect.A, rect.Amax)
    near(result(11, h + 0.5, 6).x ** 2, 2)
  }
})
test('All quadratures: independent composite Simpson reference against analytic values; geometric area against Q', () => {
  for (let id = 12; id <= 18; id++)
    for (const b of [0.1, 1.5, 3]) {
      const { values, layers } = run(id, b, 32)
      const f = [
        (x) => x * x,
        Math.exp,
        Math.sin,
        (x) => x * (3 - x),
        (x) => Math.PI * x,
        Math.cosh,
        (x) => 1 + Math.cos(x),
      ][id - 12]
      let integral = 0
      for (let j = 0; j <= 1024; j++)
        integral += (j === 0 || j === 1024 ? 1 : j % 2 === 1 ? 4 : 2) * f((j * b) / 1024)
      near((integral * b) / 3072, values['∫₀ᵇ'])
      let area = 0
      for (const l of layers.filter((l) => l.kind === 'fill')) {
        const [[a], [, u], [c, v]] = l.p
        area += ((c - a) * (u + v)) / 2
      }
      near(area, values.Q)
      if (id === 12) assert.ok(area < values['∫₀ᵇ'])
      if (id === 13) assert.ok(area > values['∫₀ᵇ'])
    }
  const f = (x) => result(19, x, 1).F
  near((f(0.40001) - f(0.39999)) / 0.00002, 0.16, 1e-8)
})
test('Finite sums and tails, Maclaurin approximation vs 50-digit reference', () => {
  for (let n = 1; n <= 18; n++) {
    for (const id of [20, 23, 25]) {
      const { R, Sₙ: s } = result(id, 0.8, n)
      near(s, R)
    }
    near(result(21, -0.8, n)['|Sₙ−R|'], 0.8 ** n / 1.8)
    near(result(22, 2, n)['|Sₙ−R|'], 0.5 * (1 / (n + 1) + 1 / (n + 2)))
    near(result(24, 0.5, n)['|Sₙ−R|'], (2 * n + 4) * 0.5 ** n)
  }
  const x = new D('0.25')
  ;[x.exp(), x.sin(), x.cos(), x.plus(1).ln()].forEach((v, i) =>
    near(result(i + 26, 0.25, 18).P, v.toNumber(), 5e-13),
  )
})
test('ODE convergence and independent RK4 reference, first & second order', () => {
  const k = 1.2
  const F = [
    (x, y) => k * y,
    (x, y) => k * (1 - y),
    (x, y) => k * y * (1 - 0.5 * y),
    (x, y) => x - k * y,
    (x, y) => -k * k * y,
    (x, y, v) => -k * k * y - 2 * k * v,
  ]
  for (let i = 0; i < 6; i++) {
    const derivative = (x, [y, v]) => (i < 4 ? [F[i](x, y), 0] : [v, F[i](x, y, v)])
    const h = 0.005
    let z = [0.7, 0]
    for (let j = 0; j < 400; j++) {
      const step = (v, f = 1) => z.map((a, k) => a + h * f * v[k])
      const x = j * h,
        a = derivative(x, z),
        b = derivative(x + h / 2, step(a, 0.5)),
        c = derivative(x + h / 2, step(b, 0.5)),
        d = derivative(x + h, step(c))
      z = step(a.map((v, k) => (v + 2 * b[k] + 2 * c[k] + d[k]) / 6))
    }
    const out = result(i + 30, 0.7, k, 100)
    near(out['y(2)'], z[0], 2e-9)
    assert.ok(out['|Δ|'] < result(i + 30, 0.7, k, 10)['|Δ|'])
  }
})
test('Linear algebra geometry, Argand moduli, root spacing', () => {
  for (let i = 36; i <= 40; i++) {
    const { values, layers } = run(i, ...models[i].params.map((p) => p[1])),
      q = layers[1].p
    near(
      values.det,
      q.slice(1).reduce((s, [x, y], j) => s + (q[j][0] * y - q[j][1] * x) / 2, 0),
    )
  }
  near(result(41, 2, -1)['u·v'], -2)
  near(result(42, 2, -1).z, -2)
  near(result(43, 2, -1).d, 0)
  for (const a of [0.5, 1.5, 3])
    for (const t of [-2, 0, 2]) {
      for (const i of [44, 45, 46, 47]) near(result(i, a, t)['|w|'], [a, a, 1 / a, a * a][i - 44])
    }
  for (let n = 2; n <= 16; n++)
    for (const [x, y] of run(48, n).layers[1].p) near(Math.cos(Math.atan2(y, x) * n), 1)
})
test('Mechanics: conservation, force balance and projectile endpoints', () => {
  for (const a of [1, 2, 3]) {
    const { s, v } = result(49, 3, 7, a)
    near(v * v, 49 + 2 * a * s)
    const flight = run(50, 10, 0.45 * a)
    near(flight.layers[0].p.at(-1)[1], 0)
    near(flight.layers[0].p[100][1], flight.values.H)
    for (const i of [51, 52]) {
      const [u, v, w] = run(i, a, a / 3).layers.map((l) => l.p[1])
      for (let j = 0; j < 2; j++) near(u[j] + v[j], (i === 51 ? 1 : -1) * w[j])
    }
    near(result(53, 10, a).K, 50 * a)
    near(result(54, Math.PI / 2, 10, a).P, 0)
    const { A, B } = result(55, a, 8)
    near(A + B, 8)
    near(B * 4, 8 * a)
    near(result(56, 0.2, a, 8, 2).F, 32 * a)
    near(result(57, a / 2, 4).E, (a * a) / 2)
    near(result(58, a, a, 8, 1).v, 8 / Math.E)
    for (const e of [0, 0.5, 1]) {
      const o = result(59, e, a, 8)
      near(a * o['v₁'] + o['v₂'], 8 * a)
      near(o['v₂'] - o['v₁'], 8 * e)
      near(o['ΔK'], (-32 * (1 - e * e) * a) / (a + 1))
    }
  }
})
import { integrate } from '../src/advancedIVP.js'
test('Custom RK4: forward/backward consistency, invalid domains, overflow and coarse-step warning', () => {
  const y = integrate('x-y', 0, 3, 1, 100)
  near(y.fine.at(-1)[1], 2 + 2 * Math.exp(-3), 1e-8)
  near(integrate('x-y', 3, 0, y.fine.at(-1)[1], 100).fine.at(-1)[1], 1, 5e-8)
  assert.equal(integrate('10*y', 0, 1, 1, 4).stable, false)
  for (const s of ['1/x', 'sqrt(x)', 'exp(1000)', 'foo(x)', 'z']) assert.throws(() => integrate(s, -1, 1, 1, 8))
  assert.throws(() => integrate('y', 0, 1, 1, 50000))
})
test('Affine IVP: exact rational structure, analytic nodal errors and unsupported cases', () => {
  const v = integrate('x-y', 0, 3, 1, 20).analytic
  assert.deepEqual(v.coeff, ['-1', '1', '0'])
  v.ref.forEach((r, i) => {
    const x = (3 * i) / 40
    near(r, x - 1 + 2 * Math.exp(-x))
  })
  assert.ok(v.maxN > 10 * v.max2N && v.maxN < 20 * v.max2N)
  const z = integrate('-(2*y)/3+(2/3)*y+0.5*x+1', 2, -1, 4, 20).analytic
  assert.deepEqual(z.coeff, ['0', '1/2', '1'])
  near(z.ref.at(-1), 0.25)
  near(integrate('1e-12*y+x', 0, 1, 0, 10).analytic.ref.at(-1), 0.5)
  for (const expr of ['x*y', 'sin(x)', 'x/x', '1/(x+1)', '(x^2-x^2)+y'])
    assert.equal(integrate(expr, 1, 2, 1, 10).analytic, null)
})
test('Affine verification detects cancellation hidden by identical RK4 meshes', () => {
  const out = integrate('1e12+y-1e12', 0, 1, 0.00005, 12)
  assert.equal(out.gap, 0)
  assert.equal(out.stable, false)
  assert.deepEqual(out.analytic.coeff, ['1', '0', '0'])
  near(out.analytic.ref.at(-1), 0.00005 * Math.E)
  assert.ok(out.analytic.max2N > 1e-5)
})
test('Special values, inverse transforms, plane normals and projectile flight time', () => {
  near(result(21, 0, 1).Sₙ, 1)
  near(result(24, 0, 3).R, 1)
  near(result(32, 2, 1.5, 20).Euler, 2)
  for (const x of [-2, -0.4, 0, 0.25, 2])
    for (const y of [-2, -1, 1, 2]) {
      const { values, layers } = run(43, x, y)
      const [px, py] = layers[2].p[1]
      near(px + py, 1)
      near(x - px, y - py)
      near(Math.hypot(x - px, y - py), values.d)
    }
  for (const a of [0.5, 1, 2, 3]) {
    const [, q] = run(39, a).layers
    for (const [i, [x, y]] of q.p.entries()) {
      near(a * x + y, [0, 1, 1, 0, 0][i])
      near(y, [0, 0, 1, 1, 0][i])
    }
  }
  for (const u of [1, 8, 15])
    for (const angle of [0.1, 0.46, 0.9, 1.5]) {
      const out = run(50, u, angle)
      for (const [x, y] of out.layers[0].p) {
        const t = x / (u * Math.cos(angle))
        near(y, t * (u * Math.sin(angle) - 5 * t))
      }
    }
})
