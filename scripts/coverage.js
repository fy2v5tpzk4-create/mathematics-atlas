import { writeFileSync } from 'node:fs'
import { catalog } from '../src/course.js'
import { bank, papers } from '../src/learnBank.js'
import { models as advanced } from '../src/advancedModels.js'
import { models as graph } from '../src/graph-models.js'
import { activities } from '../src/geodata.js'
import { configs } from '../src/stats.js'
import { proofs } from '../src/learnProof.js'
const questions = bank('en'),
  proof = proofs((z, e) => e)
const output = (file, rows) =>
  writeFileSync(
    'docs/' + file + '.csv',
    '\ufeff' +
      rows.map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n') +
      '\r\n',
  )
const rows = [
  [
    'Course',
    'Exam years',
    'Module',
    'Ref',
    'PDF page',
    'Section',
    '知识点',
    '示例要点',
    'Suggested prerequisite',
    'Demo',
    'Advanced lab IDs',
    'Bank items',
    'Quick checks',
    'Proof activities',
    'Coverage',
    'Teacher review',
  ],
]
for (const { course, id, title, page, card, models } of catalog) {
  const qs = questions.filter((q) => q.course === course && q.topic === id)
  const count = proof.filter((p) => p[0] === course + ' · ' + id).length
  rows.push([
    course,
    '2026-27',
    course === '0580' ? (id[0] === 'E' ? 'Extended' : 'Core') : 'P' + id[0],
    id,
    page,
    title,
    card[0],
    card[1],
    card[5],
    card[6],
    models.map((i) => i + 1).join(' / '),
    qs.length,
    1,
    count,
    'Selected concept + check',
    'Pending',
  ])
}
output('COVERAGE', rows)
output('PAPERS', [
  ['Practice set', 'Course', 'Items (zero-based IDs)', 'Marks', 'Official'],
  ...papers.map((p, i) => [
    i + 1,
    questions[p[0]].course,
    p.join(' '),
    p.reduce((a, id) => a + questions[id].marks, 0),
    'No',
  ]),
])
output('ACTIVITIES', [
  ['Mode', 'ID', '中文', 'English', 'Extra'],
  ...graph.map(([z, e], i) => ['Graph', i + 1, z, e, '']),
  ...activities.map(([z, e], i) => ['Geometry', i + 1, z, e, i < 30 ? 'Challenge ' + (i + 1) : '']),
  ...advanced.map((m, i) => ['Advanced', i + 1, ...m.title.split('|'), m.topic]),
  ...configs.map((c, i) => ['Statistics', i + 1, ...c.name.split('|'), '']),
])
console.log(
  catalog.length,
  'sections,',
  rows.slice(1).filter((r) => r[11]).length,
  'with main bank items,',
  rows.slice(1).reduce((a, r) => a + r[13], 0),
  'proof exercises',
)
