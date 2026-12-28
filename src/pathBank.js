import { fraction } from 'mathjs'
import { parabola } from './pathParabola.js'
import { tree } from './pathTree.js'
import { calculate } from './engine.js'
export const tracks = ['quad', 'prob']
export const pathName = (track, t) =>
  track === 'quad'
    ? t('二次函数图像与方程', 'Quadratic graphs & equations')
    : t('概率与树状图', 'Probability & tree diagrams')
export const courses = (key) =>
  key === 'quad'
    ? '0580 Extended · E2.5 / E2.11   ·   9709 · 1.1'
    : '0580 Extended · E8.3 / E8.4   ·   9709 · 5.3'
export const roundTitle = (i, t) =>
  [t('短练习', 'Practice'), t('换题再试', 'Try another'), t('独立小测', 'Independent quiz')][i]
const Q = (n, d) => fraction(n, d).toFraction()
function draw(seed, offset) {
  let z = Math.imul(seed ^ offset, 0x9e3779b1) >>> 0
  return (n) => {
    z = (Math.imul(z, 1664525) + 1013904223) >>> 0
    return Math.floor((z / 4294967296) * n)
  }
}
export function paper(track, seed, round, t = (z, e) => e) {
  if (
    !tracks.includes(track) ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 999999999 ||
    ![0, 1, 2].includes(round)
  )
    throw RangeError('parameters')
  const rand = draw(seed, track === 'quad' ? 18317 : 42199)
  return track === 'quad' ? quadratic(rand, round, t) : probability(rand, round, t)
}
const shift = (n) => (n === 0 ? '' : n > 0 ? ' + ' + n : ' − ' + -n)
function quadratic(rand, round, t) {
  const h = [-4, -3, -2, -1, 1, 2, 3, 4][(rand(8) + 3 * round) % 8]
  const a = [1, -1, 2, -2, 3, -3][(rand(6) + round) % 6]
  const m = 1 + ((rand(3) + round) % 3)
  const d = [2, 3, 5, 6, 7][(rand(5) + round) % 5]
  const k = -a * m * m,
    p = h - m,
    v = h + m
  const q = parabola({ a, h, k })
  const factor = '(x' + shift(-h) + ')'
  const diff = '(x' + shift(-p) + ')'
  const level = a * (d - m * m)
  const large = h + Math.sqrt(d)
  const surd = h + ' ± sqrt(' + d + ')'
  const fields = [
    {
      id: 'square',
      kind: 'poly',
      label: t(
        '写出与 f(x) 恒等的式子，试用配方法。',
        'Give an equivalent expression for f(x). Try completing the square.',
      ),
      answer: q.q,
      tip: t(
        '提取二次项系数后，把一次项系数的一半放入平方。',
        'Factor out the leading coefficient before halving the linear coefficient.',
      ),
      steps: `${q.expanded} = ${a}(x²${shift(-2 * h)}x${shift(h * h)})${shift(k)} = ${q.q}`,
    },
    {
      id: 'axis',
      label: t('对称轴 x = ?', 'Axis of symmetry x = ?'),
      answer: String(h),
      tip: t(
        '顶点的横坐标令平方项为零，注意括号中的符号。',
        'Set the squared term to zero and check the sign inside the brackets.',
      ),
      steps: `x = −b/(2a) = ${-q.b}/(${2 * a}) = ${h}   ·   V = (${h}, ${k})`,
    },
    {
      id: 'roots',
      kind: 'roots',
      label: t(
        '图像在 x 轴上有哪些横坐标？写出全部实根。',
        'Which x-values lie on the x-axis? Give all real roots.',
      ),
      answer: `${p}, ${v}`,
      tip: t('令纵坐标等于零。', 'Set the height equal to zero.'),
      steps: `f(x) = 0 ⇒ ${factor}² = ${m * m} ⇒ x = ${h} ± ${m}`,
    },
    {
      id: 'exclude',
      kind: 'exclude',
      label:
        t('对于', 'For') + ` f(x) / ${diff} = 0${t('，先填写禁值 x ≠ ?', ' give the excluded value x ≠ ?')}`,
      answer: String(p),
      tip: t(
        '先看原分母，不能把约分后的式子当成原式的定义域。',
        'Inspect the original denominator before cancelling any factors.',
      ),
      steps: `${diff} ≠ 0 ⇒ x ≠ ${p}`,
    },
    {
      id: 'valid',
      kind: 'roots',
      excluded: p,
      label: t('再写出这个分式方程的全部实根。', 'Now give all real roots of that rational equation.'),
      answer: String(v),
      tip: t('逐一排除原分母为零的候选。', 'Test each candidate in the original denominator.'),
      steps: `f(x) = ${a}${diff}(x${shift(-v)}) = 0, x ≠ ${p} ⇒ x = ${v}`,
    },
    {
      id: 'radicals',
      kind: 'roots',
      label:
        t('给出直线', 'Find all exact x-coordinates where') +
        ` y = ${level} ` +
        t('与图像交点的所有精确横坐标。', 'meets the graph.'),
      answer: surd,
      tip: t(
        '把直线的高度代入配方后的式子，保留根号。',
        'Substitute the height into the completed square and retain the radical.',
      ),
      steps: `f(x) = ${level} ⇒ ${factor}² = (${level} − (${k})) / (${a}) = ${d} ⇒ x = ${h} ± √${d}`,
    },
    {
      id: 'rounded',
      kind: 'decimal',
      label: t(
        '上一步较大的横坐标，四舍五入到 2 位小数。',
        'Round the larger x-coordinate above to 2 decimal places.',
      ),
      answer: large.toFixed(2),
      tip: t(
        '取加号的根，用第三位小数判断是否进位。',
        'Use the plus sign, then inspect the third decimal place.',
      ),
      steps: `${h} + √${d} ≈ ${large.toFixed(6)} ≈ ${large.toFixed(2)}`,
    },
  ]
  if (round === 2) {
    for (const [id, offset] of rand(2)
      ? [
          ['contact', 0],
          ['away', -1],
        ]
      : [
          ['away', -1],
          ['contact', 0],
        ]) {
      const height = k + a * offset
      fields.push({
        id,
        kind: 'roots',
        label: t('另求全部实根', 'Also find all real roots of') + ` f(x) = ${height}`,
        answer: offset === 0 ? String(h) : '∅',
        tip: t(
          '比较水平线与顶点，注意开口方向。',
          'Compare the horizontal line with the vertex and the opening direction.',
        ),
        steps:
          `${factor}² = ${offset} ⇒ ` +
          (offset === 0
            ? t('重根', 'double root') + ' x = ' + h
            : t('实数的平方不可能为负。', 'A real square cannot be negative.')),
      })
    }
  }
  // Independent exact solve, including the pole, before exposing generated data.
  if (
    calculate('(' + q.expr + ')/' + diff + '=0').value !== '{' + v + '}' ||
    q.exact !== '{' + p + ', ' + v + '}' ||
    !(large > h)
  )
    throw Error('quadratic verification')
  return {
    params: { a, h, k, m, d, level, p, v },
    intro: `f(x) = ${q.expanded}   ·   x ∈ ℝ`,
    note: t(
      '根用逗号分隔，也可以用 ±。重根写一次，无实根填 ∅。根式可用 sqrt(n)。',
      'Separate roots with commas or use ±. Give a repeated root once and enter ∅ for no real roots. Use sqrt(n) for radicals.',
    ),
    fields,
  }
}
function probability(rand, round, t) {
  const red = 2 + ((rand(6) + round) % 6),
    blue = 2 + ((rand(6) + 2 * round) % 6)
  const replace = !!((rand(2) + round) % 2)
  const { groups: g, branches: br, independent, total, next } = tree(red, blue, replace)
  const label = t('红', 'red'),
    blueLabel = t('蓝', 'blue')
  const conditional = Q(br.RR.num, next)
  const joint = Q(g.R.R, g.all.count)
  const fields = [
    {
      id: 'first',
      label: t('第一层，第一次抽到红球的概率。', 'First level • probability of drawing red first.'),
      answer: Q(red, total),
      tip: t('第一次抽取时袋中所有球都可能被抽中。', 'Count every ball available on the first draw.'),
      steps: `${red}/(${red}+${blue}) = ${red}/${total}`,
    },
    {
      id: 'branch',
      label: t(
        '沿第一次为红的分支，第二次为红的概率。',
        'On the red-first branch, what is the probability of red next?',
      ),
      answer: conditional,
      tip: t(
        '画出第一次抽红后的袋子，检查分子和分母是否都已更新。',
        'Draw the contents after red and check both counts.',
      ),
      mistake: [
        replace ? Q(red - 1, total - 1) : Q(red, total),
        t(
          '这里混淆了放回和不放回。检查第一次抽到的红球是否仍在袋中。',
          'Check replacement. Is the first red ball still in the bag?',
        ),
      ],
      steps:
        t('第一次为红后，', 'After red, ') +
        `${label} × ${br.RR.num}, ${blueLabel} × ${blue} ⇒ ${br.RR.num}/${next}`,
    },
    {
      id: 'joint',
      label: t('沿整条红→红路径，两次都为红的概率。', 'Whole red → red path • probability of two reds.'),
      answer: joint,
      tip: t('同一条路径上的两条边应相乘，不是相加。', 'Multiply the two branches along the same path.'),
      mistake: [
        conditional,
        t(
          '只用了第二层分支。请把到达它的概率也算进去。',
          'You used only the second branch. Include the probability of reaching it.',
        ),
      ],
      steps: `(${red}/${total}) × (${br.RR.num}/${next}) = ${joint}`,
    },
    {
      id: 'independent',
      kind: 'choice',
      label: t('“第一次为红”和“第二次为红”是否独立？', 'Are “red first” and “red second” independent?'),
      choices: [
        ['yes', t('独立', 'Independent')],
        ['no', t('不独立', 'Dependent')],
      ],
      answer: independent ? 'yes' : 'no',
      tip: t(
        '比较知道第一次颜色前后，第二次抽红的机会。',
        'Compare the chance of red second before and after learning the first colour.',
      ),
      steps:
        t(
          '第二次抽红的总体概率与已知第一次红时的概率比较',
          'Overall chance of red second compared with the red-first subgroup',
        ) + ` · ${red}/${total} ${independent ? '=' : '≠'} ${br.RR.num}/${next}`,
    },
  ]
  // Independent two-way frequency table: conditioning must change the reference population.
  const w = 2 + ((rand(6) + round) % 6),
    x = 1 + ((rand(5) + round * 2) % 5),
    y = w + 1 + ((rand(5) + round) % 5),
    z = x
  const count = w + x + y + z
  const group = w + x
  const table = [
    [t('学生人数', 'Students'), t('步行', 'Walk'), t('乘车', 'Ride')],
    [t('甲组', 'Group A'), w, x],
    [t('乙组', 'Group B'), y, z],
  ]
  fields.push(
    {
      id: 'base',
      startTable: true,
      label: t(
        '从甲组随机选一人，这次选择的条件组有多少人？',
        'One student is chosen at random from A. How large is the eligible group?',
      ),
      answer: String(group),
      tip: t('条件是属于甲组，只数这一行。', 'The condition selects A. Count that row only.'),
      mistake: [
        String(count),
        t('你数了总体，请先圈出满足条件的行。', 'That is the whole population. Mark the eligible row first.'),
      ],
      steps: `${w} + ${x} = ${group}`,
    },
    {
      id: 'group',
      label: t('这位甲组学生步行的概率，填精确值。', 'Exact probability that this group A student walks.'),
      answer: Q(w, group),
      tip: t(
        '分母是条件组人数，分子是其中步行的人数。',
        'Use the eligible group as denominator and the walkers in it as numerator.',
      ),
      mistake: [
        Q(w, count),
        t(
          '你用总体作了分母，算成了既属于甲组又步行的概率。',
          'The whole population denominator gives the joint event “in A and walks”.',
        ),
      ],
      steps: `${w}/(${w} + ${x}) = ${Q(w, group)}`,
    },
    {
      id: 'all',
      kind: 'decimal',
      label: t(
        '改为从两组全体随机选一人，求步行概率，保留 2 位小数。',
        'Now select from both groups. Give the probability of walking to 2 decimal places.',
      ),
      answer: roundRatio(w + y, count),
      tip: t(
        '条件改变了。分别加总步行人数和两组人数。',
        'The population changed. Sum both walking counts and both group sizes.',
      ),
      steps: `(${w}+${y}) / ${count} = ${Q(w + y, count)} ≈ ${roundRatio(w + y, count)}`,
    },
  )
  if (round === 2) {
    const n = 2 + rand(6)
    fields.push(
      {
        id: 'zero',
        label: t(
          `另一个袋子只有 1 红 ${n} 蓝，不放回。已知第一次红，第二次红的概率是多少？`,
          `A new bag contains 1 red and ${n} blue balls. Without replacement, given red first, what is the chance of red second?`,
        ),
        answer: '0',
        tip: t('条件已发生，请数剩余的红球。', 'The first event happened. Count red balls left.'),
        steps: `(1 − 1) / ${n} = 0`,
      },
      {
        id: 'empty',
        kind: 'choice',
        label: t(
          '若袋中起初只有蓝球，“已知第一次红，第二次红”的概率呢？',
          'If the bag initially contains only blue balls, what is the probability of red second given red first?',
        ),
        answer: 'undefined',
        choices: [
          ['zero', t('概率为零', 'Zero')],
          ['undefined', t('无定义', 'Undefined')],
          ['one', t('概率为一', 'One')],
        ],
        tip: t('先问条件组是否存在，再考虑组内的比例。', 'First decide whether the conditioning group exists.'),
        steps: t(
          '第一次红的样本数为 0，条件比例的分母为 0，故无定义。',
          'No pair begins with red. The conditional proportion has denominator zero and is undefined.',
        ),
      },
    )
  }
  if (g.all.count !== total * next || g.R.R + g.R.B !== g.R.count || independent !== replace || w * z === x * y)
    throw Error('probability verification')
  return {
    params: { red, blue, replace, w, x, y, z },
    intro: t(
      `袋中有 ${red} 个红球、${blue} 个蓝球。均匀随机抽两次，${replace ? '第一次抽后放回并混匀' : '不放回'}。`,
      `A bag contains ${red} red and ${blue} blue balls. Draw twice uniformly at random, ${replace ? 'replacing the first ball and mixing' : 'without replacement'}.`,
    ),
    note: t(
      '用树状图逐层计算，未指定小数位时填精确值，可用分数。',
      'Work along the branches. Give exact values such as fractions unless decimal places are requested.',
    ),
    fields,
    table,
  }
}
export function roundRatio(n, d) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d <= 0 || n < 0 || n > d) throw RangeError()
  return (Math.floor((200 * n + d) / (2 * d)) / 100).toFixed(2)
}
