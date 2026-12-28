import { paper, pathName, courses, roundTitle } from './pathBank.js'
export const escapeText = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const E = escapeText
export function grid(rows) {
  return (
    '<table class="path-grid">' +
    rows
      .map(
        (r, i) =>
          '<tr>' +
          r
            .map((cell, j) => {
              const tag = i && j ? 'td' : 'th'
              return '<' + tag + '>' + E(cell) + '</' + tag + '>'
            })
            .join('') +
          '</tr>',
      )
      .join('') +
    '</table>'
  )
}
export const answerLabel = (f) => f.choices?.find(([v]) => v === f.answer)?.[1] || f.answer
// Only the printable public fields are copied into the student projection.
// No state, hidden key, check function, inline script or data payload is serialized.
export function printable(task, teacher) {
  return {
    intro: task.intro,
    note: task.note,
    table: task.table,
    fields: task.fields.map((f) => ({
      label: f.label,
      options: f.choices?.map((c) => c[1]),
      startTable: f.startTable,
      ...(teacher ? { solution: answerLabel(f), steps: f.steps, hint: f.tip } : {}),
    })),
  }
}
export function worksheet(key, seed, stage, teacher, t) {
  const heading = pathName(key, t),
    kind = teacher ? t('教师讲评版', 'Teacher review') : t('学生题单', 'Student sheet')
  const rounds = stage === 'all' ? [0, 1, 2] : [Number(stage)]
  const contents = rounds
    .map((i) => {
      const task = printable(paper(key, seed, i, t), teacher)
      return `<section><header>Mathematics Atlas · ${kind}　/　${t('种子', 'Seed')} ${seed}</header>
  <h1>${heading}　·　${roundTitle(i, t)}</h1><small>${courses(key)}</small>
  <p>${teacher ? t('每小题 1 分，分别核对过程与结果。等价形式可接受。', 'One mark per part. Check each step separately. Accept equivalent forms.') : t('姓名 __________________　日期 __________　请写出过程。', 'Name __________________ Date __________ Show your working.')}</p>
  <div class="prompt"><b>${E(task.intro)}</b><br>${E(task.note)}</div>
  ${!teacher && key === 'prob' ? `<div class="tree">${t('请在这里画出并标注两层树状图。', 'Draw and label your two-stage tree here.')}</div>` : ''}
  ${task.fields
    .map(
      (
        f,
        j,
      ) => `${f.startTable ? grid(task.table) : ''}<article><b>${j + 1}. ${E(f.label)}</b> ${f.options?.map((x) => '□ ' + E(x)).join('　') || ''}
  ${teacher ? `<p class="solution">${E(f.steps)}<br><strong>${t('答案', 'Answer')}　${E(f.solution)}</strong></p><small>${t('提示', 'Hint')}　${E(f.hint)}</small>` : '<div class="line"></div>'}</article>`,
    )
    .join('')}</section>`
    })
    .join('')
  return `<!doctype html><html lang="${t('zh', 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${heading} · ${kind}</title><style>
 @page{size:A4;margin:14mm}body{max-width:760px;margin:auto;padding:22px;font:15px/1.45 system-ui,sans-serif;color:#162e39}
 h1{font-size:22px;margin:10px 0}header,small{color:#38655f}header{border-bottom:2px solid;padding-bottom:8px}
 section+section{break-before:page;margin-top:25px}article{break-inside:avoid;margin:14px 0}.prompt{background:#ebf6f2;padding:10px}${teacher ? '.solution{background:#ebf6f2;padding:10px;margin:6px 0}' : ''}
 table{border-collapse:collapse;width:100%;break-inside:avoid}td,th{text-align:center;padding:4px;border:1px solid #83949c}
 .line{height:25px;border-bottom:1px solid #9ab2b1}.tree{height:104px;border:1px dashed #9ab2b1;margin:10px 0;padding:8px;color:#436560}
 @media print{body{font-size:10pt;padding:0}article{margin:9px 0}section+section{margin-top:0}h1{font-size:15pt}}
 </style></head><body>${contents}</body></html>`
}
