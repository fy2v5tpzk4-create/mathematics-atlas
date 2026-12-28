import {
  series,
  types,
  spatial,
  prepare,
  valid,
  sample,
  contour,
  intersection,
  zeros,
  poles,
  crossings,
} from './graph-core.js'
import { models, prompts } from './graph-models.js'
const colors = ['#0a9988', '#5866ed', '#e17a3b', '#ab62d8', '#da4d7f']
const fmt = (v) => (Number.isFinite(v) ? String(+v.toPrecision(6)) : '—')
const defaults = { x: 0, y: 0, zoom: 1, ratio: 1, yaw: 0.6, pitch: 0.55 }
export function mount({ left, main, right, state: s, save, t, esc: E, download, theme, lang, toast }) {
  const opt = (v, name, cur) =>
    '<option value="' + E(v) + '" ' + (cur === v ? 'selected' : '') + '>' + E(name) + '</option>'
  function model(i) {
    const [, , a, ...rows] = models[i]
    Object.assign(s, defaults, {
      a,
      b: 0,
      id: i,
      D: spatial(rows[0][0]),
      rows: rows.map((r) => series(...r)),
      slice: 0,
      argand: i === 39 || i === 40,
      section: i === 47,
      intersect: true,
      levels: false,
    })
  }
  if (
    !Array.isArray(s.rows) ||
    s.rows.length > 32 ||
    s.rows.some((r) => !r || !Object.hasOwn(types, r.k) || typeof r.s !== 'string')
  )
    model(0)
  for (const [key, v] of Object.entries({ ...defaults, a: 1, b: 0, slice: 0, alpha: 0.55 }))
    if (!Number.isFinite(s[key]) || Math.abs(s[key]) > 1e9) s[key] = v
  if (s.intersect === undefined) s.intersect = true
  if (s.zoom < 0.001) s.zoom = 1
  if (s.ratio < 0.05 || s.ratio > 4) s.ratio = 1
  const color = (r, i) => (/^#[a-f0-9]{6}$/i.test(r.color) ? r.color : colors[i % 5])
  const label = (r, i) => r.label || 'F' + (i + 1)
  main.innerHTML =
    '<div style="position:absolute;inset:0;background:var(--panel)"><canvas style="display:block;width:100%;height:100%;touch-action:none;cursor:crosshair"></canvas><div class="row" style="position:absolute;left:14px;top:14px"></div><div class="stack" style="position:absolute;right:14px;top:14px;gap:4px"><button>+</button><button>−</button><button>⌂</button></div><div class="tag" style="position:absolute;bottom:15px;left:12px;pointer-events:none"></div></div>'
  const el = main.firstElementChild,
    c = el.firstElementChild,
    g = c.getContext('2d'),
    tip = el.lastElementChild
  const [plus, minus, reset] = el.children[2].children
  let W,
    H,
    X,
    Y,
    S,
    T,
    compiled = [],
    queue = 0,
    cursor,
    playing = false,
    last = 0,
    features = [],
    warn = []

  function refresh() {
    save()
    if (!queue) queue = requestAnimationFrame(draw)
  }
  function ui() {
    el.children[1].innerHTML = ['2D', '3D']
      .map((v, i) => '<button class="' + (+!!s.D === i ? 'active' : '') + '">' + v + '</button>')
      .join('')
    Array.from(el.children[1].children).forEach(
      (b, i) =>
        (b.onclick = () => {
          s.D = !!i
          ui()
        }),
    )
    left.innerHTML =
      '<h2>' +
      t('函数绘图', 'Graphing') +
      '</h2><div class="stack"><select class="wide">' +
      models.map(([z, e], i) => opt(i, i + 1 + ' · ' + t(z, e), s.id)).join('') +
      '</select><div class="stack"></div><div class="row"><select style="flex:1;min-width:0">' +
      Object.entries(types)
        .filter(([k]) => spatial(k) === !!s.D)
        .map(([k, v]) => opt(k, t(...v)))
        .join('') +
      '</select><button class="primary">＋ ' +
      t('添加', 'Add') +
      '</button></div><small>' +
      t(
        '参数 a、b · 弧度制。用分号分隔参数坐标。',
        'Use a, b and radians. Separate coordinates with semicolons.',
      ) +
      '</small></div>'
    const [modelsList, list, add] = left.lastElementChild.children
    if (Number.isInteger(s.id) && prompts[s.id] && !!s.D === spatial(models[s.id][3][0])) {
      const guide = document.createElement('div')
      guide.style.cssText = 'padding:12px;border-radius:10px;background:var(--soft);line-height:1.6'
      guide.textContent = t(...prompts[s.id])
      modelsList.after(guide)
    }
    modelsList.onchange = () => {
      model(+modelsList.value)
      ui()
    }
    add.lastElementChild.onclick = () => {
      if (s.rows.length < 32) {
        s.rows.push(series(add.firstElementChild.value))
        ui()
      } else toast('≤ 32')
    }
    compiled = []
    s.rows.forEach((r, i) => {
      if (spatial(r.k) !== !!s.D) return
      const div = document.createElement('div')
      div.className = 'card stack'
      div.style.cssText = 'padding:11px;gap:8px'
      const title = t(...types[r.k]),
        data = r.k === 'data'
      div.innerHTML =
        '<div class="row"><input type="color" value="' +
        color(r, i) +
        '" style="width:24px;height:24px;padding:1px"><input value="' +
        E(label(r, i)) +
        '" style="width:56px" maxlength="22"><small style="flex:1">' +
        title +
        '</small><button style="padding:4px">' +
        (r.hide ? '○' : '●') +
        '</button><button style="padding:4px">×</button></div><textarea class="wide mono" rows="' +
        (data ? 4 : 2) +
        '" spellcheck="false" style="font-size:15px;resize:vertical">' +
        E(r.s) +
        '</textarea><small style="color:var(--red)" hidden></small><details><summary style="cursor:pointer;color:var(--muted)">' +
        t('范围与样式', 'Range & style') +
        '</summary><div class="row" style="margin:8px 0"><input aria-label="min" type="number" step="any" placeholder="−∞" style="width:44%" value="' +
        E(r.lo) +
        '"><input aria-label="max" type="number" step="any" placeholder="∞" style="width:44%" value="' +
        E(r.hi) +
        '"></div><label><input type="checkbox" ' +
        (r.dash ? 'checked' : '') +
        '> ' +
        t('虚线', 'Dashed') +
        '</label></details>'
      list.append(div)
      const [header, expr, err, more] = div.children
      const [ink, name, , vis, remove] = header.children
      remove.onclick = () => {
        s.rows.splice(i, 1)
        ui()
      }
      vis.onclick = () => {
        r.hide = !r.hide
        ui()
      }
      ink.oninput = () => {
        r.color = ink.value
        refresh()
      }
      name.oninput = () => {
        r.label = name.value
        refresh()
      }
      if (data) {
        more.innerHTML =
          '<input class="wide" type="file" accept=".csv,.txt"><label><input type="checkbox" ' +
          (r.fit ? 'checked' : '') +
          '> ' +
          t('最小二乘拟合', 'Least squares') +
          '</label><br><label><input type="checkbox" ' +
          (r.res ? 'checked' : '') +
          '> ' +
          t('显示残差图', 'Show residual plot') +
          '</label>'
        const [file, fit, res] = more.querySelectorAll('input')
        file.onchange = async () => {
          if (file.files[0]?.size < 500000) {
            r.s = await file.files[0].text()
            ui()
          } else toast('≤ 500 kB')
        }
        fit.onchange = () => {
          r.fit = fit.checked
          refresh()
        }
        res.onchange = () => {
          r.res = res.checked
          refresh()
        }
      } else {
        const [lo, hi, dash] = more.querySelectorAll('input')
        if (['vector', 'eq', 'le'].includes(r.k)) lo.parentNode.hidden = true
        lo.oninput = hi.oninput = () => {
          r.lo = lo.value === '' ? '' : +lo.value
          r.hi = hi.value === '' ? '' : +hi.value
          update()
        }
        dash.onchange = () => {
          r.dash = dash.checked
          refresh()
        }
      }
      function update() {
        try {
          compiled[i] = prepare(r)
          err.hidden = true
        } catch {
          compiled[i] = null
          err.hidden = false
          err.textContent = t('请检查变量、格式与区间', 'Check variables, syntax and bounds')
        }
        refresh()
      }
      expr.oninput = () => {
        r.s = expr.value
        update()
      }
      update()
    })
    right.innerHTML =
      '<h2>' +
      t('参数', 'Parameters') +
      '</h2><div class="stack"></div><h3>' +
      t('视图', 'View') +
      '</h3><div class="stack"></div><h3>' +
      t('数值分析', 'Numerical analysis') +
      '</h3><div class="stack"></div><h3>' +
      t('导出', 'Export') +
      '</h3><div class="row"><button>PNG</button><button>JSON</button><button>' +
      t('打印', 'Print') +
      '</button></div>'
    const [, params, , view, , , , exports] = right.children
    function slider(parent, key, name, lo, hi, step) {
      const d = document.createElement('label')
      d.innerHTML =
        name +
        ' <b class="mono" style="float:right;color:var(--accent)">' +
        fmt(s[key]) +
        '</b><input type="range" class="wide" min="' +
        lo +
        '" max="' +
        hi +
        '" step="' +
        step +
        '" value="' +
        E(s[key]) +
        '">'
      const range = d.lastElementChild
      range.oninput = () => {
        s[key] = +range.value
        d.firstElementChild.textContent = fmt(s[key])
        refresh()
      }
      parent.append(d)
    }
    slider(params, 'a', 'a', -6, 6, 0.01)
    slider(params, 'b', 'b', -6, 6, 0.01)
    const play = document.createElement('button')
    play.textContent = playing ? t('暂停', 'Pause') : t('播放 a', 'Play a')
    play.onclick = () => {
      playing = !playing
      ui()
    }
    params.append(play)
    if (s.D) {
      slider(view, 'alpha', t('不透明度', 'Opacity'), 0, 1, 0.05)
      slider(view, 'slice', 'z', -5, 5, 0.05)
    } else slider(view, 'ratio', t('纵横比', 'Aspect'), 0.1, 4, 0.1)
    for (const [key, name] of s.D
      ? [
          ['section', t('截线 z', 'Section z')],
          ['levels', t('等高线 z = −2, −1, 0, 1, 2', 'Contours z = −2, −1, 0, 1, 2')],
          ['intersect', t('前四个显式曲面交线', 'Intersections of first 4 z surfaces')],
        ]
      : [
          ['noGrid', t('隐藏网格', 'Hide grid')],
          ['noAxes', t('隐藏坐标轴', 'Hide axes')],
          ['argand', t('复平面', 'Argand')],
        ]) {
      const d = document.createElement('label')
      d.innerHTML = '<input type="checkbox" ' + (s[key] ? 'checked' : '') + '> ' + name
      d.firstChild.onchange = (e) => {
        s[key] = e.target.checked
        refresh()
      }
      view.append(d)
    }
    exports.children[0].onclick = () => c.toBlob((b) => b && download('graph.png', b, 'image/png'))
    exports.children[1].onclick = () => download('graph.json', JSON.stringify(s, null, 2), 'application/json')
    exports.children[2].onclick = () => window.print()
    refresh()
  }
  const css = (name) => getComputedStyle(main).getPropertyValue('--' + name)
  function path(nodes, ink, width = 2, fill = false) {
    if (!nodes.every(valid)) return
    g.beginPath()
    for (const p of nodes) g.lineTo(...p)
    g.strokeStyle = g.fillStyle = ink
    g.lineWidth = width
    fill ? g.fill() : g.stroke()
  }
  function dot(x, y, ink, size = 4) {
    g.beginPath()
    g.arc(x, y, size, 0, Math.PI * 2)
    g.fillStyle = ink
    g.fill()
    g.strokeStyle = css('panel')
    g.lineWidth = 1.5
    g.stroke()
  }
  const xy = ([x, y]) => [X + x * S, Y - y * T]
  function flat() {
    const L = -X / S,
      R = (W - X) / S,
      B = (Y - H) / T,
      A = Y / T
    const muted = css('muted'),
      line = css('line'),
      ink = css('ink')
    const clamp = (x, max) => Math.max(15, Math.min(max - 18, x))
    for (const horizontal of [false, true]) {
      const scale = horizontal ? T : S
      const base = 10 ** Math.floor(Math.log10(70 / scale)),
        step = [1, 2, 5, 10].find((n) => n * scale * base >= 60) * base || 10 * base
      for (
        let i = Math.ceil((horizontal ? B : L) / step), count = 0;
        i <= Math.floor((horizontal ? A : R) / step) && count++ < 1000;
        i++
      ) {
        const [x, y] = xy([i * step, i * step])
        const tick = String(
          +(i * step).toPrecision(Math.min(15, Math.max(6, Math.ceil(Math.log10(Math.abs(i) + 1)) + 1))),
        )
        if (!s.noGrid && i)
          path(
            horizontal
              ? [
                  [0, y],
                  [W, y],
                ]
              : [
                  [x, 0],
                  [x, H],
                ],
            line,
            0.7,
          )
        if (s.noAxes) continue
        if (i === 0)
          path(
            horizontal
              ? [
                  [0, Y],
                  [W, Y],
                ]
              : [
                  [X, 0],
                  [X, H],
                ],
            muted,
            1.3,
          )
        g.fillStyle = muted
        if (horizontal && i && y > 38) g.fillText(tick, clamp(X, W - 28) + 6, y - 4)
        else if (!horizontal && x < W - 40) g.fillText(tick, x + 4, clamp(Y, H) + 14)
      }
    }
    if (!s.noAxes) {
      g.fillStyle = ink
      g.fillText(s.argand ? 'Im' : 'y', clamp(X, W - 26) + 9, 22)
      g.fillText(s.argand ? 'Re' : 'x', W - 25, clamp(Y, H) - 12)
    }
    let prev = [],
      traces = [],
      labels = []
    const tx = cursor ? (cursor[0] - X) / S : null
    compiled.forEach((run, i) => {
      const r = s.rows[i]
      if (!run || r.hide) return
      const colorI = color(r, i),
        f = run.f?.(s.a, s.b)
      let l = Math.max(L, r.lo === '' ? L : r.lo),
        u = Math.min(R, r.hi === '' ? R : r.hi)
      let seg = []
      const add = (name, text) => features.push([colorI, label(r, i) + ' · ' + name, text])
      switch (r.k) {
        case 'y':
          if (!(l < u)) return
          seg = sample((x) => [x, f(x)], l, u, Math.ceil(W / 4), Math.max(S, T))
          if (tx !== null && tx >= l && tx <= u && Number.isFinite(f(tx)))
            traces.push([colorI, label(r, i), f(tx)])
          if (!playing && prev.length < 6) {
            const h = (u - l) * 0.0001
            const diff = (x) => (f(x + h) - f(x - h)) / (2 * h),
              dd = (x) => (diff(x + h) - diff(x - h)) / (2 * h)
            const found = (name, fn, margin = 0, check = () => true, candidates) => {
              const roots = (candidates ?? zeros(fn, l + margin, u - margin, 180, !margin)).filter(
                ({ x }) => Number.isFinite(f(x)) && x >= l && x <= u && check(x),
              )
              for (const { x, res } of roots.slice(0, 5)) {
                const y = f(x)
                if (y >= B && y <= A) labels.push([xy([x, y]), colorI])
                add(name, '(' + fmt(x) + ', ' + fmt(y) + ') · |r| ' + fmt(res))
              }
            }
            found(t('零点', 'Root'), f)
            const changes = (fn) => (x) => {
              const before = fn(x - 6 * h),
                after = fn(x + 6 * h)
              return before * after < 0 && Math.min(Math.abs(before), Math.abs(after)) > 1e-7
            }
            found(t('极值候选', 'Extremum?'), diff, 8 * h, changes(diff))
            found(t('拐点候选', 'Inflection?'), dd, 8 * h, changes(dd))
            for (const { x, res } of poles(f, l, u).slice(0, 4)) {
              add(
                t('垂直渐近线候选', 'Vertical asymptote?'),
                'x ≈ ' + fmt(x) + (res === null ? '' : ' · |1/y| ' + fmt(res)),
              )
            }
            for (const [other, p, q, j] of prev) {
              const ml = Math.max(l, p),
                mr = Math.min(u, q)
              if (ml <= mr) found('∩ ' + label(s.rows[j], j), null, 0, undefined, crossings(f, other, ml, mr))
            }
            prev.push([f, l, u, i])
          }
          break
        case 'param':
        case 'polar':
          seg = sample(f, r.lo, r.hi, 300, Math.max(S, T))
          break
        case 'seq':
          for (let n = Math.ceil(r.lo); n <= r.hi; n++) {
            const y = f(n)
            if (Number.isFinite(y)) dot(...xy([n, y]), colorI)
          }
          break
        case 'eq':
        case 'le':
          g.fillStyle = colorI + '33'
          seg = contour(
            f,
            L,
            R,
            B,
            A,
            Math.min(200, Math.ceil(W / 5)),
            Math.min(200, Math.ceil(H / 5)),
            r.k === 'le' ? (x, y, w, h) => g.fillRect(...xy([x, y]), w * S + 0.3, -h * T - 0.3) : null,
          )
          break
        case 'data': {
          const { points, fit } = run
          if (!fit && r.res) {
            add('—', t('不能拟合', 'Fit undefined'))
            return
          }
          if (fit && r.fit) {
            const { p, q } = fit
            if (!r.res)
              seg = [
                [
                  [L, p * L + q],
                  [R, p * R + q],
                ],
              ]
            add('OLS', 'y ≈ ' + fmt(p) + ' x + (' + fmt(q) + ')')
          }
          for (const point of r.res ? fit.res : points) dot(...xy(point), colorI, 3)
          break
        }
      }
      g.setLineDash(r.dash ? [6, 4] : [])
      g.beginPath()
      for (const [p, q] of seg) {
        g.moveTo(...xy(p))
        g.lineTo(...xy(q))
      }
      g.strokeStyle = colorI
      g.lineWidth = 2.6
      g.stroke()
      g.setLineDash([])
      if (seg.length) {
        const point = seg.map(([p]) => xy(p)).filter(([x, y]) => x > 5 && x < W - 45 && y > 72 && y < H - 24)
        if (point.length) {
          const [x, y] = point[Math.floor(point.length * 0.87)]
          g.fillStyle = colorI
          g.lineWidth = 4
          g.strokeStyle = css('panel')
          g.strokeText(label(r, i), x + 9, y - 12)
          g.fillText(label(r, i), x + 9, y - 12)
        }
      } else if (!['data', 'seq', 'le'].includes(r.k)) warn.push(label(r, i))
    })
    for (const [p, col] of labels) dot(...p, col)
    if (cursor) {
      path(
        [
          [cursor[0], 0],
          [cursor[0], H],
        ],
        muted,
        0.75,
      )
      for (const [col, , y] of traces) dot(...xy([tx, y]), col, 5)
      tip.textContent = ['x ≈ ' + fmt(tx), ...traces.map(([, name, y]) => name + ' ≈ ' + fmt(y))].join(
        '    ·    ',
      )
    } else tip.textContent = t('拖动平移 · 滚轮或双指缩放', 'Drag to pan · Scroll or pinch to zoom')
  }
  function space() {
    const C = Math.cos(s.yaw),
      D = Math.sin(s.yaw),
      P = Math.cos(s.pitch),
      Q = Math.sin(s.pitch),
      polys = [],
      lines = [],
      surfaces = [],
      overlays = []
    function project([x, y, z]) {
      const h = x * D + y * C
      return [W / 2 + S * (x * C - y * D), H / 2 - S * (P * z + Q * h), Q * z - P * h]
    }
    const ink = css('muted')
    for (let j = 0; j < 3; j++) {
      const axis = (n) => [0, 1, 2].map((i) => (j === i ? n : 0))
      const p = project(axis(4))
      path([project(axis(-4)), p], ink, 1.1)
      g.fillStyle = ink
      g.fillText('xyz'[j], p[0] + 4, p[1])
    }
    for (let i = -3; i <= 3; i++) {
      path([project([-3, i, 0]), project([3, i, 0])], ink, 0.28)
      path([project([i, -3, 0]), project([i, 3, 0])], ink, 0.28)
    }
    compiled.forEach((run, i) => {
      const r = s.rows[i]
      if (!run || r.hide) return
      const f = run.f(s.a, s.b),
        { k, lo, hi } = r,
        col = color(r, i)
      function line(p, q, thick = 2) {
        lines.push([[project(p), project(q)], col, thick])
      }
      if (k === 'curve') {
        for (const [p, q] of sample(f, lo, hi, 200, S)) line(p, q)
        return
      }
      if (k === 'vector') {
        const p = f()
        if (!valid(p)) return
        const a = project(p),
          theta = Math.atan2(H / 2 - a[1], W / 2 - a[0])
        line([0, 0, 0], p, 3)
        for (const d of [-0.4, 0.4])
          lines.push([[a, [a[0] + 12 * Math.cos(theta + d), a[1] + 12 * Math.sin(theta + d)]], col, 3])
        features.push([col, label(r, i), '(' + p.map(fmt).join(', ') + ')'])
        return
      }
      if (k === 'z' && surfaces.length < 4) surfaces.push({ f, i, lo, hi })
      if (k === 'implicit') {
        const n = playing ? 8 : 20
        for (let j = 1; j < n + (s.section ? 1 : 0); j++) {
          const z = j === n ? s.slice : lo + ((hi - lo) * j) / n
          if (z < lo || z > hi) continue
          for (const [p, q] of contour((x, y) => f(x, y, z), lo, hi, lo, hi, 30, 30))
            line([...p, z], [...q, z], j === n ? 4 : 1)
        }
        return
      }
      let prev
      const n = playing ? 20 : 36
      for (let j = 0; j <= n; j++) {
        const y = lo + ((hi - lo) * j) / n,
          row = []
        for (let l = 0; l <= n; l++) {
          const x = lo + ((hi - lo) * l) / n
          row.push(k === 'z' ? [x, y, f(x, y)] : f(x, y))
          if (j && l) {
            const nodes = [prev[l - 1], prev[l], row[l], row[l - 1]]
            if (
              !nodes.every(valid) ||
              nodes.some((p, b) => Math.hypot(...p.map((v, a) => v - nodes[(b + 1) % 4][a])) > 3)
            )
              continue
            // Reject a coarse quad that straddles an undefined point or an
            // unresolved jump. Endpoint spacing alone can miss a near-flat pole.
            const cx = x - (hi - lo) / (2 * n),
              cy = y - (hi - lo) / (2 * n)
            const mid = k === 'z' ? [cx, cy, f(cx, cy)] : f(cx, cy)
            if (
              !valid(mid) ||
              mid.some((v, a) => Math.abs(v - nodes.reduce((s, p) => s + p[a] / 4, 0)) > Math.max(0.05, 4 / S))
            )
              continue
            const pts = nodes.map(project)
            polys.push([pts.reduce((sum, p) => sum + p[2], 0), pts, col])
            if (s.section && k !== 'z') {
              const cuts = []
              nodes.forEach((p, b) => {
                const q = nodes[(b + 1) % 4]
                if (p[2] < s.slice !== q[2] < s.slice)
                  cuts.push(p.map((v, a) => v + ((q[a] - v) * (s.slice - p[2])) / (q[2] - p[2])))
              })
              if (cuts.length === 2) lines.push([cuts.map(project), css('ink'), 3])
            }
          }
        }
        prev = row
      }
    })
    polys.sort((a, b) => a[0] - b[0])
    for (const [, pts, col] of polys) {
      g.globalAlpha = Math.max(0, Math.min(1, s.alpha))
      path(pts, col, 1, true)
      path([...pts, pts[0]], ink, 0.45)
    }
    g.globalAlpha = 1
    for (const args of lines) path(...args)
    const overlay = (result, col, width) => {
      for (const [p, q] of result.segments) overlays.push([[project(p), project(q)], col, width])
    }
    const n = playing ? 22 : 56
    surfaces.forEach(({ f, i, lo, hi }, index) => {
      if (s.levels)
        for (const z of [-2, -1, 0, 1, 2]) {
          if (!s.section || s.slice !== z)
            overlay(
              intersection(f, () => z, lo, hi, n),
              ink,
              1.7,
            )
        }
      if (s.section)
        overlay(
          intersection(f, () => s.slice, lo, hi, n),
          css('ink'),
          3,
        )
      if (!s.intersect) return
      for (const other of surfaces.slice(0, index)) {
        const col = ['#e04870', '#e98028', '#8756d9', '#19a7ba', '#cb9722', '#db54a3'][
          (index * (index - 1)) / 2 + surfaces.indexOf(other)
        ]
        const hit = intersection(f, other.f, Math.max(lo, other.lo), Math.min(hi, other.hi), n)
        const count = hit.segments.length
        const text = count
          ? t('采样线段 ', 'Segments ') + count + ' · max |Δz| ' + fmt(hit.residual)
          : t('未检出交线', 'No curve detected')
        features.push([col, label(s.rows[other.i], other.i) + ' ∩ ' + label(s.rows[i], i), text])
        overlay(hit, col, 3.5)
      }
    })
    for (const args of overlays) path(...args)
    tip.textContent = t('拖动旋转 · 滚轮或双指缩放', 'Drag to orbit · Scroll or pinch to zoom')
  }
  function draw(time) {
    queue = 0
    const d = Math.min(2, window.devicePixelRatio || 1)
    W = c.clientWidth
    H = c.clientHeight
    if (!W || !H) return
    if (!S && s.zoom > 1000) s.zoom = 1
    if (playing) {
      s.a = +(6 * Math.sin(time * 0.0006)).toFixed(2)
      const range = right.querySelector('input[type=range]')
      range.value = s.a
      range.previousElementSibling.textContent = fmt(s.a)
      if (time - last > 1200) {
        save()
        last = time
      }
    }
    c.width = W * d
    c.height = H * d
    g.scale(d, d)
    g.fillStyle = css('panel')
    g.fillRect(0, 0, W, H)
    g.font = '12px system-ui'
    g.lineCap = 'round'
    if (!(Math.abs(s.x) < 1e9 && Math.abs(s.y) < 1e9)) Object.assign(s, defaults)
    S = (Math.min(W, H) * s.zoom) / (s.D ? 10 : 9)
    T = S * s.ratio
    X = W / 2 - s.x * S
    Y = H / 2 + s.y * T
    features = []
    warn = []
    if (s.D) space()
    else flat()
    const info = right.children[5]
    const note = s.D
      ? t(
          '正交投影 · 隐式曲面显示水平切片。交线和等高线对前四个显式曲面采样。Δz 为端点残差，可能漏检相切或重合。',
          'Orthographic · Implicit surfaces use slices. Contours and intersections sample the first four z surfaces. Δz is endpoint residual. Tangencies and overlaps may be missed.',
        )
      : playing
        ? t('动画期间暂停分析', 'Analysis paused')
        : t(
            '视窗内抽样及二分法 · 驻点与拐点用中心差分。|r| 为残差，非位置误差界。可能漏根或误判。',
            'Viewport sampling and bisection · Central differences. |r| is residual, not position error. Candidates may be missing or spurious.',
          )
    info.innerHTML =
      '<small>' +
      note +
      '</small>' +
      (warn.length ? '<small>' + E(warn.join(', ')) + t(' 未采到曲线', ' no curve sampled') + '</small>' : '') +
      features
        .slice(0, 32)
        .map(
          ([col, key, text]) =>
            '<div style="border-left:3px solid ' +
            col +
            ';padding-left:8px"><small>' +
            E(key) +
            '</small><div class="mono" style="font-size:12px">' +
            E(text) +
            '</div></div>',
        )
        .join('')
    if (playing) queue = requestAnimationFrame(draw)
  }
  function zoom(m, x = W / 2, y = H / 2) {
    const f = Math.min(1000, Math.max(0.001, s.zoom * m)) / s.zoom
    if (!S) return
    if (!s.D) {
      s.x += ((x - W / 2) * (1 - 1 / f)) / S
      s.y -= ((y - H / 2) * (1 - 1 / f)) / T
    }
    s.zoom *= f
    refresh()
  }
  plus.onclick = () => zoom(1.4)
  minus.onclick = () => zoom(1 / 1.4)
  reset.onclick = () => {
    Object.assign(s, defaults)
    ui()
  }
  c.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-0.0015 * e.deltaY), e.offsetX, e.offsetY)
  }
  const pointers = new Map()
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.offsetX, e.offsetY])
  }
  c.onpointerup = c.onpointercancel = (e) => pointers.delete(e.pointerId)
  c.onpointerleave = () => {
    cursor = null
    if (!queue) queue = requestAnimationFrame(draw)
  }
  c.onpointermove = (e) => {
    const x = e.offsetX,
      y = e.offsetY
    cursor = [x, y]
    if (pointers.has(e.pointerId)) {
      const [a, b] = pointers.get(e.pointerId)
      pointers.set(e.pointerId, cursor)
      if (pointers.size > 1) {
        const [p, q] = Array.from(pointers.values()).find((v) => v !== cursor)
        zoom(
          Math.max(1, Math.hypot(x - p, y - q)) / Math.max(1, Math.hypot(a - p, b - q)),
          (x + p) / 2,
          (y + q) / 2,
        )
      } else if (s.D) {
        s.yaw += (x - a) * 0.01
        s.pitch += (y - b) * 0.01
      } else {
        s.x -= (x - a) / S
        s.y += (y - b) / T
      }
      refresh()
    } else if (!s.D && !queue) queue = requestAnimationFrame(draw)
  }
  const ro = new ResizeObserver(() => {
    if (!queue) queue = requestAnimationFrame(draw)
  })
  ro.observe(c)
  ui()
  return () => {
    ro.disconnect()
    cancelAnimationFrame(queue)
  }
}
