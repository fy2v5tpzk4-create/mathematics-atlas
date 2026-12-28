import { extension } from './quadraticField.js'
import * as m from 'mathjs'
import { linear, angleValue, specialEquation } from './special.js'
import { algebra, perfect, show } from './poly.js'
const f = m.fraction,
  hi = m.create(m.all, { number: 'BigNumber', precision: 80, relTol: 1e-65, absTol: 1e-70 })
const functions =
  'sin cos tan asin acos atan exp log log10 log2 sqrt abs cbrt sinh cosh tanh floor ceil round min max sign atan2 sec csc cot factorial combinations permutations det inv transpose eigs dot cross norm re im arg conj complex gcd lcm mod lusolve setUnion setIntersect setDifference'.split(
    ' ',
  )
const fail = (code) => {
  throw Error(code)
}
const unsupported = () => fail('unsupported')
const bad = () => fail('undefined')
function normalize(text) {
  if (typeof text !== 'string' || text.length > 1024) fail('input')
  let s = text
    .trim()
    .replace(/[π]/g, ' pi ')
    .replaceAll('−', '-')
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('≤', '<=')
    .replaceAll('≥', '>=')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replaceAll('√', 'sqrt')
    .replace(/(^|[^A-Za-z_])x\s*\(/g, '$1x*(')
    .replace(/\\(left|right)/g, '')
    .replace(/\\(cdot|times)/g, '*')
    .replace(/\\(pi|sin|cos|tan|ln|log|sqrt)\b/g, '$1')
    .replace(/\bln\b/g, 'log')
    .replace(/(^|[^=<>])=(?!=)/g, '$1==')
  for (let i = 0; i < 16 && s.includes('{'); i++)
    s = s
      .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '(($1)/($2))')
      .replace(/sqrt\s*\{([^{}]*)\}/g, 'sqrt($1)')
      .replace(/\^\{([^{}]*)\}/g, '^($1)')
  if (!s || /[#\r\n"']/.test(s)) fail('syntax')
  return s
}
export function parse(text, precise = false, defs = {}) {
  const src = normalize(text)
  if (/(?:\d|\.)[eE][-+]?\d{5,}/.test(src)) fail('limit')
  const ast = (precise ? hi : m).parse(src)
  let n = 0
  ast.traverse((a) => {
    if (
      ++n > 300 ||
      !['ConstantNode', 'ParenthesisNode', 'OperatorNode', 'FunctionNode', 'SymbolNode', 'ArrayNode'].includes(
        a.type,
      )
    )
      fail('syntax')
    if (
      a.isFunctionNode &&
      (!a.fn.isSymbolNode || !(functions.includes(a.name) || Object.hasOwn(defs, a.name)))
    )
      fail('function')
    if (a.isSymbolNode && !/^[A-Za-z][A-Za-z0-9]*$/.test(a.name)) fail('name')
    if (a.isConstantNode && m.isBigNumber(a.value) && (!a.value.isFinite() || Math.abs(a.value.e) > 2000))
      fail('limit')
    if (a.isConstantNode && typeof a.value !== 'number' && !m.isBigNumber(a.value)) fail('constant')
    if (a.isOperatorNode && !['+', '-', '*', '/', '^', '%', '!', '==', '<', '>', '<=', '>='].includes(a.op))
      unsupported()
  })
  return ast
}
const trig = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'],
  inv = ['asin', 'acos', 'atan', 'atan2', 'arg']
function realFn(name, args, deg) {
  const fn =
    Math[name] ||
    {
      sec: (x) => 1 / Math.cos(x),
      csc: (x) => 1 / Math.sin(x),
      cot: (x) => 1 / Math.tan(x),
      mod: (x, y) => x - y * Math.floor(x / y),
      factorial: m.factorial,
      permutations: m.permutations,
      combinations: m.combinations,
    }[name]
  if (!fn || !args.length) unsupported()
  if (
    ['atan2', 'mod', 'combinations'].includes(name)
      ? args.length !== 2
      : ['log', 'permutations'].includes(name)
        ? args.length > 2
        : !['min', 'max'].includes(name) && args.length !== 1
  )
    unsupported()
  return (scope) => {
    let v = args.map((a) => a(scope))
    if (!v.every(Number.isFinite)) return NaN
    if (trig.includes(name)) {
      if (deg) v[0] *= Math.PI / 180
      if (
        (['tan', 'sec'].includes(name) && Math.abs(Math.cos(v[0])) < 1e-14) ||
        (['csc', 'cot'].includes(name) && Math.abs(Math.sin(v[0])) < 1e-14)
      )
        return NaN
    }
    if (name === 'atan2' && v.every((x) => x === 0)) return NaN
    if (name === 'log' && v.length === 2 && (v[1] <= 0 || v[1] === 1)) return NaN
    if (name === 'log' && v.length === 2) return Math.log(v[0]) / Math.log(v[1])
    if (
      ['permutations', 'combinations', 'factorial'].includes(name) &&
      v.some((x) => x > 170 || x < 0 || !Number.isInteger(x))
    )
      return NaN
    const val = fn(...v)
    return deg && inv.includes(name) ? (val * 180) / Math.PI : val
  }
}
export function compileReal(text, angle = 'rad') {
  function build(a) {
    if (a.isParenthesisNode) return build(a.content)
    if (a.isConstantNode) return () => a.value
    if (a.isSymbolNode)
      return (s) =>
        Object.hasOwn(s, a.name) ? s[a.name] : a.name === 'pi' ? Math.PI : a.name === 'e' ? Math.E : NaN
    if (a.isArrayNode) unsupported()
    const args = a.args.map(build),
      [u, v] = args
    if (a.isFunctionNode || a.op === '!') return realFn(a.name || 'factorial', args, angle === 'deg')
    if (!v) return a.op === '-' ? (s) => -u(s) : u
    const op = {
      '+': (x, y) => x + y,
      '-': (x, y) => x - y,
      '*': (x, y) => x * y,
      '/': (x, y) => x / y,
      '%': (x, y) => x - y * Math.floor(x / y),
      '^': (x, y) => (x === 0 && y === 0 ? NaN : x ** y),
    }[a.op]
    if (!op) unsupported()
    return (s) => {
      const x = u(s),
        y = v(s)
      return Number.isFinite(x) && Number.isFinite(y) ? op(x, y) : NaN
    }
  }
  const run = build(parse(text))
  return (scope = {}) => {
    try {
      const v = run(scope)
      return Number.isFinite(v) ? v : NaN
    } catch {
      return NaN
    }
  }
}
function qvalue(a) {
  if (a.isParenthesisNode) return qvalue(a.content)
  if (a.isConstantNode) {
    if (typeof a.value === 'number') return f(String(a.value))
    if (!a.value.isFinite() || Math.abs(a.value.e) > 2000) fail('limit')
    return f(a.value.toFixed())
  }
  if (a.isArrayNode) {
    if (a.items.length > 32) fail('limit')
    return a.items.map(qvalue)
  }
  if (a.isSymbolNode) unsupported()
  const args = a.args.map(qvalue),
    [x, y] = args,
    name = a.name || a.fn
  if (['divide', 'mod'].includes(name) && y?.n === 0n) bad()
  if (name === 'lusolve' && args.length === 2) return linear(x, y)
  if (['floor', 'ceil', 'sign'].includes(name) && args.length === 1 && m.isFraction(x)) {
    if (name === 'sign') return f(x.n ? x.s : 0n)
    const n = x.s * x.n,
      rem = n % x.d
    return f(n / x.d + (name === 'floor' && rem < 0n ? -1n : name === 'ceil' && rem > 0n ? 1n : 0n))
  }
  if (name === 'pow') {
    if (!m.isFraction(x) || !m.isFraction(y)) unsupported()
    if (!x.n && (!y.n || y.s < 0)) bad()
    if (y.d !== 1n) unsupported()
    if (y.n > 2000n || Number(y.n) * (x.n.toString().length + x.d.toString().length) > 20000) fail('limit')
    return x.pow(Number(y))
  }
  if (name === 'sqrt' && args.length === 1 && m.isFraction(x)) return perfect(x) || unsupported()
  if (['factorial', 'combinations', 'permutations'].includes(name)) {
    if (
      args.length !== (name === 'factorial' ? 1 : 2) ||
      args.some((v) => v.d !== 1n || v.s < 0) ||
      (y && y.compare(x) > 0)
    )
      fail('input')
    if (x.n > 1500n) fail('limit')
    let n = 1n
    for (let i = 0n; i < (y || x).n; i++) n = (n * (x.n - i)) / (name === 'combinations' ? i + 1n : 1n)
    return f(n)
  }
  if (
    ![
      'unaryMinus',
      'unaryPlus',
      'multiply',
      'add',
      'subtract',
      'divide',
      'abs',
      'dot',
      'cross',
      'transpose',
      'inv',
      'det',
      'setUnion',
      'setIntersect',
      'setDifference',
    ].includes(name)
  )
    unsupported()
  if (name === 'divide' && Array.isArray(y)) unsupported()
  if (name === 'inv' && m.det(x).n === 0n) bad()
  const r = m[name](...args)
  if (Array.isArray(r) ? !r.flat(Infinity).every(m.isFraction) : !m.isFraction(r)) unsupported()
  if (m.isFraction(r) && r.n.toString().length + r.d.toString().length > 10000) fail('limit')
  return r
}
// Do not use the library's approximate equality for domain membership.
const zero = (x) => (m.isBigNumber(x) ? x.isZero() : m.isComplex(x) ? x.re === 0 && x.im === 0 : x === 0)
const one = (x) => (m.isBigNumber(x) ? x.eq(1) : m.isComplex(x) ? x.re === 1 && x.im === 0 : x === 1)
function decimal(q) {
  return hi.bignumber(String(q.s * q.n)).div(String(q.d))
}
function scalarExact(a) {
  try {
    const q = qvalue(a)
    if (m.isFraction(q)) return q
  } catch (e) {
    if (['undefined', 'limit', 'input', 'rank', 'inconsistent'].includes(e.message)) throw e
  }
}
function numeric(a, angle, high, sumContext = null) {
  const lib = high ? hi : m,
    deg = angle === 'deg'
  if (a.isParenthesisNode) return numeric(a.content, angle, high, sumContext)
  if (a.isConstantNode) {
    if (!high && a.value.e != null && Math.abs(a.value.e) > 300) fail('overflow')
    return high ? a.value : Number(a.value)
  }
  if (a.isSymbolNode) {
    if (!['pi', 'e', 'i'].includes(a.name)) unsupported()
    if (high && a.name === 'i') fail('double')
    return lib[a.name]
  }
  if (a.isArrayNode) {
    if (a.items.length > 32) fail('limit')
    if (high) fail('double')
    return a.items.map((v) => numeric(v, angle, false))
  }
  const av = angleValue(a, deg, qvalue)
  // Reuse exact reductions. Re-evaluating huge angles can destroy every useful digit.
  if (av) return numeric(parse(av, true), angle, high)
  if (
    high &&
    !a.filter(
      (n) =>
        n.isArrayNode ||
        (n.isSymbolNode &&
          !['floor', 'ceil', 'sign', 'abs', 'factorial', 'combinations', 'permutations'].includes(n.name)),
    ).length
  ) {
    const q = scalarExact(a)
    if (q) return decimal(q)
  }
  const name = a.name || a.fn
  const chain = high && ['add', 'subtract'].includes(name) ? sumContext || { peak: -Infinity } : null
  const args = a.args.map((x) => numeric(x, angle, high, chain))
  if (![...functions, 'unaryMinus', 'unaryPlus', 'add', 'subtract', 'multiply', 'divide', 'pow'].includes(name))
    unsupported()
  if (['factorial', 'combinations', 'permutations'].includes(name))
    return high ? hi.bignumber(show(qvalue(a))) : Number(qvalue(a))
  if (name === 'pow' && Array.isArray(args[0]) && Math.abs(args[1]) > 128) fail('limit')
  if (['divide', 'mod'].includes(name) && zero(args[1])) bad()
  if (name === 'pow' && zero(args[0]) && Number(args[1]) <= 0) bad()
  if (name === 'atan2' && args.length === 2 && args.every(zero)) bad()
  if (['log', 'log2', 'log10', 'arg'].includes(name) && zero(args[0])) bad()
  if (name === 'log' && args.length === 2) {
    const base = args[1]
    if (m.isComplex(base) || Number(base) < 0) unsupported()
    if (zero(base) || one(base)) {
      const q = scalarExact(a.args[1])
      if (q && q.n && !q.equals(1)) fail('precision')
      bad()
    }
  }
  if (
    ['log', 'log2', 'log10', 'asin', 'acos'].includes(name) &&
    (one(args[0]) || one(lib.unaryMinus(args[0])))
  ) {
    const q = scalarExact(a.args[0])
    if (q && !q.abs().equals(1)) fail('precision')
  }
  const unit = deg ? lib.divide(lib.pi, 180) : 1
  if (trig.includes(name)) {
    if (m.isBigNumber(args[0]) ? args[0].e > 25 : Math.abs(Number(args[0])) > 1e12) fail('limit')
    if (deg) args[0] = lib.multiply(args[0], unit)
    if (['tan', 'sec', 'cot', 'csc'].includes(name)) {
      const v = lib[['tan', 'sec'].includes(name) ? 'cos' : 'sin'](args[0])
      if (Number(lib.abs(v)) < (high ? 1e-28 : 1e-15)) fail('pole')
    }
  }
  let r
  try {
    r = lib[name](...args)
  } finally {
    if (high && hi.BigNumber.precision !== 80) hi.BigNumber.set({ precision: 80 })
  }
  if (
    zero(r) &&
    (name === 'exp' ||
      (name === 'pow' && !zero(args[0])) ||
      (['multiply', 'divide'].includes(name) && args.every((x) => !zero(x))))
  )
    fail('underflow')
  if (
    high &&
    m.isBigNumber(r) &&
    trig.includes(name) &&
    m.isBigNumber(args[0]) &&
    args[0].abs().gte(1) &&
    r.abs().lt('1e-28')
  )
    fail('precision')
  if (chain && m.isBigNumber(r) && args.every(m.isBigNumber)) {
    if (!(name === 'subtract' && a.args[0].equals(a.args[1]))) {
      chain.peak = Math.max(chain.peak, ...args.map((x) => (x.isZero() ? -Infinity : x.e)))
      if (!sumContext && chain.peak > -Infinity && (r.isZero() || chain.peak - r.e > 28)) fail('precision')
    }
  }
  if (deg && inv.includes(name)) r = lib.divide(r, unit)
  if (high && m.isComplex(r)) fail('double')
  if (typeof r === 'number' && high && name !== 'sign') fail('double')
  if (
    (m.isBigNumber(r) && (!r.isFinite() || Math.abs(r.e) > 10000)) ||
    (typeof r === 'number' && !Number.isFinite(r))
  )
    fail('overflow')
  return r
}
function stringify(r, fmt) {
  if (Array.isArray(r)) return '[' + r.map((v) => stringify(v, fmt)).join(', ') + ']'
  if (m.isMatrix(r)) return stringify(r.toArray(), fmt)
  if (m.isFraction(r)) return show(r)
  if (r?.eigenvectors)
    return (
      r.eigenvectors
        .map(({ value, vector }) => 'λ ≈ ' + stringify(value, fmt) + '  v ≈ ' + stringify(vector, fmt))
        .join('\n') || unsupported()
    )
  if (m.isComplex(r)) {
    if (!Number.isFinite(r.re) || !Number.isFinite(r.im)) fail('overflow')
  } else if (!m.isBigNumber(r) && !Number.isFinite(r)) fail('overflow')
  return m.format(r, fmt)
}
function expandDefs(a, defs, scope, depth = 0, budget = { n: 0 }) {
  if (depth > 16 || ++budget.n > 500) fail('limit')
  if (a.isSymbolNode && Object.hasOwn(scope, a.name))
    return expandDefs(parse(String(scope[a.name]), true, defs), defs, scope, depth + 1, budget)
  if (a.isFunctionNode && Object.hasOwn(defs, a.name)) {
    if (a.args.length !== 1) unsupported()
    const x = expandDefs(a.args[0], defs, scope, depth + 1, budget)
    const body = parse(defs[a.name], true, defs).transform((n) =>
      n.isSymbolNode && n.name === 'x' ? new m.ParenthesisNode(x) : n,
    )
    const expanded = expandDefs(body, defs, scope, depth + 1, budget)
    // Constant functions still require a defined argument at the call site.
    if (!parse(defs[a.name], true, defs).filter((n) => n.isSymbolNode && n.name === 'x').length) {
      return new m.OperatorNode('+', 'add', [
        expanded,
        new m.OperatorNode('*', 'multiply', [new m.ConstantNode(hi.bignumber(0)), x]),
      ])
    }
    return expanded
  }
  return a.map((c, path) => (path === 'fn' ? c : expandDefs(c, defs, scope, depth + 1, budget)))
}
export function calculate(
  text,
  { angle = 'rad', digits = 12, scope = {}, defs = {}, action = 'auto', fixed = false } = {},
) {
  try {
    const fmt = { precision: Math.max(1, Math.min(50, Math.floor(digits))), notation: fixed ? 'fixed' : 'auto' }
    let a = expandDefs(parse(text, true, defs), defs, scope)
    while (a.isParenthesisNode) a = a.content
    if (
      !['auto', 'solve', 'domain', 'range', 'factor', 'diff', 'integrate', 'expand', 'simplify'].includes(
        action,
      )
    )
      unsupported()
    if (['==', '<', '<=', '>', '>='].includes(a.op) && !['auto', 'solve'].includes(action)) unsupported()
    if (a.isFunctionNode && a.name === 'lusolve' && action === 'auto') {
      try {
        qvalue(a)
      } catch (e) {
        if (e.message === 'inconsistent') return { status: 'none', value: '∅', code: 'inconsistent' }
      }
    }
    if (a.op === '==' && ['auto', 'solve'].includes(action)) {
      const v = specialEquation(a, angle === 'deg', qvalue)
      if (v) return v
    }
    if (
      action !== 'auto' ||
      ['==', '<', '<=', '>', '>='].includes(a.op) ||
      a.filter((n) => n.isSymbolNode && n.name === 'x').length
    ) {
      try {
        return algebra(a, qvalue, action)
      } catch (e) {
        if (
          action === 'diff' &&
          !a.filter((n) => ['==', '<', '<=', '>', '>='].includes(n.op) || n.isArrayNode).length &&
          angle === 'rad' &&
          !['undefined', 'input', 'precision'].includes(e.message) &&
          !a.filter((n) => n.isFunctionNode && n.args.length !== 1).length &&
          !a.filter((n) => n.isOperatorNode && !['+', '-', '/', '*', '^'].includes(n.op)).length &&
          a.filter((n) => n.isFunctionNode && !['sin', 'cos', 'exp', 'log', 'tan'].includes(n.name)).length ===
            0
        ) {
          const d = m.derivative(a, 'x', { simplify: false })
          return { status: 'symbolic', value: d.toString(), code: 'originalDomain' }
        }
        throw e
      }
    }
    const av = angleValue(a, angle === 'deg', qvalue)
    if (av) return { status: 'exact', value: av, approx: stringify(numeric(a, angle, true), fmt) }
    try {
      const q = qvalue(a),
        value = stringify(q, fmt)
      const approx = m.isFraction(q)
        ? m.format(hi.divide(hi.bignumber(String(q.s * q.n)), hi.bignumber(String(q.d))), fmt)
        : undefined
      return { status: 'exact', value, approx }
    } catch (e) {
      if (['undefined', 'limit', 'input', 'rank', 'inconsistent'].includes(e.message)) throw e
    }
    let ext
    if (a.filter((n) => n.name === 'i' || n.name === 'sqrt').length) {
      try {
        ext = extension(a, qvalue)
        if (ext.q)
          return {
            status: 'exact',
            value: ext.value,
            approx: m.format(
              hi.divide(hi.bignumber(String(ext.q.s * ext.q.n)), hi.bignumber(String(ext.q.d))),
              fmt,
            ),
          }
      } catch (e) {
        if (e.message === 'undefined' || e.message === 'limit') throw e
      }
    }
    let v,
      code = 'decimal80'
    try {
      v = numeric(a, angle, true)
    } catch (e) {
      if (e.message !== 'double') throw e
      v = numeric(a, angle, false)
      code = 'binary64'
      fmt.precision = Math.min(15, fmt.precision)
    }
    const value = stringify(v, fmt)
    if (ext) return { status: 'exact', value: ext.value, approx: value }
    if (a.isFunctionNode && a.name === 'sqrt' && a.args.length === 1) {
      try {
        const q = qvalue(a.args[0])
        return {
          status: 'exact',
          value:
            (perfect(q.abs())
              ? q.s < 0 && q.abs().equals(1)
                ? ''
                : show(perfect(q.abs()))
              : '√(' + show(q.abs()) + ')') + (q.s < 0 ? 'i' : ''),
          approx: value,
        }
      } catch {}
    }
    return { status: 'approx', value, code }
  } catch (e) {
    const code = e.message
    return {
      status:
        code === 'undefined'
          ? 'undefined'
          : ['input', 'syntax', 'constant', 'name'].includes(code) || e instanceof SyntaxError
            ? 'error'
            : 'unsupported',
      value: '',
      code: [
        'limit',
        'pole',
        'overflow',
        'undefined',
        'input',
        'syntax',
        'rank',
        'precision',
        'underflow',
      ].includes(code)
        ? code
        : 'unsupported',
    }
  }
}
