import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate as c, compileReal, parse } from '../src/engine.js'
import { catalog } from '../src/course.js'
import { decode, storage, fresh } from '../src/store.js'
import { bank } from '../src/learnBank.js'
const eq = (s, v, opts) => assert.equal(c(s, opts).value, v, s)
test('Restricted AST, input modes, function instantiation and scope', () => {
  for (const s of [
    'a=1;eval(1)',
    'import(1)',
    '2+"a"',
    '[1,2][1]',
    'a.b',
    'a=1\n2',
    'x:=2',
    '1 #ignore',
    'constructor(3)',
    'random()',
    'f(2)',
  ])
    assert.throws(() => parse(s), s)
  eq('2(3+4)', '14')
  eq('2^3^2', '512')
  eq('-2^2', '-4')
  eq(String.raw`\frac{1}{3}+\frac{1}{6}`, '1/2')
  eq('f(a)+1', '10/9', { scope: { a: '1/3' }, defs: { f: 'x^2' } })
  assert.equal(c('f(1)', { defs: { f: 'f(x)' } }).status, 'unsupported')
})
test('Integer and rational fidelity, decimals, factorials and combinations', () => {
  eq('0.1+0.2', '3/10')
  eq('12345678901234567890123456789+1', '12345678901234567890123456790')
  eq('1.5e-2', '3/200')
  eq('10%', '1/10')
  eq('2^(-5)', '1/32')
  eq('20!', '2432902008176640000')
  eq('combinations(50,5)', '2118760')
  eq('permutations(12,3)', '1320')
  let x = 2027
  const r = () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return (x % 500) + 1
  }
  for (let i = 0; i < 500; i++) {
    const a = r(),
      b = r(),
      d = r(),
      e = r()
    const ans = c(a + '/' + b + '-' + d + '/' + e)
    assert.equal(ans.status, 'exact')
    const [p, q = 1] = ans.value.split('/').map(Number)
    assert.equal(p * b * e, (a * e - d * b) * q)
  }
})
test('Random factor reconstruction, roots and substitution', () => {
  for (let i = 1; i <= 120; i++) {
    const p = (i % 27) - 13,
      q = (i % 11) - 5
    const src = '(x-(' + p + '))(x-(' + q + '))'
    const roots = [...new Set([p, q])].sort((u, v) => u - v)
    eq(src + '=0', '{' + roots.join(', ') + '}')
    const u = c(src),
      v = c(src, { action: 'factor' })
    assert.equal(u.status, 'symbolic')
    assert.equal(v.status, 'exact')
    for (const x of [p, q, i / 10, -1.5])
      for (const y of [u, v]) assert.ok(Math.abs(compileReal(y.value)({ x }) - (x - p) * (x - q)) < 1e-9)
  }
})
test('Solutions, denominator exclusion, endpoints and unsupported cases', () => {
  eq('(x^2-1)/(x-1)=2', '∅')
  eq('(x^2-1)/(x-1)=3', '{2}')
  eq('x/x=1', 'x ≠ 0')
  eq('x^3-x=0', '{-1, 0, 1}')
  eq('x^2+1=0', '∅')
  eq('x^2<=9', '[-3, 3]')
  eq('x^2>=4', '(−∞, -2] ∪ [2, ∞)')
  eq('-3x>9', '(−∞, -3)')
  eq('x^2>0', 'ℝ ∖ {0}')
  eq('x^2<=0', '{0}')
  eq('1/x>1', '(0, 1)')
  eq('1/(x-2)', 'x-2 ≠ 0', { action: 'domain' })
  eq('x^2-2x', '[-1, ∞)', { action: 'range' })
  for (const s of ['1/0', '0/0', '0^0', 'log(0)', 'inv([1,2;2,4])', '1/(1-1)'])
    assert.equal(c(s).status, 'undefined', s)
  for (const s of [
    'x^3-x-1=0',
    '1/(x^2-2)>1',
    'sin(x^2)=0',
    'foo(2)',
    '2^100000',
    '1e99999999',
    'exp(999999999999)',
    'sin(1e1000)',
  ])
    assert.equal(c(s).status, 'unsupported', s)
  eq('sin(1)', '0.841470984808')
})
test('Principal complex values, exact angles, periodic equations and poles', () => {
  eq('sqrt(-1)', 'i')
  eq('(1+i)^2', '2i')
  eq('arg(-i)', '-90', { angle: 'deg' })
  eq('sin(pi/6)', '1/2')
  eq('cos(90)', '0', { angle: 'deg' })
  assert.equal(c('tan(90)', { angle: 'deg' }).status, 'undefined')
  assert.equal(c('tan(pi/2)').status, 'undefined')
  assert.ok(Number.isNaN(compileReal('tan(x)')({ x: Math.PI / 2 })))
  eq('2^x=8', '{3}')
  eq('exp(x)=-2', '∅')
  eq('log(x)=0', '{1}')
  assert.match(c('sin(x)=1/3').value, /k ∈ ℤ/)
  eq('cos(x)=2', '∅')
})
test('Matrices and vectors, determinant invariants and singular systems', () => {
  eq('inv([1,2;3,4])', '[[-2, 1], [3/2, -1/2]]')
  eq('lusolve([2,1;1,-1],[5,1])', '[[2], [1]]')
  assert.equal(c('lusolve([1,1;1,1],[2,2])').status, 'unsupported')
  eq('cross([1,0,0],[0,1,0])', '[0, 0, 1]')
  eq('dot([1,2],[3,4])', '11')
  for (let i = -30; i <= 30; i++) eq('det([' + i + ',3;5,' + i + '])', String(i * i - 15))
})
test('Symbolic and numerical derivatives, antiderivative', () => {
  eq('x^3+3x', '3x^2+3', { action: 'diff' })
  eq('3x^2', 'x^3 + C', { action: 'integrate' })
  const d = c('sin(x)*exp(x)', { action: 'diff' })
  const g = compileReal(d.value)
  for (let x = -3; x < 3; x += 0.1)
    assert.ok(Math.abs(g({ x }) - Math.exp(x) * (Math.cos(x) + Math.sin(x))) < 1e-10)
})
test('187 course records reference available prerequisites and supported demos', () => {
  assert.equal(catalog.length, 187)
  const ids = new Set(catalog.map((q) => q.course + '/' + q.id))
  assert.equal(ids.size, 187)
  for (const { course, id, card } of catalog) {
    assert.equal(card.length, 8, id)
    assert.ok(card.slice(0, 5).every(Boolean), id)
    if (card[5]) assert.ok(ids.has(course + '/' + card[5]), course + '/' + id + ' needs ' + card[5])
    assert.ok(c(card[6], { action: card[7] }).value, course + '/' + id + ' ' + card[6])
  }
  for (const q of bank()) assert.ok(ids.has(q.course + '/' + q.topic))
})
test('Archive migration, backup, corruption recovery and two-tab conflicts', () => {
  const db = new Map(),
    adapter = { getItem: (k) => db.get(k) || null, setItem: (k, v) => db.set(k, v) }
  const a = storage(adapter, 'x'),
    b = storage(adapter, 'x')
  const first = a.load(),
    second = b.load()
  assert.ok(a.put(first))
  second.lang = 'en'
  assert.equal(b.put(second), false)
  assert.ok(b.put(second, true))
  assert.equal(b.previous().lang, 'zh')
  db.set('x', '{')
  assert.equal(a.load().lang, 'zh')
  assert.equal(a.put(first), false)
  assert.equal(decode(JSON.stringify({ ...fresh(), version: 1, modules: {} })).version, 2)
  for (const bad of ['{"__proto__":{}}', '{"version":3}', '[]']) assert.throws(() => decode(bad))
})
test('Quadratic fields, principal square roots and Gaussian fractions', () => {
  eq('sqrt(8)+sqrt(2)', '3√(2)')
  eq('1/(1+sqrt(2))', '-1 + √(2)')
  eq('sqrt(1/2)*sqrt(8)', '2')
  eq('sqrt(-4)*sqrt(-9)', '-6')
  eq('sqrt(-2)^2', '-2')
  eq('im(sqrt(-2))', '√(2)')
  eq('(2+3i)/(1-i)', '-1/2 + 5/2i')
  eq('(1+i)^(-2)', '-1/2i')
  eq('i^4', '1')
  assert.equal(c('1/(i^2+1)').status, 'undefined')
  assert.equal(c('sqrt(2)+sqrt(3)').status, 'approx')
})
