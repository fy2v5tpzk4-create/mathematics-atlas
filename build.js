import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
mkdirSync('dist', { recursive: true })
const { outputFiles, metafile } = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  outfile: 'dist/app.js',
  platform: 'browser',
  target: ['safari16', 'chrome110'],
  legalComments: 'inline',
  charset: 'utf8',
})
const get = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text
const script = get('.js').replace(/<\/script/gi, '<\\/script')
const hash = createHash('sha256').update(script).digest('base64')
const licenses = new Set()
for (let p of Object.keys(metafile.inputs)) {
  if (!p.startsWith('node_modules/')) continue
  while (p.includes('/') && !existsSync(p + '/package.json')) p = p.slice(0, p.lastIndexOf('/'))
  while (p.includes('/') && (!existsSync(p + '/package.json') || !JSON.parse(read(p + '/package.json')).name))
    p = p.slice(0, p.lastIndexOf('/'))
  licenses.add(p)
}
let notices = read('LICENSE', 'utf8')
for (const p of [...licenses].sort()) {
  const { name, version, license } = JSON.parse(read(p + '/package.json'))
  let file = readdirSync(p).find((s) => /^licen[sc]e(\.|$)/i.test(s))
  const body = file
    ? read(p + '/' + file, 'utf8')
    : name === 'seedrandom'
      ? read(p + '/seedrandom.js', 'utf8').split('*/')[0]
      : name === 'javascript-natural-sort'
        ? read(p + '/naturalSort.js', 'utf8').split('*/')[0] +
          '\n' +
          read('node_modules/fflate/LICENSE', 'utf8').split('Permission is')[1].replace(/^/, 'Permission is')
        : ''
  if (!body) throw Error('Missing licence ' + name)
  notices +=
    '\n\n### ' +
    name +
    ' ' +
    version +
    ' (' +
    (license || (name === 'jstat' ? 'MIT' : 'see text')) +
    ')\n' +
    body +
    (existsSync(p + '/NOTICE') ? '\n' + read(p + '/NOTICE', 'utf8') : '')
}
// Nested notices can differ from the licence declared by the enclosing package.
const upstream = (file) => read('node_modules/' + file, 'utf8').replaceAll('\r\n', '\n')
function until(text, marker) {
  if (!text.includes(marker)) throw Error('Check the upstream notice: ' + marker)
  return text.slice(0, text.indexOf(marker)).trimEnd()
}
const math = upstream('mathjs/README.md')
const csNotice = math.split('```\nCSparse:')[1]
if (!csNotice) throw Error('Review the CSparse notice')
const sparse = 'mathjs/lib/esm/function/algebra/sparse/'
const selected = Object.entries(metafile.outputs['dist/app.js'].inputs)
  .filter(([path, info]) => path.startsWith('node_modules/' + sparse) && info.bytesInOutput > 0)
  .map(([path]) => path.slice('node_modules/'.length))
  .filter((path) => upstream(path).includes('SPDX-License-Identifier: LGPL-2.1+'))
  .sort()
if (!selected.length) throw Error('Update the CSparse inventory')
const credits = new Set(selected.map((path) => upstream(path).split('\n').slice(0, 3).join('\n')))
notices += '\n\n## Additional upstream notices for the locally built HTML\n'
notices += '\n### decimal.js / decimal.mjs\n' + until(upstream('decimal.js/decimal.mjs'), '*/') + '\n*/\n'
notices += '\n### seedrandom / alea.js (MIT)\n' + until(upstream('seedrandom/lib/alea.js'), '(function') + '\n'
for (const rng of ['xor128', 'xorwow', 'xorshift7', 'xor4096', 'tychei']) {
  notices += '\n### seedrandom / ' + rng + '.js\n' + until(upstream('seedrandom/lib/' + rng + '.js'), rng === 'xor4096' ? '// Usage:' : '\n\n') + '\n'
}
notices += '\n### mathjs / lruQueue.js (ISC)\n' + until(upstream('mathjs/lib/esm/utils/lruQueue.js'), 'export function') +
  '\n\n' + read('licenses/ISC.txt', 'utf8')
notices += '\n### mathjs / CSparse (LGPL-2.1-or-later)\n' + [...credits].join('\n') +
  '\n\nCSparse:' + until(csNotice, '```') + '\n\n' + selected.join('\n') + '\n\n' +
  read('licenses/LGPL-2.1.txt', 'utf8')
write('dist/THIRD_PARTY.txt', notices.replaceAll('\r\n','\n'))
const html = `<!doctype html><html lang="zh"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data: blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Mathematics Atlas</title>
<style>${get('.css')}</style></head><body><div id="root">Mathematics Atlas · 正在加载 / Loading…</div><dialog id="dialog"></dialog><div role="status" id="toast" hidden></div><script>${script}</script></body></html>`
write('dist/Mathematics-Atlas.html', html)
write('dist/Routes.html', read('Routes.html'))
console.log(Buffer.byteLength(html), 'bytes', createHash('sha256').update(html).digest('hex'))
