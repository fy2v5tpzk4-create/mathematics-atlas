import { compileReal } from './engine.js'
// Scalar explicit IVPs only. Compare two step sizes at common mesh nodes.
export function integrate(expression, a, b, y0, n) {
  if (
    ![a, b, y0].every((x) => Number.isFinite(x) && Math.abs(x) <= 1000) ||
    !Number.isInteger(n) ||
    n < 4 ||
    n > 512 ||
    Math.abs(b - a) < 1e-6
  )
    throw Error('parameters')
  const f = compileReal(expression)
  function slope(x, y) {
    const m = f({ x, y })
    if (!Number.isFinite(m) || Math.abs(m) > 1e10 || Math.abs(y) > 1e8) throw Error('range')
    return m
  }
  function solve(N) {
    const h = (b - a) / N,
      p = [[a, y0]]
    let y = y0
    for (let i = 0; i < N; i++) {
      const x = a + i * h
      const k1 = slope(x, y),
        k2 = slope(x + h / 2, y + (h * k1) / 2),
        k3 = slope(x + h / 2, y + (h * k2) / 2),
        k4 = slope(x + h, y + h * k3)
      y += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6
      slope(a + (i + 1) * h, y)
      p.push([a + (i + 1) * h, y])
    }
    return p
  }
  const coarse = solve(n),
    fine = solve(2 * n)
  const gap = Math.max(...coarse.map(([, y], i) => Math.abs(y - fine[i * 2][1])))
  const analytic = verify(expression, a, y0, coarse, fine)
  const agree = (error, ref) => error <= 1e-5 * (1 + Math.abs(ref))
  const stable =
    coarse.every(([, y], i) => agree(Math.abs(y - fine[i * 2][1]), y)) &&
    (!analytic ||
      (analytic.en.every((err, i) => agree(err, analytic.ref[i * 2])) &&
        analytic.e2n.every((err, i) => agree(err, analytic.ref[i]))))
  return { coarse, fine, gap, stable, analytic }
}

import { parse } from './engine.js'
import { fraction as q } from 'mathjs'
import Decimal from 'decimal.js'
const D = Decimal.clone({ precision: 80 })
const scalar = ([a, b]) => !a.n && !b.n
function coefficients(node) {
  // Exact rational triple [A,B,C] represents Ay+Bx+C on the whole real plane.
  if (node.isParenthesisNode) return coefficients(node.content)
  if (node.isSymbolNode && node.name === 'y') return [q(1), q(0), q(0)]
  if (node.isSymbolNode && node.name === 'x') return [q(0), q(1), q(0)]
  if (node.isConstantNode && Math.abs(node.value.e) <= 12) return [q(0), q(0), q(node.value.toFixed())]
  if (node.isOperatorNode) {
    const [u, v] = node.args.map(coefficients)
    if (node.op === '+') return v ? u.map((x, i) => x.add(v[i])) : u
    if (node.op === '-') return v ? u.map((x, i) => x.sub(v[i])) : u.map((x) => x.neg())
    if (node.op === '*' && scalar(u)) return v.map((x) => x.mul(u[2]))
    if (node.op === '*' && scalar(v)) return u.map((x) => x.mul(v[2]))
    if (node.op === '/' && scalar(v) && v[2].n) return u.map((x) => x.div(v[2]))
  }
  throw Error('unverified')
}
function verify(expression, a, y0, coarse, fine) {
  try {
    const coeff = coefficients(parse(expression, true))
    if (coeff.some((x) => x.n > 1000000000000n || x.d > 1000000000000n)) return null
    const [A, B, C] = coeff.map((x) => new D(String(x.n * x.s)).div(String(x.d)))
    const initial = A.mul(y0).add(B.mul(a)).add(C)
    if (
      A.mul(new D(fine.at(-1)[0]).sub(a))
        .abs()
        .gt(30)
    )
      return null
    const solution = (x) => {
      const h = new D(x).sub(a)
      const r = A.isZero() ? h : A.mul(h).exp().sub(1).div(A)
      const s = A.isZero() ? h.mul(h).div(2) : r.sub(h).div(A)
      return initial.mul(r).add(B.mul(s)).add(y0)
    }
    const ref = fine.map(([x]) => solution(x))
    const errors = (points) =>
      points.map(([x, y], i) => ref[i * (points === fine ? 1 : 2)].sub(y).abs().toNumber())
    const en = errors(coarse),
      e2n = errors(fine)
    return {
      coeff: coeff.map((x) => x.toFraction()),
      formula: A.isZero() ? 'r=h, s=h²/2' : 'r=(exp(Ah)−1)/A, s=(r−h)/A',
      ref: ref.map((x) => x.toNumber()),
      en,
      e2n,
      maxN: Math.max(...en),
      max2N: Math.max(...e2n),
    }
  } catch {
    return null
  }
}
