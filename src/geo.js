import { label, scene, seed, evaluate, ops, check, transformGroup } from './geocore.js'
import { activities, activityFor } from './geodata.js'
import { space } from './geo3.js'
export { activities }
const palette = ['#087f73', '#385ad7', '#dd793b', '#8450cd', '#c5425b']
const f = (x) => String(+(Math.abs(x) < 1e-4 ? x.toPrecision(4) : x.toFixed(4)))
const pts = (o) => o?.k === 'p'
const measure = (o, t) => {
  if (!o) return t('无定义', 'Undefined')
  if (o.k === 'p') return '(' + f(o.x) + ', ' + f(o.y) + ')'
  if (o.k === 'l')
    return o.type === 'S'
      ? t('长 ', 'ℓ ') + f(Math.hypot(o.a.x - o.b.x, o.a.y - o.b.y))
      : f(-o.u.y) + ' x + (' + f(o.u.x) + ') y = ' + f(-o.u.y * o.a.x + o.u.x * o.a.y)
  if (o.k === 'c')
    return (
      'r ' +
      f(o.r) +
      (o.arc ? ' · ℓ ' + f(o.r * o.sweep) : ' · S ' + f(Math.PI * o.r ** 2) + ' · P ' + f(2 * Math.PI * o.r))
    )
  if (o.k === 'ang') return f((o.theta * 180) / Math.PI) + '°'
  return 'S ' + f(o.area) + ' · P ' + f(o.per)
}
export function mount(ctx) {
  const { main, left, right, t, esc, state: s, toast, save, download } = ctx
  if (s.nodes === undefined) Object.assign(s, { nodes: scene(activities[4][2]), activity: 4, selected: 6 })
  if (
    !Array.isArray(s.nodes) ||
    s.nodes.length > 256 ||
    s.nodes.some(
      (n, i) =>
        !n ||
        typeof n.op !== 'string' ||
        !Object.hasOwn(ops, n.op) ||
        !Array.isArray(n.refs) ||
        n.refs.length !== ops[n.op][2].length ||
        n.refs.some((j) => !Number.isInteger(j) || j < 0 || j >= i) ||
        (n.op === 'P' && (!Number.isFinite(n.x) || !Number.isFinite(n.y))) ||
        ('WZ'.includes(n.op) && !Number.isFinite(n.v)),
    )
  )
    throw Error('geometry')
  if (!Number.isInteger(s.selected) || s.selected < 0 || s.selected >= s.nodes.length) s.selected = 0
  if (!Number.isInteger(s.activity) || !activities[s.activity]) {
    s.activity = null
    s.challenge = false
  }
  if (!s.solid || typeof s.solid !== 'object' || Array.isArray(s.solid)) s.solid = undefined
  let selected = s.selected ?? 0,
    tool = '',
    refs = [],
    drag,
    trace = [],
    history = [],
    future = [],
    stop3
  const oq = (r, q) => r.querySelector(q)
  const bilingual = (x) => t(x[0], x[1])
  const list = (n = 40) =>
    activities
      .slice(0, n)
      .map(
        (a, i) =>
          '<option value="' + i + '">' + (i + 1) + ' · ' + esc(bilingual(activityFor(s, i))) + '</option>',
      )
      .join('')
  function render() {
    stop3?.()
    stop3 = null
    main.innerHTML = `<div class="gAtlas"><div class="row gBar"><button id="g2">2D</button><button id="g3">3D</button><span id="gControls" class="row"></span></div><div id="gStage"></div><div id="gHint"></div></div>`
    oq(main, '#g2').onclick = () => {
      s.space = false
      render()
      save()
    }
    oq(main, '#g3').onclick = () => {
      s.space = true
      render()
      save()
    }
    oq(main, s.space ? '#g3' : '#g2').className = 'active'
    if (s.space) {
      stop3 = space(ctx)
      return
    }
    left.innerHTML = `<div class="stack"><h2>${t('动态几何', 'Dynamic geometry')}</h2><label>${t('实验', 'Experiments')} · 40<select id="gAct" class="wide"><option value="">—</option>${list()}</select></label>
 <label>${t('作图挑战', 'Construction challenges')} · 30<select id="gQuest" class="wide"><option value="">—</option>${list(30)}</select></label>
 <div id="gTask"></div>
 <div class="row"><button id="gNew">${t('新建', 'New')}</button><button id="gRuler">${t('仅尺规', 'Straightedge + compass')}</button></div>
 <div id="gTools" class="row"></div><small>${t('顺序选择对象。角的第二点为顶点，圆的第一点为圆心。平移顺序为点、起点、终点。垂足及反射按延长直线计算。', 'Pick in order. Angles use the middle vertex, circles the centre first. Translation uses point, tail, head. Feet and reflections use extended lines.')}</small>
 <label>${t('场景笔记', 'Scene notes')}<textarea class="wide" rows="3"></textarea></label></div>`
    oq(left, 'textarea').value = s.note ?? ''
    oq(left, 'textarea').oninput = (e) => {
      s.note = e.target.value
      save()
    }
    const set = (i, quest) => {
      if (i === '') return
      remember()
      Object.assign(s, {
        challenge: quest,
        activityVersion: activityFor(s, +i) === activities[+i] ? 2 : 1,
        activity: +i,
        nodes: quest ? seed() : scene(activityFor(s, +i)[2]),
        zoom: 1,
        note: '',
      })
      reset()
    }
    oq(left, '#gAct').onchange = (e) => set(e.target.value, false)
    oq(left, '#gQuest').onchange = (e) => set(e.target.value, true)
    if (activities[s.activity]) {
      oq(left, s.challenge ? '#gQuest' : '#gAct').value = s.activity
      oq(left, '#gTask').innerHTML =
        '<div class="card">' +
        esc(bilingual(activityFor(s, s.activity))) +
        (s.challenge
          ? '<p>' +
            t(
              '从 A、B、C 构造。检测在 12 组测试位置下是否存在目标对象。',
              'Construct from A, B, C. Check for the target at 12 sample positions.',
            ) +
            '</p><button class="primary" id="gCheck">' +
            t('检验', 'Check') +
            '</button> <button id="gSolve">' +
            t('示范', 'Demo') +
            '</button><p id="gFeedback"></p>'
          : '') +
        '</div>'
      if (s.challenge) {
        oq(left, '#gCheck').onclick = () => {
          const i = check(s.nodes, activityFor(s, s.activity)[2])
          const msg =
            i < 0
              ? t('未匹配，请检查依赖。', 'No match. Check dependencies.')
              : label(i) + t(' 符合样本，非严格证明。', ' matches samples. This is not proof.')
          oq(left, '#gFeedback').textContent = msg
          toast(msg)
        }
        oq(left, '#gSolve').onclick = () => set(String(s.activity), false)
      }
    }
    oq(left, '#gNew').onclick = () => {
      remember()
      Object.assign(s, { nodes: [], challenge: false, activity: null, zoom: 1, note: '' })
      reset()
      choose('P')
    }
    oq(left, '#gRuler').onclick = () => {
      s.ruler = !s.ruler
      choose('')
      save()
    }
    oq(main, '#gControls').innerHTML =
      `<button id="gMove">${t('移动', 'Move')}</button><button id="gUndo" title="${t('撤销', 'Undo')}">↶</button><button id="gRedo" title="${t('重做', 'Redo')}">↷</button><button id="gOut">−</button><button id="gIn">+</button><button id="gSVG">SVG</button>`
    oq(main, '#gMove').onclick = () => choose('')
    oq(main, '#gUndo').onclick = () => restore(history, future)
    oq(main, '#gRedo').onclick = () => restore(future, history)
    for (const [id, m] of [
      ['#gIn', 1.25],
      ['#gOut', 0.8],
    ])
      oq(main, id).onclick = () => {
        s.zoom = Math.min(20, Math.max(0.05, (s.zoom || 1) * m))
        trace = []
        refresh()
      }
    oq(main, '#gSVG').onclick = () => {
      const svg = oq(main, 'svg').cloneNode(true)
      svg.setAttribute('width', 900)
      svg.setAttribute('height', 720)
      download('construction.svg', new XMLSerializer().serializeToString(svg), 'image/svg+xml')
    }
    oq(main, '#gStage').innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-450 -360 900 720" style="height:100%;width:100%;touch-action:none;user-select:none"></svg>'
    const svg = oq(main, 'svg')
    const coords = (e) => {
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
      return { x: q.x / scale(), y: -q.y / scale() }
    }
    svg.onpointerdown = (e) => {
      if (drag || e.button !== 0) return
      const hit = e.target.closest('[data-obj]')
      if (!hit) {
        if (tool === 'P') append({ op: 'P', refs: [], ...coords(e) })
        return
      }
      const i = +hit.dataset.obj
      if (tool === 'P') return
      if (!tool && s.nodes[i].op === 'P') {
        const q = coords(e)
        drag = { i, id: e.pointerId, x: s.nodes[i].x - q.x, y: s.nodes[i].y - q.y }
        svg.setPointerCapture(e.pointerId)
      }
      pick(i)
    }
    svg.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (!drag.changed) {
        remember()
        drag.changed = true
      }
      const q = coords(e)
      Object.assign(s.nodes[drag.i], { x: q.x + drag.x, y: q.y + drag.y })
      const objects = evaluate(s.nodes)
      if (pts(objects[s.track])) {
        trace.push(objects[s.track])
        if (trace.length > 1400) trace.shift()
      }
      draw(objects)
      const spans = right.querySelectorAll('[data-measure]')
      for (const el of spans) el.textContent = measure(objects[+el.dataset.measure], t)
    }
    svg.onlostpointercapture =
      svg.onpointerup =
      svg.onpointercancel =
        (e) => {
          if (drag?.id === e.pointerId) {
            drag = null
            refresh()
          }
        }
    choose('')
  }
  function reset() {
    selected = 0
    s.track = null
    trace = []
    drag = null
    render()
  }
  function remember() {
    const feedback = oq(left, '#gFeedback')
    if (feedback) feedback.textContent = ''
    history.push(JSON.stringify(s))
    if (history.length > 60) history.shift()
    future = []
  }
  function restore(from, to) {
    if (!from.length) return
    to.push(JSON.stringify(s))
    for (const k of Object.keys(s)) delete s[k]
    Object.assign(s, JSON.parse(from.pop()))
    selected = s.selected ?? 0
    trace = []
    drag = null
    render()
  }
  function choose(op) {
    tool = op
    refs = []
    oq(left, '#gRuler').className = s.ruler ? 'active' : ''
    oq(main, '#gMove').className = !op ? 'active' : ''
    oq(left, '#gTools').innerHTML = Object.keys(ops)
      .filter((k) => !s.ruler || 'PSLCXY'.includes(k))
      .map(
        (k) =>
          '<button data-tool="' +
          k +
          '" class="' +
          (k === op ? 'active' : '') +
          '">' +
          bilingual(ops[k]) +
          '</button>',
      )
      .join('')
    oq(left, '#gTools').onclick = (e) => {
      if (e.target.dataset.tool) choose(e.target.dataset.tool)
    }
    refresh()
  }
  function append(n) {
    if (s.nodes.length >= 256) {
      toast(t('对象数量达到上限', 'Object limit reached'))
      return
    }
    remember()
    selected = s.nodes.push(n) - 1
    trace = []
    refs = []
    refresh()
  }
  function pick(i) {
    if (!tool || tool === 'P') {
      selected = i
      refresh()
      return
    }
    const k = ops[tool][2],
      want = k[refs.length],
      obj = evaluate(s.nodes)[i]
    if (!obj || !(want === 'g' ? 'cl' : want).includes(obj.k)) {
      toast(t('对象类型不符或无定义', 'Wrong object or undefined'))
      return
    }
    refs.push(i)
    if (refs.length === k.length) append({ op: tool, refs, v: tool === 'W' ? 90 : 2 })
    else refresh()
  }
  const scale = () => 72 * Math.min(20, Math.max(0.05, Number(s.zoom) || 1))
  function draw(objs) {
    const d = scale(),
      xy = (q) => [q.x * d, -q.y * d],
      pos = (q) => xy(q).join(' '),
      ink = ctx.theme === 'dark' ? '#e2e8f0' : '#223149'
    let grid = '',
      paths = '',
      points = '',
      letters = ''
    const old = d * Math.pow(2, Math.round(Math.log2(72 / d)))
    for (let i = -11; i <= 11; i++)
      grid +=
        '<path d="M' +
        i * old +
        ' -500v1000M-600 ' +
        i * old +
        'h1200" stroke="' +
        ink +
        '" opacity="' +
        (i ? 0.065 : 0.23) +
        '"/>'
    if (trace.length)
      paths +=
        '<polyline points="' + trace.map(pos).join(' ') + '" fill="none" stroke="#dd793b" stroke-width="2"/>'
    objs.forEach((o, i) => {
      const n = s.nodes[i]
      if (!o || n.hide) return
      const on = selected === i || refs.includes(i),
        color = palette.includes(n.color)
          ? n.color
          : o.k === 'p'
            ? n.op === 'P'
              ? palette[1]
              : palette[0]
            : o.k === 'poly'
              ? palette[0]
              : palette[i % palette.length]
      let m = '',
        at
      if (o.k === 'p') {
        const [x, y] = xy(o)
        at = o
        m = `<circle cx="${x}" cy="${y}" r="16" fill="transparent" stroke="none"/><circle cx="${x}" cy="${y}" r="${on ? 10 : 7}" stroke="white" stroke-width="2" fill="${n.op === 'P' ? color : 'white'}" ${n.op === 'P' ? '' : 'style="stroke:' + color + '"'} />`
      }
      if (o.k === 'l') {
        const far = (k) => ({ x: o.a.x + k * o.u.x, y: o.a.y + k * o.u.y }),
          D = Math.hypot(o.a.x, o.a.y) + 1500 / d
        m =
          '<path d="M' + pos(o.type === 'L' ? far(-D) : o.a) + ' L' + pos(o.type === 'S' ? o.b : far(D)) + '"/>'
      }
      if (o.k === 'c')
        m = o.arc
          ? `<path d="M${pos(o.from)} A${o.r * d} ${o.r * d} 0 ${o.sweep > Math.PI ? 1 : 0} 0 ${pos(o.to)}"/>`
          : `<circle cx="${o.a.x * d}" cy="${-o.a.y * d}" r="${o.r * d}"/>`
      if (o.k === 'poly')
        m = '<polygon points="' + o.r.map(pos).join(' ') + '" fill="' + color + '" fill-opacity=".1"/>'
      if (o.k === 'ang') {
        const [a, b, c] = o.r,
          near = (q) => {
            const k = 35 / d / Math.hypot(q.x - b.x, q.y - b.y)
            return pos({ x: b.x + (q.x - b.x) * k, y: b.y + (q.y - b.y) * k })
          }
        m = `<path d="M${pos(b)} L${near(a)} A35 35 0 0 ${(a.x - b.x) * (c.y - b.y) > (a.y - b.y) * (c.x - b.x) ? 0 : 1} ${near(c)} Z" fill="${color}" fill-opacity=".18"/>`
      }
      m = `<g data-obj="${i}" cursor="pointer" stroke="${color}" stroke-width="${on ? 4 : 2.5}" fill="none">${m}</g>`
      if (at) {
        points += m
        letters += `<text x="${at.x * d + 12}" y="${-at.y * d - 12}" font-size="19" font-family="system-ui" font-weight="600" fill="${ink}" pointer-events="none">${esc(n.name || label(i))}</text>`
      } else paths += m
    })
    oq(main, 'svg').innerHTML = grid + paths + points + letters
  }
  function reason(n) {
    const [A, B, C] = n.refs.map(label),
      P = label(selected)
    const rule = {
      M: [
        t('中点等距', 'Midpoint equidistance'),
        P +
          ' = (' +
          A +
          ' + ' +
          B +
          ')/2 ⇒ ' +
          P +
          ' − ' +
          A +
          ' = ' +
          B +
          ' − ' +
          P +
          ' = (' +
          B +
          ' − ' +
          A +
          ')/2',
      ],
      G: [
        t('重心分中线为 2∶1（非退化三角形）', 'Centroid divides a median 2∶1 for nondegenerate triangles'),
        'm = (' +
          B +
          ' + ' +
          C +
          ')/2 ⇒ ' +
          P +
          ' = (' +
          A +
          ' + 2m)/3 ⇒ ' +
          P +
          ' − ' +
          A +
          ' = 2(m − ' +
          P +
          ')',
      ],
      V: [
        t('平移的位移向量', 'Displacement under translation'),
        P + ' = ' + A + ' + (' + C + ' − ' + B + ') ⇒ ' + P + ' − ' + A + ' = ' + C + ' − ' + B,
      ],
      B: [
        t('中垂线上任意点 q 到两端点等距', 'Any q on the perpendicular bisector is equidistant from both ends'),
        'm = (' +
          A +
          ' + ' +
          B +
          ')/2 ⇒ ‖q − ' +
          A +
          '‖² − ‖q − ' +
          B +
          '‖² = 2(q − m) · (' +
          B +
          ' − ' +
          A +
          ') = 0',
      ],
    }[n.op]
    return rule
      ? '<details><summary>' +
          t('向量恒等式', 'Vector identity') +
          '</summary><p>' +
          esc(rule[0]) +
          '</p>' +
          esc(rule[1]) +
          '</details>'
      : ''
  }
  function refresh() {
    s.selected = selected
    save()
    const objs = evaluate(s.nodes),
      n = s.nodes[selected]
    draw(objs)
    const kind = {
      p: t('点', 'point'),
      l: t('直线类', 'line'),
      c: t('圆或弧', 'circle or arc'),
      g: t('直线或圆', 'line or circle'),
    }
    oq(main, '#gHint').textContent = tool
      ? bilingual(ops[tool]) +
        '  ·  ' +
        (tool === 'P'
          ? t('点按空白处', 'Tap empty space')
          : ops[tool][2]
              .split('')
              .map((k, i) => (refs[i] != null ? label(refs[i]) : kind[k]))
              .join(' → '))
      : t('拖动实心点，空心点随约束更新。', 'Drag solid points to update the hollow dependent points.')
    oq(main, '#gUndo').disabled = !history.length
    oq(main, '#gRedo').disabled = !future.length
    const list = s.nodes
      .map(
        (o, i) =>
          `<button data-i="${i}" class="wide ${selected === i || refs.includes(i) ? 'active' : ''}" style="display:block;text-align:left;white-space:normal;overflow-wrap:anywhere;height:auto;padding:8px"><b>${label(i)}</b> · ${esc(bilingual(ops[o.op]))} ${o.refs.map(label).join(', ')} ${'WZ'.includes(o.op) ? esc(o.v) : ''} ${o.hide ? '○' : ''}<br><small data-measure="${i}">${measure(objs[i], t)}</small></button>`,
      )
      .join('')
    right.innerHTML = `<div class="stack"><h2>${t('对象与构造', 'Construction')} · ${s.nodes.length}</h2>
 ${
   n
     ? `<div class="card stack"><b>${label(selected)} · ${esc(bilingual(ops[n.op]))}</b>
 <span data-measure="${selected}">${measure(objs[selected], t)}</span>${objs[selected] ? reason(n) : ''}
 ${n.op === 'P' ? ['x', 'y'].map((k) => `<label>${k} <input style="width:75%" type="number" step="any" data-prop="${k}" value="${Number(n[k])}"></label>`).join('') : ''}
 ${'WZ'.includes(n.op) ? '<input type="number" data-prop="v" step="any" value="' + Number(n.v) + '">' : ''}
 ${transformGroup(s, selected).length > 1 ? '<small>' + t('两顶点共用此参数。', 'Both transformed vertices share this parameter.') + '</small>' : ''}
 ${pts(objs[selected]) ? '<input data-prop="name" maxlength="24" placeholder="' + t('点标签', 'Point label') + '" value="' + esc(n.name || '') + '"><button id="gTrace">' + (s.track === selected ? t('停止轨迹', 'End trace') : t('追踪该点', 'Trace point')) + '</button>' : ''}
 <div class="row">${palette.map((c) => '<button data-color="' + c + '" aria-label="' + c + '" style="background:' + c + ';width:26px;min-height:26px;padding:0"></button>').join('')}</div>
 <div class="row"><button id="gHide">${n.hide ? t('显示', 'Show') : t('隐藏', 'Hide')}</button><button id="gCopy">${t('复制', 'Copy')}</button><button id="gDel" ${s.challenge && selected < 3 ? 'disabled' : ''}>${t('连同依赖删除', 'Delete subtree')}</button></div></div>`
     : ''
 }
 <small>${t('测量近似值，不能代替证明。S 面积，P 周长。', 'Approximate measurements only. S area, P perimeter.')}</small>
 <div id="gList" class="stack">${list}</div></div>`
    oq(right, '#gList').onclick = (e) => {
      const b = e.target.closest('[data-i]')
      if (b) pick(+b.dataset.i)
    }
    if (!n) return
    for (const el of right.querySelectorAll('[data-prop]'))
      el.onchange = () => {
        const key = el.dataset.prop,
          v = key === 'name' ? el.value : +el.value
        if (key !== 'name' && (!el.value || !Number.isFinite(v) || Math.abs(v) > 1e6)) return refresh()
        remember()
        if (key === 'v') for (const index of transformGroup(s, selected)) s.nodes[index].v = v
        else n[key] = v
        refresh()
      }
    for (const el of right.querySelectorAll('[data-color]'))
      el.onclick = () => {
        remember()
        n.color = el.dataset.color
        refresh()
      }
    if (oq(right, '#gTrace'))
      oq(right, '#gTrace').onclick = () => {
        s.track = s.track === selected ? null : selected
        trace = []
        choose('')
      }
    oq(right, '#gHide').onclick = () => {
      remember()
      n.hide = !n.hide
      refresh()
    }
    oq(right, '#gCopy').onclick = () => append(n.op === 'P' ? { ...n, x: n.x + 0.4, y: n.y + 0.4 } : { ...n })
    oq(right, '#gDel').onclick = () => {
      remember()
      const map = [],
        out = []
      s.nodes.forEach((o, i) => {
        if (i === selected || o.refs.some((j) => map[j] == null)) return
        map[i] = out.length
        out.push({ ...o, refs: o.refs.map((j) => map[j]) })
      })
      s.nodes = out
      selected = 0
      trace = []
      s.track = null
      choose('')
    }
  }
  const css = document.createElement('style')
  css.textContent =
    '.gAtlas{height:100%;min-height:350px;display:flex;flex-direction:column;background:var(--panel)}.gAtlas .gBar,.gAtlas #gHint{padding:10px 14px;border-bottom:1px solid var(--line)}.gAtlas #gStage{flex:1;min-height:0;overflow:hidden}.gAtlas #gHint{color:var(--muted);border-top:1px solid var(--line);font-size:13px}.gAtlas svg{display:block}#gTools button{font-size:13px;padding:6px 9px}#gList{gap:6px}'
  document.head.append(css)
  render()
  return () => {
    stop3?.()
    css.remove()
  }
}
