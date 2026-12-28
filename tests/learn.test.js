import test from 'node:test'
import assert from 'node:assert/strict'
import { bank, papers } from '../src/learnBank.js'
import { grade } from '../src/learnGrade.js'

// Reconstruct inputs independently from the permanent item number. Check by
// substitution, independent sums, invariants or numerical differentiation.
function reference(id) {
  const a = (id % 6) + 2,
    b = Math.floor((id % 30) / 6) + 3,
    n = (id % 30) + 3
  const sum = (m, f) => Array.from({ length: m }, (_, i) => f(i + 1)).reduce((x, y) => x + y, 0)
  const bin = (N, j, p) => (j === 0 ? (1 - p) ** N : (((bin(N, j - 1, p) * (N - j + 1)) / j) * p) / (1 - p))
  const derivative = (f, x, h = 0.00001) => (f(x + h) - f(x - h)) / (2 * h)
  const mean = (a, b) => [a, b + 8, 40, n + 42].reduce((x, y) => x + y) / 4
  const checks = [
    () => 1 / a + 2 / b,
    () => 100 * a - (10 + b) * a,
    () => n,
    () => a + sum(9, () => b),
    () => (b + 2 - 2) / (a + 1 - 1),
    () => 180 - (10 * a + 10 * b + 5),
    () => 5 * a + (b + 6 - a) * 2.5,
    () => a * 4 + a * b + 1,
    () => -1 / (a / b),
    () => a + a + a - b,
    () => sum(a - 1, () => 1 / (a + b - 1)),
    () => mean(a, b),
    () => Math.min(...Array.from({ length: 12 }, (_, x) => x * x - 2 * a * x + b)),
    () => derivative((x) => a * x ** 3 - b * x, 2),
    () => (b + 4 * (a + b) + (4 * a + b)) / 3,
    () => Math.exp(Math.log(b) - Math.log(a)),
    () => [a, 3, -1].reduce((z, x, i) => z + x * [4, b, 2][i], 0),
    () => -3 * a + b + b,
    () => 2 * (a + a + 4 * b),
    () => (a * b * b) / 2,
    () => sum(n + 2, (j) => sum(j, (k) => k)),
    () => sum(a + 6, (j) => (j - 1 - (a + 5) / b) ** 2 * bin(a + 5, j - 1, 1 / b)),
    () => sum(4, (j) => (2 * (j % 2 ? 1 : -1) * Math.sqrt(a) - 3 * (j <= 2 ? 1 : -1) * Math.sqrt(b)) ** 2) / 4,
    () => sum(n + 9, () => a / (n + 9) ** 2),
    () => a * a - 2 * 2,
    () => sum(n, (j) => a * j * j),
    () => 1 / (a - 2 / b),
    () => a * b - 2 * 4,
    () => Math.cosh(Math.log(a + b * n)),
    () => (a * b * b * b) / (1 * 2 * 3),
    () => -(b + 2 * a),
    () => a * ((2 * b) / 10),
    () => a * (b / a) ** 2,
    () => 0.5 * (b / a),
    () => sum(10000, (i) => a * ((i - 0.5) / 10000) ** (a - 1 + b)) / 10000,
    () => derivative((x) => (a + x ** b) / (a + 1), 1),
  ]
  return checks[Math.floor(id / 30)]()
}
test('1080 bilingual items: distinct, finite, reference checked and gradable', () => {
  for (let lang of ['zh', 'en']) {
    const all = bank(lang)
    assert.equal(all.length, 1080)
    assert.equal(new Set(all.map((q) => q.question)).size, all.length)
    for (const [i, q] of all.entries()) {
      assert.equal(q.id, i)
      const expected = reference(i)
      assert.ok(Math.abs(expected - q.num / q.den) < 1e-7, String(i))
      assert.ok(q.level >= 1 && q.level <= 3 && q.hint && q.steps && q.question)
      assert.equal(grade(q, q.answer), 'ok', q.question)
      if (q.sf) assert.equal(q.answer.split(' ')[0], expected.toPrecision(q.sf))
      else {
        assert.equal(grade(q, '(' + 2 * q.num + ')/' + 2 * q.den), 'ok')
        assert.equal(grade(q, '(' + (2 * q.num + 1) + ')/' + 2 * q.den), 'wrong')
      }
    }
  }
})
test('30 papers, 24 items each, two per template, no reuse', () => {
  const all = bank()
  assert.equal(papers.length, 30)
  assert.equal(new Set(papers.flat()).size, 720)
  papers.forEach((p, k) => {
    assert.equal(p.length, 24)
    const items = p.map((id) => all[id])
    assert.ok(items.every((q) => q.course === ['0580', '9709', '9231'][Math.floor(k / 10)]))
    for (const q of items) assert.equal(items.filter((x) => x.family === q.family).length, 2)
  })
})
test('units, 3sf, rational equivalence and invalid forms', () => {
  const qs = bank(),
    item = qs[33 * 30]
  assert.equal(grade(item, '0.750 J'), 'ok')
  assert.equal(grade(item, '0.75 J'), 'precision')
  assert.equal(grade(item, '0.750 m'), 'format')
  const q = qs[30]
  assert.equal(grade(q, '174.000 CNY'), 'ok')
  for (const bad of [
    '174 + 1/0',
    '174.0000000001',
    '174*sqrt(1)',
    '174rad',
    '174/0',
    '174=174',
    '174 1',
    '174(1)',
  ])
    assert.notEqual(grade(q, bad), 'ok')
})
test('guard domains, uniqueness prerequisites and syllabus codes for every parameter pair', async () => {
  const { readFileSync } = await import('node:fs')
  const refs = new Set(
    JSON.parse(readFileSync(new URL('../src/topics.json', import.meta.url), 'utf8')).map(
      ([course, topic]) => course + '-' + topic,
    ),
  )
  for (const row of bank()) {
    const a = 2 + (row.k % 6),
      b = 3 + Math.floor(row.k / 6),
      n = row.k + 3
    assert.ok(refs.has(row.course + '-' + row.topic), row.topic)
    assert.ok(a > 1 && b > 2 && n >= 3 && Number.isInteger(n))
    assert.ok(row.den > 0 && Number.isSafeInteger(row.den) && Number.isSafeInteger(row.num))
    assert.ok(a * b > 2) // matrix invertible
    assert.ok(10 * a + 10 * b + 5 < 180) // a nondegenerate triangle
    assert.ok(a < b + 6 && a + b > 2) // trapezium, sufficient balls
    assert.ok(b / a > 0) // positive log argument after solving
    assert.ok(1 / b > 0 && 1 / b < 1) // binomial law
    assert.ok(10 + b < 100) // discount
    assert.ok(b / 5 > 0 && a > 0) // unique positive flight time, positive radius, length and mass
    if (row.sf) assert.ok(row.sf === 3 && row.num / row.den > 0 && row.num / row.den < 10)
  }
})
test('four ungraded reasoning prompts in both languages and independent teacher rubrics', async () => {
  const { proofs } = await import('../src/learnProof.js')
  for (const t of [(z, e) => z, (z, e) => e]) {
    const items = proofs(t)
    assert.deepEqual(
      items.map((p) => p[7]),
      [1, 0, 1, 0],
    )
    assert.ok(items.every((p) => p[4].length === 3 && p[3] && p[6].length === 2))
  }
  for (let k = -100; k <= 100; k++) {
    assert.equal(((2 * k + 1) ** 2 - 1) % 8, 0)
    if (k > 0) {
      assert.ok(k + 1 / k >= 2)
      assert.equal(k * k + 2 * k + 1, (k + 1) ** 2)
    }
  }
})

test('Equivalent notation, parentheses, powers and percentage inputs use exact arithmetic', () => {
  assert.equal(grade({ num: 61, den: 100 }, '61%'), 'ok')
  assert.equal(grade({ num: 61, den: 100 }, '61 ％'), 'ok')
  assert.equal(grade({ num: 9, den: 4 }, '(−3 ÷ 2)²'), 'ok')
  assert.equal(grade({ num: 3, den: 8 }, '3 × (1/2)^3'), 'ok')
  assert.equal(grade({ num: -4, den: 1 }, '-2^2'), 'ok')
  for (const bad of ['0^0', '1 + 2%', '2^(2^2)', '2^200', '(1/0)^0', '4/0/2', '1+1%0'])
    assert.equal(grade({ num: 1, den: 1 }, bad), 'format', bad)
  const energy = { num: 201, den: 200, sf: 3, unit: 'J' }
  assert.equal(grade(energy, '1.01 J'), 'ok')
  assert.equal(grade(energy, '1.00 J'), 'wrong')
  assert.equal(grade(energy, '1.010 J'), 'precision')
  assert.equal(grade(energy, '1.01 W'), 'format')
  assert.equal(grade(bank()[990], '7.50e-1 J'), 'ok')
})
