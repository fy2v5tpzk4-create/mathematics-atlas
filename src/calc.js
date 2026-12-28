import { calculate, parse } from './engine.js'
export function keyboard(el, target, t) {
  const keys = [
    'sin(',
    'cos(',
    'tan(',
    'sqrt(',
    '^',
    '⌫',
    'log(',
    'π',
    'x',
    '(',
    ')',
    '/',
    '7',
    '8',
    '9',
    '!',
    '%',
    '*',
    '4',
    '5',
    '6',
    '[',
    ']',
    '-',
    '1',
    '2',
    '3',
    ',',
    'i',
    '+',
    '0',
    '.',
    '=',
    '≤',
    '≥',
    '↵',
  ]
  el.className = 'mathkeys'
  for (const key of keys) {
    const b = document.createElement('button')
    b.textContent =
      { 'sqrt(': '√', '*': '×', '/': '÷', '↵': t('计算', 'Run') }[key] || key.replace('(', '') || key
    b.className = key === '↵' ? 'primary' : /^\d|\./.test(key) ? '' : 'active'
    b.onpointerdown = (e) => e.preventDefault()
    b.onclick = () => {
      const a = target()
      if (!a || !a.isConnected) return
      if (key === '↵') {
        a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        a.dispatchEvent(new Event('change', { bubbles: true }))
        return
      }
      const start = a.selectionStart,
        end = a.selectionEnd
      if (start == null) return
      a.setRangeText(
        key === '⌫' ? '' : key,
        key === '⌫' && start === end ? Math.max(start - 1, 0) : start,
        end,
        'end',
      )
      a.dispatchEvent(new Event('input', { bubbles: true }))
    }
    el.append(b)
  }
}
const actions = {
  auto: ['计算 / 化简', 'Evaluate'],
  solve: ['求实根', 'Real roots'],
  factor: ['因式分解', 'Factor'],
  diff: ['求导', 'Derivative'],
  integrate: ['不定积分', 'Integral'],
  domain: ['定义域', 'Domain'],
  range: ['值域', 'Range'],
}
export function mount({ left, main, right, state: s, t, save, esc: E, toast, download }) {
  const rules = {
    collect: ['展开、通分并合并同类项', 'Clear denominators and collect terms'],
    linear: ['除以非零一次项系数，排除禁值', 'Divide by the nonzero coefficient and exclude poles'],
    quadratic: ['判别式与求根公式，排除禁值', 'Quadratic formula, excluding poles'],
    deflate: ['因式定理与降次，排除禁值', 'Factor theorem and deflation, excluding poles'],
    constant: ['判断常量关系，保留原限制', 'Evaluate the constant relation on the original domain'],
    combine: ['移项通分，保留分母和禁值', 'Combine fractions, retaining denominators and restrictions'],
    sign: ['按零点与禁值分区间判号', 'Sign chart across real roots and excluded points'],
    power: ['逐项应用幂法则', 'Apply the power rule'],
    integral: ['逐项积分，加任意常数', 'Integrate each term and add a constant'],
    factor: ['按根与重数提取因式', 'Extract factors by root multiplicity'],
  }
  const status = {
    exact: ['精确值', 'Exact'],
    approx: ['近似值', 'Approximate'],
    symbolic: ['符号结果', 'Symbolic'],
    undefined: ['无定义', 'Undefined'],
    unsupported: ['超出支持范围', 'Unsupported'],
    error: ['检查输入', 'Check input'],
    none: ['无实数解', 'No real solution'],
  }
  const notes = {
    decimal80: ['80 位十进制运算，显示值已舍入', '80-digit decimal arithmetic, rounded display'],
    binary64: ['双精度数值运算，复数使用主值', 'Double precision, principal complex values'],
    pole: ['位于或过于接近奇点', 'At or near a pole'],
    precision: ['有效位数损失，无法可靠计算', 'Loss of precision prevents a reliable result'],
    underflow: ['发生数值下溢，无法可靠计算', 'Underflow prevents a reliable result'],
    inconsistent: [
      '增广矩阵秩大于系数矩阵秩，方程组不相容',
      'The augmented matrix has higher rank. The system is inconsistent.',
    ],
    rank: [
      '相容但秩不足，存在无穷多解，未给出参数式',
      'Consistent but rank deficient. Infinitely many solutions, parametric form unavailable.',
    ],
    overflow: ['数值溢出', 'Numerical overflow'],
    limit: ['超出当前算法或大小限制', 'Algorithm or size limit'],
    originalDomain: [
      '仅在原函数可导且公式有定义处适用',
      'Only where differentiable and the formula is defined',
    ],
  }
  const samples = [
    '1/3 + 5/8',
    'x^2 - 5x + 6 = 0',
    '(x^2-1)/(x-1)=2',
    'x^2-4 ≤ 0',
    '(2x+1)^3',
    'sin(x)=1/2',
    '2^x=16',
    'log(x)=1',
    'sqrt(-9)',
    '(2+i)^3',
    'inv([1,2;3,4])',
    'eigs([2,1;1,2])',
    'lusolve([2,1;1,-1],[5,1])',
    'cross([1,2,0],[2,0,1])',
    'setUnion([1,2],[2,3])',
    'combinations(10,3)',
    'a := 3/7',
    'f(x) := x^2+1',
  ]
  s.expr ??= samples[1]
  s.history ??= []
  s.scope ??= {}
  s.defs ??= {}
  s.action ??= 'auto'
  s.digits ??= 12
  left.innerHTML =
    '<h2>' +
    t('表达式', 'Expressions') +
    '</h2><div class="stack"><select class="wide"><option>' +
    t('载入示例…', 'Load example…') +
    '</option>' +
    samples.map((x) => '<option>' + E(x) + '</option>').join('') +
    '</select><div></div><small>' +
    t('输入 a := 2 或 f(x) := x^2 存储定义。', 'Use a := 2 or f(x) := x^2 to store definitions.') +
    '</small><hr><div class="row"><b>' +
    t('历史记录', 'History') +
    '</b><div class="spacer"></div><button>CSV</button><button>' +
    t('清空', 'Clear') +
    '</button></div><div class="stack"></div></div>'
  main.innerHTML =
    '<div class="calcbox pad stack"><div class="row"><select>' +
    Object.entries(actions)
      .map(([k, v]) => '<option value="' + k + '">' + t(...v) + '</option>')
      .join('') +
    '</select><div class="spacer"></div><select><option value="rad">RAD</option><option value="deg">DEG</option></select><select><option value="sf">' +
    t('有效数字', 'Sig. figs') +
    '</option><option value="dp">' +
    t('小数位', 'Decimals') +
    '</option></select><input type="number" min="1" max="50" style="width:70px"></div><div class="card"><textarea class="wide mono" aria-label="Expression" rows="2" maxlength="1024" spellcheck="false"></textarea><hr><div id="output"></div></div><div class="card"><div></div></div><small>' +
    t('回车计算 · 支持普通文本及部分 LaTeX，如 ', 'Enter to evaluate · Plain text and basic LaTeX such as ') +
    String.raw`\frac{1}{3} + \sqrt{4}` +
    '</small></div>'
  const [action, angle, mode] = main.querySelectorAll('select'),
    digits = main.querySelector('input'),
    input = main.querySelector('textarea'),
    out = main.querySelector('#output')
  input.value = s.expr
  action.value = s.action
  angle.value = s.angle || 'rad'
  mode.value = s.fixed ? 'dp' : 'sf'
  digits.value = s.digits
  keyboard(main.querySelector('.card + .card div'), () => input, t)
  function load(expr, op = 'auto') {
    input.value = expr
    action.value = op
    input.focus()
    sync()
    run(false)
  }
  function sync() {
    Object.assign(s, {
      expr: input.value,
      action: action.value,
      angle: angle.value,
      fixed: mode.value === 'dp',
      digits: Math.min(50, Math.max(1, Math.floor(+digits.value || 12))),
    })
    save()
  }
  function list() {
    const holder = left.querySelector('.stack>div'),
      history = left.querySelector('.stack>.stack')
    holder.replaceChildren()
    history.replaceChildren()
    for (const map of [s.scope, s.defs])
      for (const [k, v] of Object.entries(map)) {
        const b = document.createElement('button')
        b.className = 'wide mono'
        b.textContent = k + (map === s.defs ? '(x)' : '') + ' = ' + v + '  ×'
        b.onclick = () => {
          delete map[k]
          save()
          list()
          run(false)
        }
        holder.append(b)
      }
    for (const row of s.history) {
      const b = document.createElement('button')
      b.innerHTML =
        '<div class="mono" style="text-align:left">' + E(row.expr) + '</div><small>' + E(row.value) + '</small>'
      b.onclick = () => load(row.expr, row.action)
      history.append(b)
    }
  }
  function run(record = true) {
    sync()
    let r
    const match = s.expr.match(/^\s*([a-z])(\(x\))?\s*:=\s*(.+)$/)
    if (match) {
      const [, name, fn, expr] = match
      try {
        if ('ixe'.includes(name) || !record) throw Error()
        parse(expr, true, s.defs)
        if (!fn && !['exact', 'approx'].includes(calculate(expr, { scope: s.scope, defs: s.defs }).status))
          throw Error()
        delete s.scope[name]
        delete s.defs[name]
        ;(fn ? s.defs : s.scope)[name] = expr
        r = { status: 'symbolic', value: s.expr }
      } catch {
        r = { status: 'error', value: '' }
      }
    } else r = calculate(s.expr, s)
    const label = t(...status[r.status])
    out.innerHTML =
      '<div class="row"><span class="tag">' +
      label +
      '</span><div class="spacer"></div>' +
      (r.approx && r.approx !== r.value ? '<button>≈ / =</button>' : '') +
      '</div><div class="answer mono"></div><small>' +
      ((notes[r.code] && t(...notes[r.code])) || '') +
      '</small>'
    const display = () => {
      out.querySelector('.tag').textContent = s.approx && r.approx ? t(...status.approx) : label
      out.children[1].textContent =
        ((s.approx && r.approx) || r.status === 'approx' ? '≈ ' : '') + ((s.approx && r.approx) || r.value)
    }
    display()
    if (out.querySelector('button'))
      out.querySelector('button').onclick = () => {
        s.approx = !s.approx
        display()
        save()
      }
    right.innerHTML =
      '<h2>' +
      t('推导与条件', 'Working & conditions') +
      '</h2><div class="stack">' +
      (r.steps?.length
        ? r.steps
            .map(
              (v, i) =>
                '<div class="card stack"><b>' +
                (i + 1) +
                ' · ' +
                t(...rules[v.rule]) +
                '</b><small>' +
                E(v.condition) +
                '</small><div class="mono">' +
                E(v.from) +
                '<br>→ ' +
                E(v.to) +
                '</div></div>',
            )
            .join('')
        : '<p class="muted">' +
          (r.value
            ? t('仅提供结果，无完整推导。', 'Result only. No complete derivation.')
            : t('检查语法、参数和定义域。', 'Check syntax, parameters and domain.')) +
          '</p>') +
      '<hr><small>' +
      t(
        '方程默认在实数域求解。支持有理系数多项式及部分分式方程。数值精度设置仅控制显示，不能保证误差。',
        'Equations use real x. Supports rational polynomials and selected rational equations. Display precision is not an error bound.',
      ) +
      '</small></div>'
    if (record && r.value) {
      s.history.unshift({ expr: s.expr, value: r.value, action: s.action })
      s.history.length = Math.min(100, s.history.length)
      list()
      save()
    }
  }
  input.oninput = () => {
    sync()
    out.replaceChildren()
    right.replaceChildren()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }
  for (const c of [action, angle, mode, digits]) c.onchange = () => run(false)
  left.querySelector('select').onchange = (e) => {
    if (e.target.selectedIndex) load(e.target.value)
    e.target.selectedIndex = 0
  }
  const [csv, clear] = left.querySelectorAll('.row button')
  csv.onclick = () =>
    download(
      'history.csv',
      s.history
        .map((r) => [r.expr, r.value].map((v) => '"\'' + v.replaceAll('"', '""') + '"').join(','))
        .join('\n'),
      'text/csv',
    )
  clear.onclick = () => {
    s.history = []
    save()
    list()
  }
  list()
  run(false)
}
