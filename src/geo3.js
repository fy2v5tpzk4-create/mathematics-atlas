export const measures = (a, b, c) => ({
  area: 2 * (a * b + a * c + b * c),
  volume: a * b * c,
  length: Math.hypot(a, b, c),
  angle: (Math.atan2(c, Math.hypot(a, b)) * 180) / Math.PI,
})
export function space({ left, right, main, t, state: s, save, theme }) {
  const p = (s.solid ??= { a: 5, b: 3, c: 4, h: 50, az: 0.58, el: 0.4 })
  for (const k of ['a', 'b', 'c', 'h', 'az', 'el']) if (!Number.isFinite(p[k])) p[k] = 1
  left.innerHTML = `<div class="stack"><h2>${t('空间几何', 'Solids')}</h2><select id="gSolid"><option>${t('长方体与截面', 'Cuboid & section')}</option><option>${t('长方体展开图', 'Cuboid net')}</option><option>${t('球体与截面', 'Sphere & section')}</option><option>${t('自由空间作图', 'Spatial constructions')}</option></select><div id="gDims" class="stack"></div></div>`
  const mode = left.querySelector('select')
  mode.selectedIndex = [0, 1, 2, 3].includes(p.mode) ? p.mode : 0
  const svg = main.querySelector('#gStage')
  svg.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 -350 800 700" style="width:100%;height:100%;touch-action:none"></svg>'
  const view = svg.firstChild
  let freeDraw
  function setup() {
    const m = mode.selectedIndex
    p.mode = m
    if (m === 3) {
      main.querySelector('#gHint').textContent = t(
        '拖动旋转。平面和直线仅显示局部，测量使用无限延伸的对象。',
        'Drag to rotate. Lines and planes appear clipped but extend infinitely for measurements.',
      )
      freeDraw = workspace(left.querySelector('#gDims'), right, view, p, t, save, theme)
      return
    }
    const fields = m === 2 ? ['a', 'h'] : m === 1 ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'h']
    left.querySelector('#gDims').innerHTML = fields
      .map(
        (k) =>
          `<label>${k === 'h' ? t('截面高度 %', 'Section height %') : m === 2 ? 'r' : k} <b id="g${k}"></b><input class="wide" data-k="${k}" type="range" min="${k === 'h' ? 0 : 1}" max="${k === 'h' ? 100 : 10}" step="${k === 'h' ? 1 : 0.1}" value="${p[k]}"></label>`,
      )
      .join('')
    for (const el of left.querySelectorAll('input')) {
      p[el.dataset.k] = +el.value
      el.oninput = () => {
        p[el.dataset.k] = +el.value
        draw()
      }
    }
    main.querySelector('#gHint').textContent =
      m === 1
        ? t('改变尺寸，比较六个面的面积。', 'Vary dimensions and compare the six faces.')
        : t('拖动旋转。橙色为水平截面。', 'Drag to rotate. The horizontal section is orange.')
    draw()
  }
  function draw() {
    if (p.mode === 3) return freeDraw()
    for (const el of left.querySelectorAll('input'))
      left.querySelector('#g' + el.dataset.k).textContent = el.value
    const { a, b, c, h, az, el, mode: m } = p
    const f = (x) => String(+x.toFixed(4))
    const d = 510 / Math.hypot(a, b, c),
      x = a / 2,
      y = b / 2,
      z = c / 2
    const map = ([i, j, k]) => [
      (i * Math.cos(az) - j * Math.sin(az)) * d,
      ((i * Math.sin(az) + j * Math.cos(az)) * Math.sin(el) - k * Math.cos(el)) * d,
    ]
    const teal = '#087f73',
      gold = '#dd793b',
      blue = '#385ad7',
      ink = theme === 'dark' ? '#d8ecf4' : '#173343'
    const poly = (r, color) =>
      `<polygon points="${r.map((q) => map(q).join(',')).join(' ')}" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="2.5"/>`
    const sq = (z) => [
      [-x, -y, z],
      [x, -y, z],
      [x, y, z],
      [-x, y, z],
    ]
    let html = '',
      metrics = []
    if (m === 0) {
      const A = sq(-z),
        B = sq(z),
        level = (c * h) / 100 - z
      html =
        poly(A, teal) +
        poly(B, teal) +
        A.map((q, i) => poly([q, A[(i + 1) % 4], B[(i + 1) % 4], B[i]], blue)).join('') +
        poly(sq(level), gold)
      const [x1, y1] = map(A[0]),
        [x2, y2] = map(B[2])
      html += `<defs><marker id="gArrow" orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3"><path d="M0 0L6 3L0 6Z" fill="${ink}"/></marker></defs><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="3" marker-end="url(#gArrow)"/>`
      ;[...A, ...B].forEach((q, i) => {
        const [u, v] = map(q)
        html += `<circle cx="${u}" cy="${v}" r="5" fill="${ink}"/><text x="${u + 8}" y="${v - 8}" fill="${ink}" font-size="18">${'ABCDEFGH'[i]}</text>`
      })
      const q = measures(a, b, c)
      metrics = [
        ['AG →', '(' + [a, b, c].join(', ') + ')'],
        ['|AG|', f(q.length)],
        ['∠(AG, ABC)', f(q.angle) + '°'],
        ['d(A, Π)', f(level + z)],
        ['S(Π)', f(a * b)],
      ]
    } else if (m === 1) {
      const D = Math.min(680 / (2 * a + 2 * b), 580 / (2 * b + c))
      for (const [i, j, w, l] of [
        [0, 0, a, c],
        [a, 0, b, c],
        [a + b, 0, a, c],
        [-b, 0, b, c],
        [0, -b, a, b],
        [0, c, a, b],
      ]) {
        const X = (i - a) * D,
          Y = (j - c / 2) * D
        html += `<rect x="${X}" y="${Y}" width="${w * D}" height="${l * D}" stroke="${teal}" stroke-width="2" fill="${teal}" fill-opacity=".12"/><text x="${X + (w * D) / 2}" y="${Y + (l * D) / 2 + 5}" fill="${ink}" text-anchor="middle" font-size="${Math.min(18, (w * D) / 4)}">${f(w * l)}</text>`
      }
    } else {
      const H = h / 50 - 1,
        r = a * Math.sqrt(Math.max(0, 1 - H * H))
      html = `<circle r="240" stroke="${blue}" stroke-width="3" fill="${blue}" fill-opacity=".08"/><ellipse rx="${(240 * r) / a}" ry="${((240 * r) / a) * Math.abs(Math.sin(el))}" cy="${-240 * H * Math.cos(el)}" fill="${gold}" stroke="${gold}" stroke-width="3" fill-opacity=".35"/><circle r="5" fill="${ink}"/>`
      metrics = [
        ['d(O, Π)', f(Math.abs(H) * a)],
        ['r(Π)', f(r)],
        ['S(Π)', f(Math.PI * r * r)],
      ]
    }
    view.innerHTML = html
    metrics.unshift(
      [t('体积', 'Volume'), f(m === 2 ? (4 * Math.PI * a ** 3) / 3 : a * b * c)],
      [t('表面积', 'Surface area'), f(m === 2 ? 4 * Math.PI * a ** 2 : measures(a, b, c).area)],
    )
    right.innerHTML =
      '<h2>' +
      t('测量 · 近似', 'Measures · approximate') +
      '</h2>' +
      metrics.map(([k, v]) => '<p class="card">' + k + '<br><b>' + v + '</b></p>').join('')
    save()
  }
  let pos
  view.onpointerdown = (e) => {
    view.setPointerCapture(e.pointerId)
    pos = [e.clientX, e.clientY]
  }
  view.onpointermove = (e) => {
    if (pos && p.mode !== 1) {
      p.az += (e.clientX - pos[0]) * 0.01
      p.el = Math.max(-1.56, Math.min(1.56, p.el + (e.clientY - pos[1]) * 0.01))
      pos = [e.clientX, e.clientY]
      draw()
    }
  }
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = () => (pos = null)
  mode.onchange = setup
  setup()
}
const dot = (u, v) => u.reduce((a, x, i) => a + x * v[i], 0)
const cross = ([x, y, z], [r, s, t]) => [y * t - z * s, z * r - x * t, x * s - y * r]
const sub = (u, v) => u.map((x, i) => x - v[i])
const shift = (u, v, k) => u.map((x, i) => x + k * v[i])
const norm = (u) => Math.hypot(...u)
const normalize = (u) => {
  const d = norm(u)
  if (d < 1e-10) throw Error('degenerate')
  return u.map((x) => x / d)
}
const degrees = (rad) => (rad * 180) / Math.PI
const theta = (u, v) => degrees(Math.atan2(norm(cross(u, v)), Math.abs(dot(u, v))))
const name = (i) => String.fromCharCode(65 + i)
const tools = [
  ['向量', 'Vector', 2],
  ['直线', 'Line', 2],
  ['平面', 'Plane', 3],
  ['球心与球面上一点', 'Sphere from centre', 2],
  ['点到直线', 'Point to line', 3],
  ['点到平面', 'Point to plane', 4],
  ['两直线', 'Line pair', 4],
  ['直线与平面', 'Line and plane', 5],
  ['两平面', 'Plane pair', 6],
]
const stages = ['AB', 'AB', 'ABC', 'AB', 'P / AB', 'P / ABC', 'AB / CD', 'AB / CDE', 'ABC / DEF']
// A near-parallel configuration may intersect very far away. Do not
// substitute the positive separation of a different, exactly parallel pair.
function isParallel(rate, rawRate) {
  if (Math.abs(rate) >= 1e-10) return false
  if (rawRate !== 0) throw Error('near parallel')
  return true
}
export function spatial(op, points) {
  if (
    tools[op]?.[2] !== points.length ||
    points.some((v) => !Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite))
  )
    throw Error('invalid points')
  const [a, b, c, d, e, f] = points
  const line = (x, y) => ({ type: 'line', x, u: normalize(sub(y, x)) })
  const plane = (x, y, z) => ({ type: 'plane', x, u: normalize(cross(sub(y, x), sub(z, x))) })
  const segment = (x, y) => ({ type: 'segment', x, y })
  const dir = sub(b, a)
  if (op === 0)
    return {
      items: [{ type: 'vector', x: a, y: b }],
      metrics: [
        ['v', dir],
        ['|v|', norm(dir)],
      ],
    }
  if (op === 1) {
    const l = line(a, b)
    return {
      items: [l],
      metrics: [
        ['r₀', a],
        ['u', l.u],
      ],
    }
  }
  if (op === 2) {
    const m = plane(a, b, c)
    return {
      items: [m],
      metrics: [
        ['n', m.u],
        ['n · r', dot(m.u, a)],
      ],
    }
  }
  if (op === 3) {
    const r = norm(dir)
    if (r < 1e-10) throw Error('zero radius')
    return {
      items: [{ type: 'sphere', x: a, r }],
      metrics: [
        ['r', r],
        ['S', 4 * Math.PI * r * r],
        ['V', (4 * Math.PI * r ** 3) / 3],
      ],
    }
  }
  if (op === 4 || op === 5) {
    const g = op === 4 ? line(b, c) : plane(b, c, d)
    const foot = op === 4 ? shift(b, g.u, -dot(dir, g.u)) : shift(a, g.u, dot(dir, g.u))
    return {
      items: [g, segment(a, foot)],
      metrics: [
        ['H', foot],
        ['d', norm(sub(foot, a))],
      ],
    }
  }
  if (op === 6) {
    const g = line(a, b),
      h = line(c, d),
      n = cross(g.u, h.u),
      v = sub(c, a)
    const dist = isParallel(norm(n), norm(cross(dir, sub(d, c))))
      ? norm(cross(v, g.u))
      : Math.abs(dot(v, normalize(n)))
    return {
      items: [g, h],
      metrics: [
        ['θ°', theta(g.u, h.u)],
        ['d', dist],
      ],
    }
  }
  if (op === 7) {
    const g = line(a, b),
      h = plane(c, d, e),
      rate = dot(g.u, h.u),
      offset = dot(sub(c, a), h.u),
      parallel = isParallel(rate, dot(dir, cross(sub(d, c), sub(e, c))))
    const result = {
      items: [g, h],
      metrics: [
        ['θ°', 90 - theta(g.u, h.u)],
        ['d', parallel ? Math.abs(offset) : 0],
      ],
    }
    if (!parallel) result.metrics.push(['∩', shift(a, g.u, offset / rate)])
    return result
  }
  if (op === 8) {
    const g = plane(a, b, c),
      h = plane(d, e, f),
      parallel = isParallel(
        norm(cross(g.u, h.u)),
        norm(cross(cross(dir, sub(c, a)), cross(sub(e, d), sub(f, d)))),
      )
    return {
      items: [g, h],
      metrics: [
        ['θ°', theta(g.u, h.u)],
        ['d', parallel ? Math.abs(dot(g.u, sub(d, a))) : 0],
      ],
    }
  }
  throw Error('unknown construction')
}
function workspace(panel, right, view, p, t, save, theme) {
  const data = (p.free ??= {
    points: [
      [-3, -2, 0],
      [3, -2, 0],
      [0, 3, 0],
      [1, 1, 3],
    ],
    objects: [
      [0, 0, 3],
      [5, 3, 0, 1, 2],
    ],
  })
  const { points, objects } = data
  if (
    !Array.isArray(points) ||
    points.length < 1 ||
    points.length > 26 ||
    points.some(
      (q) => !Array.isArray(q) || q.length !== 3 || q.some((x) => !Number.isFinite(x) || Math.abs(x) > 1000),
    ) ||
    !Array.isArray(objects) ||
    objects.length > 64 ||
    objects.some(
      (o) =>
        !Array.isArray(o) ||
        !Number.isInteger(o[0]) ||
        tools[o[0]]?.[2] !== o.length - 1 ||
        o.slice(1).some((i) => !Number.isInteger(i) || !points[i]),
    )
  )
    throw Error('space')
  const format = (v) => (Array.isArray(v) ? '(' + v.map(format).join(', ') + ')' : String(+v.toFixed(5)))
  const ink = theme === 'dark' ? '#d8ecf4' : '#173343'
  const colors = ['#385ad7', '#087f73', '#8450cd', '#dd793b']
  let i = 0,
    op = 0
  function options(index) {
    return points
      .map((_, j) => '<option ' + (index === j ? 'selected' : '') + '>' + name(j) + '</option>')
      .join('')
  }
  function axes() {
    panel.innerHTML = `<div class="row"><select aria-label="${t('选择点', 'Select point')}">${options(i)}</select><button id="geoAdd" ${points.length === 26 ? 'disabled' : ''}>+ ${t('点', 'Point')}</button><button id="geoDrop" ${points.length < 2 ? 'disabled' : ''}>− ${name(i)}</button></div>
 ${points[i].map((x, j) => '<label>' + 'xyz'[j] + ' <input type="number" step="0.25" style="width:85%" min="-1000" max="1000" value="' + x + '"></label>').join('')}
 <h3>${t('添加构造', 'Add construction')}</h3>
 <select id="geoKind">${tools.map((o, k) => '<option ' + (op === k ? 'selected' : '') + '>' + t(o[0], o[1]) + '</option>').join('')}</select>
 <div id="geoRefs" class="row"></div>
 <button id="geoCreate" class="primary" ${objects.length >= 64 ? 'disabled' : ''}>${t('添加', 'Add')}</button>
 <small>${t('按上方顺序选择点。右栏可删除构造。直线参数为基点与单位方向向量，平面使用单位法向量。', 'Select points in order. Remove objects on the right. Lines use a base point and unit direction. Planes use unit normals.')}</small>`
    panel.querySelector('select').onchange = (e) => {
      i = e.target.selectedIndex
      axes()
      draw()
    }
    panel.querySelectorAll('input').forEach((el, j) => {
      el.oninput = () => {
        if (el.value !== '' && Math.abs(+el.value) <= 1000) {
          points[i][j] = +el.value
          draw()
        }
      }
      el.onchange = () => {
        el.value = points[i][j]
      }
    })
    panel.querySelector('#geoAdd').onclick = () => {
      i = points.push([0, 0, 0]) - 1
      axes()
      draw()
    }
    panel.querySelector('#geoDrop').onclick = () => {
      points.splice(i, 1)
      for (let k = objects.length - 1; k >= 0; k--) {
        const [type, ...ids] = objects[k]
        if (ids.includes(i)) objects.splice(k, 1)
        else objects[k] = [type, ...ids.map((j) => (j > i ? j - 1 : j))]
      }
      i = Math.min(i, points.length - 1)
      axes()
      draw()
    }
    const refs = panel.querySelector('#geoRefs')
    function selectors() {
      let count = 0
      refs.innerHTML = stages[op]
        .split('')
        .map((k, j) =>
          k === '/'
            ? ' / '
            : k === ' '
              ? ''
              : '<label>' + k + '<select>' + options(count++ % points.length) + '</select></label>',
        )
        .join('')
    }
    selectors()
    panel.querySelector('#geoKind').onchange = (e) => {
      op = e.target.selectedIndex
      selectors()
    }
    panel.querySelector('#geoCreate').onclick = () => {
      const ids = [...refs.querySelectorAll('select')].map((el) => el.selectedIndex)
      objects.push([op, ...ids])
      panel.querySelector('#geoCreate').disabled = objects.length >= 64
      draw()
    }
  }
  function draw() {
    const { az, el } = p
    const R = Math.max(1, ...points.map(norm)),
      d = 280 / R
    const map = ([x, y, z]) => [
      d * (x * Math.cos(az) - y * Math.sin(az)),
      d * ((x * Math.sin(az) + y * Math.cos(az)) * Math.sin(el) - z * Math.cos(el)),
    ]
    let back = '',
      front = '',
      list = ''
    const text = (u, s) => `<text x="${u[0] + 7}" y="${u[1] - 8}" font-size="19" fill="${ink}">${s}</text>`
    const segment = (u, v, color, w = 3, attrs = '') =>
      `<path d="M${map(u)} L${map(v)}" fill="none" stroke="${color}" stroke-width="${w}" ${attrs}/>`
    for (let j = 0; j < 3; j++) {
      const u = [0, 0, 0]
      u[j] = R * 1.1
      back +=
        segment(
          u,
          u.map((x) => -x),
          ink,
          1,
          'opacity=".25"',
        ) + text(map(u), 'xyz'[j])
    }
    objects.forEach(([type, ...ids], idx) => {
      const title = t(...tools[type]) + ' ' + ids.map(name).join('')
      let value
      try {
        const { items, metrics } = spatial(
          type,
          ids.map((j) => points[j]),
        )
        value = metrics.map(([k, v]) => k + ' = ' + format(v)).join('<br>')
        items.forEach(({ type, x, y, u, r }, j) => {
          const color = colors[(idx + j) % colors.length]
          if (type === 'line') front += segment(shift(x, u, -3 * R), shift(x, u, 3 * R), color)
          if (type === 'plane') {
            const v = normalize(cross(u, Math.abs(u[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0])),
              w = cross(u, v)
            const centre = shift([0, 0, 0], u, dot(u, x))
            const corners = [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([a, b]) => map(shift(shift(centre, v, a * R), w, b * R)))
            back += `<polygon points="${corners.join(' ')}" stroke="${color}" fill="${color}" fill-opacity=".13" stroke-width="2"/>`
          }
          if (type === 'vector') front += segment(x, y, color, 4, 'marker-end="url(#gEnd)"')
          if (type === 'segment')
            front += segment(x, y, '#dd793b', 3, 'stroke-dasharray="6 6"') + text(map(y), 'H')
          if (type === 'sphere') {
            const [i, j] = map(x)
            back += `<circle cx="${i}" cy="${j}" r="${r * d}" fill="${color}" fill-opacity=".08" stroke="${color}" stroke-width="2"/>`
          }
        })
      } catch (err) {
        value =
          err.message === 'near parallel'
            ? t('近似平行，无法可靠给出距离或交点。', 'Nearly parallel. Distance or intersection unresolved.')
            : t('无定义，请检查重合点或共线点。', 'Undefined. Check coincident or collinear points.')
      }
      list += `<div class="card"><b>${title}</b><p>${value}</p><button data-remove="${idx}">${t('删除', 'Remove')}</button></div>`
    })
    view.innerHTML =
      `<defs><marker id="gEnd" orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3"><path d="M0 0L6 3L0 6Z" fill="${ink}"/></marker></defs>` +
      back +
      front +
      points
        .map((x, j) => {
          const u = map(x)
          return `<g data-point="${j}" cursor="pointer"><circle cx="${u[0]}" cy="${u[1]}" r="${i === j ? 9 : 6}" fill="${ink}"/>${text(u, name(j))}</g>`
        })
        .join('')
    right.innerHTML =
      '<h2>' + t('测量 · 近似', 'Measures · approximate') + '</h2><div class="stack">' + list + '</div>'
    right.querySelectorAll('[data-remove]').forEach(
      (el) =>
        (el.onclick = () => {
          objects.splice(+el.dataset.remove, 1)
          axes()
          draw()
        }),
    )
    save()
  }
  view.onclick = (e) => {
    if (p.mode !== 3) return
    const hit = e.target.closest('[data-point]')
    if (hit) {
      i = +hit.dataset.point
      axes()
      draw()
    }
  }
  axes()
  draw()
  return draw
}
