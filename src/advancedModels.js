// Geometry primitives use mathematical coordinates. Model text format is zh|en.
const { sin, cos, tan, sinh, cosh, sqrt, exp, log, abs, PI: P, hypot } = Math
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const sum = (n, f) => seq(n, f).reduce((a, b) => a + b, 0)
const param = (name, v, lo = -2, hi = 2, step = 0.1) => [name, v, lo, hi, step]
const X = param('x', 1),
  N = param('n', 6, 1, 18, 1),
  A = param('a', 1.5, 0.5, 3)
const path = (p, c = 0, kind = 'line') => ({ p, c, kind })
const dot = (x, y, c = 0) => path([[x, y]], c, 'dot')
const arrow = (x, y, c = 0) =>
  path(
    [
      [0, 0],
      [x, y],
    ],
    c,
    'arrow',
  )
const curve = (f, l = -2, r = 2, c = 0) =>
  path(
    seq(201, (i) => {
      const x = l + ((r - l) * i) / 200
      return [x, f(x)]
    }),
    c,
  )
const chart = (values, ...layers) => ({ values, layers })
export const groups = [
  '导数与极限|Derivatives & limits',
  '积分|Integration',
  '数列与级数|Sequences & series',
  '微分方程|Differential equations',
  '矩阵与向量|Matrices & vectors',
  '复平面|Argand plane',
  '力学 · 国际单位制|Mechanics · SI',
]
export const models = []
let group = 0
function add(topic, title, formula, explanation, params, run, drag = false) {
  models.push({
    group,
    topic: (topic.startsWith('F') ? '9231 · ' : '9709 · ') + topic.replace('F', ''),
    title,
    formula,
    explanation,
    params,
    run,
    drag,
  })
}
const D = (f, x, h = 0.00001) => (f(x + h) - f(x - h)) / (2 * h)
add(
  '1.7',
  '割线趋于切线|Secant to tangent',
  'f(x) = x²,  m = [f(x+h)−f(x)]/h',
  'h>0。展开平方得 m=2x+h，橙色割线趋于蓝色切线。|For h>0, expansion gives m=2x+h. The orange secant approaches the blue tangent.',
  [X, param('h', 1, 0.01, 1, 0.01)],
  (x, h) =>
    chart(
      { m: 2 * x + h, 'f′': 2 * x, '|Δ|': h },
      curve((t) => t * t, -2.5, 3),
      curve((t) => x * x + 2 * x * (t - x), -2, 3, 1),
      curve((t) => x * x + (2 * x + h) * (t - x), -2, 3, 2),
      dot(x, x * x),
      dot(x + h, (x + h) ** 2, 2),
    ),
  true,
)
add(
  '3.4',
  '正弦极限|Sine limit',
  'lim sin(x)/x = 1  (x → 0)',
  '弧度，0<x<π/2。单位圆面积比较给出 cos x ≤ sin x/x ≤ 1。|In radians for 0<x<π/2, sector areas give cos x ≤ sin x/x ≤ 1.',
  [param('x', 0.8, 0.001, 1, 0.001)],
  (x) =>
    chart(
      { 'sin x/x': sin(x) / x, 'cos x': cos(x), '|Δ|': 1 - sin(x) / x },
      curve((t) => sin(t) / t, 0.001, 1),
      curve(cos, 0, 1, 1),
      curve(() => 1, 0, 1, 2),
      dot(x, sin(x) / x),
    ),
  true,
)
add(
  '1.2',
  '间断点|Jump discontinuity',
  'x<0 ⇒ f=x²;  x≥0 ⇒ f=x+a',
  '比较左右极限，当且仅当 a=0 时在 0 连续。|Compare one-sided limits. Continuity at zero requires and suffices that a=0.',
  [param('a', 1)],
  (a) =>
    chart(
      { '0⁻': 0, '0⁺': a, 'f(0)': a },
      curve((t) => t * t, -2, 0),
      curve((t) => t + a, 0, 2, 1),
      path([[0, 0]], 0, 'open'),
      dot(0, a, 1),
    ),
)
function derivative(code, title, form, why, f, d, p = X, l = -2, r = 2) {
  add(
    code,
    title,
    form,
    why,
    [p],
    (x) =>
      chart(
        { f: f(x), 'f′': d(x), '|Δ FD|': abs(d(x) - D(f, x)) },
        curve(f, l, r),
        curve(d, l, r, 1),
        dot(x, f(x)),
        dot(x, d(x), 1),
      ),
    true,
  )
}
derivative(
  '1.7',
  '驻点|Stationary points',
  'f=x³−3x,  f′=3(x²−1)',
  '实数域。导数在 −1 由正转负，在 1 由负转正。|On ℝ the derivative changes + to − at −1 and − to + at 1.',
  (x) => x ** 3 - 3 * x,
  (x) => 3 * (x * x - 1),
)
derivative(
  '3.4',
  '链式法则|Chain rule',
  'f=sin(x²),  f′=2x cos(x²)',
  '弧度。外层导数乘内层导数。|Use radians. Multiply the outer derivative by the inner derivative.',
  (x) => sin(x * x),
  (x) => 2 * x * cos(x * x),
)
derivative(
  '3.4',
  '乘积法则|Product rule',
  'f=x eˣ,  f′=(1+x)eˣ',
  '实数域。依次求一个因子的导数并将两项相加。|On ℝ differentiate one factor at a time and sum both terms.',
  (x) => x * exp(x),
  (x) => (x + 1) * exp(x),
)
derivative(
  '3.4',
  '商法则|Quotient rule',
  'f=x/(1+x²),  f′=(1−x²)/(1+x²)²',
  '分母恒正。分子为 u′v−uv′。|Denominator always positive. The new numerator is u′v−uv′.',
  (x) => x / (1 + x * x),
  (x) => (1 - x * x) / (1 + x * x) ** 2,
)
derivative(
  'F2.1',
  '双曲函数|Hyperbolic functions',
  'f=sinh x=(eˣ−e⁻ˣ)/2,  f′=cosh x',
  '实数域。逐项求导，第二项改变符号。|On ℝ differentiate each term. The second sign flips.',
  sinh,
  cosh,
)
derivative(
  '3.4',
  '反正切导数|Inverse tangent',
  'f=arctan x,  f′=1/(1+x²)',
  '主值在 (−π/2, π/2)。由 tan y=x 隐式求导。|Principal branch (−π/2, π/2). Differentiate tan y=x implicitly.',
  Math.atan,
  (x) => 1 / (1 + x * x),
)
add(
  '1.7',
  '法线|Normal line',
  'y=x²,  mₙ=−1/(2x)',
  'x≠0。垂直直线的斜率乘积为 −1。|At x≠0 the perpendicular slopes multiply to −1.',
  [param('x', 1.5, 0.5, 3)],
  (x) =>
    chart(
      { x, mₙ: -1 / (2 * x) },
      curve((t) => t * t, 0, 3),
      curve((t) => x * x - (t - x) / (2 * x), 0, 3, 1),
      dot(x, x * x),
    ),
)
add(
  '1.7',
  '固定周长|Fixed perimeter',
  'A=x(p/2−x),  Amax=p²/16',
  '矩形 0<x<p/2。配方得最大值在 x=p/4。|For a rectangle 0<x<p/2. Complete the square to maximize at p/4.',
  [param('p', 12, 4, 20), param('x/p', 0.15, 0.01, 0.49, 0.01)],
  (p, r) => {
    const f = (x) => x * (p / 2 - x)
    return chart(
      { A: f(r * p), Amax: (p * p) / 16, x: r * p },
      curve(f, 0, p / 2),
      dot(p / 4, (p * p) / 16, 1),
      dot(r * p, f(r * p)),
    )
  },
)
add(
  '3.6',
  '牛顿迭代|Newton iteration',
  'xₖ₊₁=(xₖ+2/xₖ)/2',
  '初值为正。用 x²−2 的切线与水平轴的交点逼近 √2。|For positive starts intersect tangents of x²−2 with the horizontal axis to approach √2.',
  [A, param('n', 2, 1, 6, 1)],
  (a, n) => {
    let x = a
    const points = [[x, 0]]
    for (let i = 0; i < n; i++) {
      points.push([x, x * x - 2])
      x = (x + 2 / x) / 2
      points.push([x, 0])
    }
    return chart(
      { x, '|x−√2|': abs(x - sqrt(2)) },
      curve((t) => t * t - 2, 0, 3),
      path(points, 1),
      dot(x, 0, 2),
    )
  },
)

group++
const B = param('b', 2, 0.1, 3),
  count = param('n', 12, 2, 80, 2)
function integral(code, title, formula, why, f, F, method = 'mid') {
  add(
    code,
    title,
    formula,
    why,
    [B, count],
    (b, n) => {
      const h = b / n,
        shapes = [],
        exact = F(b) - F(0)
      const Q = sum(n, (i) => {
        const x = i * h,
          y = x + h,
          m = f(x + h / 2),
          a = method === 'left' || method === 'trap' ? f(x) : m,
          d = method === 'trap' ? f(y) : a
        shapes.push(
          path(
            [
              [x, 0],
              [x, a],
              [y, d],
              [y, 0],
            ],
            1,
            'fill',
          ),
        )
        return (h * (a + d)) / 2
      })
      return chart({ '∫₀ᵇ': exact, Q, '|Δ|': abs(Q - exact) }, ...shapes, curve(f, 0, 3), dot(b, f(b)))
    },
    true,
  )
}
integral(
  '1.8',
  '左端黎曼和|Left sum',
  '∫₀ᵇ x² dx = b³/3',
  'b>0。递增函数的左端矩形给出下界。|For b>0, left rectangles underestimate an increasing function.',
  (x) => x * x,
  (x) => x ** 3 / 3,
  'left',
)
integral(
  '2.5',
  '梯形估计|Trapezoids',
  '∫₀ᵇ eˣ dx = eᵇ−1',
  'b>0。相邻点用弦连接，凸性导致高估。|For b>0 join samples by chords. Convexity gives an overestimate.',
  exp,
  exp,
  'trap',
)
integral(
  '2.5',
  '三角积分|Sine integral on an interval',
  '∫₀ᵇ sin x dx = 1−cos b',
  '0<b<π。中点法近似正面积。|For 0<b<π use midpoints to approximate positive area.',
  sin,
  (x) => -cos(x),
)
integral(
  '1.8',
  '曲线间面积|Area between curves',
  '∫₀ᵇ (3x−x²) dx = 3b²/2−b³/3',
  '0<b≤3。图示直线 3x 减去抛物线 x² 的高度。|For 0<b≤3 plot the height from x² up to the line 3x.',
  (x) => 3 * x - x * x,
  (x) => 1.5 * x * x - x ** 3 / 3,
)
integral(
  '1.8',
  '旋转体积|Disk volume',
  'V=π∫₀ᵇ x dx = πb²/2',
  '将 y=√x 绕 x 轴旋转，图示圆盘面积。b>0。|Rotate y=√x about x. Plot the disk area for b>0.',
  (x) => P * x,
  (x) => (P * x * x) / 2,
)
integral(
  'F2.4',
  '弧长|Arc length',
  'L=∫₀ᵇ √(1+sinh²x) dx = sinh b',
  'b>0。y=cosh x 的弧长密度由勾股定理给出。|For b>0, Pythagoras gives the length density of y=cosh x.',
  (x) => sqrt(1 + sinh(x) ** 2),
  sinh,
)
integral(
  'F1.5',
  '极坐标面积|Polar area',
  'r=2cos(θ/2), A=∫₀ᵇ r²/2 dθ = b+sin b',
  '0<b<π。将扇形面积相加，图示面积密度。|For 0<b<π sum sector areas. Plot area per radian.',
  (x) => 2 * cos(x / 2) ** 2,
  (x) => x + sin(x),
)
add(
  '1.8',
  '原函数族|Antiderivatives',
  'F=x³/3+C, F′=x²',
  '实数域。竖直平移不改变导数。|On ℝ vertical shifts preserve derivatives.',
  [X, param('C', 1)],
  (x, c) =>
    chart(
      { F: x ** 3 / 3 + c, 'F′': x * x },
      curve((t) => t ** 3 / 3 + c),
      curve((t) => t * t, -2, 2, 1),
      dot(x, x ** 3 / 3 + c),
    ),
  true,
)

group++
function series(code, title, formula, why, p, term, ref) {
  add(code, title, formula, why, [p, N], (v, n) => {
    const T = seq(n, (i) => term(v, i)),
      S = T.map((_, i) => sum(i + 1, (k) => T[k])),
      s = S[n - 1],
      target = ref(v, n)
    return chart(
      { uₙ: T[n - 1], Sₙ: s, R: target, '|Sₙ−R|': abs(s - target) },
      path(
        T.map((y, i) => [i + 1, y]),
        0,
        'dots',
      ),
      path(
        S.map((y, i) => [i + 1, y]),
        1,
        'dots',
      ),
      path(
        [
          [0, target],
          [n, target],
        ],
        2,
      ),
    )
  })
}
series(
  '1.6',
  '等差数列|Arithmetic progression',
  'uₖ=1+(k−1)d, R=n[2+(n−1)d]/2',
  'n≥1。首尾配对求和。|Pair opposite ends for n≥1.',
  param('d', 0.5),
  (d, i) => 1 + i * d,
  (d, n) => (n * (2 + (n - 1) * d)) / 2,
)
series(
  '1.6',
  '几何级数|Geometric limit',
  'u₁=1, uₖ=rᵏ⁻¹ (k≥2), R=1/(1−r)',
  '−1<r<1。错位相减，余项为 rⁿ/(1−r)。|For −1<r<1 subtract shifted sums. Tail rⁿ/(1−r).',
  param('r', -0.7, -0.95, 0.95, 0.05),
  (r, i) => r ** i,
  (r) => 1 / (1 - r),
)
series(
  'F1.3',
  '裂项求和|Telescoping',
  'uₖ=1/[k(k+a)], R=(Σⱼ₌₁ᵃ 1/j)/a',
  '正整数 a。分解成 (1/k−1/(k+a))/a，取极限。|For positive integer a split into (1/k−1/(k+a))/a and take the limit.',
  param('a', 2, 1, 6, 1),
  (a, i) => 1 / ((i + 1) * (i + 1 + a)),
  (a) => sum(a, (i) => 1 / (i + 1)) / a,
)
series(
  'F1.3',
  '平方和|Sum of squares',
  'uₖ=ak², R=an(n+1)(2n+1)/6',
  'n≥1。将相邻立方之差展开后求和。|For n≥1 sum successive differences of cubes and rearrange.',
  A,
  (a, i) => a * (i + 1) ** 2,
  (a, n) => (a * n * (n + 1) * (2 * n + 1)) / 6,
)
series(
  '3.1',
  '二项级数|Binomial expansion',
  'u₁=1, uₖ=k xᵏ⁻¹ (k≥2), R=(1−x)⁻²',
  '−1<x<1。对几何幂级数逐项求导。|For −1<x<1 differentiate the geometric series term by term.',
  param('x', 0.6, -0.9, 0.9),
  (x, i) => (i + 1) * x ** i,
  (x) => 1 / (1 - x) ** 2,
)
series(
  '3.6',
  '递推收敛|Affine recurrence',
  'u₁=1, uₖ₊₁=1+r uₖ, R=n/(1−r)−r(1−rⁿ)/(1−r)²',
  '−1<r<1。减去不动点得到等比数列，再求和。|For −1<r<1 subtract the fixed point to get geometric deviations and sum.',
  param('r', 0.5, -0.9, 0.9),
  (r, i) => {
    let y = 1
    while (i-- > 0) y = 1 + r * y
    return y
  },
  (r, n) => n / (1 - r) - (r * (1 - r ** n)) / (1 - r) ** 2,
)
const fact = (n) => (n > 1 ? n * fact(n - 1) : 1)
function mac(title, formula, f, term, p = X) {
  add(
    'F2.3',
    title,
    formula,
    '取前 n 个列出的项，系数由原点处各阶导数除以阶乘得到。常数项乘因子为 1。|Use the first n displayed terms. Divide derivatives at zero by the corresponding factorials. The constant term uses a factor of 1.',
    [p, N],
    (x, n) => {
      const poly = (t) => sum(n, (i) => term(t, i)),
        l = p[2],
        r = p[3]
      return chart(
        { f: f(x), P: poly(x), '|Δ|': abs(poly(x) - f(x)) },
        curve(f, l, r),
        curve(poly, l, r, 1),
        dot(x, f(x)),
        dot(x, poly(x), 1),
      )
    },
    true,
  )
}
mac('指数展开|Exponential series', 'eˣ=Σ xᵏ/k!  (ℝ, k≥0)', exp, (x, k) => x ** k / fact(k))
mac(
  '正弦展开|Sine series',
  'sin x=Σ (−1)ᵏ x²ᵏ⁺¹/(2k+1)!  (ℝ, k≥0)',
  sin,
  (x, k) => ((-1) ** k * x ** (2 * k + 1)) / fact(2 * k + 1),
)
mac(
  '余弦展开|Cosine series',
  'cos x=Σ (−1)ᵏ x²ᵏ/(2k)!  (ℝ, k≥0)',
  cos,
  (x, k) => ((-1) ** k * x ** (2 * k)) / fact(2 * k),
)
mac(
  '对数展开|Logarithmic series',
  'ln(1+x)=Σ (−1)ᵏ xᵏ⁺¹/(k+1)  (−1<x<1, k≥0)',
  Math.log1p,
  (x, k) => ((-1) ** k * x ** (k + 1)) / (k + 1),
  param('x', 0.8, -0.9, 0.9),
)

group++
function ode(code, title, formula, why, rate, solution, second = false) {
  add(
    code,
    title,
    formula,
    why,
    [param('y₀', 1.4, 0.1, 2), param('k', 1, 0.2, 2), param('n', 16, 4, 100, 1)],
    (a, k, n) => {
      const f = (x) => solution(a, k, x),
        h = 2 / n,
        field = [],
        points = [[0, a]]
      let y = a,
        v = 0
      for (let i = 0; i < n; i++) {
        const m = rate(k, i * h, y, v)
        if (second) {
          y += h * v
          v += h * m
        } else y += h * m
        points.push([(i + 1) * h, y])
      }
      if (!second) {
        const top = Math.max(1, ...points.map((p) => p[1]), f(2))
        for (let i = 0; i <= 16; i++)
          for (let j = 0; j <= 10; j++) {
            const x = i / 8,
              Y = (top * j) / 10,
              m = rate(k, x, Y),
              d = 0.04 / hypot(1, (m / top) * 2)
            field.push(
              path(
                [
                  [x - d, Y - m * d],
                  [x + d, Y + m * d],
                ],
                3,
              ),
            )
          }
      }
      return chart(
        { 'y(2)': f(2), Euler: y, '|Δ|': abs(y - f(2)) },
        ...field,
        curve(f, 0, 2),
        path(points, 1, 'dots'),
      )
    },
  )
}
ode(
  '3.8',
  '指数增长|Growth',
  'y′=ky, y=y₀eᵏˣ',
  'y₀>0。分离变量积分得 ln(y/y₀)=kx。|For y₀>0 separate variables and integrate to ln(y/y₀)=kx.',
  (k, x, y) => k * y,
  (a, k, x) => a * exp(k * x),
)
ode(
  '3.8',
  '冷却|Cooling',
  'y′=k(1−y), y=1+(y₀−1)e⁻ᵏˣ',
  'k>0。相对环境温度 1 的偏差指数衰减。|For k>0 deviations from ambient temperature 1 decay exponentially.',
  (k, x, y) => k * (1 - y),
  (a, k, x) => 1 + (a - 1) * exp(-k * x),
)
ode(
  '3.8',
  '饱和增长|Logistic',
  'y′=ky(1−y/2), y=2/[1+(2/y₀−1)e⁻ᵏˣ]',
  '0<y₀<2 时分离变量，用部分分式积分。另验 y₀=2 时恒有 y=2。|For 0<y₀<2 separate and use partial fractions. For y₀=2 verify the constant solution y=2 separately.',
  (k, x, y) => k * y * (1 - y / 2),
  (a, k, x) => 2 / (1 + (2 / a - 1) * exp(-k * x)),
)
ode(
  'F2.6',
  '积分因子|Integrating factor',
  'y′+ky=x, y=x/k−1/k²+(y₀+1/k²)e⁻ᵏˣ',
  'k>0。乘 eᵏˣ 后左边成为乘积的导数。|For k>0 multiply by eᵏˣ to form a product derivative.',
  (k, x, y) => x - k * y,
  (a, k, x) => x / k - 1 / k ** 2 + (a + 1 / k ** 2) * exp(-k * x),
)
ode(
  'F2.6',
  '简谐振动|Oscillator',
  'y″=−k²y, y=y₀cos(kx)',
  'y′(0)=0。特征根 ±ki。显式欧拉法会放大振幅。|y′(0)=0. Roots ±ki. Explicit Euler amplifies oscillations.',
  (k, x, y) => -k * k * y,
  (a, k, x) => a * cos(k * x),
  true,
)
ode(
  'F2.6',
  '临界阻尼|Critical damping',
  'y″+2ky′+k²y=0, y=y₀(1+kx)e⁻ᵏˣ',
  'y′(0)=0。重根 −k 产生第二个解 xe⁻ᵏˣ。|y′(0)=0. A repeated root −k gives a second solution xe⁻ᵏˣ.',
  (k, x, y, v) => -k * k * y - 2 * k * v,
  (a, k, x) => a * (1 + k * x) * exp(-k * x),
  true,
)

group++
const angle = param('θ / rad', 0.9, -3.14, 3.14, 0.01)
function matrix(title, formula, why, p, f, code = 'F1.4') {
  add(code, title, formula, why, p, (...args) => {
    const [a, b, c, d] = f(...args),
      q = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      det = a * d - b * c
    return chart(
      { det, '|det|': abs(det), tr: a + d },
      path(q, 1),
      path(
        q.map(([x, y]) => [a * x + b * y, c * x + d * y]),
        0,
        'fill',
      ),
      arrow(a, c),
      arrow(b, d, 2),
    )
  })
}
matrix(
  '平面旋转|Rotation',
  '[cos θ, −sin θ; sin θ, cos θ]',
  '弧度。基向量逆时针旋转 θ，单位方形面积不变。|Rotate basis vectors anticlockwise by θ radians. Area stays fixed.',
  [angle],
  (t) => [cos(t), -sin(t), sin(t), cos(t)],
)
matrix(
  '错切|Shear',
  '[1, a; 0, 1]',
  '实数 a。各水平截面平移 ay，行列式为 1。|For real a shift each horizontal slice by ay. Determinant is 1.',
  [param('a', 1)],
  (a) => [1, a, 0, 1],
)
matrix(
  '镜像|Reflection',
  '[cos 2θ, sin 2θ; sin 2θ, −cos 2θ]',
  '反射轴与 x 轴夹角 θ 弧度，定向翻转。|Reflect in a line at θ radians to x, reversing orientation.',
  [angle],
  (t) => [cos(2 * t), sin(2 * t), sin(2 * t), -cos(2 * t)],
)
matrix(
  '逆矩阵|Inverse',
  '[a, 1; 0, 1]⁻¹=[1/a, −1/a; 0, 1]',
  'a≠0。逆变换依次撤销错切及伸缩。|For a≠0 undo shear then scaling.',
  [A],
  (a) => [1 / a, -1 / a, 0, 1],
)
matrix(
  '特征方向|Eigendirections',
  'diag(a,b)ᵏ=diag(aᵏ,bᵏ)',
  '正整数 k。两个基向量分别按特征值反复缩放。|For positive integer k each basis vector scales repeatedly by its eigenvalue.',
  [param('a', 1.2, -1.3, 1.3), param('b', -0.8, -1.3, 1.3), param('k', 3, 1, 6, 1)],
  (a, b, k) => [a ** k, 0, 0, b ** k],
  'F2.2',
)
add(
  '3.7',
  '数量积与投影|Dot product',
  'u=(a,0), v=(x,1), u·v=ax',
  'a>0。投影为 v 在 u 方向的有符号分量。|For a>0 project v onto the direction of u.',
  [A, X],
  (a, x) =>
    chart(
      { 'u·v': a * x, proj: x },
      arrow(a, 0),
      arrow(x, 1, 1),
      path(
        [
          [x, 1],
          [x, 0],
        ],
        2,
      ),
    ),
)
add(
  'F1.6',
  '向量积|Cross product',
  'u=(a,0,0), v=(1,b,0), u×v=(0,0,ab)',
  '在 xy 平面。平行四边形面积为向量积的模。|In the xy plane the magnitude of the cross product gives the parallelogram area.',
  [A, param('b', 1)],
  (a, b) =>
    chart(
      { z: a * b, A: abs(a * b) },
      path(
        [
          [0, 0],
          [a, 0],
          [a + 1, b],
          [1, b],
          [0, 0],
        ],
        0,
        'fill',
      ),
      arrow(a, 0),
      arrow(1, b, 1),
    ),
)
add(
  'F1.6',
  '点到平面|Point to plane',
  'P=(x,y,0), Π: x+y=1, d=|x+y−1|/√2',
  '图示 z=0 截面。沿单位法向量投影得到距离。|Section z=0. Project displacement onto the unit normal.',
  [X, param('y', 2)],
  (x, y) => {
    const k = (x + y - 1) / 2
    return chart(
      { d: abs(k) * sqrt(2) },
      curve((t) => 1 - t, -2, 3),
      dot(x, y, 1),
      path(
        [
          [x, y],
          [x - k, y - k],
        ],
        2,
      ),
    )
  },
)

group++
const unit = curveParam((t) => [cos(t), sin(t)])
function curveParam(f) {
  return path(
    seq(161, (i) => f((P * i) / 80)),
    3,
  )
}
function complex(code, title, formula, why, op) {
  add(code, title, formula, why, [A, angle], (a, t) => {
    const x = a * cos(t),
      y = a * sin(t),
      [u, v] = op(x, y)
    return chart({ 'Re w': u, 'Im w': v, '|w|': hypot(u, v) }, unit, arrow(x, y), arrow(u, v, 1))
  })
}
complex(
  '3.9',
  '共轭|Conjugate',
  'z=aeⁱᶿ, w=conj z',
  'a>0。关于实轴反射，虚部反号。|For a>0 reflect across the real axis, negating the imaginary part.',
  (x, y) => [x, -y],
)
complex(
  '3.9',
  '乘以虚数单位|Multiply by i',
  'z=aeⁱᶿ, w=iz',
  'a>0。乘 i 是逆时针旋转 π/2。|For a>0 multiplication by i rotates by π/2 anticlockwise.',
  (x, y) => [-y, x],
)
complex(
  '3.9',
  '倒数|Reciprocal',
  'z=aeⁱᶿ, w=1/z',
  'a>0。共轭后除以模的平方。|For a>0 divide the conjugate by squared modulus.',
  (x, y) => [x / (x * x + y * y), -y / (x * x + y * y)],
)
complex(
  'F2.5',
  '平方映射|Squaring',
  'z=aeⁱᶿ, w=z²',
  'a>0。模平方，辐角加倍后按 2π 取模。|For a>0 square the modulus and double the argument modulo 2π.',
  (x, y) => [x * x - y * y, 2 * x * y],
)
add(
  'F2.5',
  '单位根|Roots of unity',
  'zⁿ=1, zₖ=exp(2πik/n)',
  'n≥2。取 k=0,…,n−1，辐角等距分布。|For n≥2, k=0,…,n−1 gives equally spaced arguments.',
  [param('n', 5, 2, 16, 1)],
  (n) =>
    chart(
      { Δθ: (2 * P) / n, '|1−z₁|': 2 * sin(P / n) },
      unit,
      path(
        seq(n + 1, (i) => [cos((i * 2 * P) / n), sin((i * 2 * P) / n)]),
        0,
        'dots',
      ),
    ),
)

group++
const M = param('m / kg', 2, 1, 5),
  U = param('u / m·s⁻¹', 8, 1, 15),
  T = param('t / s', 2, 0, 4),
  G = 10
add(
  '4.2',
  '匀加速位移|Displacement',
  's=ut+at²/2, v=u+at',
  '加速度恒定，初始位移为零。积分速度得到位移。|Constant acceleration, s(0)=0. Integrate velocity.',
  [T, U, param('a', -2, -5, 5)],
  (t, u, a) => {
    const f = (x) => u * x + (a * x * x) / 2
    return chart({ s: f(t), v: u + a * t }, curve(f, 0, 4), dot(t, f(t)))
  },
  true,
)
add(
  'F3.1',
  '抛体运动|Projectile',
  'y=x tan θ−gx²/(2u²cos²θ)',
  '无空气阻力，同高度落地。消去时间得轨迹，g=10。|No drag, level landing. Eliminate time, g=10.',
  [U, param('θ / rad', 0.7, 0.1, 1.5, 0.01)],
  (u, t) => {
    const R = (u * u * sin(2 * t)) / G,
      H = (u * sin(t)) ** 2 / (2 * G)
    return chart(
      { R, H },
      curve((x) => x * tan(t) - (G * x * x) / (2 * (u * cos(t)) ** 2), 0, R),
      dot(R / 2, H),
    )
  },
)
add(
  '4.4',
  '光滑斜面|Smooth incline',
  'a=g sin θ, N=mg cos θ',
  'g=10。绿为重力，蓝为支持力，橙为合力。|g=10. Green weight, blue reaction, orange resultant.',
  [M, param('θ / rad', 0.5, 0, 1.5, 0.01)],
  (m, t) => {
    const w = m * G,
      n = w * cos(t)
    return chart(
      { a: G * sin(t), N: n },
      arrow(0, -w),
      arrow(-n * sin(t), n * cos(t), 1),
      arrow(-n * sin(t), -w + n * cos(t), 2),
    )
  },
)
add(
  '4.1',
  '力的平衡|Equilibrium',
  'F₁=(a,0), F₂=(cos θ,sin θ), F₃=−(F₁+F₂)',
  '质点静止。两个给定力之和由橙色力抵消。|Particle at rest. Orange force cancels the two given forces.',
  [A, angle],
  (a, t) =>
    chart(
      { '|F₃|': hypot(a + cos(t), sin(t)) },
      arrow(a, 0),
      arrow(cos(t), sin(t), 1),
      arrow(-a - cos(t), -sin(t), 2),
    ),
)
add(
  '4.5',
  '动能|Kinetic energy',
  'K=mv²/2',
  '恒质量。由 F=ma 和 a=v dv/dx 积分求功。|Constant mass. Integrate work with F=ma and a=v dv/dx.',
  [param('v', 8, 0, 15), M],
  (v, m) =>
    chart(
      { K: (m * v * v) / 2 },
      curve((x) => (m * x * x) / 2, 0, 15),
      dot(v, (m * v * v) / 2),
    ),
  true,
)
add(
  '4.5',
  '恒力功率|Power',
  'P=Fv cos θ',
  '力和速度夹角为 θ。只有沿运动方向的分量做功。|Angle θ between force and velocity. Only the parallel component does work.',
  [angle, param('F', 4, 1, 10), U],
  (t, f, u) =>
    chart(
      { P: f * u * cos(t) },
      curve((x) => f * u * cos(x), -P, P),
      dot(t, f * u * cos(t)),
    ),
  true,
)
add(
  'F3.2',
  '杆的支反力|Beam reactions',
  'Rᴮ=Wx/L, Rᴬ=W−Rᴮ',
  '无重简支杆，L=4。对 A 取矩，再平衡竖直力。|Light simply supported beam, L=4. Take moments about A then balance vertical forces.',
  [param('x', 1, 0, 4), param('W', 4, 1, 8)],
  (x, w) =>
    chart(
      { A: w * (1 - x / 4), B: (w * x) / 4 },
      path([
        [0, 0],
        [4, 0],
      ]),
      arrow(0, w * (1 - x / 4), 1),
      path(
        [
          [4, 0],
          [4, (w * x) / 4],
        ],
        1,
        'arrow',
      ),
      path(
        [
          [x, 0],
          [x, -w],
        ],
        2,
        'arrow',
      ),
    ),
  true,
)
add(
  'F3.3',
  '圆周运动|Circular motion',
  'a=v²/r, F=mv²/r',
  '匀速圆周运动。蓝为单位切向，橙为单位向心方向。|Uniform speed. Blue unit tangent and orange unit inward direction.',
  [angle, M, U, param('r', 2, 1, 3)],
  (t, m, v, r) => {
    const x = r * cos(t),
      y = r * sin(t)
    return chart(
      { a: (v * v) / r, F: (m * v * v) / r },
      curveParam((s) => [r * cos(s), r * sin(s)]),
      dot(x, y),
      path(
        [
          [x, y],
          [x - sin(t), y + cos(t)],
        ],
        1,
        'arrow',
      ),
      path(
        [
          [x, y],
          [x - cos(t), y - sin(t)],
        ],
        2,
        'arrow',
      ),
    )
  },
)
add(
  'F3.4',
  '弹性势能|Elastic energy',
  '|F|=kx, E=kx²/2',
  '理想弹簧在比例限度内。F 显示力的大小，伸长时回复力指向原长位置。力的大小与伸长图下的面积给出能量。|Ideal spring in the linear regime. F displays magnitude. The restoring force opposes extension. The area under the magnitude versus extension graph gives energy.',
  [param('x', 1, 0, 2), param('k', 10, 1, 30)],
  (x, k) =>
    chart(
      { E: (k * x * x) / 2, F: k * x },
      path(
        [
          [0, 0],
          [x, 0],
          [x, k * x],
        ],
        1,
        'fill',
      ),
      curve((t) => k * t, 0, 2),
      dot(x, k * x),
    ),
  true,
)
add(
  'F3.5',
  '线性阻力|Linear drag',
  'mv′=−kv, v=u exp(−kt/m)',
  '只有阻力。分离变量积分后代入初速。|Only drag acts. Separate variables and apply initial speed.',
  [T, M, U, param('k', 1, 0.2, 3)],
  (t, m, u, k) => {
    const f = (x) => u * exp((-k * x) / m)
    return chart({ v: f(t), F: -k * f(t) }, curve(f, 0, 4), dot(t, f(t)))
  },
  true,
)
add(
  'F3.6',
  '一维碰撞|Direct impact',
  'mv₁+v₂=mu, v₂−v₁=eu',
  '光滑球，第二球质量 1，初速 0。联立动量守恒与恢复定律。图示碰后速度随 e 变化。|Smooth spheres, second mass 1 initially at rest. Solve momentum and restitution. Plot outgoing speeds vs e.',
  [param('e', 0.6, 0, 1, 0.01), M, U],
  (e, m, u) => {
    const f = (x) => ((m - x) * u) / (m + 1),
      g = (x) => (m * (1 + x) * u) / (m + 1)
    return chart(
      { 'v₁': f(e), 'v₂': g(e), ΔK: (m * f(e) ** 2 + g(e) ** 2 - m * u * u) / 2 },
      curve(f, 0, 1),
      curve(g, 0, 1, 1),
      dot(e, f(e)),
      dot(e, g(e), 1),
    )
  },
  true,
)
