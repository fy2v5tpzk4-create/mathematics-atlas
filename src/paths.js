import { explore as quad } from './pathParabola.js'
import { explore as prob } from './pathTree.js'
import { pathName, tracks, courses, roundTitle, paper } from './pathBank.js'
import { worksheet, grid, answerLabel } from './pathPrint.js'
import { diagnosis, check } from './pathGrade.js'
import { series } from './graph-core.js'
import './paths.css'

const stages = (t) => [
  t('动手探索', 'Explore'),
  t('短练习', 'Practice'),
  t('错因反馈', 'Feedback'),
  t('换题再试', 'Retry'),
  t('独立小测', 'Quiz'),
]
const fresh = (seed) => ({
  seed,
  step: 0,
  explore: {},
  drafts: [{}, {}, {}],
  passed: false,
  retryChecked: false,
  submitted: false,
})
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o)
const valid = (s) =>
  isObj(s) &&
  Number.isInteger(s.seed) &&
  s.seed >= 0 &&
  s.seed < 1e9 &&
  Number.isInteger(s.step) &&
  s.step >= 0 &&
  s.step <= 4 &&
  isObj(s.explore) &&
  Array.isArray(s.drafts) &&
  s.drafts.length === 3 &&
  s.drafts.every(isObj) &&
  ['submitted', 'passed', 'retryChecked'].every((k) => typeof s[k] === 'boolean') &&
  (!s.submitted || s.step === 4)
const randomSeed = () => Math.floor(Math.random() * 1e9)
const mark = (s, t) =>
  s?.submitted ? t('小测已完成', 'Quiz complete') : s ? stages(t)[s.step] : t('开始', 'Start')
const art = (key) =>
  `<svg viewBox="0 0 34 30" width="32" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${key === 'quad' ? '<path opacity=".45" d="M2 15H32M17 2V28"/><path d="M4 4Q17 45 30 4"/><circle cx="17" cy="24.5" r="2.5" fill="currentColor"/>' : '<path d="M3 15L14 8L28 3M14 8L28 12M3 15L14 22L28 18M14 22L28 27"/><g fill="currentColor">' + [3, 12, 18, 27].map((y) => '<circle cx="28" cy="' + y + '" r="1.7"/>').join('') + '</g>'}</svg>`

export function installPaths(ctx) {
  const { data, t, save, render, go, modal, download, esc: E, main, left, right } = ctx
  if (!isObj(data.paths)) data.paths = {}
  const sessions = data.paths
  for (const key of tracks) if (!valid(sessions[key])) delete sessions[key]
  const key = data.pathView
  const active = tracks.includes(key) && valid(sessions[key])
  const s = active ? sessions[key] : null
  const strip = document.createElement('div')
  strip.className = 'path-strip'
  const start = (key, seed) => {
    if (seed !== undefined || !sessions[key]) sessions[key] = fresh(seed ?? randomSeed())
    data.pathView = key
    data.mode = 'learn'
    delete data.pathLab
    render()
    save()
  }
  function teaching(initial = 'quad') {
    modal(
      t('路线题单 · 教师工具', 'Teaching · Route sheets'),
      `<div class="stack">
  <label>${t('学习路线', 'Learning path')}<select id="sheet-key" class="wide">${tracks.map((k) => `<option value="${k}">${pathName(k, t)}</option>`).join('')}</select></label>
  <div class="row"><label style="flex:1">${t('固定种子', 'Fixed seed')}<input class="wide" id="sheet-seed" type="text" inputmode="numeric" maxlength="9"></label><button style="margin-top:20px" id="sheet-new">${t('随机', 'Randomize')}</button></div>
  <small>${t('0–999999999。相同路线、种子和阶段会生成同一份题。套用会开启一轮新的进度。', 'Use 0–999999999. Path, seed and stage reproduce the same sheet. Applying starts a new run.')}</small>
  <button id="sheet-use">${t('以此种子开始路线', 'Start path with this seed')}</button>
  <hr style="margin:4px 0">
  <label>${t('导出范围', 'Export scope')}<select id="sheet-round" class="wide"><option value="all">${t('全部三份', 'All three sheets')}</option>${[0, 1, 2].map((i) => `<option value="${i}">${roundTitle(i, t)}</option>`).join('')}</select></label>
  <div class="row"><button class="primary" id="sheet-student">${t('导出学生题单', 'Student sheet')}</button><button id="sheet-teacher">${t('导出教师讲评版', 'Teacher review')}</button></div>
  <small>${t('独立可打印 HTML。学生版只写入题目、选项和作答区。请勿把教师版或整个工作区存档发给学生。', 'Printable HTML. Student copies contain only prompts, options and blank working space. Keep teacher copies and project archives private.')}</small><p id="sheet-note" role="status"></p></div>`,
    )
    const $ = (id) => document.querySelector('#sheet-' + id),
      choice = $('key'),
      seed = $('seed')
    choice.value = initial
    const update = () => {
      seed.value = sessions[choice.value]?.seed ?? randomSeed()
      $('note').textContent = ''
    }
    choice.onchange = update
    update()
    $('new').onclick = () => {
      seed.value = randomSeed()
    }
    function read() {
      if (!/^\d{1,9}$/.test(seed.value.trim())) {
        $('note').textContent = t('请输入 1 至 9 位整数。', 'Enter 1–9 digits.')
        return
      }
      return Number(seed.value)
    }
    $('use').onclick = () => {
      const value = read()
      if (value === undefined) return
      if (
        sessions[choice.value] &&
        !confirm(t('重新开始将替换这条路线的进度，继续吗？', 'Replace this path’s progress and start over?'))
      )
        return
      document.querySelector('#dialog').close()
      start(choice.value, value)
    }
    for (const role of ['student', 'teacher'])
      $(role).onclick = () => {
        const value = read()
        if (value === undefined) return
        const path = choice.value,
          round = $('round').value
        const running = sessions[path]
        if (
          role === 'teacher' &&
          running?.step === 4 &&
          !running.submitted &&
          running.seed === value &&
          ['all', '2'].includes(round)
        ) {
          $('note').textContent = t(
            '这份小测尚未交卷，交卷后可导出讲评。',
            'Submit the active quiz before exporting its key.',
          )
          return
        }
        const file = 'Atlas-' + path + '-' + value + '-' + round + '-' + role + '.html'
        download(file, worksheet(path, value, round, role === 'teacher', t), 'text/html;charset=utf-8')
        $('note').textContent = file
      }
  }
  function ribbon(html) {
    strip.innerHTML = html
    main.parentElement.before(strip)
  }
  if (!active) {
    delete data.pathView
    delete data.pathLab
    if (['graph', 'stats', 'learn', 'teacher'].includes(data.mode)) {
      ribbon(
        `<strong>${t('学习路线', 'Learning paths')}</strong>${tracks.map((k) => `<button class="path-pick" data-path="${k}">${art(k)}<span>${pathName(k, t)}</span><small>${mark(sessions[k], t)} ›</small></button>`).join('')}<button class="path-teach" data-sheets>${t('教师题单', 'Worksheets')}</button>`,
      )
      strip.querySelectorAll('[data-path]').forEach((b) => (b.onclick = () => start(b.dataset.path)))
      strip.querySelector('[data-sheets]').onclick = () => teaching(data.mode === 'stats' ? 'prob' : 'quad')
    }
    return null
  }
  if (isObj(data.pathLab) && ['graph', 'stats', 'calc'].includes(data.mode) && s.step !== 4) {
    ribbon(
      `<button data-return class="active">← ${t('返回路线', 'Back to path')}</button><strong>${pathName(key, t)}</strong><small>${t('临时实验，不覆盖原工作区', 'Temporary copy • your workspace is unchanged')}</small>`,
    )
    strip.querySelector('button').onclick = () => start(key)
    return { sandbox: data.pathLab }
  }
  data.mode = 'learn'
  const quiz = s.step === 4 && !s.submitted
  const steps = stages(t)
  const stage = s.step
  function jump(i) {
    s.step = i
    render()
    save()
  }
  function lab(config) {
    if (quiz) return
    if (config.expr && config.calc) {
      data.mode = 'calc'
      data.pathLab = { expr: config.expr, action: 'auto' }
    } else if (key === 'quad') {
      data.mode = 'graph'
      data.pathLab = {
        rows: [series('y', config.expr, '', '', 'f'), series('y', 'x^2', '', '', 'g')],
        x: 0,
        y: 0,
        zoom: 0.85,
      }
    } else {
      data.mode = 'stats'
      data.pathLab = {
        id: 28,
        params: {
          N: config.red + config.blue,
          K: config.red,
          n: 2,
          k: 2,
          u: +config.replace,
          S: 1 + (s.seed % 9999),
          T: 5000,
        },
      }
    }
    render()
    save()
  }
  ribbon(
    `<button data-home>← ${t('首页', 'Home')}</button><b>${pathName(key, t)}</b><span class="spacer"></span><small>${t('种子', 'Seed')} ${s.seed}</small>${quiz ? '' : `<button data-sheets>${t('教师题单', 'Worksheets')}</button>`}`,
  )
  strip.querySelector('[data-home]').onclick = () => go('graph')
  if (!quiz) strip.querySelector('[data-sheets]').onclick = () => teaching(key)
  left.innerHTML = `<h2>${t('学习路线', 'Learning path')}</h2><div class="stack path-steps">${steps.map((name, i) => `<div class="row ${i === stage ? 'current' : ''}"><b>${i < stage || s.submitted ? '✓' : i + 1}</b> ${name}</div>`).join('')}</div><hr><small>${courses(key)}</small><p style="margin-top:10px">${key === 'quad' ? t('从曲线上的点读出方程的解，再核对定义域。', 'Read solutions from a curve and check the original domain.') : t('从一条边走到整条路径，再改变统计的范围。', 'Move from one branch to a full path, then change the reference group.')}</p>`
  const info = [
    t(
      '先作答，再对照图像或表格。可以重复探索。',
      'Make a prediction, then compare it with the graph or table. Repeat as needed.',
    ),
    t(
      '每步单独判定。做完后查看反馈，遇到困难可输入 ? 跳过。',
      'Each step is checked separately. Type ? to skip a difficult step.',
    ),
    t('先定位出错的那一步，再决定是否展开解法。', 'Find the step that went wrong before opening a solution.'),
    t(
      '题目已更换。核对后可订正，也可直接进入小测。',
      'The questions have changed. Check your work, then revise or start the quiz.',
    ),
    s.submitted
      ? t('已交卷。可逐步查看讲评，或开启新一轮。', 'Submitted. Review the solutions or start a new run.')
      : t(
          '独立作答。交卷前不显示答案、步骤或对错。',
          'Work independently. Answers, steps and marks stay hidden until submission.',
        ),
  ]
  right.innerHTML = `<h2>${t('学习记录', 'Progress')}</h2><div class="card stack"><b>${steps[stage]}</b><p>${info[stage]}</p><div id="path-count"></div></div><div class="stack" id="path-tools" style="margin-top:15px"></div>`
  main.innerHTML = `<div class="path-wrap stack"><div class="path-meter">${steps.map((v, i) => `<span class="${i <= stage ? 'done' : ''}"></span>`).join('')}</div><div class="row"><span class="tag">${stage + 1} / 5</span><h2>${steps[stage]}</h2><span class="spacer"></span><small>${courses(key)}</small></div><div class="muted">${info[stage]}</div><div id="path-body" class="stack"></div><div id="path-actions" class="row"></div></div>`
  const body = main.querySelector('#path-body'),
    actions = main.querySelector('#path-actions'),
    count = right.querySelector('#path-count')
  function button(id, label, fn, primary = true) {
    const b = document.createElement('button')
    b.dataset.action = id
    b.textContent = label
    b.onclick = fn
    if (primary) b.className = 'primary'
    actions.append(b)
    return b
  }
  if (!stage) {
    const next = button('practice', t('开始短练习', 'Start practice') + ' →', () => jump(1))
    next.disabled = !s.passed
    const complete = () => {
      next.disabled = false
      s.passed = true
      save()
    }
    ;({ quad, prob })[key]({ el: body, state: s.explore, t, esc: E, save, complete, openLab: lab })
    return { mounted: true }
  }
  const index = stage < 3 ? 0 : stage - 2
  const task = paper(key, s.seed, index, t)
  const answers = s.drafts[index]
  const reviewed = stage === 2 || (stage === 3 && s.retryChecked) || (stage === 4 && s.submitted)
  const frozen = stage === 2 || s.submitted
  const result = reviewed ? task.fields.map((f) => check(f, answers[f.id])) : []
  const score = result.filter((c) => c === 'ok').length
  const firstError = result.findIndex((c) => c !== 'ok')
  body.innerHTML = `<section class="card stack path-prompt"><b>${E(task.intro)}</b><div>${E(task.note)}</div></section>`
  if (reviewed) {
    const msg =
      firstError < 0
        ? t('每一步都正确。', 'All steps correct.')
        : t('先检查第 ' + (firstError + 1) + ' 步。', 'Start with step ' + (firstError + 1) + '.')
    body.insertAdjacentHTML(
      'beforeend',
      `<div class="card row path-summary" data-score="${score}"><b>${score} / ${task.fields.length}</b> ${msg}</div>`,
    )
  }
  for (const [i, f] of task.fields.entries()) {
    if (f.startTable) body.insertAdjacentHTML('beforeend', `<div class="card">${grid(task.table)}</div>`)
    const item = document.createElement('div')
    item.className = 'card path-item'
    item.innerHTML = `<label for="field-${f.id}"><b>${i + 1}</b> ${E(f.label)}</label>`
    const field = document.createElement(f.choices ? 'select' : 'input')
    field.id = 'field-' + f.id
    field.dataset.part = f.id
    field.autocomplete = 'off'
    field.spellcheck = false
    if (f.choices) {
      field.append(new Option('—', ''))
      for (const [v, label] of f.choices) field.append(new Option(label, v))
    } else field.maxLength = 125
    field.value = typeof answers[f.id] === 'string' ? answers[f.id] : ''
    field.disabled = !!frozen
    field.oninput = () => {
      answers[f.id] = field.value
      if (stage === 3 && s.retryChecked) {
        s.retryChecked = false
        actions.querySelector('[data-action=recheck]').classList.add('primary')
        body.querySelectorAll('.path-summary,.path-result').forEach((el) => el.remove())
        actions.querySelector('[data-action="quiz"]')?.remove()
        actions.querySelector('[data-action="lab"]')?.remove()
      }
      progress()
      save()
    }
    item.append(field)
    if (reviewed) {
      const correct = result[i] === 'ok'
      item.insertAdjacentHTML(
        'beforeend',
        `<div class="path-result" data-verdict="${result[i]}"><p style="color:var(--${correct ? 'accent' : 'red'})">${correct ? '✓' : '△'} ${E(diagnosis(f, result[i], t))}</p><details><summary>${t('查看步骤', 'Show steps')}</summary><div>${E(f.steps)}</div><b>${t('答案', 'Answer')}　${E(answerLabel(f))}</b></details></div>`,
      )
    }
    body.append(item)
  }
  function progress() {
    const n = task.fields.filter((f) => String(answers[f.id] ?? '').trim()).length
    count.textContent = `${n} / ${task.fields.length}  ${t('已填写', 'answered')}`
  }
  progress()
  const attempt = (fn) => () => {
    const blank = [...body.querySelectorAll('[data-part]')].find((v) => !v.value.trim())
    if (blank) {
      blank.focus()
      ctx.toast(
        t('请补全空白处，或用 ? 跳过数值题。', 'Fill the remaining fields or use ? to skip a numeric part.'),
      )
      return
    }
    fn()
  }
  if (stage === 1)
    button(
      'feedback',
      t('检查步骤与错因', 'Check my steps'),
      attempt(() => jump(2)),
    )
  if (stage === 2) button('retry', t('换题再试', 'Try another') + ' →', () => jump(3))
  if (stage === 3) {
    button(
      'recheck',
      t('核对本题', 'Check retry'),
      attempt(() => {
        s.retryChecked = true
        jump(3)
      }),
      !reviewed,
    )
    if (reviewed) button('quiz', t('开始独立小测', 'Start independent quiz') + ' →', () => jump(4))
  }
  if (quiz)
    button('submit', t('确认交卷', 'Submit quiz'), () => {
      const blanks = task.fields.filter((f) => !String(answers[f.id] ?? '').trim()).length
      modal(
        t('提交独立小测', 'Submit quiz'),
        `<p>${t('还有 ' + blanks + ' 项未填。提交后将锁定作答并显示讲评。', blanks + ' unanswered. Submitting locks your work and shows the review.')}</p><button class="primary" id="path-submit">${t('交卷并查看讲评', 'Submit and review')}</button>`,
      )
      document.querySelector('#path-submit').onclick = () => {
        document.querySelector('#dialog').close()
        s.submitted = true
        jump(4)
      }
    })
  if (s.submitted) {
    button('finish', t('完成并返回首页', 'Finish and go home'), () => go('graph'))
    button(
      'again',
      t('新一轮', 'New run'),
      () => {
        if (confirm(t('用新种子替换这条路线的进度？', 'Replace this progress with a new run?')))
          start(key, randomSeed())
      },
      false,
    )
  }
  if (reviewed && stage !== 4)
    button(
      'lab',
      key === 'quad'
        ? t('用计算器验根', 'Verify roots in Calculator')
        : t('用抽样实验检查', 'Check by simulation'),
      () => {
        const p = task.params
        if (key === 'quad') lab({ calc: true, expr: `(${p.a}*((x-(${p.h}))^2-${p.m * p.m}))/(x-(${p.p}))=0` })
        else lab(p)
      },
      false,
    )
  return { mounted: true }
}
