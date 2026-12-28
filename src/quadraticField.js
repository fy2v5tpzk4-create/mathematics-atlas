// Real quadratic extensions Q(√d) and imaginary quadratic extensions,
// represented as [u,v,d] for u + v√d with squarefree integer d.
// Terms in two unrelated extensions deliberately fall back to the numerical engine.
import { fraction as f, isFraction } from 'mathjs'
const z = f(0),
  o = f(1)
const reject = () => {
  throw Error('unsupported')
}
const undefinedValue = () => {
  throw Error('undefined')
}
const pair = (x, y = z, d = 0n) => {
  if (!isFraction(x) || !isFraction(y)) reject()
  if ([x, y].some((v) => v.n.toString().length + v.d.toString().length > 8000)) throw Error('limit')
  return [x, y, y.n ? d : 0n]
}
function root(q) {
  let m = q.n * q.d,
    k = 1n
  if (!m) return pair(z)
  if (m > 10000000000n) reject()
  for (let i = 2n; i * i <= m; i++)
    while (m % (i * i) === 0n) {
      k *= i
      m /= i * i
    }
  const v = f(k, q.d),
    d = q.s * m
  return d === 1n ? pair(v) : pair(z, v, d)
}
function mul([a, b, d], [u, v, e]) {
  if (d && e && d !== e) reject()
  return pair(a.mul(u).add(b.mul(v).mul(d || e)), a.mul(v).add(b.mul(u)), d || e)
}
function inverse([a, b, d]) {
  const den = a.mul(a).sub(b.mul(b).mul(d))
  if (!den.n) undefinedValue()
  return pair(a.div(den), b.neg().div(den), d)
}
export function extension(ast, exact) {
  function run(n) {
    if (n.isParenthesisNode) return run(n.content)
    if (n.isSymbolNode && n.name === 'i') return pair(z, o, -1n)
    if (n.isFunctionNode && n.name === 'sqrt' && n.args.length === 1) return root(exact(n.args[0]))
    if (n.isFunctionNode && ['re', 'im', 'conj'].includes(n.name) && n.args.length === 1) {
      const x = run(n.args[0]),
        [a, b, d] = x
      if (d >= 0n) return n.name === 'im' ? pair(z) : x
      return n.name === 're'
        ? pair(a)
        : n.name === 'conj'
          ? pair(a, b.neg(), d)
          : d === -1n
            ? pair(b)
            : pair(z, b, -d)
    }
    if (!n.isOperatorNode || n.op === '!') return pair(exact(n))
    const x = run(n.args[0]),
      [a, b, d] = x
    if (n.args.length === 1) return n.op === '-' ? pair(a.neg(), b.neg(), d) : x
    if (n.op === '^') {
      const e = exact(n.args[1])
      if (e.d !== 1n || e.n > 128n) reject()
      if (!e.n && !a.n && !b.n) undefinedValue()
      let value = pair(o),
        p = e.s < 0 ? inverse(x) : x
      for (let j = e.n; j > 0n; j >>= 1n) {
        if (j & 1n) value = mul(value, p)
        if (j > 1n) p = mul(p, p)
      }
      return value
    }
    const y = run(n.args[1]),
      [u, v, e] = y
    if (d && e && d !== e) reject()
    if (n.op === '*') return mul(x, y)
    if (n.op === '/') return mul(x, inverse(y))
    if (n.op === '+') return pair(a.add(u), b.add(v), d || e)
    if (n.op === '-') return pair(a.sub(u), b.sub(v), d || e)
    reject()
  }
  const [a, b, d] = run(ast)
  if (!b.n) return { q: a, value: a.toFraction() }
  const term = (b.abs().equals(o) ? '' : b.abs().toFraction()) + (d === -1n ? 'i' : '√(' + d + ')')
  return { value: (a.n ? a.toFraction() + (b.s < 0 ? ' - ' : ' + ') : b.s < 0 ? '-' : '') + term }
}
