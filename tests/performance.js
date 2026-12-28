// Observational timings. Check outputs even during warm-up, with no speed-based acceptance shortcut.
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
import { calculate, compileReal } from '../src/engine.js'
import { paper } from '../src/pathBank.js'
const y = compileReal('sin(x)*exp(-x^2/10)+cos(3*x)')
const n = 10
const matrix = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 11 : 1)))
const system = 'lusolve(' + JSON.stringify(matrix) + ',' + JSON.stringify(Array(n).fill(20)) + ')'
const run = (s, action) => () => {
  const r = calculate(s, { action })
  assert.ok(r.value && ['symbolic', 'exact', 'approx'].includes(r.status), s)
  return r
}
const cases = [
  ['factorial(1000)', run('1000!')],
  ['expand degree 24', run('(2*x-3)^24', 'expand')],
  ['rational inequality', run('(x-2)^2/(x+1)<=0')],
  ['exact matrix solve 10x10', run(system)],
  ['80-digit working, composite scalar', run('sin(1/3)*exp(5/2)+log(7/11)')],
  ['numerical eigenpairs 3x3', run('eigs([3,1,0;1,4,2;0,2,5])')],
  [
    '10000 real graph evaluations',
    () => {
      let sum = 0
      for (let i = 0; i < 10000; i++) sum += y({ x: i / 1000 })
      assert.ok(Number.isFinite(sum))
    },
  ],
  [
    'two quiz generations',
    () => {
      for (const k of ['prob', 'quad']) assert.equal(paper(k, 879, 2).fields.length, 9)
    },
  ],
]
console.log(
  'Node',
  process.version,
  process.platform,
  process.arch,
  '3 warm-ups, 31 samples, ms (median / p95)',
)
for (const [name, fn] of cases) {
  for (let i = 0; i < 3; i++) fn()
  const times = []
  for (let i = 0; i < 31; i++) {
    const start = performance.now()
    fn()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(name, times[15].toFixed(3), '/', times[29].toFixed(3))
}
