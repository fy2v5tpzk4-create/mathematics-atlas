import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { bank, papers } from '../src/learnBank.js'
import {
  selectQuestions,
  template,
  points,
  diagram,
  fromBank,
  readPaper,
  projection,
  csv,
  word,
  html,
} from '../src/teacherPaper.js'
const t = (_, en) => en
test('Teacher / reproducibility, no replacement, paper round trips in two languages', () => {
  assert.deepEqual(selectQuestions([1, 2, 3, 4], 3, 17), selectQuestions([1, 2, 3, 4], 3, 17))
  assert.throws(() => selectQuestions([1], 2, 42))
  for (const lang of ['zh', 'en']) {
    const b = bank(lang)
    assert.equal(new Set(selectQuestions(b, 100, 9)).size, 100)
    for (const ids of papers) {
      const p = { schema: 1, title: 'test', items: ids.map((i) => fromBank(b[i])) }
      assert.deepEqual(readPaper(JSON.stringify(p)), p)
    }
  }
})
test('Teacher / independent roots, arithmetic sums and degeneracies', () => {
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++)
      for (let k = -3; k <= 3; k++) {
        if (a === 0) assert.throws(() => template('linear', a, b, k, t))
        else {
          const q = template('linear', a, b, k, t)
          assert.equal((Number(q.text.split(' = ')[1]) - b) / a + 0, Number(q.answer.split(' = ')[1]))
        }
        if (!a || b === k) assert.throws(() => template('quadratic', a, b, k, t))
        else {
          const q = template('quadratic', a, b, k, t)
          const roots = []
          for (let x = -5; x <= 5; x++) if (a * x * x - a * (b + k) * x + a * b * k === 0) roots.push(x)
          assert.equal(q.answer, '{' + roots.join(', ') + '}')
        }
        if (k < 1) assert.throws(() => template('series', a, b, k, t))
        else assert.equal(+template('series', a, b, k, t).answer, a * k + (b * k * (k - 1)) / 2)
      }
})
test('Teacher / private fields, XML and HTML escaping, spreadsheet safety', () => {
  const p = {
    items: [
      { type: 'q', marks: 1, text: '<script>&', answer: 'KEY1', rubric: 'KEY2', tag: 'hidden' },
      { type: 'text', text: '=CMD()' },
    ],
  }
  const blocks = projection(p, false, t)
  const zip = unzipSync(word('A&B', blocks))
  for (const s of [html('A&B', blocks), strFromU8(zip['word/document.xml']), csv(blocks)])
    assert.doesNotMatch(s, /KEY|hidden/)
  assert.match(strFromU8(zip['word/document.xml']), /A&amp;B/)
  assert.match(html('test', projection(p, true, t)), /KEY1/)
  assert.doesNotMatch(html('test', blocks), /<script>/)
  assert.match(csv(blocks), /"'=CMD/)
  assert.throws(() =>
    readPaper(
      JSON.stringify({
        schema: 1,
        title: '',
        items: [{ type: 'image', text: '', src: 'https://example.org' }],
      }),
    ),
  )
})
test('Teacher / plot sampling and geometry', () => {
  assert.throws(() => points('0,1; 2,Infinity'))
  assert.throws(() => diagram({ type: 'plot', text: '1/0' }))
  assert.match(diagram({ type: 'geo', text: '0,1;2,3;4,5' }), /data-point="2"/)
  const plot = diagram({ type: 'plot', text: '1/x' })
  assert.doesNotMatch(plot, /Infinity|NaN/)
})
test('Teacher / manual review and grade privacy', () => {
  const q = { ...fromBank(bank()[0]), review: true, award: 0, feedback: 'private comment' }
  const p = { schema: 1, title: 'test', items: [q] }
  assert.deepEqual(readPaper(JSON.stringify(p)), p)
  assert.throws(() => projection(p, true, t))
  assert.doesNotMatch(html(p.title, projection(p, false, t)), /private comment/)
  delete q.review
  assert.doesNotMatch(html(p.title, projection(p, true, t)), /private comment/)
  q.award = q.marks + 1
  assert.throws(() => readPaper(JSON.stringify(p)))
})
