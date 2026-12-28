import test from 'node:test'
import assert from 'node:assert/strict'
import { paper, tracks, roundRatio } from '../src/pathBank.js'
import { check } from '../src/pathGrade.js'
import { printable, worksheet } from '../src/pathPrint.js'

test('Seed replay in both languages, three distinct rounds and correct grading of generated keys', () => {
  for (const track of tracks)
    for (const seed of [...Array.from({ length: 48 }, (_, i) => i * 17307797), 999999999]) {
      const prompts = new Set()
      for (let i = 0; i < 3; i++) {
        const task = paper(track, seed, i)
        const zh = paper(track, seed, i, (z) => z)
        assert.deepEqual(task.params, zh.params)
        assert.equal(task.fields.length, i === 2 ? 9 : 7)
        prompts.add(task.intro)
        for (const [j, f] of task.fields.entries()) {
          assert.equal(f.answer, zh.fields[j].answer)
          assert.equal(check(f, f.answer), 'ok', JSON.stringify([seed, f]))
          if (f.mistake) assert.equal(check(f, f.mistake[0]), 'misconception')
        }
      }
      assert.equal(prompts.size, 3)
    }
  for (const bad of [NaN, -1, 1e9, 1.2, '5']) assert.throws(() => paper('quad', bad, 1))
})
test('Polynomial equivalence, excluded points and coefficient diagnostics', () => {
  const f = { kind: 'poly', answer: 'x² − 3x' }
  for (const text of ['x(x-3)', 'y=x^2 - 3*x', 'f(x)=(x-3/2)^2-9/4', 'x²-3x'])
    assert.equal(check(f, text), 'ok', text)
  for (const text of ['x*(x-3)*(x+1)/(x+1)', 'x²−3x+0/x']) assert.equal(check(f, text), 'domain')
  assert.equal(check(f, 'x^2+3x'), 'linear')
  assert.equal(check(f, 'x^2-3x+1'), 'constant')
  assert.equal(check(f, '3x^2-3x'), 'leading')
})
test('Set comparison identifies missing, extra and excluded roots independently', () => {
  const f = { kind: 'roots', answer: '-1, 3' }
  for (const text of ['{3,−1}', '1±2', 'x=3，x=-2/2', '3;-1;-1']) assert.equal(check(f, text), 'ok')
  assert.equal(check(f, '-1'), 'missing')
  assert.equal(check(f, '3,-1,0'), 'extra')
  assert.equal(check(f, '3,1'), 'both')
  const eq = { ...f, answer: '3', excluded: -1 }
  assert.equal(check(eq, '3,-1'), 'excluded')
  assert.equal(check(eq, '-1'), 'excludedMissing')
  assert.equal(check(eq, '3'), 'ok')
  assert.equal(check({ kind: 'exclude', answer: '-1' }, 'x≠-3/3'), 'ok')
  assert.equal(check({ ...f, answer: '2' }, '2,2'), 'ok')
  assert.equal(check({ ...f, answer: '∅' }, '无实根'), 'ok')
  assert.equal(check({ ...f, answer: '∅' }, ''), 'blank')
})
test('Exact radicals and fractions, requested two places, zero, undefined and unsafe syntax', () => {
  const f = { kind: 'roots', answer: '3 ± sqrt(2)' }
  assert.equal(check(f, '3+sqrt(8)/2, 3-√2'), 'ok')
  assert.notEqual(check(f, '4.41,1.59'), 'ok')
  for (const s of ['4/8', '1-1/2', '0.5']) assert.equal(check({ answer: '1/2' }, s), 'ok')
  for (const s of ['0/0', '1/0', '1e500', 'x=0', 'eval(0)', 'sqrt(-1)', '[0]', '2^99999', '<img>'])
    assert.notEqual(check({ answer: '0' }, s), 'ok')
  assert.equal(roundRatio(1, 8), '0.13')
  assert.equal(roundRatio(1, 2), '0.50')
  assert.throws(() => roundRatio(0, 0))
  const rounded = { kind: 'decimal', answer: '0.50' }
  for (const s of ['0.5', '1/2', '0.500']) assert.equal(check(rounded, s), 'precision')
  assert.equal(check(rounded, '.50'), 'ok')
  assert.equal(check(rounded, '0.49'), 'wrong')
  const q = paper('prob', 0, 2).fields
  assert.equal(
    check(
      q.find((f) => f.id === 'zero'),
      '0/3',
    ),
    'ok',
  )
  assert.equal(
    check(
      q.find((f) => f.id === 'empty'),
      'zero',
    ),
    'wrong',
  )
})
test('Student export is a strict public projection, with no key, teacher notes or executable state', () => {
  for (const key of tracks) {
    const task = paper(key, 9231, 2)
    for (const f of task.fields)
      for (const name of ['answer', 'tip', 'excluded', 'mistake', 'steps']) f[name] = 'SENTINEL'
    assert.doesNotMatch(JSON.stringify(printable(task, false)), /SENTINEL/)
    assert.match(JSON.stringify(printable(task, true)), /SENTINEL/)
    for (const t of [(z, e) => e, (z) => z])
      for (const round of ['all', '0', '1', '2']) {
        const student = worksheet(key, 9231, round, false, t)
        const teacher = worksheet(key, 9231, round, true, t)
        assert.doesNotMatch(student, /solution|<script|<input|答案|Answer\b|data-|<!--|hidden|display:\s*none/i)
        const n = round === 'all' ? 23 : round === '2' ? 9 : 7
        assert.equal(student.split('class="line"').length - 1, n)
        assert.equal(teacher.split('class="solution"').length - 1, n)
      }
  }
})
