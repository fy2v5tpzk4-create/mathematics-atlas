import test from 'node:test'
import assert from 'node:assert/strict'
import { checks } from '../src/checks.js'
import { catalog } from '../src/course.js'
import { bank } from '../src/learnBank.js'
import { grade } from '../src/learnGrade.js'
import { calculate } from '../src/engine.js'
test('All 187 bilingual section exercises are unique, evaluable and gradable', () => {
  const seen = [new Set(bank('zh').map((q) => q.question)), new Set(bank('en').map((q) => q.question))]
  let count = 0
  for (const { course, id } of catalog) {
    const key = course + '/' + id
    const q = checks[course][id]
    assert.equal(q?.length, 7, key)
    const [zh, en, num, den, working, more, expr] = q
    assert.ok(zh && en && working && expr, key)
    assert.ok(Number.isSafeInteger(num) && Number.isSafeInteger(den) && den > 0, key)
    for (const i of [0, 1]) {
      assert.ok(!seen[i].has(q[i]), key + ' ' + q[i])
      seen[i].add(q[i])
    }
    assert.equal(grade({ num, den }, num + '/' + den), 'ok', key)
    assert.equal(grade({ num, den }, num + 1 + '/' + den), 'wrong', key)
    const result = calculate(expr, { digits: 30 })
    const msg = key + ' ' + expr + ' ' + JSON.stringify(result) + ' expected ' + num + '/' + den
    assert.ok(['exact', 'approx'].includes(result.status), msg)
    if (result.status === 'exact' && /^-?\d+(\/\d+)?$/.test(result.value)) {
      const [a, b = 1n] = result.value.split('/').map(BigInt)
      assert.equal(a * BigInt(den), BigInt(num) * b, msg)
    } else {
      const a = Number(result.approx || result.value)
      assert.ok(Math.abs(a - num / den) < 1e-9, msg)
    }
    count++
  }
  assert.equal(count, 187)
})
