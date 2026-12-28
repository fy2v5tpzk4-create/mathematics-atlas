// Model reasoning and manual assessment are separate from the scalar-answer bank.
export const proofs = (t) => [
  [
    '0580 · E2.2',
    t('奇数平方', 'Odd squares'),
    t(
      '证明任一奇数的平方除以 8 余 1。',
      'Prove that the square of every odd integer leaves remainder 1 modulo 8.',
    ),
    t('n 为任意奇整数，可为负数。', 'n is any odd integer, including negative values.'),
    [
      [t('表示所有奇数', 'Represent all odd integers'), 'n = 2k + 1, k ∈ ℤ'],
      [t('展开并提取公因式', 'Expand and factor'), 'n² − 1 = 4k² + 4k = 4k(k+1)'],
      [
        t('证明整除并下结论', 'Justify divisibility and conclude'),
        t(
          '相邻整数中必有一个偶数，故 8 | (n² − 1)，即 n² ≡ 1 (mod 8)。',
          'One of the consecutive integers is even. Hence 8 divides n² − 1, so n² ≡ 1 (mod 8).',
        ),
      ],
    ],
    t('为什么 2 | k(k+1)？', 'Why does 2 divide k(k+1)?'),
    [
      t('k 和 k+1 都是偶数', 'Both factors are even'),
      t('它们的奇偶性不同', 'The factors have opposite parity'),
    ],
    1,
  ],
  [
    '9709 · 1.1',
    t('不等式', 'An inequality'),
    t('证明 x + 1/x ≥ 2，并找出取等条件。', 'Prove x + 1/x ≥ 2 and identify equality.'),
    'x ∈ ℝ, x > 0',
    [
      [t('建立非负平方', 'Start with a nonnegative square'), '(x − 1)² ≥ 0'],
      [t('展开后除以正数', 'Expand and divide by a positive number'), 'x² − 2x + 1 ≥ 0 ⇒ x − 2 + 1/x ≥ 0'],
      [
        t('推出结论并检查等号', 'Conclude and check equality'),
        'x + 1/x ≥ 2,  x + 1/x = 2 ⇔ (x − 1)² = 0 ⇔ x = 1',
      ],
    ],
    t('除以 x 保持不等号方向需要什么？', 'What permits division by x without reversing the inequality?'),
    ['x > 0', 'x ≠ 0'],
    0,
  ],
  [
    '9709 · 1.5',
    t('恒等式', 'An identity'),
    t(
      '证明 (1−cos² θ)/(1−cos θ) = 1+cos θ，并说明限制的必要性。',
      'Prove (1−cos² θ)/(1−cos θ) = 1+cos θ and explain the restriction.',
    ),
    'θ ∈ ℝ, θ ≠ 2kπ (k ∈ ℤ)',
    [
      [t('确定定义域', 'Establish the domain'), 'cos θ = 1 ⇔ θ = 2kπ (k ∈ ℤ)'],
      [t('作平方差分解', 'Factor a difference of squares'), '1 − cos² θ = (1 − cos θ)(1 + cos θ)'],
      [
        t('仅对允许的角约分', 'Cancel only for admissible angles'),
        t(
          '1−cos θ ≠ 0 时可约去此因子，得到 1+cos θ。被排除处原式为 0/0，无定义。',
          'Cancel 1−cos θ when nonzero to obtain 1+cos θ. At excluded angles the original quotient is 0/0 and undefined.',
        ),
      ],
    ],
    t('θ = 0 时左式的值是什么？', 'What is the left side at θ = 0?'),
    ['2', t('无定义', 'Undefined')],
    1,
  ],
  [
    '9231 · 1.7',
    t('数学归纳法', 'Induction'),
    t(
      '用数学归纳法证明前 n 个正奇数的和为 n²。',
      'Use induction to show the first n positive odd integers sum to n².',
    ),
    'n ∈ ℤ, n ≥ 1',
    [
      [t('验证起点', 'Check the base case'), 'S₁ = 1 = 1²'],
      [
        t('设立归纳假设并写出下一项', 'State the hypothesis and identify the next term'),
        t(
          '对任意整数 k ≥ 1，假设 Sₖ = k²。下一项为 2(k+1)−1 = 2k+1。',
          'For an arbitrary integer k ≥ 1, assume Sₖ = k². The next term is 2(k+1)−1 = 2k+1.',
        ),
      ],
      [
        t('归纳递推和结论', 'Prove the step and conclude'),
        t(
          'Sₖ₊₁ = Sₖ + 2k+1 = (k+1)²。故由归纳法，对所有正整数成立。',
          'Sₖ₊₁ = Sₖ + 2k+1 = (k+1)². Induction proves the claim for every positive integer.',
        ),
      ],
    ],
    t('允许使用哪一个归纳假设？', 'Which induction hypothesis may be used?'),
    ['Sₖ = k²', 'Sₖ₊₁ = (k+1)²'],
    0,
  ],
]
export function proofPanel(ctx, button) {
  const { left, right, main, state: s, save, t, esc } = ctx
  const cases = proofs(t)
  const [topic, name, prompt, domain, steps, check, choices, correct] = cases[s.proof]
  const r = s.scripts[s.proof]
  const answer = typeof r?.answer === 'string' ? r.answer : ''
  const marks = steps.map((_, i) => r?.marks?.[i] === true)
  const notes = typeof r?.notes === 'string' ? r.notes : ''
  const reviewed = r?.reviewed === true
  const item = (s.scripts[s.proof] = { answer, marks, notes, reviewed })
  left.innerHTML =
    '<div class="stack"><h2>' +
    t('证明练习', 'Proof practice') +
    '</h2>' +
    cases
      .map(([code, title], i) => button('proof' + i, code + ' · ' + title, i === s.proof ? 'active' : ''))
      .join('') +
    button('closeproof', t('返回题库', 'Back to practice')) +
    '</div>'
  main.innerHTML =
    '<section class="pad learn-main stack"><span>' +
    topic +
    '</span><h2>' +
    name +
    '</h2>' +
    '<div class="card stack"><strong>' +
    domain +
    '</strong><div class="learn-prompt">' +
    prompt +
    '</div>' +
    '<label class="stack">' +
    t('写出证明和每一步理由', 'Write your proof with reasons') +
    '<textarea rows="7" maxlength="8000" data-proof>' +
    esc(answer) +
    '</textarea></label>' +
    '<small>' +
    t('由教师人工评分。修改证明将重置评分。', 'Teacher assessment only. Editing your proof resets the marks.') +
    '</small></div>' +
    '<div class="card stack"><h3>' +
    t('步骤自查 · 不计分', 'Step check · ungraded') +
    '</h3>' +
    check +
    choices.map((c, i) => '<button data-reason="' + i + '">' + c + '</button>').join('') +
    '<div role="status" data-step></div></div><details class="card"><summary>' +
    t('参考证明', 'Model proof') +
    '</summary>' +
    steps.map(([title, rule]) => '<h3>' + title + '</h3><p>' + rule + '</p>').join('') +
    '</details></section>'
  const feedback = main.querySelector('[data-step]')
  main.querySelectorAll('[data-reason]').forEach(
    (el, i) =>
      (el.onclick = () => {
        feedback.textContent =
          i === correct
            ? t('这一步成立。', 'Valid step. ')
            : t('请重新核对条件，再按需展开参考证明。', 'Check the conditions, then open the model proof if needed.')
      }),
  )
  function rubric() {
    right.innerHTML =
      '<div class="stack"><h2>' +
      t('教师评分', 'Teacher marking') +
      '</h2>' +
      '<p>' +
      t(
        '每项 1 分。等价的严谨推导同样给分。',
        'Award one mark for each criterion. Accept equivalent rigorous arguments.',
      ) +
      '</p>' +
      steps
        .map(
          ([criterion], i) =>
            '<label><input type="checkbox" data-criterion ' +
            (item.marks[i] ? 'checked' : '') +
            '> ' +
            criterion +
            '</label>',
        )
        .join('') +
      '<label class="stack">' +
      t('评语', 'Feedback') +
      '<textarea data-comments maxlength="2000" rows="4">' +
      esc(item.notes) +
      '</textarea></label>' +
      '<button data-assess class="primary">' +
      t('确认评分', 'Confirm marks') +
      '</button>' +
      '<strong data-score>' +
      (item.reviewed ? item.marks.filter(Boolean).length + ' / 3' : t('待评', 'Pending')) +
      '</strong></div>'
    right.querySelectorAll('[data-criterion]').forEach(
      (el, i) =>
        (el.onchange = () => {
          item.marks[i] = el.checked
          item.reviewed = false
          rubric()
          save()
        }),
    )
    right.querySelector('[data-comments]').oninput = (ev) => {
      item.notes = ev.target.value
      save()
    }
    right.querySelector('[data-assess]').onclick = () => {
      if (!item.answer.trim()) return ctx.toast(t('请先填写证明。', 'Enter a proof first.'))
      item.reviewed = true
      rubric()
      save()
    }
  }
  main.querySelector('[data-proof]').oninput = (ev) => {
    item.answer = ev.target.value
    item.reviewed = false
    item.marks.fill(false)
    rubric()
    save()
  }
  rubric()
  save()
}
