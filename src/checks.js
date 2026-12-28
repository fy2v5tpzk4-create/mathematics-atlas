import c1 from './checksC123.json' with { type: 'json' }
import c2 from './checksC49.json' with { type: 'json' }
import e1 from './checksE123.json' with { type: 'json' }
import e2 from './checksE49.json' with { type: 'json' }
import a from './checks9709.json' with { type: 'json' }
import f from './checks9231.json' with { type: 'json' }
import { grade } from './learnGrade.js'
export const checks = { '0580': { ...c1, ...c2, ...e1, ...e2 }, 9709: a, 9231: f }
export function exercise({ course, id, key, el, data, save, t, E, feedback }) {
  const [z, en, num, den, why, reason] = checks[course][id]
  const records = (data.sectionChecks ??= {})
  const box = document.createElement('div')
  box.className = 'card stack'
  box.style.background = 'var(--bg)'
  box.innerHTML = `<b>${t('章节自测', 'Quick check')}</b><div>${E(t(z, en))}</div>
 <div class="row"><input autocomplete="off" style="flex:1" maxlength="96" placeholder="${t('只验数值，可用分数', 'Value only, fractions OK')}"><button class="primary">${t('核对', 'Check')}</button></div><output aria-live="polite"></output>
 <details><summary>${t('查看解法', 'View solution')}</summary><p class="pad">${E(t(why, reason || why))}</p><b>${t('答案', 'Answer')}　${num}${den === 1 ? '' : '/' + den}</b></details>`
  const input = box.querySelector('input'),
    output = box.querySelector('output')
  function tell(ok) {
    output.textContent = ok
      ? t('正确', 'Correct')
      : t('请再试一次，注意所给条件与单位。', 'Try again. Check the conditions and units.')
    output.style.color = ok ? 'var(--accent)' : 'var(--red)'
  }
  if (typeof records[key]?.raw === 'string') {
    input.value = records[key].raw
    tell(records[key].ok)
  }
  function submit() {
    const raw = input.value.trim()
    const result = grade({ num, den }, raw)
    if (!['ok', 'wrong'].includes(result)) {
      output.textContent = t('请输入一个数或分数，例如 3/5。', 'Enter a number or fraction, e.g. 3/5.')
      output.style.color = 'var(--red)'
      return
    }
    const ok = result === 'ok'
    records[key] = { raw, ok }
    tell(ok)
    feedback()
    save()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) submit()
  }
  input.oninput = () => (output.textContent = '')
  box.querySelector('button').onclick = submit
  el.querySelector('.stack').append(box)
}
