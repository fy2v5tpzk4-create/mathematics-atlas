import j from 'jstat'
import Decimal from 'decimal.js'
const D = Decimal.clone({ precision: 64 })
const labels = [
  '频数表|Frequency table',
  '直方图|Histogram',
  '箱线图|Box plot',
  '线性回归|Linear regression',
  '残差|Residuals',
  '累积频数|Cumulative frequency',
  '折线图|Line plot',
  '分组均值|Grouped means',
  '分类柱状图|Category bars',
  '移动平均|Moving average',
  '标准化|Standardisation',
  '均值自助抽样|Bootstrap mean',
  '二项|Binomial',
  '泊松|Poisson',
  '几何|Geometric',
  '正态|Normal',
  '学生 t|Student t',
  '卡方|Chi-squared',
  '指数|Exponential',
  '连续均匀|Uniform',
  '超几何|Hypergeometric',
  '负二项|Negative binomial',
  '三角分布|Triangular',
  '正态样本均值|Normal sample mean',
  '骰子之和|Dice sum',
  '骰子最大值|Dice maximum',
  '相同点数|Matching dice',
  '硬币正面数|Heads',
  '抽球|Urn sampling',
  '贝叶斯树|Bayes tree',
  '事件并集|Union',
  '独立事件交集|Independent intersection',
  '条件概率|Conditional probability',
  '生日相同|Shared birthday',
  '排列与组合|Ordered draws',
  '连串正面|Runs of heads',
  '单样本 Z|One-sample Z',
  '单样本 t|One-sample t',
  '韦尔奇 t|Welch t',
  '合并方差 t|Pooled t',
  '配对 t|Paired t',
  '单比例 Z|Proportion Z',
  '双比例 Z|Two proportions Z',
  '拟合优度 χ²|Goodness of fit',
  '独立性 χ²|Independence',
  '符号检验|Sign test',
  '符号秩|Signed ranks',
  '秩和|Rank sum',
  '相关检验|Correlation',
  '二项精确检验|Exact binomial',
]
const def = {
  g: ['PGF · t', 0, 1, 0.5, 0.01],
  b: ['分组数|Bins', 2, 30, 6],
  w: ['窗口|Window', 1, 20, 3],
  n: ['试验数|Trials', 1, 60, 12],
  p: ['概率|Probability', 0.05, 0.95, 0.4, 0.01],
  l: ['λ', 0.2, 20, 4, 0.1],
  m: ['μ', -10, 10, 0, 0.1],
  s: ['σ', 0.2, 10, 1, 0.1],
  v: ['自由度|df', 2, 50, 6],
  a: ['下界|Lower', -20, 40, 1, 0.1],
  z: ['上界|Upper', -10, 60, 4, 0.1],
  q: ['分位水平|Quantile level', 0.01, 0.99, 0.9, 0.01],
  N: ['总数|Population', 2, 100, 40],
  K: ['目标数|Successes', 1, 100, 16],
  r: ['成功次数|Success count', 1, 10, 3],
  d: ['面数|Sides', 2, 20, 6],
  k: ['阈值 ≥|Threshold ≥', 1, 60, 7],
  u: ['放回 0/1|Replace 0/1', 0, 1, 0],
  A: ['P(A)', 0.01, 0.99, 0.3, 0.01],
  B: ['P(B∣A)', 0.01, 0.99, 0.8, 0.01],
  C: ['P(B∣¬A)', 0.01, 0.99, 0.15, 0.01],
  D: ['P(B)', 0.01, 0.99, 0.6, 0.01],
  H: ['人数|People', 2, 80, 23],
  L: ['抽取数|Draws', 1, 10, 3],
  S: ['种子|Seed', 1, 9999, 873],
  T: ['重复次数|Replicates', 100, 50000, 5000, 100],
  f: ['显著水平 α|Significance α', 0.01, 0.2, 0.05, 0.01],
  t: ['尾 −1 左 / 0 双 / 1 右|Tail −1 left / 0 both / 1 right', -1, 1, 0],
  h: ['原假设值|Null value', -30, 30, 6, 0.1],
  x: ['成功数 X|Successes X', 0, 500, 43],
  X: ['试验数 X|Trials X', 1, 500, 100],
  y: ['成功数 Y|Successes Y', 0, 500, 55],
  Y: ['试验数 Y|Trials Y', 1, 500, 100],
}
const settings = [
  '',
  'b',
  '',
  '',
  '',
  '',
  '',
  'b',
  '',
  'w',
  '',
  'ST',
  'npg',
  'lg',
  'pg',
  'ms',
  'v',
  'v',
  'l',
  '',
  'NKn',
  'rpg',
  'p',
  'msn',
  'dk',
  'dk',
  'd',
  'npk',
  'NKnuk',
  'ABC',
  'ABC',
  'AD',
  'ABC',
  'H',
  'NL',
  'npr',
  'hs',
  'h',
  '',
  '',
  '',
  'xXp',
  'xXyY',
  '',
  '',
  'h',
  'h',
  '',
  '',
  'xXp',
]
export const configs = labels.map((name, i) => {
  const keys = settings[i] + (i < 12 ? '' : i < 24 ? 'azq' : i < 36 ? 'ST' : i === 43 || i === 44 ? 'f' : 'ft')
  const init = Object.fromEntries([...keys].map((k) => [k, def[k][3]]))
  if ([15, 16, 18, 19, 22, 23].includes(i))
    Object.assign(init, { a: 0, z: i === 18 ? 0.5 : i === 23 ? 0.3 : 0.7 })
  if (i === 25 || i === 28) init.k = 4
  if (i === 30) init.C = 0.1
  if (i === 36 || i === 37) init.h = 12
  return { name, keys, init }
})
const range = (n) => Array.from({ length: n }, (_, i) => i)
// Neumaier summation for floating probability masses and bootstrap samples.
function sum(a) {
  let s = 0,
    correction = 0
  for (const x of a) {
    const next = s + x
    correction += Math.abs(s) >= Math.abs(x) ? s - next + x : x - next + s
    s = next
  }
  return s + correction
}
const mean = (a) => sum(a) / a.length
// Keep decimal centring through subtraction. Rounded means can create
// spurious variance for e.g. [0.1, 0.1, 0.1], or distort a t statistic.
function moments(a) {
  const m = a.reduce((s, x) => s.plus(x), new D(0)).div(a.length)
  const dev = a.map((x) => new D(x).minus(m))
  const ss = dev.reduce((s, x) => s.plus(x.times(x)), new D(0))
  return { m, dev, ss }
}
function paired(pairs) {
  const x = moments(pairs.map((row) => row[0])),
    y = moments(pairs.map((row) => row[1]))
  check(x.ss.gt(0), 'X 必须有变化|X must vary')
  const cross = x.dev.reduce((s, v, i) => s.plus(v.times(y.dev[i])), new D(0))
  const slope = cross.div(x.ss)
  const intercept = y.m.minus(slope.times(x.m))
  const r = y.ss.gt(0) ? cross.div(x.ss.times(y.ss).sqrt()).toNumber() : null
  return { slope, intercept, r, x, y }
}
const sorted = (a) => [...a].sort((x, y) => x - y)
const check = (v, msg = '参数或数据超出适用范围|Parameters or data outside supported range') => {
  if (!v) throw Error(msg)
}
const points = (a) => a.map((y, i) => [i + 1, y])
const choose = (n, k) => {
  if (k < 0 || k > n) return 0
  let a = 1
  for (let i = 1; i <= Math.min(k, n - k); i++) a = (a * (n - i + 1)) / i
  return a
}
const rng = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
// Evaluate log probability before exponentiation. Choose arguments are bounded.
function bin(n, p, i) {
  if (i < 0 || i > n) return 0
  if (p === 1 || p === 0) return +(i === n * p)
  return Math.exp(Math.log(choose(n, i)) + i * Math.log(p) + (n - i) * Math.log1p(-p))
}
function hyper(N, K, n, i) {
  check(n <= N && K <= N, '要求 K,n ≤ N|Require K,n ≤ N')
  return (choose(K, i) * choose(N - K, n - i)) / choose(N, n)
}
// Evaluate upper tails directly. Continued fraction for the normal Mills ratio
// avoids loss of significance in 1 - Phi(z) at positive z.
function normalTail(z) {
  if (z < 0) return 1 - normalTail(-z)
  if (z < 5) return j.normal.cdf(-z, 0, 1)
  let f = 0
  for (let i = 48; i > 0; i--) f = i / (z + f)
  return Math.exp((-z * z) / 2) / (Math.sqrt(2 * Math.PI) * (z + f))
}
// Symmetric t survival via the smaller incomplete-beta tail. Using
// 1−CDF(x) for the upper tail can lose all significant digits.
function tTail(z, df) {
  if (z < 0) return 1 - tTail(-z, df)
  const u = z * z
  return u < 1 ? (1 - j.ibeta(u / (df + u), 0.5, df / 2)) / 2 : j.ibeta(df / (df + u), df / 2, 0.5) / 2
}
// Integer-df chi-square survival. Q(a+1,x)=Q(a,x)+x^a exp(−x)/Γ(a+1).
// Evaluate each term in log form to avoid overflow at large df.
function chiTail(stat, df) {
  if (stat <= 0) return 1
  if (stat < df) return 1 - j.chisquare.cdf(stat, df)
  const x = stat / 2,
    logX = Math.log(x)
  let tail = df % 2 ? 2 * normalTail(Math.sqrt(stat)) : Math.exp(-x)
  for (let k = df % 2 ? 0.5 : 1; k < df / 2; k++) tail += Math.exp(k * logX - x - j.gammaln(k + 1))
  return tail
}
const unit = (x) => {
  check(x >= -1e-7 && x <= 1 + 1e-7)
  return Math.max(0, Math.min(1, x))
}
const F = (x) => (typeof x === 'number' ? (Number.isFinite(x) ? String(+x.toPrecision(7)) : '—') : x)
export function parseTable(raw) {
  check(typeof raw === 'string' && raw.length <= 200000)
  const rows = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => l.split(/[,;\t]/).map((v) => v.trim()))
  if (/^x(,y)?$/i.test(rows[0]?.join(','))) rows.shift()
  check(
    rows.length > 0 && rows.length <= 3000 && rows.every((r) => r.length <= 2),
    '输入 1–3000 行数字，最多两列 X,Y|Enter 1–3000 numeric rows, up to two columns X,Y',
  )
  return rows.map((r) =>
    [0, 1].map((i) => {
      const s = r[i] || ''
      if (!s || /^(NA|null)$/i.test(s)) return null
      check(
        /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s) &&
          Math.abs(+s) <= 1e9 &&
          (+s === 0 ? !/[1-9]/.test(s.split(/e/i)[0]) : Math.abs(+s) >= 1e-9),
        '仅支持数值、NA 或空值，非零绝对值 10⁻⁹–10⁹|Numeric data, NA or blanks only, nonzero magnitude 10⁻⁹–10⁹',
      )
      check(new D(s).equals(+s), '输入精度超限，请缩短有效数字|Value loses precision. Use fewer digits.')
      return +s
    }),
  )
}
function describe(X) {
  const a = sorted(X),
    n = a.length,
    stats = moments(a),
    m = stats.m.toNumber(),
    S = stats.ss.toNumber()
  const Q = (q) => {
    const i = (n - 1) * q,
      j = Math.floor(i)
    return a[j] + (a[Math.ceil(i)] - a[j]) * (i - j)
  }
  return {
    m,
    S,
    n,
    center: stats.m,
    summary: [a[0], Q(0.25), Q(0.5), Q(0.75), a[n - 1]],
    rows: [
      ['n', n],
      ['均值|Mean', m],
      ['最小|Minimum', a[0]],
      ['Q₁', Q(0.25)],
      ['中位数|Median', Q(0.5)],
      ['Q₃', Q(0.75)],
      ['最大|Maximum', a[n - 1]],
      ['总体方差|Population variance', S / n],
      ['样本方差|Sample variance', n > 1 ? S / (n - 1) : null],
      ['样本标准差|Sample SD', n > 1 ? Math.sqrt(S / (n - 1)) : null],
    ],
  }
}
function data(id, p, X, pairs) {
  check(X.length)
  const { center, S, n, summary, rows } = describe(X)
  let plot = [],
    line = [],
    kind = 'bars',
    note =
      '四分位数按 (n−1)q 线性插值。缺失值按所需列删除。|Quantiles use linear interpolation at (n−1)q. Missing rows omitted for required columns.',
    formula = 'σ² = Σ(x−x̄)² / n'
  if ([0, 5, 8].includes(id)) {
    const counts = new Map()
    for (let x of sorted(X)) counts.set(x, (counts.get(x) || 0) + 1)
    plot = [...counts]
    if (id === 5) {
      let c = 0
      plot = plot.map(([x, y]) => [x, (c += y)])
      kind = 'step'
      formula = 'F(x) = # { X ≤ x }'
    }
    if (id === 0) kind = 'freq'
    if (id === 8) {
      plot = plot.map(([x, y]) => [x, (100 * y) / n])
      formula = '100 × count / n (%)'
    }
  } else if (id === 2) {
    plot = summary.map((x) => [x, 1])
    kind = 'box'
    formula = 'IQR = Q₃ − Q₁'
    rows.unshift(['IQR', summary[3] - summary[1]])
  } else if (id === 1 || id === 7 || id === 11) {
    let values = X
    if (id === 11) {
      const random = rng(p.S)
      check(n * p.T <= 5000000, '请减少样本量或重复次数|Reduce sample size or replicates')
      values = range(p.T).map(() => {
        const draws = Array(n)
        for (let i = 0; i < n; i++) draws[i] = X[Math.floor(random() * n)]
        return mean(draws)
      })
      const avg = mean(values)
      rows.unshift(
        ['自助均值|Bootstrap mean', avg],
        ['估计标准误|Estimated SE', Math.sqrt(sum(values.map((x) => (x - avg) ** 2)) / (values.length - 1))],
      )
      formula = 'X* ∼ empirical(X),  x̄* = Σ X* / n'
    }
    const b = p.b || 24,
      min = Math.min(...values),
      w = (Math.max(...values) - min) / b
    check(w > 0)
    let bins = range(b).map(() => [])
    const extent = new D(Math.max(...values)).minus(min)
    // Decimal bin boundaries must be placed on the right, e.g. 0.3 in [0.3,0.4).
    for (const x of values) {
      const bin =
        id === 11 ? Math.floor((x - min) / w) : new D(x).minus(min).times(b).div(extent).floor().toNumber()
      bins[Math.min(b - 1, bin)].push(x)
    }
    plot = bins
      .map((a, i) => [min + (i + 0.5) * w, id === 7 ? (a.length ? mean(a) : null) : a.length])
      .filter((a) => a[1] !== null)
    kind = id === 7 ? 'dots' : 'hist'
    rows.unshift(['组距|Class width', w])
    if (id !== 11) formula = id === 7 ? '(class centre, Σ xᵢ / nᵢ)' : '[a, a+h) · last ≤ max'
  } else if (id === 3 || id === 4) {
    check(pairs.length >= 2)
    const { slope, intercept, r, x, y } = paired(pairs)
    const xs = pairs.map((row) => row[0])
    const fit = (a) => slope.times(a).plus(intercept).toNumber()
    plot = pairs.map(([a, b], i) => [a, id === 4 ? y.dev[i].minus(slope.times(x.dev[i])).toNumber() : b])
    line = [Math.min(...xs), Math.max(...xs)].map((a) => [a, id === 4 ? 0 : fit(a)])
    kind = 'dots'
    rows.splice(
      0,
      rows.length,
      ['n', pairs.length],
      ['斜率|Slope', slope.toNumber()],
      ['截距|Intercept', intercept.toNumber()],
      ['r', r],
      ['R²', r === null ? null : r * r],
    )
    formula = 'ŷ = a + bx,   e = y − ŷ'
    note = '仅用完整数对。相关不代表因果。|Complete pairs only. Correlation does not imply causation.'
  } else {
    kind = 'line'
    plot = points(X)
    if (id === 9) {
      check(p.w <= n)
      line = X.slice(p.w - 1).map((_, i) => [i + p.w, mean(X.slice(i, i + p.w))])
      formula = 'MA = Σ xᵢ / w'
    }
    if (id === 10) {
      check(S > 0)
      plot = points(X.map((x) => new D(x).minus(center).toNumber() / Math.sqrt(S / n)))
      formula = 'z = (x − μ) / σ'
    }
  }
  return { rows, plot, line, kind, note, formula }
}
// If a CDF falls very close to a requested quantile, compare integer counts
// exactly. A fixed epsilon in the comparison can shift the answer by one.
function atQuantile(id, k, q, { n, p, l, N, K, r }) {
  const [a, b] = decimalRatio(q)
  const add = (x, y) => x + y
  if (id === 13) {
    let term = new D(-l).exp(),
      total = term
    for (let j = 1; j <= k; j++) {
      term = term.times(l).div(j)
      total = total.plus(term)
    }
    check(total.minus(q).abs().gt('1e-55'))
    return total.gte(q)
  }
  if (id === 14) {
    const [u, v] = decimalRatio(p)
    return (v - u) ** BigInt(k) * b <= v ** BigInt(k) * (b - a)
  }
  if (id === 20) {
    function count(n, k) {
      if (k < 0 || k > n) return 0n
      let c = 1n
      for (let i = 1; i <= k; i++) c = (c * BigInt(n + 1 - i)) / BigInt(i)
      return c
    }
    const left = range(k + 1)
      .map((i) => count(K, i) * count(N - K, n - i))
      .reduce(add)
    return b * left >= a * count(N, n)
  }
  // At most k failures before r successes iff at least r successes by trial k+r.
  const weights = binomialCounts(id === 12 ? n : k + r, p)
  const accepted = id === 12 ? weights.slice(0, k + 1) : weights.slice(r)
  return b * accepted.reduce(add) >= a * weights.reduce(add)
}
function distribution(id, { n, p, l, m, s, v, N, K, r, a, z, q, g }) {
  check(a <= z, '下界不能超过上界|Lower bound must not exceed upper bound')
  let density,
    cdf,
    inv,
    mu,
    V,
    lo = 0,
    hi,
    discrete = true,
    formula
  function cont(d, args, M, variance, x, y, f) {
    discrete = false
    density = (t) => d.pdf(t, ...args)
    cdf = (t) => d.cdf(t, ...args)
    inv = (t) => d.inv(t, ...args)
    mu = M
    V = variance
    lo = x
    hi = y
    formula = f
  }
  switch (id) {
    case 12:
      density = (i) => bin(n, p, i)
      mu = n * p
      V = mu * (1 - p)
      hi = n
      formula = 'C(n,k) pᵏ (1−p)ⁿ⁻ᵏ'
      break
    case 13:
      density = (i) => (Math.exp(-l) * l ** i) / chooseFactorial(i)
      mu = V = l
      hi = 90
      formula = 'exp(−λ) λᵏ/k!'
      break
    case 14:
      density = (i) => p * (1 - p) ** (i - 1)
      mu = 1 / p
      V = (1 - p) / p ** 2
      lo = 1
      hi = Math.max(60, Math.ceil(Math.log(0.001) / Math.log1p(-p)))
      formula = 'p(1−p)ᵏ⁻¹, k ≥ 1'
      break
    case 15:
    case 23: {
      const h = id === 15 ? s : s / Math.sqrt(n)
      cont(j.normal, [m, h], m, h * h, m - 4 * h, m + 4 * h, id === 15 ? 'X ∼ N(μ, σ²)' : 'X̄ ∼ N(μ, σ²/n)')
      break
    }
    case 16:
      cont(j.studentt, [v], 0, v > 2 ? v / (v - 2) : null, -7, 7, 'T = Z / √(χ²ᵥ / ν)')
      cdf = (x) => tTail(-x, v)
      break
    case 17:
      cont(j.chisquare, [v], v, 2 * v, 0, v + 5 * Math.sqrt(2 * v), 'χ² = Σ Zᵢ²')
      break
    case 18:
      cont(j.exponential, [l], 1 / l, 1 / l ** 2, 0, 7 / l, 'λ exp(−λx), x ≥ 0')
      break
    case 19:
      cont(j.uniform, [0, 1], 0.5, 1 / 12, 0, 1, 'U(0,1)')
      break
    case 20:
      density = (i) => hyper(N, K, n, i)
      mu = (n * K) / N
      V = (mu * (1 - K / N) * (N - n)) / (N - 1)
      hi = n
      formula = 'C(K,k) C(N−K,n−k) / C(N,n)'
      break
    case 21:
      density = (i) => bin(i + r - 1, p, r - 1) * p
      mu = (r * (1 - p)) / p
      V = mu / p
      hi = Math.max(60, Math.ceil(mu + 8 * Math.sqrt(V)))
      formula = 'C(k+r−1,k) pʳ (1−p)ᵏ'
      break
    case 22:
      cont(j.triangular, [0, 1, p], (1 + p) / 3, (1 + p * p - p) / 18, 0, 1, 'Tri(0,1), mode = p')
  }
  let plot
  if (discrete) {
    plot = range(hi - lo + 1).map((i) => [i + lo, density(i + lo)])
    cdf = (t) => sum(plot.filter(([x]) => x <= t).map((r) => r[1]))
    inv = (q) => {
      let total = 0
      return plot.find(([k, y]) => {
        total += y
        return Math.abs(total - q) <= 1e-12 ? atQuantile(id, k, q, { n, p, l, N, K, r }) : total >= q
      })?.[0]
    }
  } else
    plot = range(281).map((i) => {
      const x = lo + ((hi - lo) * i) / 280
      return [x, density(x)]
    })
  const G =
    id === 12
      ? (1 - p + p * g) ** n
      : id === 13
        ? Math.exp(l * (g - 1))
        : id === 14
          ? (p * g) / (1 - (1 - p) * g)
          : id === 21
            ? (p / (1 - (1 - p) * g)) ** r
            : null
  const normal = id === 15 || id === 23
  const prob = discrete
    ? sum(plot.filter(([x]) => x >= a && x <= z).map((r) => r[1]))
    : normal
      ? a >= m
        ? normalTail((a - m) / Math.sqrt(V)) - normalTail((z - m) / Math.sqrt(V))
        : normalTail((m - z) / Math.sqrt(V)) - normalTail((m - a) / Math.sqrt(V))
      : id === 18
        ? Math.exp(-l * Math.max(0, a)) * -Math.expm1(-l * (Math.max(0, z) - Math.max(0, a)))
        : id === 16 && a >= 0
          ? tTail(a, v) - tTail(z, v)
          : id === 17 && a >= v
            ? chiTail(a, v) - chiTail(z, v)
            : cdf(z) - cdf(a)
  const quantile = inv(q)
  check(Number.isFinite(prob) && Number.isFinite(quantile))
  return {
    plot,
    kind: discrete ? 'bars' : 'line',
    band: [a, z],
    formula,
    rows: [
      ['P(a ≤ X ≤ b)', unit(prob)],
      ['F(b)', unit(normal ? normalTail((m - z) / Math.sqrt(V)) : cdf(z))],
      ['Q(q)', quantile],
      ...(G !== null ? [['G(t) = E(tˣ)', G]] : []),
      ['E(X)', mu],
      ['Var(X)', V],
      ['σ(X)', V === null ? null : Math.sqrt(V)],
    ],
    note:
      id === 16 && v === 2
        ? '自由度为 2 时方差发散，标准差无有限值。|For 2 degrees of freedom variance diverges and SD is not finite.'
        : discrete
          ? '纵轴为概率质量。图仅展示有限范围，尾部可被截断。|Probability mass. Display window can truncate tails.'
          : '纵轴为概率密度，概率由面积给出。尾部可能因舍入显示为 0。|Density. Area gives probability. Small tails may round to zero.',
  }
}
const chooseFactorial = (n) => {
  let x = 1
  for (let i = 2; i <= n; i++) x *= i
  return x
}
function simulation(id, { n, p, d, k, N, K, u, A, B, C, D, H, L, r, S, T }) {
  const random = rng(S),
    die = () => Math.floor(random() * d) + 1
  let theory,
    trial,
    formula,
    rows = []
  if (id === 24) {
    theory = sum(range(d).map((i) => Math.max(0, Math.min(d, d - k + i + 2)))) / d ** 2
    trial = () => die() + die() >= k
    formula = 'P(X+Y ≥ k)'
  }
  if (id === 25) {
    theory = 1 - (Math.min(k - 1, d) / d) ** 2
    trial = () => Math.max(die(), die()) >= k
    formula = 'P(max(X,Y) ≥ k)'
  }
  if (id === 26) {
    theory = 1 / d
    trial = () => die() === die()
    formula = 'P(X = Y) = 1/d'
  }
  if (id === 27 || id === 28) {
    if (id === 28) check(K <= N && (u || n <= N))
    const prob = id === 27 ? p : K / N
    theory = sum(range(n + 1).map((i) => (i < k ? 0 : id === 27 || u ? bin(n, prob, i) : hyper(N, K, n, i))))
    trial = () => {
      let h = 0
      for (let i = 0; i < n; i++) if (random() < (id === 27 || u ? prob : (K - h) / (N - i))) h++
      return h >= k
    }
    formula = 'P(X ≥ k)'
  }
  if ([29, 30, 32].includes(id)) {
    const b = A * B + (1 - A) * C
    rows = [
      ['P(A ∩ B)', A * B],
      ['P(¬A ∩ B)', (1 - A) * C],
      ['P(B)', b],
    ]
    theory = id === 29 ? (A * B) / b : id === 30 ? A + (1 - A) * C : B
    trial = () => {
      const a = random() < A,
        c = random() < (a ? B : C)
      return id === 29 ? (c ? a : null) : id === 30 ? a || c : a ? c : null
    }
    formula =
      id === 29
        ? 'P(A ∣ B) = P(A ∩ B) / P(B)'
        : id === 30
          ? 'P(A ∪ B) = P(A) + P(¬A ∩ B)'
          : 'P(B ∣ A) = P(A ∩ B) / P(A)'
  }
  if (id === 31) {
    theory = A * D
    trial = () => random() < A && random() < D
    formula = 'P(A ∩ B) = P(A)P(B)'
  }
  if (id === 33) {
    theory = 1 - range(H).reduce((q, i) => (q * (365 - i)) / 365, 1)
    trial = () => {
      let set = new Set()
      for (let i = 0; i < H; i++) {
        let x = Math.floor(random() * 365)
        if (set.has(x)) return true
        set.add(x)
      }
      return false
    }
    formula = '1 − (365)ₕ / 365ᴴ'
  }
  if (id === 34) {
    check(N >= L)
    const c = choose(N, L)
    rows = [
      ['C(N,L)', c],
      ['P(N,L)', c * chooseFactorial(L)],
    ]
    trial = () => {
      let free = N
      for (let i = 0; i < L; i++) {
        if (random() >= (free - 1) / free) return true
        free--
      }
      return false
    }
    theory = L / N
    formula = 'P(1 ∈ sample) = C(N−1,L−1) / C(N,L)'
  }
  if (id === 35) {
    let dp = range(r).map((i) => +(i === 0))
    theory = 0
    for (let i = 0; i < n; i++) {
      // Accumulate the mass reaching the absorbing run for the first time.
      theory += dp[r - 1] * p
      dp = [sum(dp) * (1 - p), ...dp.slice(0, -1).map((y) => y * p)]
    }
    trial = () => {
      let run = 0
      for (let i = 0; i < n; i++) {
        run = random() < p ? run + 1 : 0
        if (run >= r) return true
      }
      return false
    }
    formula = 'P(max run ≥ r)'
  }
  let hits = 0,
    used = 0,
    plot = []
  for (let i = 1; i <= T; i++) {
    const hit = trial()
    if (hit !== null) {
      used++
      hits += hit
    }
    if (used && (i % Math.ceil(T / 300) === 0 || i === T)) plot.push([i, hits / used])
  }
  theory = unit(theory)
  check(used, '无满足条件的样本，请增加次数|No qualifying outcomes, increase trials')
  rows.unshift(
    ['理论概率|Probability', theory],
    ['实验频率|Frequency', hits / used],
    ['差值|Difference', hits / used - theory],
    ['有效次数|Eligible', used],
    ['命中数|Hits', hits],
  )
  return {
    plot,
    line: [
      [0, theory],
      [T, theory],
    ],
    rows,
    formula,
    kind: 'line',
    note: '横轴为模拟次数。橙线表示理论概率。条件事件仅统计满足条件的样本。|Trials on x-axis. Orange shows theory. Conditional frequencies use eligible outcomes only.',
  }
}
// Count outcomes on a common integer denominator. Compare p and alpha
// before any rounding, including the boundary p == alpha.
function decimalRatio(x) {
  const d = new D(x),
    den = 10n ** BigInt(d.dp())
  return [BigInt(d.times(String(den)).toFixed(0)), den]
}
function binomialCounts(n, p) {
  const [a, b] = decimalRatio(p)
  let w = (b - a) ** BigInt(n)
  return range(n + 1).map((i) => {
    if (i) w = (w * BigInt(n - i + 1) * a) / (BigInt(i) * (b - a))
    return w
  })
}
function discreteTest(counts, x, t, f) {
  const add = (a, b) => a + b
  const den = counts.reduce(add)
  const l = counts.slice(0, x + 1).reduce(add),
    r = counts.slice(x).reduce(add)
  const twice = 2n * (l < r ? l : r)
  const p = t < 0 ? l : t > 0 ? r : twice < den ? twice : den
  const [a, b] = decimalRatio(f)
  const ratio = (n) => new D(String(n)).div(String(den)).toNumber()
  return { l: ratio(l), r: ratio(r), prob: ratio(p), reject: p * b <= den * a }
}
function inference(id, { x, X, y, Y, p, h, s, t, f }, u, v, pairs) {
  let stat,
    df = null,
    estimate,
    delta,
    se,
    ci = true,
    formula,
    note = '独立正态样本，未知方差。|Independent normal observations, unknown variance.',
    rows = [],
    kind = 'line',
    plot,
    band,
    prob,
    exactDecision,
    crit
  const steps = []
  const n = u.length,
    m = v.length
  if (id === 36 || id === 37 || id === 40) {
    const a = id === 40 ? pairs.map(([a, b]) => new D(a).minus(b)) : u
    check(a.length >= 2)
    const { m, ss } = moments(a)
    check(id === 36 || ss.gt(0), '样本方差必须大于零|Sample variance must be positive')
    estimate = m.toNumber()
    delta = m.minus(id === 40 ? 0 : h).toNumber()
    se = (id === 36 ? s : Math.sqrt(ss.toNumber() / (a.length - 1))) / Math.sqrt(a.length)
    stat = delta / se
    df = id === 36 ? null : a.length - 1
    formula = id === 40 ? 'H₀: μ(X−Y) = 0' : 'H₀: μ = ' + h
    if (id === 36) note = '独立正态样本，已知 σ。|Independent normal observations, known σ.'
    if (id === 40) note = '各对独立，差值服从正态分布。|Independent pairs with normal differences.'
  }
  if (id === 38 || id === 39) {
    check(n > 1 && m > 1)
    const left = moments(u),
      right = moments(v)
    const a = left.ss.toNumber() / (n - 1) / n,
      b = right.ss.toNumber() / (m - 1) / m
    delta = estimate = left.m.minus(right.m).toNumber()
    formula = 'H₀: μ₁ − μ₂ = 0'
    se = Math.sqrt(id === 38 ? a + b : (left.ss.plus(right.ss).toNumber() / (n + m - 2)) * (1 / n + 1 / m))
    df = id === 38 ? (a + b) ** 2 / ((a * a) / (n - 1) + (b * b) / (m - 1)) : n + m - 2
    stat = estimate / se
    note =
      id === 38
        ? '两独立正态样本，自由度为近似值。|Two independent normal samples. Approximate df.'
        : '两独立正态样本，等方差。|Two independent normal samples, equal variance.'
  }
  if (id === 41 || id === 42) {
    check(x <= X && (id === 41 || y <= Y))
    const z = id === 41 ? p : (x + y) / (X + Y),
      base = id === 41 ? X : Math.min(X, Y)
    check(
      id === 41
        ? D.min(p, new D(1).minus(p)).times(base).gte(10)
        : base * Math.min(x + y, X + Y - x - y) >= 10 * (X + Y),
      '每个原假设期望频数需 ≥ 10|Each null expected count must be ≥ 10',
    )
    estimate = id === 41 ? x / X : x / X - y / Y
    formula = id === 41 ? 'H₀: π = ' + p : 'H₀: π₁ − π₂ = 0'
    se = Math.sqrt(z * (1 - z) * (1 / X + (id === 41 ? 0 : 1 / Y)))
    delta = id === 41 ? new D(x).minus(new D(p).times(X)).div(X).toNumber() : (x * Y - y * X) / (X * Y)
    stat = delta / se
    ci = false
    note = '独立二项抽样，正态近似。|Independent binomial sampling. Normal approximation.'
  }
  if (id === 43 || id === 44) {
    check(
      n === m && pairs.length === n && n >= 2 && u.every(Number.isInteger) && u.concat(v).every((a) => a >= 0),
    )
    const a = sum(u),
      b = sum(v)
    check(id === 43 ? Math.abs(a - b) < 1e-8 : b > 0 && a > 0 && v.every(Number.isInteger))
    let obs = u,
      exp = v
    if (id === 44) {
      obs = u.concat(v)
      exp = [a, b].flatMap((s) => pairs.map(([x, y]) => (s * (x + y)) / (a + b)))
    }
    check(
      exp.every((e) => e >= 5),
      '每个期望频数需 ≥ 5|Each expected count must be ≥ 5',
    )
    df = n - 1
    stat = sum(obs.map((x, i) => (x - exp[i]) ** 2 / exp[i]))
    steps.push(
      ...obs.map(
        (x, i) =>
          '(O' + (i + 1) + ' − E' + (i + 1) + ')² / E' + (i + 1) + ' ≈ ' + F((x - exp[i]) ** 2 / exp[i]),
      ),
    )
    prob = chiTail(stat, df)
    crit = 'χ² ≥ ' + F(j.chisquare.inv(1 - f, df))
    kind = 'bars'
    plot = points(obs)
    formula = 'χ² = Σ (O−E)²/E'
    note =
      id === 43
        ? 'X 观察，Y 预设期望，总数相同，类别互斥，样本独立。H₀ 为符合预设分布。|X observed, Y specified expected, totals equal. Exclusive classes, independent draws. H₀ matches specified distribution.'
        : 'X、Y 两列为列联表计数，样本独立。H₀ 为两变量独立。|X,Y are contingency counts, independent observations. H₀ states independence.'
  }
  if ([45, 46, 47, 49].includes(id)) {
    let weights = [],
      counts
    if (id === 45 || id === 49) {
      const count = id === 45 ? n : X
      check(count >= 1 && count <= 500 && (id === 45 ? u.every((x) => x !== h) : x <= X))
      stat = id === 45 ? u.filter((x) => x > h).length : x
      counts = binomialCounts(count, id === 45 ? 0.5 : p)
      weights = range(count + 1).map((i) => bin(count, id === 45 ? 0.5 : p, i))
      formula = id === 45 ? 'H₀: median = ' + h : 'H₀: π = ' + p
      note =
        id === 45
          ? '独立连续样本，不含原假设中位数。|Independent continuous observations, no observations at null median.'
          : '独立同概率伯努利试验。|Independent trials with constant success probability.'
    } else if (id === 46) {
      check(n >= 1 && n <= 35)
      const a = u.map((x) => new D(x).minus(h).toNumber()).sort((x, y) => Math.abs(x) - Math.abs(y))
      check(a[0] !== 0 && new Set(a.map(Math.abs)).size === n)
      weights = [1]
      stat = 0
      a.forEach((x, i) => {
        if (x > 0) stat += i + 1
        weights = range(weights.length + i + 1).map((k) => ((weights[k] || 0) + (weights[k - i - 1] || 0)) / 2)
      })
      counts = weights.map((w) => BigInt(w * 2 ** n))
      formula = 'H₀: median = ' + h + '   (T = W⁺)'
      note =
        '独立对称分布，绝对差非零、无并列，n ≤ 35。|Independent symmetric observations, nonzero untied magnitudes, n ≤ 35.'
    } else {
      check(n && m && n + m <= 35 && new Set(u.concat(v)).size === n + m)
      let a = sorted(u.concat(v))
      stat = sum(u.map((x) => a.indexOf(x) + 1))
      const dp = range(n + 1).map(() => [0])
      dp[0] = [1]
      for (let i = 1; i <= n + m; i++)
        for (let c = Math.min(n, i); c >= 1; c--)
          dp[c] = range(i * c + 1).map((k) => (dp[c][k] || 0) + (dp[c - 1][k - i] || 0))
      counts = dp[n].map((w) => BigInt(w))
      weights = dp[n].map((w) => w / choose(n + m, n))
      formula = 'H₀: Fₓ = Fᵧ   (T = Rₓ)'
      note = '独立连续样本，无并列，总量 ≤ 35。|Independent continuous samples, no ties, total ≤ 35.'
    }
    plot = weights.map((y, i) => [i, y])
    kind = 'bars'
    const tails = discreteTest(counts, stat, t, f)
    const { l, r } = tails
    prob = tails.prob
    exactDecision = tails.reject
    crit = 'p ≤ α'
    rows.push(['P(≤)', l], ['P(≥)', r])
    steps.push('P(T ≤ ' + stat + ') ≈ ' + F(l), 'P(T ≥ ' + stat + ') ≈ ' + F(r))
  }
  if (id === 48) {
    check(pairs.length >= 3)
    estimate = paired(pairs).r
    check(
      estimate !== null && Math.abs(estimate) < 1,
      '相关系数需存在且绝对值小于 1|Correlation must exist with magnitude below one',
    )
    df = pairs.length - 2
    stat = estimate * Math.sqrt(df / (1 - estimate ** 2))
    ci = false
    formula = 'H₀: ρ = 0'
    note =
      '独立二元正态样本。相关不代表因果。|Independent bivariate normal observations. Correlation does not establish causation.'
  }
  check(Number.isFinite(stat))
  if (!plot) {
    const d = df === null ? j.normal : j.studentt,
      args = df === null ? [0, 1] : [df],
      q = (alpha) => d.inv(alpha, ...args)
    if (id === 48) steps.push('t = r √(df/(1−r²)) ≈ ' + F(stat))
    else {
      steps.push('SE ≈ ' + F(se), 'θ̂ − θ₀ ≈ ' + F(delta), 'T = (θ̂ − θ₀) / SE ≈ ' + F(stat))
    }
    const threshold = q(1 - f / (t === 0 ? 2 : 1))
    check(Number.isFinite(threshold))
    const cut = t === 0 ? Math.abs(stat) : t * stat
    prob =
      stat === 0 ? (t === 0 ? 1 : 0.5) : (t === 0 ? 2 : 1) * (df === null ? normalTail(cut) : tTail(cut, df))
    crit = (t === 0 ? '|T| ≥ ' : t > 0 ? 'T ≥ ' : 'T ≤ −') + F(threshold)
    band = t === 0 ? [-threshold, threshold] : t > 0 ? [-1e9, threshold] : [-threshold, 1e9]
    const span = Math.max(4, threshold * 1.35)
    plot = range(241).map((i) => {
      const x = (i / 120 - 1) * span
      return [x, d.pdf(x, ...args)]
    })
    rows.push(['估计|Estimate', estimate])
    if (se !== undefined) rows.push(['原假设 SE|Null SE', se])
    if (ci) {
      const margin = q(1 - f / 2) * se
      const low = F(estimate - margin),
        high = F(estimate + margin)
      rows.push([
        '双侧 CI|Two-sided CI',
        low === high ? String(estimate) + ' ± ' + F(margin) : '[' + low + ', ' + high + ']',
      ])
    }
  }
  prob = unit(prob)
  rows.unshift(['统计量|Statistic', stat], ['p', prob], ['拒绝域|Reject if', crit], ['α', f])
  if (df !== null) rows.push(['df', df])
  const reject = exactDecision ?? prob <= f
  if (exactDecision === undefined)
    check(
      Math.abs(prob - f) > 1e-7,
      'p 与显著水平极接近，无法可靠判定，请独立复核。|p too close to alpha for a reliable decision. Verify independently.',
    )
  steps.push('p ' + (reject ? '≤' : '>') + ' α = ' + f)
  return { plot, kind, rows, formula, note, band, steps, reject }
}
export const sample = '7,8\n9,10\n11,12\n15,14\n17,16\n19,18'
export function experiment(id, params = {}, raw = sample) {
  const c = configs[id],
    p = { ...c.init }
  for (const key of c.keys) {
    const [, a, b, , step] = def[key]
    const v = params[key] ?? p[key]
    check(Number.isFinite(v) && a <= v && v <= b && (step || Number.isInteger(v)))
    p[key] = v
  }
  if (id >= 12 && id < 24) return distribution(id, p)
  if (id >= 24 && id < 36) return simulation(id, p)
  const table = [41, 42, 49].includes(id) ? [] : parseTable(raw)
  const [u, v] = [0, 1].map((i) => table.map((r) => r[i]).filter((x) => x !== null)),
    pairs = table.filter(([x, y]) => x !== null && y !== null)
  return id < 12 ? data(id, p, u, pairs) : inference(id, p, u, v, pairs)
}
function chart({ plot, kind, line = [], band, reject }, compare) {
  const points = [...plot, ...line, ...compare],
    xx = points.map((r) => r[0]),
    yy = points.map((r) => r[1])
  const bars = ['bars', 'hist', 'freq'].includes(kind)
  let a = Math.min(...xx),
    b = Math.max(...xx),
    c = Math.min(...yy, bars || band ? 0 : Infinity),
    d = Math.max(...yy, bars ? 0 : -Infinity)
  if (a === b) {
    a--
    b++
  }
  if (c === d) {
    c--
    d++
  }
  const dx = bars ? (plot.at(-1)[0] - plot[0][0]) / Math.max(1, plot.length - 1) : 0
  a -= dx / 2
  b += dx / 2
  const X = (x) => 66 + (564 * (x - a)) / (b - a),
    Y = (y) => 302 - (272 * (y - c)) / (d - c)
  const color = 'var(--accent)',
    gold = '#dc7132'
  const poly = (arr, stroke, step = false) =>
    '<polyline fill="none" stroke="' +
    stroke +
    '" stroke-width="2.5" points="' +
    arr
      .map(([x, y], i) => (step && i ? X(x) + ',' + Y(arr[i - 1][1]) + ' ' : '') + X(x) + ',' + Y(y))
      .join(' ') +
    '"/>'
  let html =
    '<svg viewBox="0 0 666 354" width="100%" xmlns="http://www.w3.org/2000/svg" fill="var(--ink)" font-size="12">'
  for (let i = 0; i <= 4; i++) {
    const x = a + ((b - a) * i) / 4,
      y = c + ((d - c) * i) / 4
    html +=
      '<path d="M66 ' +
      Y(y) +
      ' H630 M' +
      X(x) +
      ' 30 V302" stroke="var(--line)" fill="none"/><text x="60" text-anchor="end" y="' +
      (Y(y) + 4) +
      '">' +
      Number(y.toPrecision(4)) +
      '</text><text x="' +
      X(x) +
      '" text-anchor="middle" y="328">' +
      Number(x.toPrecision(4)) +
      '</text>'
  }
  if (kind === 'box') {
    const [x, l, m, r, z] = plot.map(([x]) => X(x))
    html +=
      '<path d="M' +
      x +
      ' 134v64m0 -32 H' +
      z +
      'm0 -32v64M' +
      l +
      ' 114H' +
      r +
      'v104H' +
      l +
      'Z M' +
      m +
      ' 114v104" fill="var(--soft)" stroke="' +
      color +
      '" stroke-width="3"/>'
  } else if (kind === 'dots' || bars) {
    const w =
      kind === 'hist'
        ? 564 / plot.length
        : Math.min(35, 400 / plot.length, ...plot.slice(1).map(([x], i) => 0.8 * (X(x) - X(plot[i][0]))))
    for (let [x, y] of plot) {
      const fill = band && (x < band[0] || x > band[1]) ? 'var(--muted)' : color
      const title = '<title>' + F(x) + ' · ' + F(y) + '</title>'
      html += bars
        ? '<rect x="' +
          (X(x) - w / 2) +
          '" y="' +
          Y(y) +
          '" width="' +
          w +
          '" height="' +
          (Y(0) - Y(y)) +
          '" fill="' +
          fill +
          '" opacity=".86">' +
          title +
          '</rect>'
        : '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="4.5" fill="' + fill + '">' + title + '</circle>'
    }
  } else {
    if (band)
      for (let i = 1; i < plot.length; i++) {
        const [x, y] = plot[i],
          [u, v] = plot[i - 1]
        // Clip the linear segment at both cutoffs. A singleton interval
        // has no area under a continuous density, even at a sampled node.
        function shade(lo, hi) {
          const left = Math.max(lo, u),
            right = Math.min(hi, x)
          if (left >= right) return
          const ordinate = (t) => Y(v + ((y - v) * (t - u)) / (x - u))
          html +=
            '<path d="M' +
            X(left) +
            ' 302V' +
            ordinate(left) +
            ' L' +
            X(right) +
            ' ' +
            ordinate(right) +
            ' V302Z" fill="' +
            (reject === undefined ? color : 'var(--red)') +
            '" opacity=".32"/>'
        }
        if (reject === undefined) shade(...band)
        else {
          shade(-Infinity, band[0])
          shade(band[1], Infinity)
        }
      }
    html += poly(plot, color, kind === 'step')
  }
  if (line.length) html += poly(line, gold)
  if (compare.length)
    html +=
      kind === 'bars'
        ? compare
            .map(([x, y]) => '<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="2.5" fill="' + gold + '"/>')
            .join('')
        : poly(compare, gold)
  return html + '</svg>'
}
export function mount({ main, left, right, state: s, t, esc, save, toast, download, theme }) {
  const loc = (name) => {
    const i = name.indexOf('|')
    return i < 0 ? name : t(name.slice(0, i), name.slice(i + 1))
  }
  const groups = ['数据分析|Explore data', '分布|Distributions', '随机实验|Simulation', '统计推断|Inference']
  if (!Number.isInteger(s.id) || !configs[s.id]) s.id = 12
  if (typeof s.raw !== 'string') s.raw = sample
  let comparison = [],
    comparisonLabel = '',
    comparisonKind = '',
    record
  const btn = (id, label) => '<button id="st-' + id + '">' + label + '</button>'
  const on = (id, fn) => {
    let el = main.querySelector('#st-' + id)
    if (el) el.onclick = fn
  }
  function render() {
    const id = s.id,
      group = Math.min(3, Math.floor(id / 12)),
      { name, keys, init } = configs[id]
    const comparisonAllowed =
      group === 1 && comparisonKind === ([12, 13, 14, 20, 21].includes(id) ? 'bars' : 'line')
    if (!comparisonAllowed) comparison = []
    s.params = Object.fromEntries(
      [...keys].map((k) => [k, Number.isFinite(s.params?.[k]) ? s.params[k] : init[k]]),
    )
    left.innerHTML =
      '<h2>' +
      t('统计实验', 'Experiments') +
      ' · 50</h2><div class="stack">' +
      groups
        .map(
          (g, i) =>
            '<details ' +
            (group === i ? 'open' : '') +
            '><summary style="cursor:pointer;padding:10px 0;font-weight:600">' +
            loc(g) +
            '</summary><div class="stack" style="gap:5px">' +
            configs
              .map((c, k) =>
                Math.min(3, Math.floor(k / 12)) === i
                  ? '<button style="text-align:left" data-model="' +
                    k +
                    '" class="' +
                    (k === id ? 'active' : '') +
                    '">' +
                    String(k + 1).padStart(2, '0') +
                    ' · ' +
                    loc(c.name) +
                    '</button>'
                  : '',
              )
              .join('') +
            '</div></details>',
        )
        .join('') +
      '</div>'
    left.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          s.id = Number(b.dataset.model)
          s.params = {}
          render()
          save()
        }),
    )
    const usesData = id < 12 || (id >= 36 && ![41, 42, 49].includes(id))
    main.innerHTML =
      '<div class="pad stack"><div class="row"><span class="tag">' +
      loc(groups[group]) +
      '</span><h2>' +
      loc(name) +
      '</h2></div><div class="card stack"><div class="row">' +
      btn('svg', 'SVG') +
      btn('report', t('实验报告', 'Report')) +
      (group === 1
        ? btn('pin', comparison.length ? t('取消叠加', 'Unpin') : t('叠加当前曲线', 'Pin current curve'))
        : '') +
      btn('reset', t('重置参数', 'Reset')) +
      '</div><div id="st-plot"></div></div>' +
      (usesData
        ? '<div class="card stack"><h3>' +
          t('数据 X,Y · 缺失值填 NA', 'Data X,Y · use NA for missing') +
          '</h3><div class="row">' +
          btn('table', t('表格编辑', 'Table editor')) +
          btn('add', t('添加行', 'Add row')) +
          '</div><div id="st-grid" style="max-height:270px;overflow:auto" hidden></div><textarea class="mono wide" rows="7" spellcheck="false"></textarea><div class="row"><input type="file" accept=".csv,.txt" style="max-width:100%">' +
          btn('sort', t('按 X 排序', 'Sort X')) +
          btn('csv', 'CSV') +
          btn('example', t('示例', 'Example')) +
          '</div></div>'
        : '') +
      '</div>'
    right.innerHTML =
      '<div class="stack">' +
      [...keys]
        .map((k) => {
          const [label, min, max, , step = 1] = def[k]
          return (
            '<label><div class="row" style="justify-content:space-between"><span>' +
            (id === 22 && k === 'p' ? t('众数', 'Mode') : loc(label)) +
            '</span><input style="width:88px" type="number" min="' +
            min +
            '" max="' +
            max +
            '" step="' +
            step +
            '" value="' +
            s.params[k] +
            '"></div><input class="wide" type="range" min="' +
            min +
            '" max="' +
            max +
            '" step="' +
            step +
            '" value="' +
            s.params[k] +
            '" data-k="' +
            k +
            '"></label>'
          )
        })
        .join('') +
      '<div id="st-results"></div></div>'
    right.querySelectorAll('label').forEach((l) => {
      const [num, slider] = l.querySelectorAll('input')
      for (let input of [num, slider])
        input.oninput = () => {
          if (input === slider) num.value = slider.value
          else slider.value = num.value
          s.params[slider.dataset.k] = num.valueAsNumber
          update()
          save()
        }
    })
    const textarea = main.querySelector('textarea')
    if (usesData) {
      textarea.value = s.raw
      const grid = main.querySelector('#st-grid')
      let page = 0
      function gridRender() {
        if (grid.hidden) return
        try {
          const data = parseTable(s.raw)
          page = Math.min(page, Math.floor((data.length - 1) / 25))
          const first = page * 25
          grid.innerHTML =
            '<div class="row">' +
            btn('prev', '←') +
            ' ' +
            (first + 1) +
            '–' +
            Math.min(first + 25, data.length) +
            ' / ' +
            data.length +
            ' ' +
            btn('next', '→') +
            '</div><table style="width:100%"><thead><tr><th>#</th><th>X</th><th>Y</th></tr></thead><tbody>' +
            data
              .slice(first, first + 25)
              .map(
                ([x, y], i) =>
                  '<tr><td>' +
                  (first + i + 1) +
                  '</td>' +
                  [x, y]
                    .map(
                      (v) =>
                        '<td><input type="number" step="any" class="wide" placeholder="NA" value="' +
                        (v ?? '') +
                        '"></td>',
                    )
                    .join('') +
                  '</tr>',
              )
              .join('') +
            '</tbody></table>'
          on('prev', () => {
            page = Math.max(0, page - 1)
            gridRender()
          })
          on('next', () => {
            page++
            gridRender()
          })
          grid.querySelectorAll('input').forEach(
            (el, i) =>
              (el.onchange = () => {
                data[first + Math.floor(i / 2)][i % 2] = el.valueAsNumber
                if (!Number.isFinite(el.valueAsNumber)) data[first + Math.floor(i / 2)][i % 2] = null
                s.raw = textarea.value = data.map((r) => r.map((x) => x ?? 'NA').join(',')).join('\n')
                update()
                save()
              }),
          )
        } catch (e) {
          grid.textContent = loc(e.message)
        }
      }
      textarea.oninput = () => {
        s.raw = textarea.value
        gridRender()
        update()
        save()
      }
      on('table', () => {
        grid.hidden = !grid.hidden
        gridRender()
      })
      on('add', () => {
        try {
          const n = parseTable(s.raw).length
          check(n < 3000)
          page = Math.floor(n / 25)
          grid.hidden = false
          textarea.value = textarea.value + '\nNA,NA'
          textarea.oninput()
          grid.scrollTop = grid.scrollHeight
        } catch (e) {
          toast(loc(e.message))
        }
      })
      main.querySelector('[type=file]').onchange = async (e) => {
        const file = e.target.files[0]
        if (!file) return
        try {
          check(file.size <= 200000)
          const text = await file.text()
          parseTable(text)
          textarea.value = text
          textarea.oninput()
        } catch (e) {
          toast(loc(e.message))
        }
      }
      const csv = (sort = false) => {
        const rows = parseTable(s.raw)
        if (sort) rows.sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
        return rows.map((r) => r.map((x) => x ?? 'NA').join(',')).join('\n')
      }
      on('sort', () => {
        try {
          textarea.value = csv(true)
          textarea.oninput()
        } catch (e) {
          toast(loc(e.message))
        }
      })
      on('example', () => {
        textarea.value = sample
        textarea.oninput()
      })
      on('csv', () => {
        try {
          download('data.csv', 'X,Y\n' + csv(), 'text/csv')
        } catch (e) {
          toast(loc(e.message))
        }
      })
    }
    on('reset', () => {
      s.params = {}
      render()
      save()
    })
    on('pin', () => {
      comparison = comparison.length ? [] : record?.plot || []
      comparisonKind = record?.kind
      comparisonLabel =
        loc(name) +
        ' · ' +
        [...keys]
          .filter((k) => !'gazq'.includes(k))
          .map((k) => k + '=' + s.params[k])
          .join('  ')
      main.querySelector('#st-pin').textContent = comparison.length
        ? t('取消叠加', 'Unpin')
        : t('叠加当前曲线', 'Pin current curve')
      update()
    })
    on('report', () => {
      if (record)
        download(
          'statistics.json',
          JSON.stringify(
            {
              experiment: name,
              parameters: s.params,
              data: usesData ? s.raw : undefined,
              record,
              comparison,
              comparisonLabel: comparison.length ? comparisonLabel : undefined,
            },
            null,
            2,
          ),
          'application/json',
        )
    })
    on('svg', () => {
      if (!record) return
      let svg = chart(record, comparison).replace('width="100%"', 'width="666" height="354"')
      for (let v of ['ink', 'line', 'soft', 'accent', 'red', 'muted'])
        svg = svg.replaceAll(
          'var(--' + v + ')',
          getComputedStyle(main)
            .getPropertyValue('--' + v)
            .trim(),
        )
      download(
        'statistics.svg',
        svg.replace(
          /(<svg[^>]*>)/,
          '$1<rect width="100%" height="100%" fill="' + (theme === 'dark' ? '#151d29' : 'white') + '"/>',
        ),
        'image/svg+xml',
      )
    })
    update()
  }
  function update() {
    const el = main.querySelector('#st-plot'),
      results = right.querySelector('#st-results')
    record = null
    try {
      const r = (record = experiment(s.id, s.params, s.raw))
      const table = (rows) =>
        rows
          .map(
            ([k, v]) =>
              '<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0"><span class="muted">' +
              esc(typeof k === 'string' ? loc(k) : F(k)) +
              '</span><strong>' +
              esc(k === 'p' && v === 0 ? t('低于数值分辨率', 'Below numerical resolution') : (F(v) ?? '—')) +
              '</strong></div>',
          )
          .join('')
      let tree = ''
      if ([29, 30, 32].includes(s.id)) {
        const { A, B, C } = s.params
        tree =
          '<div class="card mono">↗ A (' +
          A +
          ') → B (' +
          B +
          ') · ¬B (' +
          F(1 - B) +
          ')<br>↘ ¬A (' +
          F(1 - A) +
          ') → B (' +
          C +
          ') · ¬B (' +
          F(1 - C) +
          ')</div>'
      }
      const decision =
        r.reject === undefined
          ? ''
          : '<p class="tag">' +
            (r.reject ? t('拒绝 H₀', 'Reject H₀') : t('证据不足以拒绝 H₀', 'Fail to reject H₀')) +
            '</p>'
      el.innerHTML =
        '<div class="mono">' +
        esc(r.formula) +
        '</div>' +
        chart(r, comparison) +
        (comparison.length ? '<small style="color:var(--gold)">' + esc(comparisonLabel) + '</small>' : '') +
        tree +
        decision +
        '<p>' +
        esc(loc(r.note)) +
        '</p>' +
        (s.id >= 36
          ? '<small>' +
            t(
              '双尾离散检验取较小尾概率的两倍，上限为 1。p 显示为 0 时可能发生下溢或舍入。',
              'Discrete two-sided p doubles the smaller tail, capped at 1. Zero p may reflect underflow or rounding.',
            ) +
            '</small>'
          : '') +
        (r.steps
          ? '<details><summary>' +
            t('计算步骤', 'Calculation steps') +
            '</summary><div class="mono">' +
            r.steps.map((v) => esc(v)).join('<br>') +
            '</div></details>'
          : '') +
        (r.kind === 'freq' ? table(r.plot) : '')
      results.innerHTML = '<h3>' + t('数值结果 ≈', 'Estimates ≈') + '</h3>' + table(r.rows)
    } catch (e) {
      el.textContent = loc(e.message)
      results.innerHTML = ''
    }
  }
  render()
}
