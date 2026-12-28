import { parse } from './engine.js'
import Decimal from 'decimal.js'

// Use exact small rational inputs and decimal half-up rounding for the 3 sf family.
// The independent test compares the 30 rounded keys with Python Decimal.
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP })
export const rounded = (num, den, sf) => new D(num).div(den).toPrecision(sf)

// No floating equality: evaluate the permitted answer AST over rational pairs.
function rational(node) {
  if (node.isParenthesisNode) return rational(node.content)
  if (node.isConstantNode) {
    const [a, b = ''] = String(node.value).split('.')
    if (!/^\d+$/.test(a + b)) throw Error()
    return [BigInt(a + b), 10n ** BigInt(b.length)]
  }
  if (!node.isOperatorNode || node.implicit) throw Error()
  const [a, b] = rational(node.args[0])
  if (node.args.length === 1 && ['+', '-'].includes(node.op)) return [node.op === '-' ? -a : a, b]
  const [c, d] = rational(node.args[1])
  if (node.op === '^') {
    // Literal exponent only. Reject powers of zero outside 1..8 and
    // bound the size before exponentiating a nested or compound base.
    if (
      !node.args[1].isConstantNode ||
      d !== 1n ||
      c < 0n ||
      c > 8n ||
      (!a && !c) ||
      a.toString().length > 128 ||
      b.toString().length > 128
    )
      throw Error()
    return [a ** c, b ** c]
  }
  if (node.op === '+') return [a * d + c * b, b * d]
  if (node.op === '-') return [a * d - c * b, b * d]
  if (node.op === '*') return [a * c, b * d]
  if (node.op === '/' && c !== 0n) return [a * d, b * c]
  throw Error()
}
export function grade(item, text) {
  try {
    let raw = String(text).trim().replaceAll('−', '-')
    if (!raw) return 'blank'
    if (item.unit && raw.endsWith(item.unit)) raw = raw.slice(0, -item.unit.length).trim()
    if (
      !raw ||
      raw.length > 96 ||
      !Number.isSafeInteger(item.num) ||
      !Number.isSafeInteger(item.den) ||
      item.den <= 0
    )
      return 'format'
    if (item.sf) {
      if (/[^+eE.0-9-]/.test(raw)) return 'format'
      const match = /^\+?(\d*\.\d+)(?:[eE][+-]?\d{1,2})?$/.exec(raw)
      if (!match || match[1].replace('.', '').replace(/^0+/, '').length !== item.sf)
        return 'precision'
      return new D(raw).eq(rounded(item.num, item.den, item.sf)) ? 'ok' : 'wrong'
    }
    raw = raw.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('²', '^2').replaceAll('³', '^3')
    // A standalone percentage is unambiguous. Never reinterpret 1+2% as (1+2)/100.
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)\s*[%％]$/.test(raw)) raw = raw.slice(0, -1) + '/100'
    if (/[^\d.() +*/^\-]/.test(raw) || raw.match(/[\d.]{13}|\.\d{7}/)) return 'format'
    const [a, b] = rational(parse(raw, true))
    if (!b) return 'format'
    return a * BigInt(item.den) === b * BigInt(item.num) ? 'ok' : 'wrong'
  } catch {
    return 'format'
  }
}
