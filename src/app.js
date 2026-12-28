import { installPaths } from './paths.js'
import './ui.css'
import {
  createElement,
  Calculator,
  ChartSpline,
  Compass,
  Sigma,
  ChartNoAxesColumn,
  GraduationCap,
  Presentation,
  PanelLeft,
  PanelRight,
  BookOpen,
  Keyboard,
  Sun,
  Moon,
  FolderOpen,
  X,
} from 'lucide'
import { mount as calc, keyboard } from './calc.js'
import { mount as graph } from './graph.js'
import { mount as geo } from './geo.js'
import { mount as advanced } from './advanced.js'
import { mount as stats } from './stats.js'
import { mount as learn } from './learn.js'
import { mount as teacher } from './teacher.js'
import { fresh, modes, decode, storage } from './store.js'
import { showCourse } from './course.js'
const registry = { calc, graph, geo, advanced, stats, learn, teacher }
const names = [
  [Calculator, '计算器', 'Calculator'],
  [ChartSpline, '函数绘图', 'Graphs'],
  [Compass, '动态几何', 'Geometry'],
  [Sigma, '高等数学', 'Advanced'],
  [ChartNoAxesColumn, '概率统计', 'Statistics'],
  [GraduationCap, '学习与考试', 'Practice'],
  [Presentation, '教师工作区', 'Teaching'],
]
const $ = (q) => document.querySelector(q),
  root = $('#root'),
  dialog = $('#dialog')
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const t = (zh, en) => (data.lang === 'zh' ? zh : en)
const icon = (i) => createElement(i, { width: 18, height: 18, 'stroke-width': 1.8 }).outerHTML
const tool = (id, i, name, label = '', active = false) =>
  `<button class="tool ${active ? 'active' : ''}" id="${id}" title="${name}" aria-label="${name}">${i ? icon(i) : ''}${label}</button>`
let db,
  data,
  cleanup,
  notify,
  timer,
  target,
  dirty = false,
  conflict = false
try {
  db = storage(localStorage)
  data = db.load()
  conflict = db.recovering()
} catch {
  data = fresh()
  conflict = !!db
  if (db && !db.recovering()) {
    db = null
    conflict = false
  }
}
const narrow = matchMedia('(max-width:940px)')
let hideL = narrow.matches,
  hideR = narrow.matches
function toast(message) {
  const el = $('#toast')
  el.textContent = message
  el.hidden = false
  clearTimeout(notify)
  notify = setTimeout(() => (el.hidden = true), 3500)
}
function download(name, blob, mime = 'application/octet-stream') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob instanceof Blob ? blob : new Blob([blob], { type: mime }))
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function save() {
  dirty = true
  clearTimeout(timer)
  timer = setTimeout(flush, 400)
}
function report() {
  const text = conflict
    ? t('存档冲突 · 查看', 'Conflict · review')
    : !db
      ? t('仅本次会话', 'Session only')
      : t('本地自动保存', 'Local autosave')
  $('#status').textContent = text
  $('#status').style.color = conflict ? 'var(--red)' : 'var(--muted)'
  $('#files').style.color = conflict ? 'var(--red)' : ''
}
function flush(force = false) {
  clearTimeout(timer)
  if (!dirty && !force) return
  try {
    if (!db) {
      dirty = false
      return
    }
    conflict = !db.put(data, force)
    if (!conflict) dirty = false
    else toast(t('已暂停自动保存，请打开文件菜单处理冲突', 'Autosave paused. Review conflict under Files.'))
  } catch {
    db = null
    toast(t('无法自动保存，请导出 JSON', 'Autosave unavailable. Export JSON.'))
  }
  report()
}
window.addEventListener('storage', () => {
  if (db?.changed()) {
    conflict = true
    report()
  }
})
window.addEventListener('pagehide', () => flush())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush()
})
document.addEventListener('focusin', (e) => {
  if (e.target.matches('textarea, input[type=text],input:not([type])')) target = e.target
})
function modal(name, body) {
  dialog.innerHTML = `<div class="row"><h2>${name}</h2><div class="spacer"></div>${tool('close', X, t('关闭', 'Close'))}</div><hr>${body}`
  $('#close').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function course() {
  showCourse({ data, go, t, modal, esc, save })
}
function files() {
  modal(
    t('工作区文件', 'Workspace files'),
    `<div class="stack">
 ${conflict ? `<div class="card stack"><b>${t('存档已变化或已从备份恢复。请先导出本页副本。', 'Storage changed or backup restored. Export this copy first.')}</b><button id="reload">${t('读取本地版本', 'Load local version')}</button><button id="overwrite">${t('以本页版本覆盖本地版本', 'Overwrite local version')}</button></div>` : ''}
 <button class="primary" id="export">${t('导出独立存档 · JSON', 'Save a copy · JSON')}</button>
 <label>${t('导入可信存档，将替换本页全部工作', 'Import a trusted archive to replace this workspace')}<input class="wide" id="import" type="file" accept=".json"></label>
 <button id="recover" ${db ? '' : 'disabled'}>${t('恢复上次自动保存前的版本', 'Restore previous autosave')}</button>
 <button id="print">${t('打印当前视图 / 存为 PDF', 'Print current view / Save PDF')}</button>
 <small>Mathematics Atlas · 0.3.0-rc.1<br>${t('自动保存依赖浏览器本地存储。移动文件、隐私模式或清除浏览器数据可能丢失记录，请另存独立副本。', 'Browser storage can be lost after moving the file, private sessions or clearing browser data. Export separate backups.')}</small></div>`,
  )
  $('#export').onclick = () =>
    download('Mathematics-Atlas-' + Date.now() + '.json', JSON.stringify(data), 'application/json')
  $('#print').onclick = () => {
    dialog.close()
    window.print()
  }
  const load = async (read) => {
    const prev = data
    try {
      const next = await read()
      dialog.close()
      data = next
      render()
      save()
    } catch {
      data = prev
      render()
      toast(t('无法载入此版本', 'Unable to load this version'))
    }
  }
  if (conflict) {
    $('#reload').onclick = () =>
      load(() => {
        const latest = db.load()
        conflict = db.recovering()
        return latest
      })
    $('#overwrite').onclick = () => {
      flush(true)
      dialog.close()
    }
  }
  $('#import').onchange = (e) =>
    load(async () => {
      const file = e.target.files[0]
      // A project is bounded in UTF-16 code units by decode(). Allow UTF-8 on disk.
      if (file.size > 3 * 5000000) throw Error()
      return decode(await file.text())
    })
  $('#recover').onclick = () => load(() => db.previous())
}
function go(mode) {
  if (!modes.includes(mode)) return
  dialog.close()
  delete data.pathView
  delete data.pathLab
  data.mode = mode
  render()
  save()
}
function panels() {
  $('#left').hidden = hideL
  $('#right').hidden = hideR
  $('#tl').classList.toggle('active', !hideL)
  $('#tr').classList.toggle('active', !hideR)
}
narrow.onchange = () => {
  hideL = hideR = narrow.matches
  panels()
}
function render() {
  cleanup?.()
  cleanup = null
  target = null
  document.documentElement.dataset.theme = data.theme
  document.documentElement.lang = data.lang
  const { mode, lang, theme, all } = data
  root.innerHTML = `<header class="bar">
 <div class="brand"><svg viewBox="0 0 40 40" fill="none"><rect x="1" y="1" width="38" height="38" rx="11" fill="#087b6d"/><path stroke="white" stroke-width="2.7" stroke-linecap="round" d="M8 29 19 10Q20 8 21 10L32 29M9 19Q19 31 31 16"/><circle cx="26.5" cy="20.5" r="3.4" fill="#b6f6ca" stroke="#087b6d"/></svg><span>Mathematics Atlas</span></div>
 <div class="sep"></div>${tool('tl', PanelLeft, t('左面板', 'Left panel'))}${tool('tr', PanelRight, t('右面板', 'Right panel'))}
 <div class="spacer"></div><small id="status" class="optional"></small>
 ${tool('files', FolderOpen, t('文件', 'Files'), '<span>' + t('文件', 'Files') + '</span>')}
 ${tool('course', BookOpen, t('考纲索引', 'Syllabus'), '<span>' + t('考纲', 'Syllabus') + '</span>')}
 ${tool('kb', Keyboard, t('数学键盘', 'Math keyboard'))}
 <div class="sep"></div>${tool('theme', theme === 'light' ? Moon : Sun, t('切换主题', 'Theme'))}${tool('lang', null, t('切换语言', 'Language'), t('EN', '中文'))}</header>
 <nav class="tabs">${names.map(([i, z, e], j) => tool('mode-' + modes[j], i, t(z, e), t(z, e), mode === modes[j])).join('')}</nav>
 <div class="desk"><aside id="left"></aside><main id="main"></main><aside id="right"></aside><div class="card" id="keypad" hidden></div></div>`
  report()
  panels()
  $('#tl').onclick = () => {
    hideL = !hideL
    if (narrow.matches) hideR = true
    panels()
  }
  $('#tr').onclick = () => {
    hideR = !hideR
    if (narrow.matches) hideL = true
    panels()
  }
  $('#main').addEventListener('pointerdown', () => {
    if (narrow.matches) {
      hideL = hideR = true
      panels()
    }
  })
  $('#lang').onclick = () => {
    data.lang = t('en', 'zh')
    render()
    save()
  }
  $('#theme').onclick = () => {
    data.theme = theme === 'light' ? 'dark' : 'light'
    render()
    save()
  }
  $('#files').onclick = $('#status').onclick = files
  $('#course').onclick = course
  const pad = $('#keypad')
  $('#kb').onclick = () => {
    pad.hidden = !pad.hidden
    if (!pad.hidden) {
      pad.innerHTML =
        '<div class="row"><small>' +
        t('先点选输入框', 'Select an input field') +
        '</small><div class="spacer"></div>' +
        tool('hidepad', X, t('收起', 'Close')) +
        '</div><div></div>'
      $('#hidepad').onclick = () => (pad.hidden = true)
      keyboard(pad.lastElementChild, () => target || $('.desk textarea'), t)
    }
  }
  for (const k of modes) $('#mode-' + k).onclick = () => go(k)
  $('#mode-' + mode).scrollIntoView({ inline: 'nearest', block: 'nearest' })
  const context = {
    main: $('#main'),
    left: $('#left'),
    right: $('#right'),
    state: all[mode],
    all,
    theme,
    lang,
    save,
    t,
    esc,
    toast,
    download,
    go,
    course,
    data,
    render,
    modal,
  }
  const path = installPaths(context)
  if (path?.mounted) return
  if (path?.sandbox) context.state = path.sandbox
  cleanup = registry[mode](context)
}
try {
  const path = location.hash.slice(1)
  if (['quad', 'prob'].includes(path)) {
    data.mode = 'graph'
    delete data.pathView
    delete data.pathLab
  }
  render()
  if (['quad', 'prob'].includes(path)) {
    document.querySelector('[data-path="' + path + '"]').click()
    try {
      history.replaceState(null, '', location.href.split('#')[0])
    } catch {}
  }
} catch (err) {
  console.error(err)
  data = fresh()
  conflict = true
  render()
  toast(t('恢复失败，可在文件中恢复备份', 'Failed to restore. Check Files for backup.'))
}
