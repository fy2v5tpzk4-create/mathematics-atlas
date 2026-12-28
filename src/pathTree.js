import { grade } from './learnGrade.js'

const colors = ['R', 'B'],
  paths = ['RR', 'RB', 'BR', 'BB']
const allowed = (v) => Number.isInteger(v) && v >= 0 && v <= 8

// Count equally likely ordered pairs of labelled balls. A null branch has
// an impossible conditioning event. A branch with numerator 0 is reachable.
export function tree(red, blue, replace) {
  if (!allowed(red) || !allowed(blue) || red + blue < 2 || typeof replace !== 'boolean') throw RangeError('urn')
  const first = { R: red, B: blue },
    total = red + blue,
    next = total - (replace ? 0 : 1)
  const branches = {},
    groups = {}
  for (const from of colors) {
    const row = (groups[from] = { R: 0, B: 0, count: first[from] * next })
    for (const to of colors) {
      const num = first[to] - (!replace && from === to ? 1 : 0)
      branches[from + to] = first[from] ? { num, den: next } : null
      row[to] = first[from] ? first[from] * num : 0
    }
  }
  groups.all = { R: groups.R.R + groups.B.R, B: groups.R.B + groups.B.B, count: total * next }
  const independent = groups.R.R * groups.all.count === groups.R.count * groups.all.R
  return { first, total, next, branches, groups, independent }
}
export function evaluateTree(model, answers, choice) {
  const flags = {}
  for (const key of paths) {
    const q = model.branches[key]
    if (!q) continue
    const flag = grade(q, answers[key] ?? '')
    if (flag === 'wrong') {
      if (grade({ num: model.first[key[1]], den: model.total }, answers[key]) === 'ok')
        flags[key] = 'population'
      else if (grade({ num: model.groups[key[0]][key[1]], den: model.groups.all.count }, answers[key]) === 'ok')
        flags[key] = 'joint'
      else if (grade(model.branches[key[0] + (key[1] === 'R' ? 'B' : 'R')], answers[key]) === 'ok')
        flags[key] = 'opposite'
      else flags[key] = 'count'
    } else flags[key] = flag
  }
  const wrong = Object.keys(flags).find((k) => flags[k] !== 'ok')
  const rightChoice = (model.independent ? 'yes' : 'no') === choice
  return { flags, wrong, rightChoice, ok: !wrong && rightChoice }
}

const css = `
.at-tree {container-type:inline-size; font-variant-numeric:tabular-nums}
.at-tree .at-fork {height:292px;position:relative;background:var(--bg);border-radius:12px}
.at-tree .at-fork svg {position:absolute;inset:0;width:100%;height:100%}
.at-tree .at-fork :is(input,span) {position:absolute;transform:translate(-50%,-50%);text-align:center}
.at-tree .at-fork input {width:min(29%,90px);padding:7px 2px;font-size:16px;box-shadow:0 1px 5px #0001}
.at-tree .at-fork input[aria-invalid=true] {border-color:var(--red);box-shadow:0 0 0 1px var(--red)}
.at-tree .at-fork input[aria-invalid=false] {border-color:var(--accent);background:var(--soft)}
.at-tree .at-fork span:not(.at-ball) {background:var(--bg);padding:2px 4px;font-size:13px}
.at-tree .at-ball {display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;font-size:13px;border-radius:50%;font-weight:700;background:var(--panel);border:2px solid currentColor}
.at-tree [data-tc=R] {color:var(--red)}
.at-tree [data-tc=B] {color:var(--blue)}
.at-tree .at-config {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.at-tree .at-config label {display:inline-flex;align-items:center;gap:6px}
.at-tree .at-config select {padding:5px}
.at-tree button {padding:7px 9px}
.at-tree .at-header {display:flex;justify-content:space-around;color:var(--muted);font-size:13px}
.at-tree .at-counts {width:100%;border-collapse:collapse;text-align:center}
.at-tree .at-counts :is(th,td){padding:5px 3px;border-bottom:1px solid var(--line)}
.at-tree .at-counts th{font-size:12px;font-weight:500}
.at-tree .at-counts button{width:100%;font-size:13px}
.at-tree .at-hot {background:var(--soft);color:var(--accent);font-weight:bold}
.at-tree [data-tree-message]:empty{display:none}
.at-tree [data-tree-message] {border-left:3px solid var(--gold);background:var(--bg);padding:10px;border-radius:6px}
.at-tree [data-tree-message][data-ok=yes]{border-color:var(--accent);background:var(--soft)}
.at-tree .at-legend{font-size:13px}
.at-tree .at-legend i{display:inline-block;border-radius:50%;background:currentColor;width:11px;height:11px;border:1px solid var(--panel);margin-right:1px}
.at-tree details summary{color:var(--muted)}
.at-tree details p{margin:8px 0}
@container (max-width:360px){.at-tree .card{padding:9px}.at-tree .at-ball{width:22px;height:22px}.at-tree .at-counts button{padding:6px 3px}}
`

export function explore({ el, state: s, t, esc, save, complete, openLab }) {
  if (!allowed(s.red) || !allowed(s.blue) || s.red + s.blue < 2) Object.assign(s, { red: 3, blue: 2 })
  s.replace = s.replace === true
  if (!s.answers || typeof s.answers !== 'object' || Array.isArray(s.answers)) s.answers = {}
  if (!['R', 'B', 'all'].includes(s.group)) s.group = 'all'
  const names = { R: t('红', 'Red'), B: t('蓝', 'Blue') }
  const first = (k) => t('先' + names[k], names[k] + ' first')
  const second = (k) => t('再' + names[k], names[k] + ' second')
  const $ = (q) => el.querySelector(q)
  const mode = (x) => (x ? t('放回', 'Replace') : t('不放回', 'Do not replace'))
  const buttons = (key, values, selected) =>
    values
      .map(
        ([val, l]) =>
          `<button data-tree-${key}="${val}" aria-pressed="${selected === val}" class="${selected === val ? 'active' : ''}">${l}</button>`,
      )
      .join('')
  function config(k) {
    const name = k === 'R' ? 'red' : 'blue'
    const other = s[k === 'R' ? 'blue' : 'red']
    return `<label><b data-tc="${k}">${names[k]} ${k}</b><select data-tree-ball="${name}">${Array.from({ length: 9 }, (_, i) => `<option value="${i}" ${i === s[name] ? 'selected' : ''} ${i + other < 2 ? 'disabled' : ''}>${i}</option>`).join('')}</select></label>`
  }
  function draw() {
    const model = tree(s.red, s.blue, s.replace)
    const { first: bag, groups, total, branches, next } = model
    const point = (x, y, k, off = false) =>
      `<span class="at-ball" data-tc="${k}" style="left:${x}%;top:${y}%;opacity:${off ? 0.4 : 1}">${k}</span>`
    const edge = (ax, ay, bx, by, k, off) =>
      `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--${k === 'R' ? 'red' : 'blue'})" vector-effect="non-scaling-stroke" stroke-width="1.8" opacity="${off ? 0.32 : 0.8}" ${off ? 'stroke-dasharray="4 5"' : ''}/>`
    let lines = '',
      labels = '<span style="left:6%;top:50%">' + total + '</span>'
    for (const [i, k] of colors.entries()) {
      const y = 25 + i * 50
      lines += edge(6, 50, 39, y, k, !bag[k])
      labels +=
        `<span class="mono" style="left:22.5%;top:${(50 + y) / 2}%">${bag[k]}/${total}</span>` +
        point(39, y, k, !bag[k])
      for (const [j, b] of colors.entries()) {
        const end = y + (j ? 16 : -16),
          key = k + b,
          q = branches[key]
        lines += edge(39, y, 93, end, b, !q)
        labels += point(93, end, b, !q)
        const style = `style="left:66%;top:${(y + end) / 2}%"`
        labels += q
          ? `<input data-tree-branch="${key}" autocomplete="off" aria-label="${first(k)}, ${second(b)}" ${style} maxlength="48" placeholder="?" value="${esc(s.answers[key] ?? '')}">`
          : `<span ${style}>${t('空分支', 'Empty')}</span>`
      }
    }
    el.innerHTML = `<style>${css}</style><div class="at-tree stack">
    <div><small>IGCSE 0580 Extended · E8.3 / E8.4</small>
    <h3>${t('第一球的颜色会改变第二球的概率吗？', 'Does the first colour change the chance of a red second ball?')}</h3>
    ${t('袋中每个球被抽到的机会相同。连续抽两次，每次抽前都摇匀。', 'Each ball is equally likely to be drawn. Mix before each of two draws.')}</div>
    <div class="card stack">
      <div class="at-config">${config('R')}${config('B')}<div class="row">${buttons(
        'replace',
        [
          ['no', mode(false)],
          ['yes', mode(true)],
        ],
        s.replace ? 'yes' : 'no',
      )}</div></div>
      <div class="row at-legend"><span>${t('袋中', 'In the bag')}</span>${colors.map((k) => `<span data-tc="${k}">${'<i></i>'.repeat(bag[k])}</span>`).join('')}<span class="spacer"></span><small>${t('第二抽前剩 ' + next + ' 球', next + ' balls before draw 2')}</small></div>
      <div class="at-header"><b>${t('第 1 抽', 'Draw 1')}</b><b>${t('第 2 抽 · 补全概率', 'Draw 2 · Fill in the chances')}</b></div>
      <div class="at-fork"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${labels}</div>
      <small>${t('每个分叉的两条概率之和为 1。可用等值分数。', 'The probabilities leaving each reachable fork sum to 1. Equivalent fractions are accepted.')}
      ${!s.red || !s.blue ? t('虚线表示第一抽不可能出现这种颜色，后续条件概率无定义。', 'A dashed pair of branches has an impossible first colour. Its conditional probabilities are undefined.') : ''}</small>
      <div><b>${t('“第一球红”与“第二球红”是独立事件吗？', 'Are “red first” and “red second” independent?')}</b></div>
      <div class="row">${buttons(
        'independent',
        [
          ['yes', t('独立', 'Independent')],
          ['no', t('不独立', 'Dependent')],
        ],
        s.choice,
      )}
      <button class="primary" data-tree-check>${t('检查树图', 'Check tree')}</button></div>
      <div data-tree-message aria-live="polite"></div>
    </div>
    <div class="card stack"><b>${t('选一行，改变所考虑的组', 'Choose a row to change the group')}</b>
     <small>${t('给每个球编号。表内是等可能的有序抽取结果数，每格等于第一球选法 × 第二球选法。', 'Label the balls. Each cell counts equally likely ordered pairs by multiplying the choices at each draw.')}</small>
     <table class="at-counts"><thead><tr><th>${t('第 1 抽', 'First')}</th><th>${second('R')}</th><th>${second('B')}</th><th>${t('合计', 'Total')}</th></tr></thead><tbody></tbody></table>
     <div data-tree-ratio></div>
     <details ${s.formal ? 'open' : ''}><summary>${t('选学 · AS & A Level 9709 5.3 正式记号', 'Optional · AS & A Level 9709 5.3 notation')}</summary><p>${t('令 A 为第一球红，B 为第二球红。', 'Let A mean red first and B red second.')}</p>
     <p>${groups.R.count ? `P(B | A) = P(A ∩ B) / P(A) = (${groups.R.R}/${groups.all.count}) ÷ (${groups.R.count}/${groups.all.count}) = ${groups.R.R}/${groups.R.count}` : t('P(A)=0，P(B | A) 无定义。', 'P(A)=0, so P(B | A) is undefined.')}</p>
     ${t('独立的判据为', 'Independence criterion')} P(A ∩ B) = P(A)P(B).</details>
     <button data-tree-lab ${!s.red ? 'disabled' : ''}>${s.red ? t('在统计实验中模拟两次都抽到红球 →', 'Simulate two reds in Statistics →') : t('至少有一个红球才能进入抽球模拟', 'Add a red ball to use the sampling simulator')}</button>
    </div></div>`
    function table() {
      const group = s.group,
        row = groups[group],
        all = groups.all
      $('.at-counts tbody').innerHTML = ['R', 'B', 'all']
        .map(
          (k) =>
            `<tr class="${k === group ? 'at-hot' : ''}"><th>${buttons('group', [[k, k === 'all' ? t('总体', 'All') : first(k)]], group)}</th><td>${groups[k].R}</td><td>${groups[k].B}</td><td>${groups[k].count}</td></tr>`,
        )
        .join('')
      el.querySelectorAll('[data-tree-group]').forEach(
        (b) =>
          (b.onclick = () => {
            s.group = b.dataset.treeGroup
            table()
            save()
          }),
      )
      $('[data-tree-ratio]').innerHTML = row.count
        ? `<span class="tag">${t('第二球红', 'Red second')} · ${row.R}/${row.count}</span> ${group === 'all' ? t('分母包括两种首球颜色。', 'The denominator includes both first colours.') : t('只数选中组的 ' + row.count + ' 种结果。总体是 ' + all.R + '/' + all.count + '。', 'Use the ' + row.count + ' pairs in this row. In the full population it is ' + all.R + '/' + all.count + '.')}`
        : t(
            '这组为空，分母为 0。条件概率无定义，不能填 0。',
            'Empty group. A zero denominator makes this conditional probability undefined.',
          )
    }
    table()
    $('details').ontoggle = (e) => {
      if (e.target.isConnected && !!s.formal !== e.target.open) {
        s.formal = e.target.open
        save()
      }
    }
    function reset() {
      s.answers = {}
      s.choice = ''
      s.checked = false
      draw()
      save()
    }
    el.querySelectorAll('[data-tree-ball]').forEach(
      (b) =>
        (b.onchange = () => {
          s[b.dataset.treeBall] = +b.value
          reset()
        }),
    )
    el.querySelectorAll('[data-tree-replace]').forEach(
      (b) =>
        (b.onclick = () => {
          const value = b.dataset.treeReplace === 'yes'
          if (value !== s.replace) {
            s.replace = value
            reset()
          }
        }),
    )
    const msg = $('[data-tree-message]')
    function clear() {
      s.checked = false
      msg.textContent = ''
      el.querySelectorAll('[data-tree-branch]').forEach((b) => b.removeAttribute('aria-invalid'))
      save()
    }
    el.querySelectorAll('[data-tree-branch]').forEach((b) => {
      b.oninput = () => {
        s.answers[b.dataset.treeBranch] = b.value
        clear()
      }
      b.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) check(true)
      }
    })
    el.querySelectorAll('[data-tree-independent]').forEach(
      (b) =>
        (b.onclick = () => {
          s.choice = b.dataset.treeIndependent
          el.querySelectorAll('[data-tree-independent]').forEach((a) => {
            a.classList.toggle('active', a === b)
            a.setAttribute('aria-pressed', String(a === b))
          })
          clear()
        }),
    )
    function check(submit) {
      const { flags, wrong, ok } = evaluateTree(model, s.answers, s.choice)
      s.checked = true
      el.querySelectorAll('[data-tree-branch]').forEach((b) =>
        b.setAttribute('aria-invalid', String(flags[b.dataset.treeBranch] !== 'ok')),
      )
      msg.dataset.ok = ok ? 'yes' : 'no'
      if (wrong) {
        const hint = {
          blank: t('请补全此分支。', 'Fill in this branch.'),
          format: t('请用数或分数，分母不能为 0。', 'Use a number or fraction with nonzero denominator.'),
          population: t(
            '你用了总体比例。先按第一球的颜色更新袋中的数量。',
            'That is the overall proportion. Update the counts after the first draw.',
          ),
          joint: t(
            '你算出了整条路径。此处只需第二抽在这一组中的概率。',
            'That is the probability of the whole path. Use just this row for the second draw.',
          ),
          opposite: t(
            '你可能把这个分叉的两个颜色对调了。',
            'Check whether you swapped the colours at this fork.',
          ),
          count: t(
            '检查分母，用当前袋中总数，再数目标颜色。',
            'Check the denominator against the remaining total, then count the chosen colour.',
          ),
        }
        msg.textContent = first(wrong[0]) + ' → ' + second(wrong[1]) + ' · ' + hint[flags[wrong]]
      } else if (!ok)
        msg.textContent = t(
          '树图正确。比较表中每个非空组与总体的第二球红比例，再判断独立性。',
          'Tree correct. Compare the chance of red second in each nonempty row with the overall proportion, then decide independence.',
        )
      else {
        const a = branches.RR,
          b = branches.BR
        msg.textContent =
          t('正确。', 'Correct. ') +
          (!a || !b
            ? t(
                '这里只有一种颜色。事件必然或不可能发生，放不放回都独立。',
                'Only one colour is present. Certain or impossible events are independent here either way.',
              )
            : `${first('R')} → ${second('R')} ${a.num}/${next}　${first('B')} → ${second('R')} ${b.num}/${next}. ` +
              (s.replace
                ? t(
                    '放回使比例相同，首球颜色不影响第二抽。试试不放回。',
                    'Replacement restores the mix, so the first colour has no effect. Try without replacement.',
                  )
                : t(
                    '不放回使比例不同。改为放回后两组的比例都将恢复为 ',
                    'Without replacement the proportions differ. With replacement both become ',
                  ) +
                  bag.R +
                  '/' +
                  total +
                  '.') +
              t(' 沿路径相乘，两红概率为 ', ' Multiply along the path. Two reds have probability ') +
              bag.R +
              '/' +
              total +
              ' × ' +
              a.num +
              '/' +
              next +
              ' = ' +
              groups.R.R +
              '/' +
              groups.all.count)
      }
      if (submit) {
        save()
        if (ok) complete()
      }
    }
    $('[data-tree-check]').onclick = () => check(true)
    if (s.checked) check(false)
    $('[data-tree-lab]').onclick = () => openLab({ red: s.red, blue: s.blue, replace: s.replace })
  }
  draw()
}
