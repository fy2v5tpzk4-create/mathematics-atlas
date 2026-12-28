import { rounded } from './learnGrade.js'
// Each parameter pair occurs once per template. Standard units are SI unless given.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
export function bank(lang = 'zh') {
  const out = [],
    t = (cn, en) => (lang === 'zh' ? cn : en)
  for (let k = 0; k < 30; k++) {
    const a = 2 + (k % 6),
      b = 3 + Math.floor(k / 6),
      n = k + 3
    function q(topic, level, title, question, hint, working, num, den = 1, unit = '', sf = 0) {
      const family = out.length - start,
        id = 30 * family + k
      const course = ['0580', '9709', '9231'][Math.floor(family / 12)]
      const module = course === '0580' ? (topic[0] === 'C' ? 'Core' : 'Extended') : 'P' + topic[0]
      if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den) || den <= 0) throw Error(topic)
      const g = gcd(num, den)
      const result = sf ? rounded(num, den, sf) : g === den ? String(num / den) : num / g + '/' + den / g
      const answer = result + (unit ? ' ' + unit : '')
      out.push({
        id,
        family,
        k,
        course,
        module,
        topic,
        level,
        title,
        marks: level,
        question:
          question +
          (unit ? t('（单位 ' + unit + '）', ' (in ' + unit + ')') : '') +
          (sf ? t('，保留 ' + sf + ' 位有效数字。', ' Give ' + sf + ' significant figures.') : ''),
        hint,
        steps: working + '\n' + (sf ? '≈ ' : '= ') + answer,
        answer,
        num,
        den,
        unit,
        sf,
      })
    }
    // Discover one family at a time below and reorder after generation.
    const start = out.length
    q(
      'C1.6',
      1,
      t('分数加法', 'Fraction addition'),
      '1/' + a + ' + 2/' + b + ' = ?',
      t('用两个分母之积通分。', 'Use the product of denominators.'),
      '(' + b + ' + ' + 2 * a + ')/' + a * b,
      b + 2 * a,
      a * b,
    )
    q(
      'C1.13',
      1,
      t('百分比', 'Percentage change'),
      t(
        '原价 ' + 100 * a + ' 元，降价 ' + (10 + b) + '% 后的价格是多少？',
        'An item costs ' + 100 * a + ' yuan. Find its price after a ' + (10 + b) + '% discount.',
      ),
      t('原价乘以剩余比例。', 'Multiply by the proportion retained.'),
      100 * a + ' × (100 − ' + (10 + b) + ')/100',
      a * (90 - b),
      1,
      'CNY',
    )
    q(
      'C2.5',
      1,
      t('一次方程', 'Linear equations'),
      a + 'x + ' + b + ' = ' + (a * n + b) + t('，求 x。', '. Find x.'),
      t('先减去常数项，再除以正系数。', 'Subtract the constant and divide by the positive coefficient.'),
      a + 'x = ' + a * n + '\nx = ' + a * n + '/' + a,
      n,
    )
    q(
      'C2.7',
      2,
      t('等差数列', 'Arithmetic sequences'),
      t(
        '等差数列首项为 ' + a + '，公差为 ' + b + '。求第 10 项。',
        'An arithmetic sequence starts at ' + a + ' and has common difference ' + b + '. Find term 10.',
      ),
      'uₙ = u₁ + (n−1)d',
      'u₁₀ = ' + a + ' + 9 × ' + b,
      a + 9 * b,
    )
    q(
      'C3.3',
      1,
      t('斜率', 'Gradient'),
      t('求过两点的直线斜率', 'Find the gradient through') + ' (1, 2), (' + (a + 1) + ', ' + (b + 2) + ').',
      'm = Δy/Δx, Δx ≠ 0',
      'm = (' + (b + 2) + ' − 2)/(' + (a + 1) + ' − 1)',
      b,
      a,
    )
    q(
      'C4.6',
      1,
      t('三角形内角', 'Triangle angles'),
      t(
        '三角形的两个内角如下，求第三个内角。',
        'Two interior angles of a triangle are shown. Find the third.',
      ) +
        ' ' +
        10 * a +
        '°, ' +
        (10 * b + 5) +
        '°',
      'α + β + γ = 180°',
      'γ = 180° − ' + 10 * a + '° − ' + (10 * b + 5) + '°',
      175 - 10 * (a + b),
      1,
      '°',
    )
    q(
      'C5.2',
      2,
      t('梯形面积', 'Trapezium area'),
      t(
        '梯形两平行边分别长 ' + a + ' cm 和 ' + (b + 6) + ' cm，高 5 cm。求面积。',
        'A trapezium has parallel sides ' + a + ' cm and ' + (b + 6) + ' cm with height 5 cm. Find its area.',
      ),
      'A = (p+q)h/2',
      'A = (' + a + ' + ' + (b + 6) + ') × 5/2',
      5 * (a + b + 6),
      2,
      'cm²',
    )
    q(
      'E2.13',
      2,
      t('复合函数', 'Function composition'),
      'f(x) = ' + a + 'x + 1, g(x) = x² + ' + b + '. f(g(2)) = ?',
      t('先求内层函数的值。', 'Evaluate the inner function first.'),
      'g(2) = 4 + ' + b + ' = ' + (4 + b) + '\nf(g(2)) = ' + a + ' × ' + (4 + b) + ' + 1',
      a * (4 + b) + 1,
    )
    q(
      'E3.7',
      2,
      t('垂线', 'Perpendiculars'),
      t('求与此直线垂直的直线斜率。', 'Find the gradient of a line perpendicular to') +
        ' y = (' +
        a +
        '/' +
        b +
        ')x + 3.',
      'm₁m₂ = −1',
      'm₂ = −1 ÷ (' + a + '/' + b + ')',
      -b,
      a,
    )
    q(
      'E7.2',
      2,
      t('向量', 'Vectors'),
      'u = (' +
        a +
        ', 1), v = (' +
        b +
        ', 2). ' +
        t('求 3u − v 的第一分量。', 'Find the first component of 3u − v.'),
      t('逐分量运算。', 'Work component by component.'),
      '(3u − v)₁ = 3 × ' + a + ' − ' + b,
      3 * a - b,
    )
    q(
      'E8.4',
      3,
      t('无放回抽样', 'Without replacement'),
      t(
        '袋中仅有 ' +
          a +
          ' 个红球和 ' +
          b +
          ' 个蓝球。随机无放回抽两球，已知第一球是红色，求第二球也是红色的概率。',
        'A bag contains only ' +
          a +
          ' red and ' +
          b +
          ' blue balls. Draw two at random without replacement. Given red first, find the probability of red second.',
      ),
      t('移去一个红球后重新计数。', 'Count after removing one red ball.'),
      t('剩余红球数 ÷ 剩余球数', 'Red left ÷ total left') + ' = (' + a + ' − 1)/(' + (a + b) + ' − 1)',
      a - 1,
      a + b - 1,
    )
    q(
      'C9.3',
      2,
      t('平均数', 'Arithmetic mean'),
      t('求下列数据的平均数', 'Find the mean of') +
        ' ' +
        a +
        ', ' +
        (b + 8) +
        ', ' +
        40 +
        ', ' +
        (n + 42) +
        '.',
      'x̄ = Σx/N',
      'Σx = ' + (a + b + n + 90) + '\nx̄ = ' + (a + b + n + 90) + '/4',
      a + b + n + 90,
      4,
    )
    q(
      '1.1',
      2,
      t('配方', 'Completing the square'),
      t('求函数的最小值', 'Find the minimum value of') + ' y = x² − ' + 2 * a + 'x + ' + b + ', x ∈ ℝ.',
      '(x−a)² ≥ 0',
      'y = (x − ' + a + ')² + ' + b + ' − ' + a * a + '\ny(' + a + ') = ' + b + ' − ' + a * a,
      b - a * a,
    )
    q(
      '1.7',
      2,
      t('切线斜率', 'Tangent gradient'),
      'y = ' + a + 'x³ − ' + b + 'x. ' + t('求 x = 2 处的切线斜率。', 'Find the tangent gradient at x = 2.'),
      'd(xⁿ)/dx = nxⁿ⁻¹',
      'dy/dx = ' + 3 * a + 'x² − ' + b + '\ny′(2) = ' + 3 * a + ' × 4 − ' + b,
      12 * a - b,
    )
    q(
      '1.8',
      2,
      t('定积分', 'Definite integrals'),
      '∫₀² (' + a + 'x² + ' + b + ') dx = ?',
      '∫x² dx = x³/3 + C',
      '[' + a + 'x³/3 + ' + b + 'x]₀² = ' + 8 * a + '/3 + ' + 2 * b,
      8 * a + 6 * b,
      3,
    )
    q(
      '2.2',
      2,
      t('对数', 'Logarithms'),
      'ln(' + a + 'x) = ln(' + b + '). ' + t('求实数 x。', 'Solve for real x.'),
      t('正数上 ln 为一一函数。', 'ln is one-to-one on positive numbers.'),
      'x > 0, ' + a + 'x = ' + b + '\nx = ' + b + ' ÷ ' + a,
      b,
      a,
    )
    q(
      '3.7',
      2,
      t('数量积', 'Scalar product'),
      'u = (' + a + ', 3, −1), v = (4, ' + b + ', 2). u · v = ?',
      'u · v = Σuᵢvᵢ',
      'u · v = 4 × ' + a + ' + 3 × ' + b + ' − 2',
      4 * a + 3 * b - 2,
    )
    q(
      '3.9',
      2,
      t('复乘积', 'Complex multiplication'),
      'Im[(' + a + ' + 2i)(' + b + ' − 3i)] = ?',
      'i² = −1',
      'z = ' + (a * b + 6) + ' + (' + 2 * b + ' − ' + 3 * a + ')i\nIm z = ' + 2 * b + ' − ' + 3 * a,
      2 * b - 3 * a,
    )
    q(
      '4.2',
      2,
      t('匀加速', 'Constant acceleration'),
      t(
        '直线运动初速度为 ' + a + ' m/s，恒定加速度为 ' + b + ' m/s²。求 4 s 内的位移。',
        'In rectilinear motion u = ' +
          a +
          ' m/s and constant acceleration is ' +
          b +
          ' m/s². Find the displacement in 4 s.',
      ),
      's = ut + at²/2',
      's = ' + a + ' × 4 + ' + b + ' × 16/2',
      4 * a + 8 * b,
      1,
      'm',
    )
    q(
      '4.5',
      2,
      t('动能', 'Kinetic energy'),
      t(
        '质量 ' + a + ' kg 的质点速率为 ' + b + ' m/s，求动能。',
        'A particle of mass ' + a + ' kg moves at ' + b + ' m/s. Find its kinetic energy.',
      ),
      'K = mv²/2',
      'K = ' + a + ' × ' + b + '²/2',
      a * b * b,
      2,
      'J',
    )
    q(
      '5.2',
      2,
      t('组合', 'Combinations'),
      t(
        '从 ' + (n + 4) + ' 人中任选三人，不分顺序。共有多少种选法？',
        'How many unordered teams of three can be chosen from ' + (n + 4) + ' people?',
      ),
      'C(r,3) = r(r−1)(r−2)/3!',
      'C(' + (n + 4) + ',3) = ' + (n + 4) + ' × ' + (n + 3) + ' × ' + (n + 2) + '/6',
      (n + 4) * (n + 3) * (n + 2),
      6,
    )
    q(
      '5.4',
      2,
      t('二项分布', 'Binomial law'),
      'X ~ Bin(' + (a + 5) + ', 1/' + b + '). Var(X) = ?',
      'Var(X) = np(1−p)',
      'Var(X) = ' + (a + 5) + ' × (1/' + b + ') × (' + (b - 1) + '/' + b + ')',
      (a + 5) * (b - 1),
      b * b,
    )
    q(
      '6.2',
      3,
      t('独立变量', 'Independent variables'),
      t('X 与 Y 独立。', 'X and Y are independent. ') +
        'Var(X) = ' +
        a +
        ', Var(Y) = ' +
        b +
        '. Var(2X−3Y) = ?',
      'Var(cX+dY) = c²Var(X) + d²Var(Y) + 2cd Cov(X,Y)',
      'Cov(X,Y) = 0\nVar(2X−3Y) = 4 × ' + a + ' + 9 × ' + b,
      4 * a + 9 * b,
    )
    q(
      '6.4',
      3,
      t('样本均值', 'Sample mean'),
      t(
        '独立同分布样本大小为 ' + (n + 9) + '，总体方差为 ' + a + '。求样本均值的方差。',
        'An i.i.d. sample of size ' +
          (n + 9) +
          ' has population variance ' +
          a +
          '. Find the variance of the sample mean.',
      ),
      'Var(ΣXᵢ) = Nσ²',
      'Var(X̄) = Nσ²/N² = ' + a + ' ÷ ' + (n + 9),
      a,
      n + 9,
    )
    q(
      '1.1',
      2,
      t('韦达公式', 'Viète relations'),
      'x³ − ' +
        a +
        'x² + 2x − ' +
        b +
        ' = 0. ' +
        t(
          '求全部三个复根的平方和（按重数计）。',
          'Find the sum of squares of the three complex roots, counting multiplicity.',
        ),
      'Σr² = (Σr)² − 2Σᵢ<ⱼ rᵢrⱼ',
      'Σr = ' + a + ', Σᵢ<ⱼ rᵢrⱼ = 2\nΣr² = ' + a + '² − 4',
      a * a - 4,
    )
    q(
      '1.3',
      2,
      t('平方和', 'Sums of squares'),
      t('求和，k 从 1 至 ' + n + '。', 'Sum from k = 1 through ' + n + '. ') + ' Σ ' + a + 'k²',
      'Σk² = n(n+1)(2n+1)/6',
      'Σ ' + a + 'k² = ' + a + ' × ' + n + ' × ' + (n + 1) + ' × ' + (2 * n + 1) + '/6',
      a * n * (n + 1) * (2 * n + 1),
      6,
    )
    q(
      '1.4',
      2,
      t('矩阵', 'Matrices'),
      'A = [[' + a + ', 2], [1, ' + b + ']]. ' + t('求 A⁻¹ 左上角元素。', 'Find the top-left entry of A⁻¹.'),
      'A⁻¹ = adj(A)/det(A), det(A) ≠ 0',
      'det(A) = ' + (a * b - 2) + ' ≠ 0\n(A⁻¹)₁₁ = ' + b + ' ÷ ' + (a * b - 2),
      b,
      a * b - 2,
    )
    q(
      '1.6',
      2,
      t('向量积', 'Vector product'),
      'u = (1, ' +
        a +
        ', 2), v = (3, 4, ' +
        b +
        '). ' +
        t('求 u × v 的第一分量。', 'Find the first component of u × v.'),
      '(u × v)₁ = u₂v₃ − u₃v₂',
      '(u × v)₁ = ' + a + ' × ' + b + ' − 2 × 4',
      a * b - 8,
    )
    q(
      '2.1',
      2,
      t('双曲函数', 'Hyperbolic functions'),
      'x = ln(' + (a + b * n) + '). cosh(x) = ?',
      'cosh x = (eˣ + e⁻ˣ)/2',
      'eˣ = ' + (a + b * n) + '\ncosh x = (' + (a + b * n) + ' + 1/' + (a + b * n) + ')/2',
      (a + b * n) ** 2 + 1,
      2 * (a + b * n),
    )
    q(
      '2.3',
      3,
      t('麦克劳林展开', 'Maclaurin series'),
      'f(x) = ' +
        a +
        ' exp(' +
        b +
        'x). ' +
        t('求麦克劳林展开中 x³ 的系数。', 'Find the coefficient of x³ in its Maclaurin series.'),
      'c₃ = f‴(0)/3!',
      'f‴(0) = ' + a + ' × ' + b + '³\nc₃ = ' + a * b ** 3 + ' ÷ 6',
      a * b ** 3,
      6,
    )
    q(
      '2.6',
      3,
      t('微分方程', 'Differential equations'),
      'y″ + ' + a + 'y′ + ' + b + 'y = 0, y(0) = 1, y′(0) = 2. y″(0) = ?',
      t('将初始条件代入原式。', 'Insert the initial data into the equation.'),
      'y″(0) = −' + a + ' × 2 − ' + b,
      -2 * a - b,
    )
    q(
      '3.1',
      2,
      t('抛体运动', 'Projectiles'),
      t(
        '忽略空气阻力，水平初速度 ' +
          a +
          ' m/s，竖直向上初速度 ' +
          b +
          ' m/s，g = 10 m/s²。求回到初始高度时的水平射程。',
        'With no drag, launch at horizontal speed ' +
          a +
          ' m/s and upward speed ' +
          b +
          ' m/s. Take g = 10 m/s². Find the horizontal range on return to launch height.',
      ),
      'y(t) = vᵧt − gt²/2, y(0) = 0',
      't(' + b + ' − 5t) = 0, t > 0\nt = ' + b + '/5\nR = ' + a + ' × ' + b + '/5',
      a * b,
      5,
      'm',
    )
    q(
      '3.3',
      2,
      t('圆周运动', 'Circular motion'),
      t(
        '半径 ' + a + ' m，匀速圆周运动的速率为 ' + b + ' m/s。求向心加速度大小。',
        'Uniform motion in a circle of radius ' +
          a +
          ' m has speed ' +
          b +
          ' m/s. Find the magnitude of centripetal acceleration.',
      ),
      'aᵣ = v²/r, r > 0',
      'aᵣ = ' + b + '² ÷ ' + a,
      b * b,
      a,
      'm/s²',
    )
    q(
      '3.4',
      3,
      t('弹性势能', 'Elastic energy'),
      t(
        '轻弹性绳自然长 ' + a + ' m，弹性模量 ' + b + ' N，伸长 1 m 且满足胡克定律。求储存的弹性势能。',
        'A light elastic string of natural length ' +
          a +
          ' m and modulus ' +
          b +
          ' N obeys Hooke’s law. Find its elastic energy at extension 1 m.',
      ),
      'T = λx/l, E = ∫₀ˣ T(s) ds',
      'E = λx²/(2l) = ' + b + ' × 1²/(2 × ' + a + ')',
      b,
      2 * a,
      'J',
      3,
    )
    q(
      '4.1',
      3,
      t('连续型期望', 'Continuous expectation'),
      t(
        'X 的密度在 0<x<1 上为 ' + a + 'x^' + (a - 1) + '，其他地方为零。求 E(X^' + b + ')。',
        'X has density ' + a + 'x^' + (a - 1) + ' on 0<x<1 and zero elsewhere. Find E(X^' + b + ').',
      ),
      'E[g(X)] = ∫ g(x)f(x) dx',
      'E(X^' +
        b +
        ') = ∫₀¹ ' +
        a +
        'x^' +
        (a + b - 1) +
        ' dx = [' +
        a +
        'x^' +
        (a + b) +
        '/(' +
        (a + b) +
        ')]₀¹',
      a,
      a + b,
    )
    q(
      '4.5',
      3,
      t('概率生成函数', 'Probability generating functions'),
      t('X 的概率生成函数如下。求 E(X)。', 'Find E(X) given its probability generating function. ') +
        'G(s) = (' +
        a +
        ' + s^' +
        b +
        ')/' +
        (a + 1) +
        '.',
      'E(X) = G′(1)',
      'G′(s) = ' + b + 's^' + (b - 1) + '/' + (a + 1) + '\nE(X) = ' + b + ' ÷ ' + (a + 1),
      b,
      a + 1,
    )
  }
  return out.sort((x, y) => x.id - y.id)
}
// Three sets of ten papers. Each contains two items per family, no item repeated, one third reserved for practice.
export const papers = Array.from({ length: 30 }, (_, p) =>
  Array.from({ length: 24 }, (_, i) => {
    const f = (5 * i) % 12,
      block = Math.floor(p / 10)
    return 30 * (block * 12 + f) + (((p % 10) + 7 * f + 10 * Math.floor(i / 12)) % 30)
  }),
)
