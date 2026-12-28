import { calculate } from './engine.js'
import { prepare, series, sample } from './graph-core.js'

const bounds = { a: [-3, 3, 1], h: [-3, 3, 2], k: [-4, 4, -1] }
const title = (a, x) => (a === 1 ? x : a === -1 ? '−' + x : a + x)
const plus = (n) => (n === 0 ? '' : n > 0 ? ' + ' + n : ' − ' + -n)
const square = (h) => (h ? '(x' + plus(-h) + ')²' : 'x²')

export function parabola({ a, h, k }) {
  if (!a || ![a, h, k].every(Number.isSafeInteger)) throw Error('quadratic')
  const b = -2 * a * h,
    c = a * h * h + k,
    D = b * b - 4 * a * c
  const expr = `${a}*(x-(${h}))^2+(${k})`
  const result = calculate(expr + '=0')
  if (!['exact', 'none'].includes(result.status)) throw Error('uncertified')
  const r = Math.sqrt(-k / a)
  const roots = D === 0 ? [h] : D < 0 ? [] : [h - r, h + r]
  return {
    a,
    h,
    k,
    b,
    c,
    D,
    expr,
    roots,
    exact: result.value,
    q: title(a, square(h)) + plus(k),
    expanded: title(a, 'x²') + (b ? plus(b).replace(/ 1$/, ' ') + 'x' : '') + plus(c),
  }
}

const X = (x) => 260 + 36 * x,
  Y = (y) => 180 - 36 * y
const line = (x, y, u, v, color = 'var(--line)', dash = '') =>
  `<path d="M${X(x)} ${Y(y)}L${X(u)} ${Y(v)}" stroke="${color}" stroke-dasharray="${dash}"/>`
function curve(expr, base = false) {
  const f = prepare(series('y', expr)).f(0, 0)
  const segments = sample((x) => [x, f(x)], -7.3, 7.3, 40, 36)
  const points = [segments[0][0], ...segments.map((s) => s[1])]
  return `<polyline fill="none" stroke="${base ? 'var(--muted)' : 'var(--accent)'}" stroke-width="${base ? 2 : 3.5}" stroke-dasharray="${base ? '6 5' : 'none'}" points="${points.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}"/>`
}
const reference = curve('x^2', true)
const txt = (x, y, label, ink = 'var(--muted)') =>
  `<text x="${x}" y="${y}" font-size="16" text-anchor="middle" paint-order="stroke" stroke="var(--panel)" stroke-width="4" fill="${ink}">${label}</text>`
function chart(q, t) {
  let grid = ''
  for (let x = -7; x <= 7; x++) grid += line(x, -5, x, 5) + (x && x % 2 === 0 ? txt(X(x), Y(0) + 20, x) : '')
  for (let y = -4; y <= 4; y++)
    grid += line(-7.3, y, 7.3, y) + (y && y % 2 === 0 ? txt(X(0) - 17, Y(y) + 5, y) : '')
  const dot = (x, y, c, r) =>
    `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="var(${c})" stroke="var(--panel)" stroke-width="2"/>`
  let layer = ''
  if (q) {
    layer =
      line(q.h, -5, q.h, 5, 'var(--accent)', '4 4') +
      curve(q.expr) +
      dot(q.h, q.k, '--blue', q.D === 0 ? 10 : 7)
    layer += q.roots.map((x) => dot(x, 0, '--gold', 6)).join('')
    layer += txt(X(q.h) + 20, Y(q.k) + (q.a > 0 ? 23 : -12), 'V', 'var(--blue)')
  }
  return `<svg role="img" aria-label="${q ? 'y = ' + q.q : t('仅显示参照图像', 'Reference curve only')}" viewBox="0 0 520 360" style="display:block;width:100%;overflow:hidden">
 ${grid}${line(-7.3, 0, 7.3, 0, 'var(--muted)')}${line(0, -5, 0, 5, 'var(--muted)')}${txt(504, 166, 'x')}${txt(275, 18, 'y')}${reference}${layer}</svg>`
}

function report(q, p, t, esc) {
  const { h, k, a, b, c, roots, D } = q
  const side = a > 0 ? t('向上', 'Up') : t('向下', 'Down')
  const predicted = p.opening === 'up' ? t('向上', 'Up') : t('向下', 'Down')
  const row = (name, guess, actual, match) =>
    `<tr><td>${name}</td><td>${esc(guess)}</td><td style="color:${match ? 'var(--accent)' : 'var(--gold)'}">${actual} ${match ? '✓' : '↺'}</td></tr>`
  const rootCount = [
    t('无实根', 'No real roots'),
    t('一个重根', 'One double root'),
    t('两个相异实根', 'Two distinct real roots'),
  ][roots.length]
  const ratio = calculate(`(${-k})/(${a})`).value
  const xstep =
    roots.length === 2
      ? `x = ${h} ± √(${ratio})`
      : roots.length === 1
        ? `x = ${h}`
        : t('实数的平方不能为负', 'A real square cannot be negative')
  const complete = `${title(a, '[x²' + (-2 * h ? plus(-2 * h) + 'x' : '') + plus(h * h) + ']')}${plus(c - a * h * h)}`
  const dStep = `(${b})² − 4(${a})(${c}) = ${D}`
  return `<section class="stack" data-q-results>
 <table style="width:100%;text-align:left;line-height:1.8;font-size:14px"><thead><tr><th>${t('比较', 'Compare')}</th><th>${t('预测', 'Predicted')}</th><th>${t('观察', 'Observed')}</th></tr></thead><tbody>
 ${row(t('顶点', 'Vertex'), `(${p.h}, ${p.k})`, `(${h}, ${k})`, +p.h === h && +p.k === k)}
 ${row(t('开口', 'Opening'), predicted, side, predicted === side)}
 ${row(t('不同实根数', 'Distinct roots'), p.count, roots.length, +p.count === roots.length)}
 </tbody></table>
 <div style="border-left:3px solid var(--blue);padding-left:12px">
 <b>${t('蓝点 V · 配方找顶点', 'Blue V · complete the square')}</b>
 <div class="mono" style="margin:6px 0">y = ${q.expanded}${h ? '<br>= ' + complete + '<br>= ' + q.q : ''}</div>
 ${t(`把括号内的一次项系数的一半平方，并在括号外抵消多加的量。令平方项为零，得到对称轴 x = ${h}，顶点 V(${h}, ${k})。`, `Square half the linear coefficient inside the brackets and compensate outside. Setting the square to zero gives the axis x = ${h} and vertex V(${h}, ${k}).`)}
 ${t(`a = ${a}，开口${side}。`, `a = ${a}, so the curve opens ${a > 0 ? 'up' : 'down'}. `)}
 ${Math.abs(a) > 1 ? t('与参照图像相比更窄。', 'It is narrower than the reference.') : t('宽度与参照图像相同。', 'Its width matches the reference.')}
 </div>
 <div style="border-left:3px solid var(--gold);padding-left:12px">
 <b>${t('横轴交点 · 令 y = 0', 'Intercepts · set y = 0')}</b>
 <div class="mono" style="margin:6px 0">${q.q} = 0<br>${square(h)} = ${ratio}<br>${xstep}</div>
 ${rootCount}　<b style="color:var(--gold)">${q.exact}</b>
 </div>
 <details><summary>9709 · 1.1　${t('选学判别式', 'Optional discriminant')}</summary>
 <div class="mono">Δ = b² − 4ac = ${dStep}</div>
 ${t('Δ 大于、等于、小于零时，分别有 2、1、0 个不同实根。', 'Positive, zero and negative Δ give 2, 1 and 0 distinct real roots respectively.')}</details>
 <div class="row"><button data-q-again>${t('重新预测', 'Predict again')}</button><button data-q-lab class="active">${t('去绘图工作区', 'Open in Graphs')} ↗</button></div></section>`
}

export function explore({ el, state: s, t, esc, save, complete, openLab }) {
  for (const [key, [min, max, v]] of Object.entries(bounds))
    if (!Number.isInteger(s[key]) || s[key] < min || s[key] > max) s[key] = v
  const valid = (p) =>
    p &&
    ['h', 'k'].every((key) => typeof p[key] === 'string' && /^-?\d{1,4}(\.\d{1,4})?$/.test(p[key])) &&
    ['0', '1', '2'].includes(p.count) &&
    ['up', 'down'].includes(p.opening)
  if (!s.pred || typeof s.pred !== 'object' || Array.isArray(s.pred)) s.pred = {}
  s.revealed = !!(s.revealed === true && s.a && valid(s.pred))
  const label = { a: t('系数', 'Coefficient'), h: t('水平参数', 'Horizontal'), k: t('竖直参数', 'Vertical') }
  el.innerHTML = `<div class="card stack">
 <div class="row"><span class="tag">0580 Extended · E2.5 / E2.11</span><b>y = a(x − h)² + k</b></div>
 <p>${t('拖动滑杆，预测新曲线。虚线始终表示 y = x²。试试只改变 k，看看曲线怎样穿过、接触或离开横轴。', 'Adjust the sliders and predict the new curve. The dashed reference is y = x². Change only k to explore crossing, touching or missing the x-axis.')}</p>
 <div class="row" style="gap:16px">
 <div style="flex:1 1 330px;min-width:0"><div data-q-plot style="border:1px solid var(--line);border-radius:10px;overflow:hidden"></div>
 <div data-q-caption style="text-align:center;font-size:13px;margin-top:6px"></div></div>
 <div class="stack" style="flex:1 1 235px;min-width:0">
 <b data-q-formula class="mono" style="color:var(--accent);font-size:18px"></b>
 ${Object.entries(bounds)
   .map(
     ([key, [min, max]]) =>
       `<label><span class="row"><b>${key}</b><small>${label[key]}</small><span class="spacer"></span><output class="tag mono" data-q-value="${key}"></output></span><input class="wide" data-q-param="${key}" type="range" min="${min}" max="${max}" value="${s[key]}" step="1"></label>`,
   )
   .join('')}
 </div></div>
 <div data-q-task></div></div>`
  const get = (a) => el.querySelector('[data-q-' + a + ']')
  function paint() {
    const q = s.revealed ? parabola(s) : null
    get('formula').textContent = 'y = ' + title(s.a, square(s.h)) + plus(s.k)
    for (const key of Object.keys(bounds)) get(`value="${key}"`).textContent = s[key]
    get('plot').innerHTML = chart(q, t)
    get('caption').textContent = q
      ? t('实线为新曲线，竖虚线为对称轴。', 'Solid curve with dashed axis of symmetry.')
      : t('预测后显示新曲线', 'Predict first to reveal the new curve')
    const task = get('task')
    if (!s.a) {
      task.innerHTML = `<p style="color:var(--gold)">${t('a = 0 时只剩常数函数，请选择非零的 a。', 'At a = 0 the function is constant. Choose a nonzero coefficient.')}</p>`
      return
    }
    if (q) {
      task.innerHTML = report(q, s.pred, t, esc)
      get('again').onclick = reset
      get('lab').onclick = () => openLab({ a: q.a, h: q.h, k: q.k, expr: q.expr })
      return
    }
    const field = (key, opts) =>
      `<select data-q-guess="${key}"><option value="">—</option>${opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join('')}</select>`
    task.innerHTML = `<div class="stack">
 <div class="row"><span>${t('预测顶点', 'Predict vertex')}</span>${['h', 'k'].map((key, i) => `<input style="width:72px" aria-label="V · ${i ? 'y' : 'x'}" placeholder="${i ? 'y' : 'x'}" data-q-guess="${key}" autocomplete="off" maxlength="10">`).join('')}
 <label>${t('开口', 'Opening')} ${field('opening', [
   ['up', t('向上', 'Up')],
   ['down', t('向下', 'Down')],
 ])}</label>
 <label>${t('不同实根数', 'Distinct real roots')} ${field('count', [
   [0, 0],
   [1, 1],
   [2, 2],
 ])}</label></div>
 <div class="row"><button class="primary" data-q-reveal>${t('提交预测并观察', 'Reveal my prediction')}</button><small role="status"></small></div>
 </div>`
    for (const control of task.querySelectorAll('[data-q-guess]')) {
      const key = control.dataset.qGuess
      control.value = typeof s.pred[key] === 'string' ? s.pred[key] : ''
      control.oninput = () => {
        s.pred[key] = control.value.trim().replace('−', '-')
        save()
      }
    }
    get('reveal').onclick = () => {
      if (!valid(s.pred)) {
        task.querySelector('small').textContent = t(
          '填入两个数并选择开口和根数。',
          'Enter two numbers and select opening and root count.',
        )
        return
      }
      s.revealed = true
      save()
      paint()
      complete()
    }
  }
  function reset() {
    s.pred = {}
    s.revealed = false
    save()
    paint()
  }
  for (const input of el.querySelectorAll('[data-q-param]'))
    input.oninput = () => {
      s[input.dataset.qParam] = Number(input.value)
      reset()
    }
  paint()
}
