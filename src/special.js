import { fraction as f, isFraction } from 'mathjs'
const show = (q) => q.toFraction()
const zero = f(0),
  one = f(1)
function unwrap(a) {
  return a.isParenthesisNode ? unwrap(a.content) : a
}
function rationalPi(a, exact) {
  // Pairs denote r + sπ; products and divisions outside this subspace are refused.
  a = unwrap(a)
  if (a.isSymbolNode && a.name === 'pi') return [zero, one]
  if (!a.isOperatorNode || !['+', '-', '*', '/'].includes(a.op)) return [exact(a), zero]
  const [p, q] = rationalPi(a.args[0], exact)
  if (a.args.length === 1) return a.op === '-' ? [p.neg(), q.neg()] : [p, q]
  const [r, s] = rationalPi(a.args[1], exact)
  if (a.op === '+') return [p.add(r), q.add(s)]
  if (a.op === '-') return [p.sub(r), q.sub(s)]
  if (a.op === '*' && !q.mul(s).n) return [p.mul(r), p.mul(s).add(q.mul(r))]
  if (a.op === '/' && !s.n && r.n) return [p.div(r), q.div(r)]
  throw Error('unsupported')
}
export function angleValue(a, deg, exact) {
  if (!a.isFunctionNode || a.args.length !== 1 || !['sin', 'cos', 'tan'].includes(a.name)) return
  let mult
  try {
    const [p, q] = rationalPi(a.args[0], exact)
    if (deg ? q.n : p.n) return
    mult = deg ? p.div(180) : q
  } catch {
    return
  }
  const sectors = mult.mul(12)
  if (sectors.d !== 1n) return
  let j = (Number((sectors.s * sectors.n) % 24n) + 24) % 24
  if (j % 2 && j % 3) return
  const sin = (k) => {
    k %= 24
    const i = Math.min(k % 12, 12 - (k % 12))
    return (k > 12 ? '-' : '') + { 0: '0', 2: '1/2', 3: '√(2)/2', 4: '√(3)/2', 6: '1' }[i]
  }
  if (a.name === 'sin') return sin(j)
  if (a.name === 'cos') return sin(j + 6)
  j %= 12
  if (j === 6) throw Error('undefined')
  return (j > 6 ? '-' : '') + { 0: '0', 2: '√(3)/3', 3: '1', 4: '√(3)' }[Math.min(j, 12 - j)]
}
export function specialEquation(a, deg, exact) {
  if (a.op !== '==') return
  let [l, r] = a.args.map(unwrap)
  const isX = (v) => v && unwrap(v).isSymbolNode && unwrap(v).name === 'x'
  if (!l.isFunctionNode && l.op !== '^') [l, r] = [r, l]
  const power = l.op === '^' && isX(l.args[1])
  if (
    !power &&
    !(
      l.isFunctionNode &&
      l.args.length === 1 &&
      isX(l.args[0]) &&
      ['sin', 'cos', 'tan', 'log', 'exp'].includes(l.name)
    )
  )
    return
  const q = exact(r)
  if (!isFraction(q)) throw Error('unsupported')
  const showQ = show(q)
  const solution = (v) => ({ status: v ? 'exact' : 'none', value: v || '∅' })
  if (power) {
    const b = exact(l.args[0])
    if (!isFraction(b) || b.s < 0 || !b.n) throw Error('unsupported')
    if (b.equals(1)) return solution(q.equals(1) ? 'ℝ' : '')
    if (q.s < 0 || !q.n) return solution()
    for (let i = -12; i <= 12; i++) if (b.pow(i).equals(q)) return solution('{' + i + '}')
    return solution('{ln(' + showQ + ')/ln(' + show(b) + ')}')
  }
  if (l.name === 'log') return solution(q.n ? '{exp(' + showQ + ')}' : '{1}')
  if (l.name === 'exp') return solution(q.s < 0 || !q.n ? '' : q.equals(1) ? '{0}' : '{ln(' + showQ + ')}')
  if (l.name !== 'tan' && q.abs().compare(1) > 0) return solution()
  const v = 'a' + l.name + '(' + showQ + ')',
    period = deg ? '360°' : '2π',
    half = deg ? '180°' : 'π'
  const end = 'k, k ∈ ℤ' + (deg ? ' (DEG)' : ' (RAD)')
  if (l.name === 'tan' || (l.name === 'sin' && !q.n))
    return solution('x = ' + (q.n ? v + ' + ' : '') + half + end)
  if (l.name === 'cos') return solution('x = ±' + v + ' + ' + period + end)
  return solution('x = (−1)^k·' + v + ' + ' + half + end)
}
export function linear(A, b) {
  if (!Array.isArray(A) || !Array.isArray(b) || A.length !== b.length || !A.length || A.length > 10)
    throw Error('input')
  const n = A.length
  const a = A.map((row, i) => {
    if (!Array.isArray(row) || row.length !== n || (Array.isArray(b[i]) && b[i].length !== 1))
      throw Error('input')
    return [...row, Array.isArray(b[i]) ? b[i][0] : b[i]]
  })
  let rank = 0
  for (let k = 0; k < n; k++) {
    const pivot = a.findIndex((row, i) => i >= rank && row[k].n)
    if (pivot < 0) continue
    ;[a[pivot], a[rank]] = [a[rank], a[pivot]]
    const d = a[rank][k]
    a[rank] = a[rank].map((x) => x.div(d))
    for (let i = 0; i < n; i++)
      if (i !== rank) {
        const t = a[i][k]
        a[i] = a[i].map((x, j) => x.sub(t.mul(a[rank][j])))
      }
    rank++
  }
  if (rank < n) throw Error(a.slice(rank).some((row) => row[n].n) ? 'inconsistent' : 'rank')
  return a.map((row) => [row[n]])
}
