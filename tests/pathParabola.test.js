import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parabola } from '../src/pathParabola.js'
import { prepare, series } from '../src/graph-core.js'

test('Vertex form, expanded polynomial, exact solution and plot agree on all 378 slider combinations', () => {
  for (let a = -3; a <= 3; a++)
    for (let h = -3; h <= 3; h++)
      for (let k = -4; k <= 4; k++) {
        if (!a) {
          assert.throws(() => parabola({ a, h, k }))
          continue
        }
        const m = parabola({ a, h, k })
        const fn = prepare(series('y', m.expr)).f(0, 0)
        const expanded = prepare(series('y', m.expanded)).f(0, 0)
        assert.equal(fn(h), k)
        assert.equal(fn(h + 1) - k, a)
        assert.equal(m.roots.length, k === 0 ? 1 : a * k > 0 ? 0 : 2)
        assert.equal(m.exact === '∅', a * k > 0)
        assert.ok(m.D === -4 * a * k)
        for (const r of m.roots) {
          assert.ok(Math.abs(fn(r)) < 1e-12)
          assert.ok(Math.abs(r) <= 5)
        }
        for (const x of [-2, 0, 1, 2]) assert.ok(expanded(x) === fn(x))
      }
})
test('Exact labels include the repeated root once and show surds', () => {
  assert.equal(parabola({ a: 1, h: 2, k: -1 }).exact, '{1, 3}')
  assert.equal(parabola({ a: -2, h: 3, k: 0 }).exact, '{3}')
  assert.equal(parabola({ a: 3, h: 3, k: 1 }).exact, '∅')
  assert.equal(parabola({ a: 1, h: 0, k: -2 }).exact, '{-√(2), √(2)}')
})
