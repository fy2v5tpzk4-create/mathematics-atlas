import './teacher.css'
import { bank, papers } from './learnBank.js'
import {
  selectQuestions,
  fromBank,
  template,
  diagram,
  rows,
  points,
  projection,
  html,
  csv,
  word,
  readPaper,
  picture,
} from './teacherPaper.js'

async function raster(b) {
  const image = new Image()
  image.src = b.src || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg)
  await image.decode()
  const canvas = document.createElement('canvas'),
    scale = Math.min(1600 / Math.max(image.width, image.height), b.src ? 1 : 2)
  const w = (canvas.width = Math.max(1, Math.round(image.width * scale))),
    h = (canvas.height = Math.max(1, Math.round(image.height * scale)))
  canvas.getContext('2d').drawImage(image, 0, 0, w, h)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  return { w, h, bytes: new Uint8Array(await blob.arrayBuffer()) }
}
const copy = (x) => JSON.parse(JSON.stringify(x))

export function mount({ left, main, right, state: s, save, t, esc: e, download, lang, toast }) {
  const types = {
    q: t('题目', 'Question'),
    text: t('文本', 'Text'),
    formula: t('公式', 'Formula'),
    plot: t('坐标图', 'Graph'),
    geo: t('几何图', 'Geometry'),
    table: t('表格', 'Table'),
    image: t('图片', 'Image'),
  }
  const blank = () => ({ schema: 1, title: t('未命名活动', 'Untitled activity'), items: [] })
  const newQ = () => ({ type: 'q', text: '', answer: '', rubric: '', tag: '', marks: 1 })
  s.docs ??= [
    {
      schema: 1,
      title: t('探索二次函数', 'Exploring quadratics'),
      items: [
        {
          type: 'text',
          text: t('改变参数 a，观察图像与 x 轴的交点。', 'Change a. Observe where the graph meets the x-axis.'),
        },
        { type: 'plot', text: 'x^2-a', a: 2 },
      ],
    },
  ]
  s.saved ??= []
  // Validate embedded module state as strictly as standalone teacher archives.
  if (!Array.isArray(s.docs) || !s.docs.length || !Array.isArray(s.saved)) throw Error('teacher')
  s.docs = s.docs.map((d) => readPaper(JSON.stringify(d)))
  s.saved = s.saved
    .map((q) => readPaper(JSON.stringify({ schema: 1, title: '', items: [q] })).items[0])
    .filter((i) => i.type === 'q')
  if (!Number.isInteger(s.doc) || !s.docs[s.doc]) s.doc = 0
  let p = s.docs[s.doc],
    index = Number.isInteger(s.index) && p.items[s.index] ? s.index : 0
  let qlist = [],
    withKey = false,
    frame,
    back = [],
    next = [],
    filtered = []
  const bankItems = bank(lang)
  const find = (place, id) => place.querySelector('[data-te="' + id + '"]')
  const btn = (id, label, cls = '') => '<button class="' + cls + '" data-te="' + id + '">' + label + '</button>'
  const label = (title, body) => '<label class="tr-field"><small>' + title + '</small>' + body + '</label>'
  const input = (id, x = '', type = 'text', attrs = '') =>
    '<input class="wide" data-te="' + id + '" type="' + type + '" value="' + e(x) + '" ' + attrs + '>'
  const select = (id, opts) =>
    '<select class="wide" data-te="' +
    id +
    '">' +
    opts.map((o, j) => '<option value="' + j + '">' + e(o) + '</option>').join('') +
    '</select>'
  const on = (place, id, fn, event = 'onclick') => {
    const el = find(place, id)
    if (el)
      el[event] = async (ev) => {
        try {
          await fn(el.value, ev)
        } catch (err) {
          toast(t('请检查输入、参数或文件格式', 'Check the input, parameters or file format'))
        }
      }
  }
  const remember = () => {
    back.push([copy(p.items), index])
    if (back.length > 12) back.shift()
    next = []
  }
  function show(j = index) {
    index = s.index = Math.min(Math.max(j, 0), Math.max(0, p.items.length - 1))
    save()
    view()
    editor()
  }
  function add(...items) {
    if (p.items.length + items.length > 150)
      return toast(t('每份活动最多 150 项', 'Maximum 150 blocks per activity'))
    remember()
    p.items.push(...copy(items))
    show(p.items.length - 1)
    main.scrollTop = main.scrollHeight
  }
  function switchDoc(i) {
    p = s.docs[(s.doc = i)]
    back = []
    next = []
    withKey = false
    library()
    show(0)
    main.scrollTop = 0
  }
  function newDoc(doc) {
    s.docs.push(doc)
    switchDoc(s.docs.length - 1)
  }
  function library() {
    left.innerHTML =
      '<div class="stack tr-panel"><h2>' +
      t('活动库', 'Activities') +
      '</h2>' +
      select(
        'docs',
        s.docs.map((d) => d.title),
      ) +
      '<div class="row">' +
      btn('new', '+ ' + t('空白', 'Blank')) +
      btn('clone', t('副本', 'Copy')) +
      btn('open', t('导入 JSON', 'Open JSON')) +
      btn('drop', t('删除活动', 'Remove activity')) +
      '<input type="file" accept=".json" data-te="json" hidden></div>' +
      '<h3>' +
      t('原创题库', 'Original questions') +
      '</h3>' +
      '<div class="tr-pair">' +
      select('course', [t('全部课程', 'All courses'), '0580', '9709', '9231', t('已收藏', 'Saved')]) +
      select('level', [t('各难度', 'Any level'), '1', '2', '3']) +
      '</div>' +
      input('search', '', 'search', 'placeholder="' + t('模块、标签或关键词', 'Module, tag or keyword') + '"') +
      '<small data-te="count"></small><div class="tr-list" data-te="bank"></div>' +
      '<div class="tr-pair">' +
      label(t('抽题数', 'Count'), input('n', 5, 'number', 'min="1" max="100"')) +
      label(t('种子', 'Seed'), input('seed', 42, 'number')) +
      '</div>' +
      btn('build', t('按筛选生成新卷', 'Create from filter'), 'primary') +
      label(
        t('原创综合卷', 'Mixed papers'),
        select(
          'paper',
          papers.map((_, i) => t('训练卷 ', 'Practice ') + (i + 1)),
        ),
      ) +
      btn('load', t('新建综合卷', 'Open as new paper')) +
      '<details><summary>' +
      t('参数模板', 'Parameter templates') +
      '</summary><div class="stack">' +
      select('tpl', ['ax + b = c  (x = k)', 'a(x − b)(x − k) = 0', 'Σ (a + (i−1)b), i = 1…k']) +
      '<div class="tr-three">' +
      [2, 3, 5].map((x, i) => label('abk'[i], input('abk'[i], x, 'number'))).join('') +
      '</div><small>' +
      t(
        '整数 −99 至 99。方程 a ≠ 0，二次方程 b ≠ k，数列 k ≥ 1。',
        'Integers −99 to 99. Equations require a ≠ 0, quadratic b ≠ k, sums k ≥ 1.',
      ) +
      '</small>' +
      btn('generate', t('验证并添加', 'Verify & add')) +
      '</div></details></div>'
    find(left, 'docs').value = s.doc
    on(left, 'docs', (x) => switchDoc(+x), 'onchange')
    on(left, 'new', () => newDoc(blank()))
    on(left, 'clone', () => newDoc({ ...copy(p), title: p.title + ' (2)' }))
    on(left, 'open', () => find(left, 'json').click())
    on(left, 'drop', () => {
      if (!confirm(t('永久删除当前活动？', 'Permanently remove this activity?'))) return
      s.docs.splice(s.doc, 1)
      if (!s.docs.length) s.docs.push(blank())
      switchDoc(Math.min(s.doc, s.docs.length - 1))
    })
    on(
      left,
      'json',
      async (_, ev) => {
        const f = ev.target.files[0]
        if (!f) return
        if (f.size > 5e6) throw Error()
        newDoc(readPaper(await f.text()))
      },
      'onchange',
    )
    for (const id of ['course', 'level', 'search']) on(left, id, filter, 'oninput')
    filter()
    const val = (id) => find(left, id).value
    on(left, 'build', () =>
      newDoc({
        ...blank(),
        title: t('专项练习', 'Focused practice') + ' · ' + val('seed'),
        items: copy(selectQuestions(filtered, +val('n'), +val('seed'))),
      }),
    )
    on(left, 'load', () =>
      newDoc({
        ...blank(),
        title: find(left, 'paper').selectedOptions[0].textContent,
        items: papers[+val('paper')].map((k) => fromBank(bankItems[k])),
      }),
    )
    on(left, 'generate', () =>
      add(
        template(
          ['linear', 'quadratic', 'series'][+val('tpl')],
          ...['a', 'b', 'k'].map((id) => find(left, id).valueAsNumber),
          t,
        ),
      ),
    )
  }
  function filter() {
    const val = (id) => find(left, id).value
    const level = +val('level'),
      c = +val('course'),
      keyword = val('search').toLowerCase()
    qlist =
      c === 4
        ? s.saved
        : bankItems
            .filter(
              (q) => (!c || q.course === ['', '0580', '9709', '9231'][c]) && (!level || q.level === level),
            )
            .map(fromBank)
    filtered = qlist.filter((q) => (q.tag + ' ' + q.text).toLowerCase().includes(keyword))
    find(left, 'level').disabled = c === 4
    find(left, 'count').textContent = filtered.length + t(' 道可选 · 点击添加', ' available · click to append')
    let cursor = 0
    const list = find(left, 'bank')
    list.replaceChildren()
    function more() {
      const range = filtered.slice(cursor, cursor + 20)
      cursor += range.length
      range.forEach((q) => {
        const b = document.createElement('button')
        b.innerHTML = '<small>' + e(q.tag) + '</small>' + e(q.text)
        b.onclick = () => add(q)
        list.append(b)
      })
      if (cursor < filtered.length) {
        const b = document.createElement('button')
        b.textContent = t('更多', 'More')
        b.onclick = () => {
          b.remove()
          more()
        }
        list.append(b)
      }
    }
    more()
  }
  main.innerHTML =
    '<div class="tr-root"><div class="row tr-tools">' +
    Object.entries(types)
      .map(([k, v]) => btn(k, '+ ' + v))
      .join('') +
    btn('undo', '↶') +
    btn('redo', '↷') +
    '<input type="file" accept="image/png,image/jpeg" data-te="file" hidden></div>' +
    '<div class="tr-page card stack"><input class="tr-title wide" data-te="title" aria-label="' +
    t('标题', 'Title') +
    '"><div class="row" data-te="info"></div>' +
    '<div data-te="sheet"></div></div></div>'
  const defaults = {
    q: newQ(),
    formula: { text: 'x = (−b ± √(b² − 4ac)) / (2a)' },
    plot: { text: 'a*sin(x)', a: 2 },
    geo: { text: '-4,-2; 4,-2; 1,2' },
    table: { text: 'x,0,1,2\ny,0,1,4' },
    text: { text: '' },
  }
  for (const [type, b] of Object.entries(defaults)) on(main, type, () => add({ type, ...b }))
  on(main, 'undo', () => history(back, next))
  on(main, 'redo', () => history(next, back))
  function history(from, to) {
    if (!from.length) return
    to.push([copy(p.items), index])
    const [items, j] = from.pop()
    p.items = items
    show(j)
  }
  on(main, 'image', () => find(main, 'file').click())
  on(
    main,
    'file',
    (_, ev) => {
      const f = ev.target.files[0]
      if (!f) return
      if (f.size > 750000) return toast(t('图片上限为 750 KB', 'Image limit is 750 KB'))
      const dest = p,
        reader = new FileReader()
      reader.onload = () => {
        if (dest === p && picture.test(reader.result)) add({ type: 'image', text: f.name, src: reader.result })
      }
      reader.readAsDataURL(f)
      ev.target.value = ''
    },
    'onchange',
  )
  on(
    main,
    'title',
    (x) => {
      p.title = x
      find(left, 'docs').selectedOptions[0].textContent = x
      save()
    },
    'oninput',
  )
  function view() {
    find(main, 'undo').disabled = !back.length
    find(main, 'redo').disabled = !next.length
    find(main, 'title').value = p.title
    const qs = p.items.filter((b) => b.type === 'q')
    const marked = qs.filter((b) => b.award != null)
    find(main, 'info').textContent =
      qs.length +
      t(' 题  ·  ', ' questions  ·  ') +
      qs.reduce((v, q) => v + q.marks, 0) +
      t(' 分  ·  非官方材料', ' marks  ·  Unofficial material')
    let n = 0
    if (withKey && marked.length)
      find(main, 'info').textContent +=
        ' · ' +
        t('已评', 'Graded ') +
        marked.length +
        '/' +
        qs.length +
        ' · ' +
        marked.reduce((v, q) => v + q.award, 0) +
        '/' +
        marked.reduce((v, q) => v + q.marks, 0)
    const sheet = find(main, 'sheet')
    sheet.innerHTML =
      p.items
        .map((b, i) => {
          let detail = e(b.text)
          if (b.type === 'q')
            detail =
              '<strong>' +
              ++n +
              '. </strong>' +
              detail +
              ' <span class="tag">[' +
              b.marks +
              ']</span>' +
              (withKey
                ? '<aside>' +
                  e(b.answer) +
                  '\n' +
                  e(b.rubric) +
                  (b.award != null ? '\n' + b.award + '/' + b.marks : '') +
                  ' ' +
                  e(b.feedback || '') +
                  '</aside>'
                : '')
          if (b.type === 'image' && picture.test(b.src)) detail += '<img alt="" src="' + e(b.src) + '">'
          if (b.type === 'table')
            detail =
              '<table>' +
              rows(b.text)
                .map((row) => '<tr>' + row.map((v) => '<td>' + e(v) + '</td>').join('') + '</tr>')
                .join('') +
              '</table>'
          if (['geo', 'plot'].includes(b.type)) {
            try {
              detail = (b.type === 'plot' ? 'y = ' + detail + '   ·   a = ' + e(b.a) : detail) + diagram(b)
            } catch {
              detail += '<aside>' + t('请检查输入或绘图区间', 'Check input or plot range') + '</aside>'
            }
          }
          return (
            '<div role="button" tabindex="0" data-block="' +
            i +
            '" class="tr-block ' +
            (index === i ? 'tr-selected ' : '') +
            (b.type === 'formula' ? 'tr-formula' : '') +
            '">' +
            (detail || e(types[b.type])) +
            '</div>'
          )
        })
        .join('') ||
      '<p class="muted">' +
        t('从上方添加内容，或从题库加入练习。', 'Add a block above or choose questions from the library.') +
        '</p>'
    ;[...sheet.querySelectorAll('[data-block]')].forEach((node, i) => {
      node.onclick = () => {
        if (index !== i) show(i)
      }
      node.onkeydown = (ev) => {
        if (ev.key === 'Enter') show(i)
      }
      const svg = node.querySelector('svg')
      if (svg && p.items[i].type === 'geo')
        svg.onpointerdown = (ev) => {
          const j = ev.target.dataset.point
          if (j == null) return
          ev.preventDefault()
          const rect = svg.getBoundingClientRect(),
            step = +svg.dataset.scale,
            b = p.items[i],
            coords = points(b.text)
          remember()
          index = s.index = i
          sheet.setPointerCapture(ev.pointerId)
          sheet.onpointermove = (ev) => {
            coords[j] = [
              (((ev.clientX - rect.x) / rect.width) * 600 - 300) / 48,
              (156 - ((ev.clientY - rect.y) / rect.height) * 312) / 48,
            ].map((n, k) => Math.round(Math.max(k ? -2.5 : -5, Math.min(k ? 2.5 : 5, n)) * step * 100) / 100)
            b.text = coords.map((r) => r.join(',')).join('; ')
            view()
          }
          sheet.onlostpointercapture = () => {
            sheet.onpointermove = null
            sheet.onlostpointercapture = null
            show(i)
          }
        }
    })
  }
  function editor() {
    const b = p.items[index]
    const fig = ['geo', 'plot'].includes(b?.type)
    const field = (id, title, lines = 3) =>
      label(
        title,
        '<textarea rows="' +
          lines +
          '" class="wide" data-te="' +
          id +
          '" maxlength="12000">' +
          e(b[id]) +
          '</textarea>',
      )
    const glyphs = '²³ⁿ₀₁₂ₙπ√∫∑∞±×÷≠≈≤≥θΔαβ∈ℝ→∠°'
    const help = {
      geo: t('每点 x,y，用分号分隔。可拖动顶点。', 'x,y pairs separated by semicolons. Drag vertices.'),
      plot: t('弧度制点采样，x ∈ [−6.25, 6.25]', 'Sampled dots, radians, x ∈ [−6.25, 6.25]'),
      table: t(
        '逗号分列，换行分行。最多 100 行，20 列。',
        'Comma or tab columns. Up to 100 rows × 20 columns.',
      ),
    }
    right.innerHTML =
      '<div class="stack tr-panel">' +
      (b
        ? '<h2>' +
          t('编辑', 'Edit') +
          ' · ' +
          e(types[b.type]) +
          '</h2>' +
          '<div class="row">' +
          btn('up', '↑') +
          btn('down', '↓') +
          btn('dup', t('复制', 'Copy')) +
          btn('del', t('删除', 'Delete')) +
          '</div>' +
          field('text', help[b.type] || t('内容', 'Content')) +
          (b.type === 'plot' ? label('a', input('a', b.a, 'range', 'min="-5" max="5" step="0.1"')) : '') +
          (fig
            ? '<div class="row">' + btn('svg', 'SVG') + btn('png', 'PNG') + '</div>'
            : '<details><summary>' +
              t('数学符号', 'Math symbols') +
              '</summary><div class="row tr-symbols">' +
              [...glyphs].map((v, i) => btn('sym' + i, v)).join('') +
              '</div></details>') +
          (b.type === 'q'
            ? '<div class="tr-pair">' +
              label(t('分值', 'Marks'), input('marks', b.marks, 'number', 'min="1" max="100"')) +
              label(t('分类', 'Tag'), input('tag', b.tag)) +
              '</div>' +
              field('answer', t('参考答案', 'Answer'), 2) +
              field('rubric', t('评分细则 / 步骤', 'Mark scheme / steps')) +
              '<small>' +
              t('修改题目后，请复核答案及评分。', 'Recheck answers and marks after editing.') +
              '</small>' +
              btn('verified', t('已人工复核', 'Mark reviewed'), 'primary') +
              btn('store', t('收藏此题', 'Save question')) +
              '<details><summary>' +
              t('教师评分 · 仅存于教师存档', 'Manual grading · private archive') +
              '</summary>' +
              label(
                t('得分', 'Score'),
                input('award', b.award ?? '', 'number', 'min="0" max="' + b.marks + '"'),
              ) +
              field('feedback', t('反馈', 'Feedback'), 2) +
              '</details>'
            : '')
        : '') +
      '<h3>' +
      t('打印与导出', 'Print & export') +
      '</h3><label><input type="checkbox" data-te="key" ' +
      (withKey ? 'checked' : '') +
      '> ' +
      t('显示并导出答案', 'Include answer key') +
      '</label>' +
      '<div class="row">' +
      btn('print', t('打印 / PDF', 'Print / PDF'), 'primary') +
      btn('word', 'Word') +
      btn('html', 'HTML') +
      btn('csv', 'CSV') +
      '</div>' +
      btn('project', t('教师存档 JSON（含答案）', 'Teacher JSON (includes key)')) +
      '</div>'
    on(
      right,
      'key',
      (_, ev) => {
        withKey = ev.target.checked
        view()
      },
      'onchange',
    )
    on(right, 'project', () => download('Atlas.teacher.json', JSON.stringify(p), 'application/json'))
    for (const format of ['print', 'word', 'html', 'csv', 'png', 'svg']) on(right, format, () => output(format))
    if (!b) return
    let active = find(right, 'text')
    if (b.type === 'q') find(right, 'verified').hidden = !b.review
    on(right, 'verified', () => {
      if (!b.answer.trim() || !b.text.trim()) return toast(t('请填写题干和答案', 'Enter a question and answer'))
      remember()
      delete b.review
      show()
    })
    for (const id of ['text', 'a', 'marks', 'tag', 'answer', 'rubric', 'award', 'feedback']) {
      const el = find(right, id)
      if (!el) continue
      let dirty = false
      el.onfocus = () => {
        if (el.tagName === 'TEXTAREA') active = el
        dirty = false
      }
      el.oninput = () => {
        if (!dirty) {
          remember()
          dirty = true
        }
        if (!el.validity.valid || (id === 'marks' && +el.value < 1)) return
        if (id === 'award' && !el.value) delete b.award
        else b[id] = el.type === 'range' || el.type === 'number' ? +el.value : el.value
        if (b.type === 'q' && ['text', 'answer', 'marks', 'rubric'].includes(id)) {
          b.review = true
          find(right, 'verified').hidden = false
          if (id === 'marks') find(right, 'award').max = b.marks
          delete b.award
          find(right, 'award').value = ''
        }

        save()
        view()
      }
      if (el.type === 'number') el.onblur = () => (el.value = b[id] ?? '')
    }
    ;[...glyphs].forEach((v, j) =>
      on(right, 'sym' + j, () => {
        active.focus()
        active.setRangeText(v, active.selectionStart, active.selectionEnd, 'end')
        active.oninput()
      }),
    )
    for (const [id, j] of [
      ['up', index - 1],
      ['down', index + 1],
    ]) {
      find(right, id).disabled = !p.items[j]
      on(right, id, () => {
        remember()
        p.items[index] = p.items[j]
        p.items[j] = b
        show(j)
      })
    }
    on(right, 'del', () => {
      remember()
      p.items.splice(index, 1)
      show()
    })
    on(right, 'dup', () => add(b))
    on(right, 'store', () => {
      if (!b.text.trim() || !b.answer.trim()) return toast(t('请填写题干和答案', 'Enter a question and answer'))
      if (b.review) return toast(t('先复核答案', 'Review the answer first'))
      const q = copy(b)
      delete q.feedback
      delete q.award
      s.saved.unshift(q)
      save()
      find(left, 'course').value = 4
      find(left, 'search').value = ''
      filter()
      toast(t('已收藏', 'Saved'))
    })
  }
  async function output(format) {
    const file = 'Atlas' + (withKey ? '-key' : '')
    const pic = ['png', 'svg'].includes(format)
    if (!pic && withKey && p.items.some((b) => b.review))
      return toast(t('请先人工复核修改过的题目', 'Review edited questions before exporting the key'))
    const blocks = projection(pic ? { items: [p.items[index]] } : p, withKey, t)
    const title = p.title + (withKey ? t(' · 参考答案', ' · Answer key') : '')
    if (format === 'csv') return download(file + '.csv', csv(blocks), 'text/csv')
    if (format === 'svg') return download('Atlas.svg', blocks[0].svg, 'image/svg+xml')
    if (format === 'png')
      return download(
        'Atlas.png',
        new Blob([(await raster(blocks[0])).bytes], { type: 'image/png' }),
        'image/png',
      )
    if (format === 'word') {
      for (const b of blocks) if (b.svg || b.src) b.png = await raster(b)
      const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      return download(file + '.docx', new Blob([word(title, blocks)], { type: mime }), mime)
    }
    const body = html(title, blocks)
    if (format === 'html') return download(file + '.html', body, 'text/html')
    frame?.remove()
    frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;left:-5000px;width:768px;height:960px;opacity:0'
    frame.srcdoc = body
    frame.onload = () => frame?.contentWindow?.print()
    document.body.append(frame)
  }
  library()
  view()
  editor()
  return () => frame?.remove()
}
