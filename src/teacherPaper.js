// The public export projection is intentionally separate from editable project data.
import { zipSync, strToU8 } from 'fflate'
import { compileReal } from './engine.js'
const finite = (x) => typeof x === 'number' && Number.isFinite(x)
const bounded = (x, l, h) => Number.isInteger(x) && x >= l && x <= h
function check(valid) {
  if (!valid) throw RangeError('paper')
}
export const picture = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/
export function readPaper(raw) {
  const obj = JSON.parse(raw)
  check(
    obj?.schema === 1 && typeof obj.title === 'string' && Array.isArray(obj.items) && obj.items.length <= 150,
  )
  const items = obj.items.map((i) => {
    check(['text', 'formula', 'q', 'table', 'plot', 'geo', 'image'].includes(i.type))
    check(typeof i.text === 'string' && i.text.length <= 12000)
    const out = { type: i.type, text: i.text }
    if (i.type === 'q') {
      check(bounded(i.marks, 1, 100) && [i.answer, i.rubric, i.tag].every((x) => typeof x === 'string'))
      Object.assign(out, { marks: i.marks, answer: i.answer, rubric: i.rubric, tag: i.tag })
      if (i.award != null) {
        check(bounded(i.award, 0, i.marks))
        out.award = i.award
      }
      if (i.feedback != null) {
        check(typeof i.feedback === 'string')
        out.feedback = i.feedback
      }
      if (i.review === true) out.review = true
    }
    if (i.type === 'image') {
      check(picture.test(i.src))
      out.src = i.src
    }
    if (i.type === 'plot') {
      check(finite(i.a) && Math.abs(i.a) <= 5)
      out.a = i.a
    }
    return out
  })
  return { schema: 1, title: obj.title, items }
}
export function selectQuestions(candidates, n, seed) {
  check(bounded(n, 1, Math.min(100, candidates.length)) && bounded(seed, 0, 4294967295))
  const a = candidates.slice()
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const j = i + Math.floor(((a.length - i) * seed) / 4294967296)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}
export const fromBank = (q) => ({
  type: 'q',
  text: q.question,
  answer: String(q.answer),
  rubric: q.steps,
  marks: q.marks,
  tag: [q.course, q.module, q.topic, q.title].join(' · '),
})
export function template(type, a, b, k, t) {
  check([a, b, k].every((x) => bounded(x, -99, 99)))
  const q = { type: 'q', marks: 3, tag: t('教师模板', 'Teacher template') }
  if (type === 'linear') {
    check(a !== 0)
    const c = a * k + b
    check((c - b) / a === k)
    return {
      ...q,
      text: t('解实数方程', 'Solve in ℝ') + '  ' + a + 'x ' + (b < 0 ? '− ' + -b : '+ ' + b) + ' = ' + c,
      answer: 'x = ' + k,
      rubric:
        t('两边减去常数项', 'Subtract the constant') +
        ' (1)  ' +
        a +
        'x = ' +
        (c - b) +
        '\n' +
        t('除以非零系数', 'Divide by the nonzero coefficient') +
        ' (1)  x = ' +
        k +
        '\n' +
        t('代入验证', 'Check') +
        ' (1)  ' +
        a +
        ' × (' +
        k +
        ') + (' +
        b +
        ') = ' +
        c,
    }
  }
  if (type === 'quadratic') {
    check(a !== 0 && b !== k)
    const l = -a * (b + k),
      c = a * b * k
    check([b, k].every((x) => a * x * x + l * x + c === 0) && l * l - 4 * a * c > 0)
    const term = (v, x = '') => (v === 0 ? '' : (v > 0 ? ' + ' : ' − ') + Math.abs(v) + x)
    return {
      ...q,
      text: t('求全部实根', 'Find all real roots') + '  ' + a + 'x²' + term(l, 'x') + term(c) + ' = 0',
      answer: '{' + [b, k].sort((x, y) => x - y).join(', ') + '}',
      rubric:
        t('分解因式', 'Factor') +
        ' (1)  ' +
        a +
        '(x' +
        term(-b) +
        ')(x' +
        term(-k) +
        ') = 0\n' +
        t('由零乘积性质，各根一分', 'Zero product, one mark per root') +
        ' (2)  x = ' +
        b +
        ', x = ' +
        k,
    }
  }
  check(type === 'series' && k >= 1)
  const s = (k * (2 * a + (k - 1) * b)) / 2
  check(s === Array.from({ length: k }, (_, i) => a + i * b).reduce((x, y) => x + y, 0))
  return {
    ...q,
    text: t(
      '等差数列首项为 ' + a + '，公差为 ' + b + '。求前 ' + k + ' 项之和。',
      'An arithmetic progression has first term ' +
        a +
        ' and difference ' +
        b +
        '. Find the sum of its first ' +
        k +
        ' terms.',
    ),
    answer: String(s),
    rubric: 'uₙ = a + (n−1)d = ' + (a + (k - 1) * b) + ' (1)\nSₙ = n(a + uₙ)/2 (1)\nS = ' + s + ' (1)',
  }
}
export function points(text) {
  const rows = text
    .trim()
    .split(/[;；\n]/)
    .map((r) =>
      r
        .trim()
        .split(/[ \t]*[,，][ \t]*|[ \t]+/)
        .map((v) => (v === '' ? NaN : Number(v))),
    )
  check(
    rows.length >= 2 &&
      rows.length <= 26 &&
      rows.every((row) => row.length === 2 && row.every((n) => finite(n) && Math.abs(n) <= 1e4)),
  )
  return rows
}
export function diagram(i) {
  const plot = i.type === 'plot'
  const coords = plot ? [] : points(i.text)
  const f = plot ? compileReal(i.text) : null
  const step = plot
    ? 1
    : Math.max(1, Math.ceil(Math.max(...coords.map(([x, y]) => Math.max(Math.abs(x) / 5, Math.abs(y) / 2.5)))))
  const x = (n) => 300 + (n * 48) / step,
    y = (n) => 156 - (n * 48) / step
  let grid = '',
    curve = '',
    labels = ''
  for (let n = -6; n <= 6; n++) {
    grid += 'M' + x(n) + ' 0v312M0 ' + y(n) + 'h600'
    if (n % 2 === 0) labels += '<text x="' + (x(n) + 4) + '" y="171">' + n * step + '</text>'
    if (n && Math.abs(n) < 3) labels += '<text x="270" y="' + (y(n) - 4) + '">' + n * step + '</text>'
  }
  if (plot) {
    // Point samples avoid bridging discontinuities. No intersections are inferred.
    for (let j = 0; j <= 1200; j++) {
      const v = f({ x: (j - 600) / 96, a: i.a })
      if (finite(v) && Math.abs(v) <= 3.25) curve += 'M' + j / 2 + ' ' + y(v).toFixed(2) + 'h.12'
    }
    check(curve)
    curve = '<path d="' + curve + '" fill="none" stroke="#087f73" stroke-width="2.6" stroke-linecap="round"/>'
  } else {
    curve =
      '<polygon points="' +
      coords.map(([a, b]) => x(a) + ',' + y(b)).join(' ') +
      '" stroke="#087f73" stroke-width="2.5" fill="#087f73" fill-opacity=".12"/>'
    coords.forEach(([a, b], j) => {
      curve +=
        '<circle data-point="' +
        j +
        '" cx="' +
        x(a) +
        '" cy="' +
        y(b) +
        '" r="7" fill="#087f73"/><text font-size="16" x="' +
        (x(a) + 8) +
        '" y="' +
        (y(b) - 9) +
        '">' +
        String.fromCharCode(65 + j) +
        '</text>'
    })
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="312" viewBox="0 0 600 312" data-scale="' +
    step +
    '" fill="#284452" font-family="sans-serif" font-size="11"><rect width="600" height="312" fill="white"/><path stroke="#e3e8ed" d="' +
    grid +
    '"/><path stroke="#607183" d="M0 156h600M300 0v312"/>' +
    labels +
    curve +
    '</svg>'
  )
}
export function rows(text) {
  return text
    .split('\n')
    .slice(0, 100)
    .map((r) => r.split(/[，,\t]/).slice(0, 20))
}
const escape = (s) =>
  String(s)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export function projection(p, key, t) {
  let n = 0
  return p.items.map((i) => {
    const out = { type: i.type, text: i.text }
    if (i.type === 'q') {
      out.text = ++n + '.  ' + i.text + '    [' + i.marks + ']'
      if (key) {
        check(!i.review)
        out.key = t('答案', 'Answer') + '  ' + i.answer + '\n' + i.rubric
      }
    }
    if (i.type === 'plot' || i.type === 'geo') {
      out.svg = diagram(i)
      if (i.type === 'plot') out.text = 'y = ' + i.text + '     a = ' + i.a
    }
    if (i.type === 'image') {
      check(picture.test(i.src))
      out.src = i.src
    }
    return out
  })
}
export function html(title, blocks) {
  return (
    '<!doctype html><meta charset="utf-8"><title>' +
    escape(title) +
    '</title><style>body{max-width:760px;margin:2em auto;padding:0 3%;font:16px/1.6 system-ui;color:#152e38}section{break-inside:avoid;white-space:pre-wrap;overflow-wrap:anywhere;margin:1em 0}section.q{padding-bottom:2.4em;border-bottom:1px solid #ddd}.formula{font:italic 22px Georgia}aside{color:#096c62;margin-top:1em}table{border-collapse:collapse;width:100%}td{padding:.5em;border:1px solid #ccc}svg,img{display:block;width:100%;height:auto;max-width:600px;margin:1em auto}@page{margin:18mm}</style><h1>' +
    escape(title) +
    '</h1>' +
    blocks
      .map(
        (b) =>
          '<section class="' +
          escape(b.type) +
          '">' +
          (b.type === 'table'
            ? '<table>' +
              rows(b.text)
                .map((r) => '<tr>' + r.map((c) => '<td>' + escape(c) + '</td>').join('') + '</tr>')
                .join('') +
              '</table>'
            : escape(b.text)) +
          (b.key ? '<aside>' + escape(b.key) + '</aside>' : '') +
          (b.svg || '') +
          (b.src ? '<img alt="" src="' + escape(b.src) + '">' : '') +
          '</section>',
      )
      .join('')
  )
}
export function csv(blocks) {
  const cell = (s) => '"' + (/^[\s\uFEFF]*[=+@\-＝＋＠－]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  return (
    '\uFEFFtype,content,key\r\n' +
    blocks.map((i) => [i.type, i.text, i.key || ''].map(cell).join(',')).join('\r\n')
  )
}
// Portable WordprocessingML. Pass rasterised PNG bytes for image and plot blocks.
export function word(title, blocks) {
  const files = {},
    rels = []
  const paragraph = (s, size = 23, color = '193344') =>
    String(s)
      .split('\n')
      .map(
        (v) =>
          '<w:p><w:pPr><w:spacing w:after="150"/></w:pPr><w:r><w:rPr><w:color w:val="' +
          color +
          '"/><w:sz w:val="' +
          size +
          '"/></w:rPr><w:t xml:space="preserve">' +
          escape(v) +
          '</w:t></w:r></w:p>',
      )
      .join('')
  const ns = 'http://schemas.openxmlformats.org/',
    r = ns + 'officeDocument/2006/relationships'
  const relation = (id, type, target) =>
    '<Relationship Id="r' + id + '" Type="' + r + '/' + type + '" Target="' + target + '"/>'
  const relationships = (content) =>
    strToU8('<Relationships xmlns="' + ns + 'package/2006/relationships">' + content + '</Relationships>')
  const body =
    paragraph(title, 38) +
    blocks
      .map((b) => {
        if (b.type === 'table') {
          const grid = rows(b.text),
            cols = Math.max(...grid.map((a) => a.length))
          return (
            '<w:tbl><w:tblPr><w:tblBorders>' +
            ['top', 'bottom', 'left', 'right', 'insideH', 'insideV']
              .map((k) => '<w:' + k + ' w:val="single" w:sz="5" w:color="A8BDCC"/>')
              .join('') +
            '</w:tblBorders></w:tblPr><w:tblGrid>' +
            Array(cols)
              .fill('<w:gridCol w:w="' + Math.floor(8400 / cols) + '"/>')
              .join('') +
            '</w:tblGrid>' +
            grid
              .map(
                (row) =>
                  '<w:tr>' +
                  Array.from({ length: cols }, (_, i) => '<w:tc>' + paragraph(row[i] || '') + '</w:tc>').join(
                    '',
                  ) +
                  '</w:tr>',
              )
              .join('') +
            '</w:tbl>' +
            paragraph('')
          )
        }
        let content = paragraph(b.text, b.type === 'formula' ? 30 : 23)
        if (b.key) content += paragraph(b.key, 21, '087F73')
        else if (b.type === 'q') content += paragraph(' \n ')
        if (b.png) {
          const id = rels.length + 1,
            path = 'media/img' + id + '.png'
          files['word/' + path] = b.png.bytes
          rels.push(relation(id, 'image', path))
          const scale = Math.min(5100000 / b.png.w, 5800000 / b.png.h)
          const ext = ' cx="' + Math.round(scale * b.png.w) + '" cy="' + Math.round(scale * b.png.h) + '"'
          content +=
            '<w:p><w:r><w:drawing><wp:inline><wp:extent' +
            ext +
            '/><wp:docPr id="' +
            id +
            '" name="Fig ' +
            id +
            '"/><a:graphic><a:graphicData uri="' +
            ns +
            'drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' +
            id +
            '" name="Image"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="r' +
            id +
            '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext' +
            ext +
            '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
        }
        return content
      })
      .join('')
  files['[Content_Types].xml'] = strToU8(
    '<Types xmlns="' +
      ns +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  )
  files['_rels/.rels'] = relationships(relation(1, 'officeDocument', 'word/document.xml'))
  files['word/_rels/document.xml.rels'] = relationships(rels.join(''))
  files['word/document.xml'] = strToU8(
    '<w:document xmlns:w="' +
      ns +
      'wordprocessingml/2006/main" xmlns:r="' +
      r +
      '" xmlns:wp="' +
      ns +
      'drawingml/2006/wordprocessingDrawing" xmlns:a="' +
      ns +
      'drawingml/2006/main" xmlns:pic="' +
      ns +
      'drawingml/2006/picture"><w:body>' +
      body +
      '</w:body></w:document>',
  )
  return zipSync(files)
}
