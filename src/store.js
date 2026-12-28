export const modes = ['calc', 'graph', 'geo', 'advanced', 'stats', 'learn', 'teacher']
export const fresh = () => ({
  version: 2,
  mode: 'graph',
  lang: 'zh',
  theme: 'light',
  all: Object.fromEntries(modes.map((k) => [k, {}])),
})
export function decode(text) {
  if (typeof text !== 'string' || text.length > 5000000) throw Error('size')
  const data = JSON.parse(text, (k, v) => {
    if (['constructor', '__proto__', 'prototype'].includes(k) || (typeof v === 'number' && !Number.isFinite(v)))
      throw Error('type')
    return v
  })
  if (data?.version === 1 && data.modules) {
    data.version = 2
    data.all = data.modules
    delete data.modules
  }
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v)
  if (
    data?.version !== 2 ||
    !modes.includes(data.mode) ||
    !obj(data.all) ||
    !['zh', 'en'].includes(data.lang) ||
    !['light', 'dark'].includes(data.theme)
  )
    throw Error('schema')
  for (const k of modes) {
    data.all[k] ??= {}
    if (!obj(data.all[k])) throw Error('module')
  }
  for (const field of ['bookmarks', 'sectionChecks'])
    if (data[field] != null && !obj(data[field])) throw Error('schema')
  return data
}
export function storage(db, key = 'mathematics.atlas.2') {
  let base = null,
    blocked = false
  return {
    load() {
      base = db.getItem(key)
      blocked = false
      if (!base) return fresh()
      try {
        return decode(base)
      } catch {
        blocked = true
        return decode(db.getItem(key + '.bak'))
      }
    },
    recovering: () => blocked,
    previous: () => decode(db.getItem(key + '.bak')),
    changed: () => db.getItem(key) !== base,
    put(data, force = false) {
      const out = JSON.stringify(data)
      if (out.length > 5000000) throw Error('size')
      const latest = db.getItem(key)
      if (!force && (blocked || latest !== base)) return false
      if (latest === out) {
        base = latest
        return true
      }
      if (latest && !blocked) db.setItem(key + '.bak', latest)
      db.setItem(key, out)
      base = out
      blocked = false
      return true
    },
  }
}
