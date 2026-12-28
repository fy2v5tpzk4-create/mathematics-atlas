// Q[x], ascending coefficients. Never cancel a denominator without retaining its zeros.
import { fraction as f } from 'mathjs'
const z = f(0),
  o = f(1)
export const show = (q) => q.toFraction()
const nonzero = (q) => !!q.n
const limit = () => {
  throw Error('limit')
}
function trim(p) {
  while (p.length > 1 && !p.at(-1).n) p.pop()
  if (p.length > 33 || p.some((q) => q.n.toString().length + q.d.toString().length > 8192)) limit()
  return p
}
const add = (a, b) =>
  trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || z).add(b[i] || z)))
const scale = (a, q) => trim(a.map((c) => c.mul(q)))
const sub = (a, b) => add(a, scale(b, f(-1)))
function mul(a, b) {
  const r = Array(a.length + b.length - 1).fill(z)
  a.forEach((x, i) => b.forEach((y, j) => (r[i + j] = r[i + j].add(x.mul(y)))))
  return trim(r)
}
const at = (p, x) => p.reduceRight((v, c) => v.mul(x).add(c), z)
export function formatPoly(a) {
  return (
    a
      .map((v, i) =>
        !v.n
          ? ''
          : (v.s < 0 ? '-' : '+') +
            (i && v.abs().equals(o) ? '' : show(v.abs())) +
            (i ? 'x' + (i > 1 ? '^' + i : '') : ''),
      )
      .reverse()
      .join('')
      .replace(/^\+/, '') || '0'
  )
}
function rational(node, getQ) {
  if (node.isParenthesisNode) return rational(node.content, getQ)
  if (node.isSymbolNode && node.name === 'x') return [[z, o], [o], []]
  if (!node.isOperatorNode || node.op === '!') {
    const v = getQ(node)
    if (v?.n === undefined) limit()
    return [[v], [o], []]
  }
  let [a, b, h] = rational(node.args[0], getQ)
  if (node.args.length === 1) return [node.op === '-' ? scale(a, f(-1)) : a, b, h]
  if (node.op === '^') {
    const e = getQ(node.args[1])
    if (e.d !== 1n || e.n > 32n) limit()
    if (!e.n || e.s < 0) h.push(a)
    if (e.s < 0) [b, a] = [a, b]
    let p = [o],
      q = [o]
    for (let i = 0; i < Number(e.n); i++) {
      p = mul(p, a)
      q = mul(q, b)
    }
    return [p, q, h]
  }
  const [c, d, k] = rational(node.args[1], getQ)
  h.push(...k)
  if (node.op === '/') return [mul(a, d), mul(b, c), [...h, c]]
  if (node.op === '*') return [mul(a, c), mul(b, d), h]
  if (['+', '-'].includes(node.op)) return [(node.op === '+' ? add : sub)(mul(a, d), mul(c, b)), mul(b, d), h]
  limit()
}
function isqrt(n) {
  if (!n) return 0n
  let r = 1n << BigInt(Math.ceil(n.toString(2).length / 2))
  for (;;) {
    const t = (r + n / r) >> 1n
    if (t >= r) return r
    r = t
  }
}
export function perfect(q) {
  if (q.s < 0) return
  const n = isqrt(q.n),
    d = isqrt(q.d)
  if (n * n === q.n && d * d === q.d) return f(n, d)
}
function roots(p) {
  const [c, b, a] = p
  if (p.length < 2) return []
  if (!a) return [c.neg().div(b)]
  if (p.length > 3) {
    // A rational factor certifies an exact deflation. If the search fails, no conclusion.
    for (let i = -50; i <= 50; i++)
      if (!at(p, f(i)).n) {
        const r = [p.at(-1)]
        for (let j = p.length - 2; j > 0; j--) r.unshift(p[j].add(r[0].mul(i)))
        const tail = roots(r)
        if (tail.some((x) => typeof x === 'string')) limit()
        return [f(i), ...tail].sort((x, y) => x.compare(y)).filter((x, j, t) => !j || !x.equals(t[j - 1]))
      }
    limit()
  }
  const d = b.mul(b).sub(a.mul(c).mul(4))
  if (d.s < 0) return []
  const m = b.neg().div(a.mul(2)),
    s = perfect(d)
  if (!d.n) return [m]
  if (s) {
    const k = s.div(a.abs().mul(2))
    return [m.sub(k), m.add(k)]
  }
  const rad = d.div(a.mul(a).mul(4))
  return ['-', '+'].map((sign) => (m.n ? show(m) + sign : sign === '-' ? '-' : '') + '√(' + show(rad) + ')')
}
const label = (x) => (typeof x === 'string' ? x : show(x))
const braces = (a) => '{' + a.map(label).join(', ') + '}'
const result = (value, steps = [], status = 'exact') => ({ value, steps, status })
const empty = (steps) => result('∅', steps, 'none')
// A sign can change only at a zero, a pole or an inherited hole.
// Use exact rational test points. Never sort irrational cuts by rounded value.
function chart(a, b, holes, op) {
  const cuts = []
  for (const p of [a, b, ...holes]) {
    if (p.length > 4) limit()
    for (const x of roots(p)) {
      if (typeof x === 'string') limit()
      if (!cuts.some((q) => q.equals(x))) cuts.push(x)
    }
  }
  cuts.sort((x, y) => x.compare(y))
  function satisfies(x) {
    if (holes.some((p) => !at(p, x).n) || !at(b, x).n) return false
    const sign = at(a, x).mul(at(b, x)).compare(0)
    return op === '>' ? sign > 0 : op === '<' ? sign < 0 : op === '>=' ? sign >= 0 : sign <= 0
  }
  if (!cuts.length) return satisfies(z) ? 'ℝ' : '∅'
  const cells = []
  for (let i = 0; i <= cuts.length; i++) {
    const x = !i ? cuts[0].sub(o) : i === cuts.length ? cuts[i - 1].add(o) : cuts[i - 1].add(cuts[i]).div(2)
    cells.push(satisfies(x))
    if (i < cuts.length) cells.push(satisfies(cuts[i]))
  }
  if (cells.every(Boolean)) return 'ℝ'
  const pieces = []
  for (let j = 0; j < cells.length; j++) {
    if (!cells[j]) continue
    const first = j
    while (cells[j + 1]) j++
    if (first === j && j % 2) pieces.push(braces([cuts[(j - 1) / 2]]))
    else {
      const left = !first ? '(−∞' : (first % 2 ? '[' : '(') + show(cuts[Math.floor((first - 1) / 2)])
      const right = j === cells.length - 1 ? '∞)' : show(cuts[Math.floor(j / 2)]) + (j % 2 ? ']' : ')')
      pieces.push(left + ', ' + right)
    }
  }
  return pieces.join(' ∪ ') || '∅'
}

function elementary(node, getQ, action) {
  if (!['sqrt', 'log', 'log2', 'log10', 'exp', 'abs'].includes(node.name) || node.args.length !== 1) limit()
  const [p, q, h] = rational(node.args[0], getQ)
  if (p.length !== 2 || q.length !== 1 || !q[0].n || h.some((v) => v.length > 1 || !v[0].n)) limit()
  const nonnegative = ['sqrt', 'abs'].includes(node.name)
  if (action === 'range') return result(nonnegative ? '[0, ∞)' : node.name === 'exp' ? '(0, ∞)' : 'ℝ')
  if (['exp', 'abs'].includes(node.name)) return result('ℝ')
  const edge = show(p[0].neg().div(p[1]))
  return result(
    p[1].s === q[0].s ? (nonnegative ? '[' : '(') + edge + ', ∞)' : '(−∞, ' + edge + (nonnegative ? ']' : ')'),
  )
}
export function algebra(node, getQ, action) {
  if (
    node.isFunctionNode &&
    node.filter((n) => n.isSymbolNode && n.name === 'x').length &&
    ['domain', 'range'].includes(action)
  )
    return elementary(node, getQ, action)
  const op = node.op,
    relation = ['==', '<', '<=', '>', '>='].includes(op)
  let [a, b, h] = rational(relation ? node.args[0] : node, getQ)
  if (relation) {
    const [c, d, k] = rational(node.args[1], getQ)
    a = sub(mul(a, d), mul(c, b))
    b = mul(b, d)
    h.push(...k)
  }
  if (!b.some(nonzero) || h.some((p) => !p.some(nonzero))) throw Error('undefined')
  const holes = h.filter((p) => p.length > 1)
  const cond = [...new Set(holes.map((p) => formatPoly(p) + ' ≠ 0'))].join(', ') || 'x ∈ ℝ'
  const steps = []
  const step = (rule, to) =>
    steps.push({
      rule,
      condition: cond,
      from: steps.at(-1)?.to || node.toString() + (!relation && action === 'solve' ? ' = 0' : ''),
      to,
    })
  if (action === 'domain' || action === 'range') {
    if (action === 'domain') return result(holes.length ? cond : 'ℝ')
    if (b.length === 2 && a.length <= 2 && holes.length === 1) {
      const ratio = (a[1] || z).div(b[1])
      return result(a[0].equals(ratio.mul(b[0])) ? braces([ratio]) : 'ℝ ∖ ' + braces([ratio]))
    }
    if (holes.length || b.length > 1 || a.length > 3) limit()
    a = scale(a, b[0].inverse())
    if (a.length < 3) return result(a.length === 1 ? braces(a) : 'ℝ')
    const [c, l, q] = a,
      y = show(c.sub(l.mul(l).div(q.mul(4))))
    return result(q.s > 0 ? '[' + y + ', ∞)' : '(−∞, ' + y + ']')
  }
  if (!relation && action !== 'solve') {
    if (b.length > 1 || holes.length) limit()
    a = scale(a, b[0].inverse())
    const s = formatPoly(a)
    step('collect', s)
    if (action === 'diff') {
      const v = formatPoly(a.slice(1).map((q, i) => q.mul(i + 1)))
      step('power', v)
      return result(v, steps)
    }
    if (action === 'integrate') {
      const v = formatPoly([z, ...a.map((q, i) => q.div(i + 1))]) + ' + C'
      step('integral', v)
      return result(v, steps)
    }
    if (action === 'factor') {
      const r = roots(a)
      if (!r.length || r.some((x) => typeof x === 'string')) limit()
      let v = show(a.at(-1)),
        m = a
      for (const x of r)
        while (m.length > 1 && !at(m, x).n) {
          v += '(x' + (x.n ? (x.s > 0 ? '-' : '+') + show(x.abs()) : '') + ')'
          const t = [m.at(-1)]
          for (let j = m.length - 2; j > 0; j--) t.unshift(m[j].add(t[0].mul(x)))
          m = t
        }
      if (m.length > 1) limit()
      step('factor', v)
      return result(v, steps)
    }
    return result(s, steps, 'symbolic')
  }
  const eq = !relation || op === '=='
  if (!eq && (holes.length || b.length > 1)) {
    step('combine', '(' + formatPoly(a) + ')/(' + formatPoly(b) + ') ' + op + ' 0')
    const sol = chart(a, b, holes, op)
    step('sign', sol)
    return sol === '∅' ? empty(steps) : result(sol, steps)
  }
  if (!eq) {
    if (holes.length || b.length > 1 || a.length > 3) limit()
    a = scale(a, b[0].inverse())
  }
  step('collect', formatPoly(a) + (eq ? ' = ' : ' ' + op + ' ') + '0')
  if (a.length === 1) {
    const c = a[0].compare(0)
    const ok = eq ? c === 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '>=' ? c >= 0 : c <= 0
    const value = ok ? (holes.length ? cond : 'ℝ') : '∅'
    step('constant', value)
    return ok ? result(value, steps) : empty(steps)
  }
  let r = roots(a)
  if (eq) {
    if (holes.length && r.some((x) => typeof x === 'string')) limit()
    r = r.filter((x) => holes.every((p) => at(p, x).n))
    step(a.length === 2 ? 'linear' : a.length === 3 ? 'quadratic' : 'deflate', r.length ? braces(r) : '∅')
    return r.length ? result(braces(r), steps) : empty(steps)
  }
  const closed = op.includes('='),
    outside = (op[0] === '>') === a.at(-1).s > 0n
  const [u, v] = r.map(label),
    left = '(−∞, ' + u + (closed ? ']' : ')'),
    right = (closed ? '[' : '(') + (v || u) + ', ∞)'
  const sol =
    a.length === 2
      ? outside
        ? right
        : left
      : r.length === 0
        ? outside
          ? 'ℝ'
          : '∅'
        : r.length === 1
          ? outside
            ? closed
              ? 'ℝ'
              : 'ℝ ∖ ' + braces(r)
            : closed
              ? braces(r)
              : '∅'
          : outside
            ? left + ' ∪ ' + right
            : (closed ? '[' : '(') + u + ', ' + v + (closed ? ']' : ')')
  step('sign', sol)
  return sol === '∅' ? empty(steps) : result(sol, steps)
}
