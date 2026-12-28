import { calculate, parse } from './engine.js'

// Grade the actual expression, never a sample of values. Reject unsupported domains.
function normalize(s) {
  return s
    .trim()
    .replaceAll('−', '-')
    .replaceAll('，', ',')
    .replaceAll('；', ';')
    .replace(/√\s*(\d+)/g, 'sqrt($1)')
    .replace(/\bx\s*\(/g, 'x*(')
}
function checked(s, poly = false) {
  if (!s || s.length > 125) throw Error('format')
  const a = parse(s, true)
  a.traverse((n) => {
    if (
      n.isArrayNode ||
      (n.isSymbolNode && n.name !== 'sqrt' && !(poly && n.name === 'x')) ||
      (n.isFunctionNode && n.name !== 'sqrt') ||
      (n.isOperatorNode && !['+', '-', '*', '/', '^'].includes(n.op))
    )
      throw Error('format')
    if (
      n.isOperatorNode &&
      n.op === '^' &&
      (!n.args[1].isConstantNode || !Number.isInteger(+n.args[1].value) || +n.args[1].value > 8)
    )
      throw Error('format')
    if (n.isConstantNode && Math.abs(n.value.e) > 32) throw Error('format')
  })
  return s
}
function exact(s) {
  const v = calculate(checked(s))
  if (v.status !== 'exact') throw Error(v.status === 'undefined' ? 'domain' : 'format')
  return v.value
}
function rootSet(raw) {
  if (/^(∅|\{\s*\}|无(实数?根|实数?解|解)|none|empty|no real (roots|solutions))$/i.test(raw)) return new Set()
  const terms = raw
    .replace(/^x\s*[=∈]\s*/i, '')
    .replace(/^\{(.*)\}$/, '$1')
    .split(/[,;]/)
  if (terms.length > 8) throw Error('format')
  return new Set(
    terms.flatMap((v) => {
      const term = v
        .trim()
        .replace(/^x\s*=\s*/i, '')
        .replace('+/-', '±')
      return (term.includes('±') ? ['+', '-'].map((sign) => term.replace('±', sign)) : [term]).map(exact)
    }),
  )
}
function checkRoots(f, raw) {
  const got = rootSet(raw),
    expected = rootSet(f.answer)
  const missing = [...expected].some((x) => !got.has(x)),
    extra = [...got].some((x) => !expected.has(x))
  const excluded = f.excluded !== undefined && got.has(String(f.excluded))
  if (excluded) return missing ? 'excludedMissing' : 'excluded'
  if (missing && extra) return 'both'
  if (missing) return 'missing'
  if (extra) return 'extra'
  return 'ok'
}
function checkPoly(f, raw) {
  const expr = checked(raw.replace(/^(?:f\(x\)|y)\s*=\s*/i, ''), true)
  const p = calculate('(' + expr + ')-(' + f.answer + ')')
  if (p.status === 'undefined') return 'domain'
  if (p.status !== 'symbolic' && p.status !== 'exact') {
    const d = calculate(expr, { action: 'domain' })
    return d.status === 'exact' && d.value !== 'ℝ' ? 'domain' : 'format'
  }
  if (p.value === '0') return 'ok'
  if (!p.value.includes('x')) return 'constant'
  return p.value.includes('^') ? 'leading' : 'linear'
}
export function check(field, answer) {
  const raw = normalize(String(answer ?? ''))
  if (!raw) return 'blank'
  try {
    switch (field.kind) {
      case 'choice':
        return raw === field.answer ? 'ok' : 'wrong'
      case 'poly':
        return checkPoly(field, raw)
      case 'roots':
        return checkRoots(field, raw)
      case 'decimal':
        return !/^[+-]?(?:\d+)?\.\d{2}$/.test(raw)
          ? 'precision'
          : Number(raw) === Number(field.answer)
            ? 'ok'
            : 'wrong'
      case 'exclude':
        return exact(raw.replace(/^x\s*(?:≠|!=)\s*/i, '')) === exact(field.answer) ? 'ok' : 'wrong'
      default: {
        const value = exact(raw)
        if (value === exact(field.answer)) return 'ok'
        if (field.mistake && value === exact(field.mistake[0])) return 'misconception'
        return 'wrong'
      }
    }
  } catch (e) {
    return e.message === 'domain' ? 'domain' : 'format'
  }
}
export function diagnosis(field, code, t) {
  const reports = {
    ok: t('这一步正确。', 'Correct.'),
    blank: t('这一步尚未作答。', 'This step was left blank.'),
    domain: t(
      '定义域有问题。检查分母是否可能为零，约去因式也要保留原限制。',
      'Check the domain. A cancelled factor can still exclude a value.',
    ),
    format: t(
      '未能验证这种写法。请检查运算符、分母和括号，用 sqrt(n) 表示根式。',
      'Cannot verify this form. Check operators, denominators and parentheses. Use sqrt(n) for radicals.',
    ),
    precision: t(
      '请四舍五入，恰好写出两位小数，必要时补零。',
      'Round and write exactly two decimal places, including trailing zeroes.',
    ),
    excluded: t(
      '有增根。你保留了使原分母为零的值。',
      'Extraneous root. You kept a value that makes the original denominator zero.',
    ),
    excludedMissing: t(
      '既有增根也有漏解。剔除原分母为零的候选，再核对其余根。',
      'An excluded value and a missing root. Reject zero denominators and check the other candidates.',
    ),
    missing: t(
      '有漏解。回到开平方或因式分解那一步，逐个检查候选根。',
      'Missing root. Revisit both square-root signs or every factor.',
    ),
    extra: t(
      '有增根。把每个候选值代回原式，重根只计一次。',
      'Extra root. Substitute each candidate in the original equation. Count repeated roots once.',
    ),
    both: t(
      '有漏解，也有不成立的候选。检查正负号并逐一代回。',
      'Missing and extra roots. Check signs and substitute each candidate.',
    ),
    constant: t(
      '常数项不符。配方后要补偿新增的常数。',
      'Constant term mismatch. Compensate for the square you added.',
    ),
    linear: t(
      '一次项不符。检查括号内的符号和交叉项。',
      'Linear term mismatch. Check signs and the cross term.',
    ),
    leading: t(
      '先核对次数和二次项系数，括号外的因数必须乘到每项。',
      'Check degree and leading coefficient. Distribute the outer factor to all terms.',
    ),
    misconception: field.mistake?.[1],
  }
  return reports[code] || field.tip
}
