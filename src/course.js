import { exercise } from './checks.js'
import c0 from './cards0580.json' with { type: 'json' }
import c1 from './cards9709.json' with { type: 'json' }
import c2 from './cards9231.json' with { type: 'json' }
import topics from './topics.json' with { type: 'json' }
import { bank } from './learnBank.js'
import { models } from './advancedModels.js'
const cards = { '0580': c0, 9709: c1, 9231: c2 }
export const catalog = topics.map(([course, id, title, page]) => {
  const card = [...(cards[course][id] || cards[course][id.replace(/^C/, 'E')])]
  if (id.startsWith('C')) card[5] = card[5].replace(/^E/, 'C')
  return {
    course,
    id,
    title,
    page,
    card,
    models: models.flatMap((m, i) => (m.topic === course + ' · ' + id ? [i] : [])),
  }
})
export function showCourse({ data, t, modal, esc: E, go, save }) {
  const all = data.all,
    b = bank(data.lang),
    marks = (data.bookmarks ??= {})
  modal(
    t('考纲与复习卡', 'Syllabus & revision'),
    `<div class="row"><select id="code"><option>0580</option><option>9709</option><option>9231</option></select><input style="flex:1" type="search" placeholder="${t('按编号、术语搜索', 'Search term or code')}"><label><input type="checkbox"> ${t('收藏', 'Saved')}</label></div><div class="row" style="margin-top:10px"><small id="summary"></small><div class="spacer"></div><select id="checkfilter"><option value="all">${t('全部章节', 'All sections')}</option><option value="todo">${t('未答', 'Unanswered')}</option><option value="review">${t('需复习', 'Review')}</option></select></div><p class="muted" style="margin:12px 0">2026–2027 · ${t('每节选取一个知识点，页码对应官方考纲。', 'One selected concept per section. Pages refer to the syllabus.')}</p><div class="stack" id="results"></div>`,
  )
  const list = document.querySelector('#results'),
    code = document.querySelector('#code'),
    [search, fav] = document.querySelectorAll('#dialog input')
  const filter = document.querySelector('#checkfilter')
  const feedback = () => {
    const qs = catalog.filter((q) => q.course === code.value)
    const correct = qs.filter((q) => data.sectionChecks?.[q.course + '/' + q.id]?.ok === true)
    document.querySelector('#summary').textContent =
      t('章节自测已答对 ', 'Quick checks correct ') + correct.length + ' / ' + qs.length
  }
  const render = () => {
    feedback()
    list.replaceChildren()
    for (const { course, id, title, card, page, models: ids } of catalog) {
      const key = course + '/' + id
      const prior = data.sectionChecks?.[key]
      if (
        (filter.value === 'todo' && prior) ||
        (filter.value === 'review' && prior?.ok !== false) ||
        code.value !== course ||
        (fav.checked && !marks[key]) ||
        ![title, id, card[0]].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())
      )
        continue
      const [z, zh, en, formula, example, pre, expr, action] = card
      const el = document.createElement('details')
      el.className = 'card'
      el.innerHTML = `<summary><b>${id}　${E(t(z, title))}</b></summary><div class="stack" style="padding-top:12px"><small>${E(title)} · p.${page} ${pre ? ' · ' + t('先修建议 ', 'Prerequisite ') + E(pre) : ''}</small><div>${E(t(zh, en))}</div><div class="tag mono">${E(formula)}</div><div>${t('例　', 'Example　')}${E(example)}</div><div class="row"></div></div>`
      function button(label, fn) {
        const b = document.createElement('button')
        b.textContent = label
        b.onclick = fn
        el.querySelector('.row').append(b)
        return b
      }
      const mark = () => (marks[key] ? t('取消收藏', 'Unsave') : t('收藏', 'Save'))
      const star = button(mark(), () => {
        marks[key] = !marks[key]
        star.textContent = mark()
        save()
      })
      if (expr)
        button(t('试算', 'Explore'), () => {
          Object.assign(all.calc, { expr, action, angle: 'rad' })
          go('calc')
        })
      for (const i of ids)
        button(t('模型 ', 'Model ') + (i + 1), () => {
          Object.assign(all.advanced, { id: i, p: null, custom: false })
          go('advanced')
        })
      const q = b.find((q) => q.course === course && q.topic === id)
      if (q && !all.learn.exam)
        button(t('练习', 'Practice'), () => {
          Object.assign(all.learn, {
            item: q.id,
            topic: String(q.family),
            course,
            module: '',
            level: '',
            list: '',
            answer: '',
            draft: '',
            verdict: '',
            reveal: '',
            proof: null,
          })
          go('learn')
        })
      el.addEventListener('toggle', () => {
        if (el.open && !el.dataset.ready) {
          exercise({ course, id, key, el, data, save, t, E, feedback })
          el.dataset.ready = 'yes'
        }
      })
      list.append(el)
    }
    if (!list.children.length) list.textContent = t('未找到匹配条目', 'No matches')
  }
  filter.onchange = code.onchange = search.oninput = fav.onchange = render
  render()
}
