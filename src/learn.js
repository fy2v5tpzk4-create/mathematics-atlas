import { proofs, proofPanel } from './learnProof.js'
import { bank, papers } from './learnBank.js'
import { grade } from './learnGrade.js'

const unique = (xs) => [...new Set(xs)]
const draw = (pool, count) => {
  const rows = [...pool]
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (rows.length - i))
    ;[rows[i], rows[j]] = [rows[j], rows[i]]
  }
  return rows.slice(0, count).map((q) => q.id)
}
export function mount(ctx) {
  const { left, main, right, state: s, save, t, esc: e, lang } = ctx,
    rows = bank(lang)
  const text = (v = '') => e(String(v))
  const button = (action, label, cls = '') =>
    '<button type="button" class="' + cls + '" data-lbtn="' + action + '">' + text(label) + '</button>'
  const select = (key, label, items, blank = true) =>
    '<label class="stack">' +
    text(label) +
    '<select class="wide" data-lsel="' +
    key +
    '">' +
    (blank ? '<option value="">' + t('全部', 'All') + '</option>' : '') +
    items
      .map(
        ([value, label]) =>
          '<option value="' +
          text(value) +
          '" ' +
          (String(s[key]) === String(value) ? 'selected' : '') +
          '>' +
          text(label) +
          '</option>',
      )
      .join('') +
    '</select></label>'
  const message = {
    ok: t('正确', 'Correct'),
    wrong: t('数值有误', 'Incorrect value'),
    format: t('请检查单位、运算符及分母', 'Check units, operators and denominators'),
    precision: t('请用小数表示，保留三位有效数字', 'Use a decimal with three significant figures'),
    blank: t('未作答', 'No response'),
  }
  const progress = () => Object.values(s.records)
  const ratio = (attempts) =>
    attempts.length ? Math.round((100 * attempts.filter((r) => r.ok).length) / attempts.length) + '%' : '—'
  const names = [t('基础', 'Foundation'), t('进阶', 'Intermediate'), t('挑战', 'Challenge')]
  const groups = rows.filter((q) => q.k === 0)
  function familyStats(f) {
    const records = rows
      .slice(30 * f, 30 * f + 30)
      .map((q) => s.records[q.id])
      .filter(Boolean)
    return { f, seen: records.length, errors: records.filter((r) => !r.ok).length, rate: ratio(records) }
  }
  const allStats = () => groups.map((q) => familyStats(q.family))
  const weaknesses = () =>
    allStats()
      .filter((g) => g.seen)
      .sort((a, b) => b.errors / b.seen - a.errors / a.seen || b.errors - a.errors)
  const coursePass = (q) => !s.course || q.course === s.course
  const modulePass = (q) => coursePass(q) && (!s.module || q.module === s.module)
  const pool = () =>
    rows.filter((q) => modulePass(q) && (!s.level || q.level == s.level) && (!s.topic || q.family === +s.topic))
  const bookmarks = () => rows.filter((q) => s.stars[q.id]).map((q) => q.id)
  const errors = () => rows.filter((q) => s.records[q.id] && !s.records[q.id].ok).map((q) => q.id)
  const series = () =>
    s.list === 'errors' ? errors() : s.list === 'stars' ? bookmarks() : pool().map((q) => q.id)
  const now = () => (s.exam ? s.exam.ids[s.exam.i] : s.item)
  const clock = () => Math.max(0, Math.ceil((s.exam.end - Date.now()) / 1000))
  const time = () => Math.floor(clock() / 60) + ':' + String(clock() % 60).padStart(2, '0')
  const paperName = (i) =>
    ['0580', '9709', '9231'][Math.floor(i / 10)] +
    ' · ' +
    t('综合卷 ', 'Practice ') +
    String((i % 10) + 1).padStart(2, '0')
  const total = (exam) => exam.ids.reduce((sum, id) => sum + rows[id].marks, 0)
  const earned = (exam) =>
    exam.ids.reduce(
      (sum, id) => sum + (grade(rows[id], exam.answers[id] ?? '') === 'ok' ? rows[id].marks : 0),
      0,
    )
  const label = (q) => q.course + ' · ' + q.module + ' · ' + q.topic
  function setItem(id) {
    if (!Number.isInteger(id) || !rows[id]) return
    s.item = id
    s.draft = ''
    s.answer = ''
    s.verdict = ''
    s.reveal = ''
  }
  function record(q, value) {
    const result = grade(q, value ?? '')
    s.records[q.id] = {
      ok: result === 'ok',
      tries: (Number(s.records[q.id]?.tries) || 0) + 1,
      response: String(value ?? ''),
      when: Date.now(),
    }
    return result
  }
  function start(ids, paper) {
    if (!ids.length) return
    s.exam = { ids, i: 0, paper, answers: {}, notes: {}, end: Date.now() + s.minutes * 60000, done: false }
  }
  function finish() {
    const ex = s.exam
    if (!ex || ex.done) return
    ex.done = true
    ex.ids.forEach((id) => record(rows[id], ex.answers[id]))
    ex.i = Math.max(
      0,
      ex.ids.findIndex((id) => !s.records[id].ok),
    )
  }
  function leftPanel() {
    const ex = s.exam
    if (ex) {
      left.innerHTML =
        '<div class="stack"><h2>' +
        text(ex.paper == null ? t('自选训练', 'Custom practice') : paperName(ex.paper)) +
        '</h2>' +
        '<p>' +
        t('原创练习，非官方试卷。', 'Original independent practice.') +
        '</p>' +
        '<div class="learn-index">' +
        ex.ids
          .map((id, i) => {
            const answer = ex.answers[id]
            return button(
              'goto' + i,
              i + 1,
              (ex.i === i ? 'active ' : '') +
                (ex.done
                  ? grade(rows[id], answer ?? '') === 'ok'
                    ? 'learn-good'
                    : 'learn-miss'
                  : String(answer ?? '').trim()
                    ? 'learn-good'
                    : ''),
            )
          })
          .join('') +
        '</div>' +
        '<small>' +
        (ex.done
          ? t(
              '绿点代表正确，红点代表未得分。',
              'Green dots mark correct answers. Red marks indicate zero credit.',
            )
          : t('绿点代表已填写。', 'Green dots mark entered answers.')) +
        '</small>' +
        (ex.done
          ? button('exit', t('返回练习', 'Back to practice'))
          : button('submit', t('提交试卷', 'Submit paper'), 'primary')) +
        '</div>'
      return
    }
    left.innerHTML =
      '<div class="stack"><h2>' +
      t('学习与考试', 'Learn & test') +
      '</h2>' +
      button('course', t('查看考纲', 'Explore syllabus')) +
      button('proof0', t('证明练习 · 教师评分', 'Proofs · manual marking')) +
      select(
        'course',
        t('课程', 'Course'),
        ['0580', '9709', '9231'].map((c) => [c, c]),
      ) +
      select(
        'module',
        t('模块', 'Module'),
        unique(rows.filter(coursePass).map((q) => q.module)).map((m) => [m, m]),
      ) +
      select(
        'level',
        t('难度', 'Level'),
        names.map((n, i) => [i + 1, n]),
      ) +
      select(
        'topic',
        t('知识点', 'Topic'),
        groups
          .filter((q) => modulePass(q) && (!s.level || q.level == s.level))
          .map((q) => [q.family, q.course + ' ' + q.topic + ' · ' + q.title]),
      ) +
      '<div class="row">' +
      button('shuffle', t('随机练习', 'Shuffle'), 'primary') +
      '<span class="muted">' +
      pool().length +
      ' ' +
      t('题', 'items') +
      '</span></div>' +
      '<h3>' +
      t('自选计时练习', 'Timed practice') +
      '</h3>' +
      '<div class="row"><label>' +
      t('题数', 'Items') +
      ' <input type="number" data-lnum="count" min="1" max="100" value="' +
      s.count +
      '" style="width:76px"></label>' +
      '<label>' +
      t('分钟', 'Minutes') +
      ' <input type="number" data-lnum="minutes" min="1" max="360" value="' +
      s.minutes +
      '" style="width:76px"></label></div>' +
      button('custom', t('按筛选开始', 'Start selection')) +
      select(
        'paper',
        t('原创综合卷 · 每套 24 题', 'Original papers · 24 items each'),
        papers.map((p, i) => [i, paperName(i)]),
        false,
      ) +
      button('paper', t('开始综合卷', 'Start paper')) +
      '<small>' +
      t('使用上方计时。非 Cambridge 官方试卷。', 'Uses the timer above. Independent of Cambridge.') +
      '</small></div>'
  }
  function rightPanel() {
    const ex = s.exam
    if (ex) {
      right.innerHTML =
        '<div class="stack"><h2>' +
        t('本次训练', 'Session') +
        '</h2>' +
        (ex.done
          ? '<div class="learn-stat">' +
            earned(ex) +
            ' / ' +
            total(ex) +
            '</div><small>' +
            t(
              '仅按最终答案给全分或零分。草稿未评分。',
              'All or nothing for the final answer. Drafts are ungraded.',
            ) +
            '</small>' +
            '<h3>' +
            t('逐题回顾', 'Review responses') +
            '</h3>' +
            ex.ids
              .map((id, i) => {
                const ok = grade(rows[id], ex.answers[id] ?? '') === 'ok'
                return button(
                  'goto' + i,
                  i + 1 + '. ' + rows[id].title + ' · ' + (ok ? rows[id].marks : 0) + '/' + rows[id].marks,
                  ok ? 'learn-good' : 'learn-miss',
                )
              })
              .join('')
          : '<p>' +
            total(ex) +
            ' ' +
            t('分', 'marks') +
            '</p><small>' +
            t(
              '时间结束后自动提交。切换工作区不会暂停计时。',
              'Automatic submission on timeout. Switching workspaces does not pause time.',
            ) +
            '</small>' +
            button('submit', t('提交试卷', 'Submit paper'), 'primary')) +
        '</div>'
      return
    }
    const seen = progress()
    right.innerHTML =
      '<div class="stack"><h2>' +
      t('学习记录', 'Learning record') +
      '</h2>' +
      '<div class="card stack"><div class="learn-stat">' +
      ratio(seen) +
      '</div><small>' +
      t('按每题最近一次提交计算', 'Latest response per item') +
      '</small>' +
      '<progress class="wide" value="' +
      seen.length +
      '" max="' +
      rows.length +
      '"></progress><span>' +
      seen.length +
      ' / ' +
      rows.length +
      ' ' +
      t('已练习', 'attempted') +
      '</span></div>' +
      button(
        'errors',
        t('错题本', 'Review errors') + ' · ' + errors().length,
        s.list === 'errors' ? 'active' : '',
      ) +
      button(
        'stars',
        t('收藏与复习卡', 'Saved cards') + ' · ' + bookmarks().length,
        s.list === 'stars' ? 'active' : '',
      ) +
      '<h3>' +
      t('建议复习', 'Recommended review') +
      '</h3>' +
      (weaknesses()
        .filter((g) => g.errors)
        .slice(0, 6)
        .map((g) => button('review' + g.f, groups[g.f].title + ' · ' + g.rate))
        .join('') || '<small>' + t('暂无未订正的错题。', 'No outstanding errors.') + '</small>') +
      '<h3>' +
      t('知识点正确率', 'Accuracy by topic') +
      '</h3>' +
      weaknesses()
        .map(
          (g) =>
            '<div><div class="row"><strong>' +
            text(groups[g.f].title) +
            '</strong><span>' +
            g.rate +
            '</span></div><small>' +
            g.seen +
            ' / 30 ' +
            t('已练习', 'attempted') +
            '</small></div>',
        )
        .join('') +
      '</div>'
  }
  function render() {
    const ex = s.exam
    if (!ex && Number.isInteger(s.proof) && proofs(t)[s.proof]) return proofPanel(ctx, button)
    if (ex && !ex.done && !clock()) finish()
    const q = rows[now()]
    const practice = !ex,
      review = ex?.done,
      timed = ex && !review
    const list = series()
    const heading = ex
      ? review
        ? t('试卷回顾', 'Review')
        : t('计时练习', 'Timed practice')
      : s.list === 'stars'
        ? t('复习卡', 'Review card')
        : s.list === 'errors'
          ? t('错题订正', 'Corrections')
          : t('自主练习', 'Practice')
    const p = ex ? ex.i : list.indexOf(q.id),
      length = ex ? ex.ids.length : list.length
    const result = review ? grade(q, ex.answers[q.id] ?? '') : s.verdict
    const unit = q.unit ? ' <b>' + q.unit + '</b>' : ''
    leftPanel()
    main.innerHTML =
      '<div class="pad"><section class="learn-main stack">' +
      '<div class="row"><span class="tag">' +
      heading +
      '</span><span class="muted">' +
      text(label(q)) +
      '</span><span style="margin-left:auto" class="mono">' +
      (timed ? '<b data-lclock>' + time() + '</b> · ' : review ? earned(ex) + '/' + total(ex) + ' · ' : '') +
      (p < 0 ? '#' + (q.id + 1) : p + 1 + ' / ' + length) +
      '</span></div>' +
      '<div class="card stack learn-question">' +
      '<div class="row"><h2>' +
      (timed ? 'Q' + (p + 1) : text(q.title)) +
      '</h2>' +
      '<small>' +
      names[q.level - 1] +
      ' · ' +
      q.marks +
      ' ' +
      t('分', 'marks') +
      '</small>' +
      (practice
        ? button(
            'star',
            s.stars[q.id] ? t('已收藏', 'Saved') : t('收藏卡片', 'Save card'),
            s.stars[q.id] ? 'active' : '',
          )
        : '') +
      '</div>' +
      '<div class="learn-prompt">' +
      text(q.question) +
      '</div>' +
      '<div class="row"><input class="mono" style="flex:1;min-width:90px" aria-label="' +
      t('答案', 'Answer') +
      '" data-lanswer autocomplete="off" placeholder="' +
      (q.sf ? t('三位有效数字', '3 sig. figures') : t('精确值', 'Exact value')) +
      '" ' +
      (review ? 'readonly' : '') +
      ' value="' +
      text(ex ? (ex.answers[q.id] ?? '') : s.answer) +
      '">' +
      unit +
      (practice ? button('grade', t('检查', 'Check'), 'primary') : '') +
      '</div>' +
      '<small>' +
      (q.sf
        ? t('输入小数。', 'Enter a decimal.')
        : t(
            '可输入分数、至多六位小数、单个百分数、四则算式和 0 至 8 次整数幂。',
            'Use fractions, decimals (≤6 places), single percentages, + − × ÷ or powers with literal exponents 0–8.',
          )) +
      t(' 单位已给出。', ' Units shown where needed.') +
      '</small>' +
      (!timed && result
        ? '<strong data-lfeedback style="color:var(--' +
          (result === 'ok' ? 'accent' : 'red') +
          ')">' +
          text(message[result]) +
          '</strong>'
        : '') +
      (practice
        ? '<div class="row">' +
          [
            ['hint', t('提示', 'Hint')],
            ['answer', t('答案', 'Answer')],
            ['steps', t('步骤', 'Steps')],
          ]
            .map(([k, title]) => button(k, title, s.reveal === k ? 'active' : ''))
            .join('') +
          '</div>'
        : '') +
      (review || (practice && s.reveal)
        ? '<div class="learn-solution">' +
          text(
            review || s.reveal === 'steps'
              ? q.hint + '\n\n' + q.steps
              : s.reveal === 'answer'
                ? q.answer
                : q.hint,
          ) +
          '</div>'
        : '') +
      '</div><div class="row">' +
      button('prev', t('上一题', 'Previous')) +
      (practice && s.list ? button('reset', t('回到题库', 'All items')) : '') +
      (timed && p === length - 1
        ? button('submit', t('提交试卷', 'Submit paper'), 'primary')
        : button('next', t('下一题', 'Next'), 'primary')) +
      (review ? button('exit', t('结束回顾', 'Close review')) : '') +
      '</div>' +
      '<label class="stack">' +
      t('草稿 · 不参与自动评分', 'Draft · ungraded') +
      '<textarea class="wide" rows="5" data-ldraft maxlength="8000" ' +
      (review ? 'readonly' : '') +
      '>' +
      text(ex ? (ex.notes[q.id] ?? '') : s.draft) +
      '</textarea></label>' +
      '</section></div>'
    rightPanel()
    save()
  }
  function action(ev) {
    const cmd = ev.target.closest('[data-lbtn]')?.dataset.lbtn
    if (!cmd) return
    const ex = s.exam
    if (ex && !ex.done && !clock()) {
      finish()
      render()
      return
    }
    const q = rows[now()]
    if (cmd.startsWith('proof')) s.proof = Number(cmd.slice(5))
    if (cmd === 'closeproof') s.proof = null
    if (cmd === 'course') return ctx.course()
    if (cmd === 'shuffle' || cmd === 'reset') {
      s.list = ''
      setItem(cmd === 'reset' ? pool()[0]?.id : draw(pool(), 1)[0])
    }
    if (cmd === 'star') s.stars[q.id] = !s.stars[q.id]
    if (cmd === 'stars' || cmd === 'errors') {
      const ids = cmd === 'stars' ? bookmarks() : errors()
      if (!ids.length) return ctx.toast(t('暂无记录', 'No entries yet'))
      s.list = cmd
      setItem(ids[0])
    }
    if (cmd.startsWith('review')) {
      const family = Number(cmd.slice(6))
      s.list = ''
      s.topic = String(family)
      s.course = s.module = s.level = ''
      setItem(pool().find((q) => s.records[q.id] && !s.records[q.id].ok)?.id)
    }
    if (cmd === 'prev' || cmd === 'next') {
      const dir = cmd === 'prev' ? -1 : 1
      if (ex) ex.i = (ex.i + dir + ex.ids.length) % ex.ids.length
      else {
        if (!series().length) s.list = ''
        const ids = series()
        setItem(ids[(ids.indexOf(q.id) + dir + ids.length) % ids.length])
      }
    }
    if (cmd === 'grade') {
      s.verdict = grade(q, s.answer)
      if (['ok', 'wrong'].includes(s.verdict)) record(q, s.answer)
    }
    if (['steps', 'hint', 'answer'].includes(cmd)) s.reveal = cmd === s.reveal ? '' : cmd
    if (cmd === 'custom') {
      if (s.count > pool().length) ctx.toast(t('题目不足，已使用全部筛选结果。', 'Using all matching items.'))
      start(draw(pool(), Math.min(s.count, pool().length)), null)
    }
    if (cmd === 'paper') start(papers[+s.paper], +s.paper)
    if (cmd.startsWith('goto')) ex.i = +cmd.slice(4)
    if (cmd === 'submit' && confirm(t('提交后无法修改答案。确认提交？', 'Answers will be locked. Submit now?')))
      finish()
    if (cmd === 'exit') s.exam = null
    render()
  }
  function input(ev) {
    const el = ev.target,
      ex = s.exam
    if (ex && (ex.done || !clock())) return
    if (el.hasAttribute('data-lanswer')) {
      if (ex) {
        ex.answers[now()] = el.value
        left
          .querySelector('[data-lbtn="goto' + ex.i + '"]')
          ?.classList.toggle('learn-good', Boolean(el.value.trim()))
      } else {
        s.answer = el.value
        s.verdict = ''
        main.querySelector('[data-lfeedback]')?.remove()
      }
    } else if (el.hasAttribute('data-ldraft')) {
      if (ex) ex.notes[now()] = el.value
      else s.draft = el.value
    } else return
    save()
  }
  function change(ev) {
    const { lsel, lnum } = ev.target.dataset
    if (lnum) {
      s[lnum] = Math.max(1, Math.min(+ev.target.max, Math.round(+ev.target.value) || 1))
      ev.target.value = s[lnum]
      save()
    }
    if (!lsel) return
    s[lsel] = ev.target.value
    if (lsel !== 'paper') {
      if (lsel === 'course') s.module = ''
      if (lsel !== 'topic') s.topic = ''
      s.list = ''
      setItem(pool()[0]?.id)
    }
    render()
  }
  const key = (ev) => {
    if (!s.exam && ev.key === 'Enter' && ev.target.hasAttribute('data-lanswer') && !ev.isComposing)
      main.querySelector('[data-lbtn="grade"]').click()
  }
  for (const k of ['stars', 'records', 'scripts'])
    if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}
  for (const [key, attempt] of Object.entries(s.records)) {
    if (!rows[key] || typeof attempt?.ok !== 'boolean') delete s.records[key]
  }
  if (!Number.isInteger(s.item) || !rows[s.item]) setItem(0)
  else if (s.verdict) s.verdict = grade(rows[s.item], s.answer ?? '')
  if (
    s.exam &&
    (!Array.isArray(s.exam.ids) ||
      !s.exam.ids.length ||
      s.exam.ids.length > 100 ||
      new Set(s.exam.ids).size !== s.exam.ids.length ||
      typeof s.exam.done !== 'boolean' ||
      Array.isArray(s.exam.answers) ||
      Array.isArray(s.exam.notes) ||
      !s.exam.ids.every((id) => Number.isInteger(id) && rows[id]) ||
      !Number.isInteger(s.exam.i) ||
      !rows[s.exam.ids[s.exam.i]] ||
      !Number.isFinite(s.exam.end) ||
      typeof s.exam.notes !== 'object' ||
      typeof s.exam.answers !== 'object' ||
      !s.exam.notes ||
      !s.exam.answers)
  )
    s.exam = null
  s.minutes = Math.max(1, Math.min(360, Math.round(+s.minutes) || 45))
  s.count = Math.max(1, Math.min(100, Math.round(+s.count) || 10))
  if (!papers[+s.paper]) s.paper = '0'
  if (typeof s.topic !== 'string') s.topic = ''
  if (!pool().length) s.course = s.module = s.level = s.topic = ''
  const css = document.createElement('style')
  css.textContent =
    '.learn-main{max-width:760px;margin:0 auto}.learn-question{padding:clamp(15px,3vw,32px)}.learn-prompt{font-size:clamp(19px,2vw,24px);line-height:1.65;overflow-wrap:anywhere;margin:12px 0}.learn-solution{white-space:pre-wrap;line-height:1.7;font-size:16px;background:var(--soft);border-radius:10px;padding:15px}.learn-index{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.learn-good:after,.learn-miss:after{content:"";display:inline-block;border-radius:50%;height:6px;width:6px;background:var(--accent);margin-left:3px}.learn-miss:after{background:var(--red)}.learn-stat{font-size:30px;color:var(--accent);font-weight:600}'
  document.head.append(css)
  render()
  const panels = [left, main, right]
  for (const p of panels) p.addEventListener('click', action)
  main.addEventListener('input', input)
  main.addEventListener('keydown', key)
  left.addEventListener('change', change)
  const timer = setInterval(() => {
    if (!s.exam || s.exam.done) return
    if (!clock()) {
      finish()
      render()
      return
    }
    const counter = main.querySelector('[data-lclock]')
    if (counter) counter.textContent = time()
  }, 500)
  return () => {
    clearInterval(timer)
    css.remove()
    for (const p of panels) p.removeEventListener('click', action)
    main.removeEventListener('input', input)
    main.removeEventListener('keydown', key)
    left.removeEventListener('change', change)
  }
}
