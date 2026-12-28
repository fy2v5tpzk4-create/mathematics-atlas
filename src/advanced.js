import { integrate } from './advancedIVP.js'
import { groups, models } from './advancedModels.js'
const fmt = (n) => Number(n.toPrecision(7)).toString()
const colors = ['var(--accent)', 'var(--blue)', '#df782e', 'var(--muted)']
const WIDTH = 640,
  HEIGHT = 362
function scaleChart(layers, square) {
  const points = layers.flatMap((l) => l.p),
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const x1 = Math.min(0, ...xs),
    x2 = Math.max(0, ...xs),
    y1 = Math.min(0, ...ys),
    y2 = Math.max(0, ...ys)
  let sx = (WIDTH - 100) / Math.max(x2 - x1 || 1, 1e-12),
    sy = (HEIGHT - 78) / Math.max(y2 - y1 || 1, 1e-12)
  if (square) sx = sy = Math.min(sx, sy)
  const X = (x) => WIDTH / 2 + (x - (x1 + x2) / 2) * sx,
    Y = (y) => HEIGHT / 2 - (y - (y1 + y2) / 2) * sy
  return { sx, sy, X, Y }
}
function ticks(s, origin, size) {
  const raw = 65 / s,
    b = 10 ** Math.floor(Math.log10(raw)),
    d = [1, 2, 5, 10].find((k) => k * b >= raw) * b
  const ticks = []
  for (let i = Math.ceil((22 - origin) / (s * d)); i <= (size - 22) / (s * d); i++) ticks.push(i * d)
  return ticks
}
function figure(layers, { X, Y, sx, sy }) {
  let svg = ''
  const x0 = X(0),
    y0 = Y(0)
  const line = (x, y, X, Y, c = 'var(--line)', opacity = 1) =>
    `<path d="M${x} ${y} L${X} ${Y}" stroke="${c}" opacity="${opacity}" />`
  const label = (x, y, v) =>
    `<text x="${x}" y="${y}" fill="var(--muted)" font-size="13" text-anchor="middle">${Number(v.toPrecision(4))}</text>`
  for (const x of ticks(sx, x0, WIDTH)) {
    svg += line(X(x), 8, X(x), HEIGHT - 8, x ? 'var(--line)' : 'var(--muted)')
    svg += label(X(x), y0 + 19, x)
  }
  for (const y of ticks(sy, HEIGHT - y0, HEIGHT)) {
    svg += line(8, Y(y), WIDTH - 8, Y(y), y ? 'var(--line)' : 'var(--muted)')
    if (y) svg += label(x0 - 20, Y(y) + 5, y)
  }
  for (const { p, c, kind } of layers) {
    const color = colors[c],
      a = p.map(([x, y]) => [X(x), Y(y)])
    if (a.length > 1) {
      svg += `<polyline points="${a.map((pt) => pt.join(',')).join(' ')}" stroke="${color}" stroke-linejoin="round" fill="${kind === 'fill' ? color : 'none'}" fill-opacity=".13" stroke-width="${kind === 'fill' || c === 3 ? 1.4 : 2.6}" opacity="${c === 3 ? 0.48 : 1}"/>`
      if (kind === 'arrow') {
        const [[x, y], [u, v]] = a,
          deg = (Math.atan2(v - y, u - x) * 180) / Math.PI
        if (Math.hypot(v - y, u - x) > 3)
          svg += `<path d="M0 0 L-12 -5 L-10 0 L-12 5 Z" fill="${color}" transform="translate(${u},${v}) rotate(${deg})"/>`
      }
    }
    if (['dot', 'dots', 'open'].includes(kind))
      for (const [x, y] of a) {
        svg += `<circle cx="${x}" cy="${y}" r="${kind === 'dots' ? 3 : 5}" stroke="${kind === 'open' ? color : 'var(--panel)'}" stroke-width="1.7" fill="${kind === 'open' ? 'var(--panel)' : color}"/>`
      }
  }
  return svg
}
function legend(i, t) {
  if (i === 0) return t('抛物线 · 切线 · 割线', 'Parabola · Tangent · Secant')
  if (i >= 3 && i <= 8) return t('函数 · 导数', 'Function · Derivative')
  if (i >= 12 && i <= 18) return t('被积函数 · 求积近似', 'Integrand · Quadrature')
  if (i >= 20 && i <= 25) return t('数列项 · 部分和 · 参考值', 'Terms · Partial sums · Reference')
  if (i >= 26 && i <= 29) return t('函数 · 多项式', 'Function · Polynomial')
  if (i >= 30 && i <= 35) return t('解析解 · 欧拉法', 'Analytic · Euler')
  if (i >= 36 && i <= 40) return t('像 · 单位方形', 'Image · Unit square')
  if (i >= 44 && i <= 47) return 'z · w'
  if (i === 59) return 'v₁ · v₂'
  return ''
}
export function mount({ left, main, right, state: s, save, t, download }) {
  const tr = (str) => t(...str.split('|'))
  if (!Number.isInteger(s.id) || !models[s.id]) s.id = 0
  const render = () => {
    const i = s.id,
      m = models[i],
      title = tr(m.title)
    main.scrollTop = right.scrollTop = 0
    const snap = (v, [, d, l, h, step]) =>
      Number(
        Math.min(h, Math.max(l, l + Math.round(((Number.isFinite(v) ? v : d) - l) / step) * step)).toFixed(6),
      )
    s.p = m.params.map((p, k) => snap(s.p?.[k], p))
    function select(id) {
      s.custom = false
      s.id = id
      s.p = null
      render()
      save()
    }
    left.innerHTML = `<h2>${t('高等数学', 'Advanced')} <small>60</small></h2><button class="wide" data-custom>y′ = f(x,y)　 ·　${t('数值求解', 'IVP solver')}</button><hr><div class="stack">${groups.map((g, j) => `<details ${j === m.group ? 'open' : ''}><summary style="padding:8px 0;cursor:pointer;font-weight:600">${tr(g)}</summary>${models.map((a, k) => (a.group === j ? `<button class="wide ${k === i ? 'active' : ''}" style="border:none;text-align:left;margin:2px 0" data-id="${k}"><small>${String(k + 1).padStart(2, '0')}</small>　${tr(a.title)}</button>` : '')).join('')}</details>`).join('')}</div>`
    left.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => select(+b.dataset.id)))
    const custom = left.querySelector('[data-custom]')
    custom.onclick = () => {
      s.custom = true
      render()
      save()
    }
    if (s.custom === true) {
      custom.classList.add('active')
      left.querySelector('[data-id].active')?.classList.remove('active')
      return workbench({ main, right, t, s, save, download })
    }
    main.innerHTML = `<div class="stack pad" style="max-width:1040px;margin:auto">
   <div class="row"><span class="tag">${m.topic}</span><span style="flex:1"></span><button aria-label="${t('上一个', 'Previous')}">←</button><small>${i + 1} / 60</small><button aria-label="${t('下一个', 'Next')}">→</button></div>
   <h2 style="font-size:22px;margin:0">${title}</h2>
   <div class="card" style="padding:10px">
    <div style="font:20px Georgia,serif;text-align:center;padding-top:8px;overflow-wrap:anywhere">${m.formula}</div>
    <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${title}" style="display:block;width:100%;${m.drag ? 'touch-action:none;cursor:ew-resize' : ''}"></svg>
    <div class="row" style="justify-content:center">${legend(i, t)
      .split(' · ')
      .map((k, c) => (k ? `<small><b style="color:${colors[c]}">●</b> ${k}</small>` : ''))
      .join('')}</div>
   </div>
   <div class="card stack">${m.params.map(([name, , l, h, step], k) => `<label style="display:grid;grid-template-columns:76px 1fr 55px;align-items:center;gap:8px"><strong>${name}</strong><input style="accent-color:var(--accent);width:100%;min-width:0" type="range" min="${l}" max="${h}" step="${step}" value="${s.p[k]}"><output style="text-align:right">${s.p[k]}</output></label>`).join('')}</div>
   <div class="row" data-values></div><p>${tr(m.explanation)}</p></div>`
    const [prev, next] = main.querySelectorAll('button')
    prev.onclick = () => select((i + 59) % 60)
    next.onclick = () => select((i + 1) % 60)
    const svg = main.querySelector('svg'),
      sliders = main.querySelectorAll('input'),
      labels = main.querySelectorAll('output')
    right.innerHTML = `<h2>${t('测量结果', 'Measurements')}</h2><div class="stack" data-measures></div>
  <p class="muted" style="margin-top:14px">${t('数值为近似值，最多显示 7 位有效数字。差值可能含浮点误差。', 'Approximate, up to 7 significant figures. Differences may include rounding error.')}</p>
  <h3>${t('实验说明', 'Notes')}</h3><p>${tr(m.explanation)}</p>
  ${m.drag ? `<p>${t('可在图中横向拖动以调节', 'Drag horizontally in the diagram to vary')} ${m.params[0][0]}.</p>` : ''}
  ${i >= 3 && i <= 8 ? `<p>${t('FD 为中心差分估计，步长', 'FD uses a central difference with step')} 10⁻⁵.</p>` : ''}
  ${i >= 12 && i <= 18 ? `<p>${t('Q 为 n 等分的数值估计，除左端和梯形模型外使用中点法。', 'Q uses n equal intervals and midpoints except for the left and trapezoid models.')}</p>` : ''}
  ${m.group === 3 ? `<p>${t('蓝色为显式欧拉法，步长 2/n。误差为末端绝对偏差，不能保证粗步长的稳定性。', 'Blue shows forward Euler with step 2/n. Compare absolute endpoint error. Coarse steps may be unstable.')}</p>` : ''}
  <div class="row"><button>${t('重置', 'Reset')}</button><button>CSV ↓</button></div>`
    let scale, values
    function refresh() {
      const data = m.run(...s.p)
      values = Object.entries(data.values)
      scale = scaleChart(data.layers, (i >= 36 && i <= 48) || [9, 50, 51, 52, 56].includes(i))
      svg.innerHTML = figure(data.layers, scale)
      right.querySelector('[data-measures]').innerHTML = values
        .map(
          ([k, v]) =>
            `<div class="card"><small>${k}</small><div style="font-size:21px;color:var(--accent);overflow-wrap:anywhere">≈ ${fmt(v)}</div></div>`,
        )
        .join('')
      main.querySelector('[data-values]').innerHTML = values
        .map(([k, v]) => `<span class="tag">${k} ≈ ${fmt(v)}</span>`)
        .join('')
    }
    function change(k, v) {
      s.p[k] = snap(v, m.params[k])
      sliders[k].value = s.p[k]
      labels[k].value = s.p[k]
      refresh()
      save()
    }
    sliders.forEach((input, k) => (input.oninput = () => change(k, +input.value)))
    if (m.drag) {
      let start, rect
      svg.onpointerdown = (e) => {
        svg.setPointerCapture(e.pointerId)
        start = scale
        rect = svg.getBoundingClientRect()
        svg.onpointermove(e)
      }
      svg.onpointermove = (e) => {
        if (svg.hasPointerCapture(e.pointerId))
          change(0, (((e.clientX - rect.left) * WIDTH) / rect.width - start.X(0)) / start.sx)
      }
    }
    const [reset, csv] = right.querySelectorAll('button')
    reset.onclick = () => select(i)
    csv.onclick = () =>
      download(
        'advanced-' + (i + 1) + '.csv',
        '\uFEFF' +
          [['model', title], ...m.params.map(([name], k) => [name, s.p[k]]), ...values]
            .map((a) => a.join(','))
            .join('\n'),
        'text/csv',
      )
    refresh()
  }
  render()
}

function workbench({ main, right, t, s, save, download }) {
  const defaults = ['x-y', 0, 3, 1, 32],
    names = ['y′ =', 'a', 'b', 'y(a)', 'n']
  if (!Array.isArray(s.ivp)) s.ivp = defaults
  main.innerHTML = `<div class="stack pad"><h2>${t('一阶初值问题', 'First-order initial value problem')}</h2>
   <div class="card stack"><label class="row">y′ = <input maxlength="180" style="flex:1" class="mono"></label>
   <div class="row">${names
     .slice(1)
     .map(
       (k) =>
         `<label style="flex:1;min-width:100px">${k} <input type="number" class="wide" step="any"></label>`,
     )
     .join('')}</div>
   <button class="primary">${t('计算', 'Calculate')}</button></div><div data-chart class="card"></div>
   <p>${t('只适用于区间内光滑、解唯一且非刚性的问题。采样可能错过奇点，步长对比不提供严格误差界。', 'For smooth, unique, non-stiff solutions throughout the interval. Sampling can miss singularities. Mesh comparisons give no rigorous error bound.')}</p></div>`
  right.innerHTML = `<h2>Runge–Kutta 4</h2><p>${t('输入实值导函数 f(x,y)，使用弧度。初值为 y(a)，终点为 b，步数 n 取 4 至 512 的整数。', 'Enter a real slope f(x,y) in radians. Start at y(a), finish at b and set integer n from 4 to 512.')}</p>
  <p>${t('同一初值分别使用 n 步和 2n 步。取共同节点最大绝对差 Δ。网格差或可得的解析对照误差超过 10⁻⁵(1+|参考值|) 时提示复核。', 'Compare n and 2n steps. Δ is the largest absolute difference on shared nodes. Check any mesh or analytic discrepancy above 10⁻⁵(1+|reference|).')}</p>
  <button>CSV ↓</button>`
  const inputs = [...main.querySelectorAll('input')],
    chart = main.querySelector('[data-chart]'),
    csv = right.querySelector('button')
  inputs.forEach((e, k) => {
    e.value = typeof s.ivp[k] === typeof defaults[k] ? s.ivp[k] : defaults[k]
    e.oninput = () => {
      chart.textContent = '…'
      csv.disabled = true
    }
    e.onkeydown = (ev) => {
      if (ev.key === 'Enter') solve()
    }
  })
  function solve() {
    csv.disabled = true
    try {
      const args = inputs.map((e, k) => (k ? e.valueAsNumber : e.value))
      const { coarse, fine, gap, stable, analytic } = integrate(...args)
      s.ivp = args
      save()
      const layers = [
        { p: coarse, c: 1, kind: 'line' },
        { p: fine, c: 0, kind: 'line' },
      ]
      chart.innerHTML = `<svg style="display:block;width:100%" viewBox="0 0 ${WIDTH} ${HEIGHT}">${figure(layers, scaleChart(layers, false))}</svg>
        <span style="color:var(--blue)">n · y(b) ≈ ${fmt(coarse.at(-1)[1])}</span>　<span style="color:var(--accent)">2n · y(b) ≈ ${fmt(fine.at(-1)[1])}</span>
        <p>Δ ≈ ${fmt(gap)}</p>${stable ? '' : `<strong style="color:var(--red)">${t('网格或解析对照误差较大，结果不可靠。请检查表达式、加密或缩短区间。', 'Large mesh or reference error. Results are unreliable. Check the expression, refine the mesh or shorten the interval.')}</strong>`}`
      if (analytic) {
        const { coeff, formula, ref, en, e2n, maxN, max2N } = analytic
        chart.insertAdjacentHTML(
          'beforeend',
          `<h3>${t('解析验证 · 积分因子', 'Analytic check · Integrating factor')}</h3>
          <p>y′ = Ay + Bx + C　 (A, B, C) = (${coeff.join(', ')})</p>
          <p>h = x−a,　${formula}</p>
          <p>y(x) = y(a) + [Ay(a)+Ba+C]r + Bs</p>
          <p>${t('方程两边乘 exp(−Ah)，将左边合为乘积导数，积分并代入初值。', 'Multiply by exp(−Ah), combine into a product derivative, integrate and apply the initial value.')}</p>
          <p>${t('解析式末值', 'Analytic endpoint')} ≈ ${fmt(ref.at(-1))}</p>
          <p>${t('最大节点绝对误差（含舍入）', 'Max absolute nodal errors (including rounding)')}<br>n ≈ ${fmt(maxN)} · 2n ≈ ${fmt(max2N)}</p>`,
        )
        csv.onclick = () =>
          download(
            'IVP.csv',
            'x,y_n,y_2n,reference,error_n,error_2n\n' +
              fine
                .map(([x, y], i) =>
                  [x, i % 2 ? '' : coarse[i / 2][1], y, ref[i], i % 2 ? '' : en[i / 2], e2n[i]].join(','),
                )
                .join('\n'),
            'text/csv',
          )
      } else {
        chart.insertAdjacentHTML(
          'beforeend',
          `<p>${t('仅数值近似。当前表达式或范围超出解析验证能力。', 'Numerical approximation only. Expression or range outside analytic verification support.')}</p>`,
        )
        csv.onclick = () =>
          download(
            'IVP.csv',
            'x,y_n,y_2n\n' + coarse.map(([x, y], k) => [x, y, fine[k * 2][1]].join(',')).join('\n'),
            'text/csv',
          )
      }
      csv.disabled = false
    } catch {
      chart.textContent = t(
        '无法可靠计算。检查表达式、定义域、参数范围及溢出。要求 |a|, |b|, |y(a)| ≤ 1000，区间长度 ≥ 10⁻⁶。',
        'Unable to evaluate. Check expression, domain, bounds and overflow. Require |a|, |b|, |y(a)| ≤ 1000 and interval length ≥ 10⁻⁶.',
      )
    }
  }
  main.querySelector('button').onclick = solve
  solve()
}
