import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate as c, compileReal } from '../src/engine.js'
import { points } from '../src/teacherPaper.js'

test('Strict zero, log bases, poles, near cancellations, overflow and underflow', () => {
  for (const e of [2, 40, 100, 250, 1000]) {
    const r = c('log(1e-' + e + ')', { digits: 30 })
    assert.equal(r.status, 'approx')
    assert.ok(Math.abs(Number(r.value) + e * Math.LN10) < 1e-11)
  }
  assert.equal(c('1/sin(1e-100)').value, '1e+100')
  assert.equal(c('log(1,0.99999999999999999999)').value, '0')
  assert.equal(c('floor(1-1e-100)').value, '0')
  assert.equal(c('ceil(-1+1e-100)').value, '0')
  assert.equal(c('(1e100+1)-1e100+sin(1)').value, '1.84147098481')
  for (const s of ['atan2(0,0)', 'log10(0)', 'log2(0)', 'arg(0)', 'log(12,1)', '0^0', 'mod(8,0)'])
    assert.equal(c(s).status, 'undefined', s)
  for (const s of [
    'log(2,-3)',
    'exp(-1e100)',
    'log(exp(-1e100))',
    'exp(1e100)',
    'cos(pi/2+1e-80)',
    'sin(pi+1e-100)',
    'log(1+1e-100)',
    'sin(1e100)',
    '1/(sqrt(1+1e-100)-1)',
  ])
    assert.equal(c(s).status, 'unsupported', s)
  for (const s of ['atan2(0,0)', 'log(2,1)', 'log(2,-1)', '0^0', '1/0'])
    assert.ok(Number.isNaN(compileReal(s)()))
})
test('Exact periodic reductions and principal values remain consistent with approximations', () => {
  for (const n of [-8, -6, -4, -3, -2, 0, 2, 3, 4, 6, 8]) {
    for (const fn of ['sin', 'cos', 'tan']) {
      const r = c(fn + '(1e100*pi+(' + n + ')*pi/12)')
      if (fn === 'tan' && Math.abs(n) === 6) {
        assert.equal(r.status, 'undefined')
        continue
      }
      assert.equal(r.status, 'exact')
      assert.ok(Math.abs(+r.approx - Math[fn]((n * Math.PI) / 12)) < 1e-10, JSON.stringify(r))
      assert.equal(c(fn + '(' + 15 * n + ')', { angle: 'deg' }).value, r.value)
    }
  }
  assert.equal(c('arg(-1)', { angle: 'deg' }).value, '180')
  assert.equal(c('im(sqrt(-18))').value, '3√(2)')
  assert.equal(c('re((2-3i)^3)').value, '-46')
  assert.equal(c('log(-1)').code, 'binary64')
  assert.equal(c('sqrt(-2)*sqrt(-2)').value, '-2')
  assert.equal(c('tan(x)=1', { angle: 'deg' }).value, 'x = atan(1) + 180°k, k ∈ ℤ (DEG)')
  assert.equal(c('2^x=-1').status, 'none')
  assert.equal(c('1^x=1').value, 'ℝ')
  assert.equal(c('exp(x)=0').status, 'none')
  assert.equal(c('log(x)=-2').value, '{exp(-2)}')
})
test('Domains and ranges, removable holes, constant functions and implicit products', () => {
  for (const [s, action, v] of [
    ['sqrt(2-3x)', 'domain', '(−∞, 2/3]'],
    ['log(3x-2)', 'domain', '(2/3, ∞)'],
    ['log(-x/2)', 'domain', '(−∞, 0)'],
    ['sqrt((2x-1)/(-4))', 'domain', '(−∞, 1/2]'],
    ['exp(x+3)', 'range', '(0, ∞)'],
    ['abs(1-x)', 'range', '[0, ∞)'],
    ['(1-x)/(2x-3)', 'range', 'ℝ ∖ {-1/2}'],
    ['(1-x)/(x-1)', 'range', '{-1}'],
    ['1/x', 'range', 'ℝ ∖ {0}'],
    ['-3(x-2)^2+5', 'range', '(−∞, 5]'],
    ['x^0', 'domain', 'x ≠ 0'],
    ['x/(x-1)-1/(x-1)', 'domain', 'x-1 ≠ 0'],
  ])
    assert.equal(c(s, { action }).value, v, s)
  assert.equal(c('f(1/0)', { defs: { f: '2' } }).status, 'undefined')
  assert.equal(c('f(1/x)', { defs: { f: '2' }, action: 'domain' }).value, 'x ≠ 0')
  assert.equal(c('2x(x-1)').value, '2x^2-2x')
  assert.equal(c('(x(x-1)=0)').value, '{0, 1}')
  assert.equal(c('log(x,-2)', { action: 'diff' }).status, 'unsupported')
  assert.equal(c('x+1', { action: 'solve' }).steps[0].from, 'x + 1 = 0')
  assert.throws(() => points('1,;2,3'))
  assert.throws(() => points('1,,2;2,3'))
  assert.deepEqual(points('1, 2; 3 4'), [
    [1, 2],
    [3, 4],
  ])
})
test('Rational inequalities preserve excluded points and include isolated zeros', () => {
  for (const [s, want] of [
    ['(x+1)/(x-1)>=0', '(−∞, -1] ∪ (1, ∞)'],
    ['(x-2)^2/(x+1)<=0', '(−∞, -1) ∪ {2}'],
    ['(x^2-1)/(x-1)>=0', '[-1, 1) ∪ (1, ∞)'],
    ['1/(-x)>=-1', '(−∞, 0) ∪ [1, ∞)'],
    ['0/(x-1)<=0', '(−∞, 1) ∪ (1, ∞)'],
    ['1/(x-1)^2<=0', '∅'],
    ['1/(1/x)>-1', '(-1, 0) ∪ (0, ∞)'],
    ['1/(x^2+1)>0', 'ℝ'],
  ])
    assert.equal(c(s).value, want, s)
  assert.equal(c('1/(x^2-2)>0').status, 'unsupported')
})
test('Exact system classification, row swaps, singular and complex eigenpairs', () => {
  assert.equal(c('lusolve([0,2;0,3],[4,6])').code, 'rank')
  assert.equal(c('lusolve([0,2;0,3],[4,5])').status, 'none')
  assert.equal(c('lusolve([0,2;1,3],[4,5])').value, '[[-1], [2]]')
  assert.equal(c('inv([1,2,3;4,5,6;7,8,9])').status, 'undefined')
  assert.equal(c('det([1,1;1,1+1e-60])').value, '1/1' + '0'.repeat(60))
  const r = c('eigs([0,-1;1,0])')
  assert.match(r.value, /λ ≈ i /)
  assert.match(r.value, /λ ≈ -i /)
})
