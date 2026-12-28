import { test } from 'node:test'
import assert from 'node:assert/strict'
import { experiment, configs, parseTable } from '../src/stats.js'
const near = (a, b, e = 1e-7) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= e, `${a} vs ${b}`)
test('50 distinct statistical experiments evaluate and produce finite plotted data', () => {
  assert.equal(new Set(configs.map((c) => c.name)).size, 50)
  for (let i = 0; i < 50; i++) {
    const r = experiment(i)
    assert.ok(r.plot.length > 0)
    assert.ok(r.plot.flat().every(Number.isFinite))
    assert.ok(r.rows.every(([, v]) => typeof v !== 'number' || Number.isFinite(v)))
  }
})
test('CSV, sample and population, quantiles, regression, bootstrap', () => {
  assert.deepEqual(parseTable('X,Y\n1,NA\n,2'), [
    [1, null],
    [null, 2],
  ])
  for (const x of ['1,x', 'a,b,c', '0x10', '0,1,2', '1e20']) assert.throws(() => parseTable(x))
  const rows = experiment(0, {}, '1\n2\n3\n4').rows
  near(rows[3][1], 1.75)
  near(rows[7][1], 1.25)
  near(rows[8][1], 5 / 3)
  assert.deepEqual(
    experiment(3, {}, '1,3\n2,5\n3,7\n4,NA').rows.map((r) => r[1]),
    [3, 2, 1, 1, 1],
  )
  near(experiment(11).rows[2][1], Math.sqrt(112) / 6, 0.06)
  assert.throws(() => experiment(3, {}, '1,2\n1,3'))
})
// scipy.stats reference probabilities and inverse CDF at q=.9, default parameters
test('SciPy cross-check of 12 laws and 4 PGFs', () => {
  const ref = [
    [0.436001439744, 7],
    [0.6105212962911392, 7],
    [0.8704, 5],
    [0.258036347776927, 1.2815515655446],
    [0.24492830952462, 1.439755747265],
    [0.308935905849966, 10.644640675668],
    [0.864664716763387, 0.5756462732485],
    [0.7, 0.9],
    [0.419923037609356, 7],
    [0.516096, 9],
    [0.85, 0.75505102572168],
    [0.350651222002515, 0.36995207067378],
  ]
  ref.forEach(([p, q], i) => {
    let r = experiment(12 + i)
    near(r.rows[0][1], p)
    near(r.rows[2][1], q)
  })
  for (let id of [12, 13, 14, 21]) {
    const r = experiment(id, { g: 0.7 })
    near(
      r.rows[3][1],
      r.plot.reduce((s, [x, y]) => s + y * 0.7 ** x, 0),
    )
  }
  for (let p of [0.05, 0.2, 0.75, 0.95])
    for (let n of [1, 15, 60]) near(experiment(12, { n, p, a: 0, z: n }).rows[0][1], 1)
  assert.throws(() => experiment(20, { K: 20, N: 10 }))
  assert.throws(() => experiment(13, { a: 3, z: 2 }))
})
test('Seeded simulations agree with theory and replay deterministically', () => {
  for (let id = 24; id <= 35; id++) {
    const a = experiment(id)
    near(a.rows[0][1], a.rows[1][1], 0.03)
    assert.deepEqual(a, experiment(id))
  }
  near(experiment(24).rows[0][1], 21 / 36)
  near(experiment(33).rows[0][1], 0.5072972343239855)
  near(experiment(35, { n: 3, p: 0.5, r: 2 }).rows[0][1], 3 / 8)
  near(experiment(28, { u: 1, N: 10, K: 4, k: 7 }).rows[0][1], experiment(27).rows[0][1])
  assert.throws(() => experiment(28, { N: 10, n: 20, K: 3 }))
})
test('SciPy and analytical references for 14 inference methods, ties and tails', () => {
  const ref = [
    0.0143058784354296, 0.6268475967814342, 1, 1, 1, 0.5402913746074, 0.0896218583595, 0.99220299096836,
    0.99841100777199, 0.03125, 0.03125, 1, 0.00005645766220868, 0.6065202596868912,
  ]
  ref.forEach((p, i) => near(experiment(36 + i).rows[1][1], p))
  near(experiment(45, { t: 1 }).rows[1][1], 1 / 64)
  near(experiment(45, { t: -1 }).rows[1][1], 1)
  near(experiment(47, {}, '1,4\n2,5\n3,6').rows[1][1], 0.1)
  assert.throws(() => experiment(46, {}, '5\n7'))
  assert.throws(() => experiment(43, {}, '5,6\n6,8'))
  assert.throws(() => experiment(37, {}, '2\n2'))
  assert.throws(() => experiment(41, { X: 9, x: 3 }))
})
test('normal tail resists cancellation, symmetric intervals and boundary probabilities', () => {
  const tail = experiment(15, { a: 10, z: 11 }).rows[0][1]
  near(tail / 7.61966195820302e-24, 1, 1e-12)
  near(tail, experiment(15, { a: -11, z: -10 }).rows[0][1], 1e-34)
  for (let id of [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]) {
    const r = experiment(id, { a: -20, z: -10 })
    assert.ok(r.rows[0][1] >= 0 && r.rows[0][1] <= 1)
  }
})

test('Decimal centring, degenerate tests, decimal ties, TSV blanks and class boundaries', () => {
  assert.deepEqual(parseTable('\t5\n3\t\n6\t7'), [
    [null, 5],
    [3, null],
    [6, 7],
  ])
  assert.throws(() => parseTable('1.00000000000000000001'))
  const flat = '0.1\n0.1\n0.1'
  assert.equal(experiment(0, {}, flat).rows[8][1], 0)
  assert.throws(() => experiment(37, { h: 0.1 }, flat))
  assert.throws(() => experiment(40, {}, '0.2,0.1\n0.3,0.2\n0.4,0.3'))
  assert.throws(() => experiment(46, { h: 0.3 }, '0.1\n0.5'))
  assert.throws(() => experiment(48, {}, '1,.1\n2,.1\n3,.1'))
  assert.throws(() => experiment(48, {}, '1,1\n2,2\n3,3'))
  const tight = experiment(37, { h: 1 }, '1\n1.000000001\n1.000000002')
  near(tight.rows[0][1], Math.sqrt(3), 1e-14)
  assert.ok(tight.rows[6][1].includes('±'))
  assert.equal(experiment(1, { b: 10 }, '0\n.1\n.2\n.3\n1').plot[3][1], 1)
  assert.deepEqual(
    experiment(3, {}, '999999999.9999996,5\n999999999.9999998,6\n1000000000,7')
      .rows.slice(-2)
      .map((x) => x[1]),
    [1, 1],
  )
})
test('Inclusive exact decisions, expected count equality, extreme tails and cancellation', () => {
  for (const f of [0.05, 0.1, 0.125, 0.15, 0.2]) {
    const r = experiment(49, { x: 1, X: 1, p: f, f, t: 1 })
    assert.equal(r.rows[1][1], f)
    assert.equal(r.reject, true)
    assert.equal(r.steps.at(-1), 'p ≤ α = ' + f)
  }
  assert.equal(experiment(41, { p: 0.9, x: 90, X: 100 }).rows[1][1], 1)
  assert.throws(() => experiment(41, { p: 0.901, x: 90, X: 100 }))
  assert.equal(experiment(35, { n: 9, r: 10, p: 0.05 }).rows[0][1], 0)
  near(experiment(35, { n: 10, r: 10, p: 0.05 }).rows[0][1] / 0.05 ** 10, 1, 1e-14)
  near(experiment(16, { a: 39, z: 40, v: 50 }).rows[0][1] / 1.4970014293928886e-39, 1, 1e-8)
  near(experiment(43, {}, '100,50\n0,50').rows[1][1] / 1.5239706048320995e-23, 1, 1e-12)
  assert.equal(experiment(16, { v: 2 }).rows[4][1], null)
  assert.throws(() =>
    experiment(36, { h: 0, s: 1, f: 0.05, t: 1 }, '1.6448536269514722\n0\n0\n1.6448536269514722'),
  )
})
test('Twelve fixed-seed simulations satisfy a binomial standard-error check at each eligible sample size', () => {
  for (let i = 24; i <= 35; i++)
    for (const S of [58, 9709, 9231]) {
      const r = experiment(i, { S, T: 10000 })
      const [p, freq, , n, hits] = r.rows.map((row) => row[1])
      assert.equal(freq, hits / n)
      assert.equal(r.plot.at(-1)[1], freq)
      assert.equal(r.plot.at(-1)[0], 10000)
      assert.ok(
        Math.abs(p - freq) <= 5 * Math.sqrt((p * (1 - p)) / n) + 1 / n,
        'simulation ' + i + ', seed ' + S,
      )
      assert.deepEqual(r.rows, experiment(i, { S, T: 10000 }).rows)
    }
})

test('Discrete quantile is the first support point reaching q, including exact threshold ties', () => {
  for (const [id, params, start] of [
    [12, { n: 1, p: 0.5 }, 0],
    [14, { p: 0.5 }, 1],
    [20, { N: 20, K: 10, n: 1 }, 0],
    [21, { r: 1, p: 0.5 }, 0],
  ]) {
    const quant = (q) => experiment(id, { ...params, q }).rows[2][1]
    assert.equal(quant(0.5), start)
    assert.equal(quant(0.500000000000001), start + 1)
  }
  assert.equal(experiment(13, { l: 1, q: 0.36787944117144233 }).rows[2][1], 1)
})
