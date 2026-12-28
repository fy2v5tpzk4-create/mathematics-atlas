> 0.3.0 更新与限制 / Current audit · [专项记录](BANK.md)

# 练习与计时训练 / Practice and timed papers

**题库口径**　三个课程各有 12 个原创短答题模板。每个模板取 30 组固定参数，共 1,080 个不同题面，每题都有中英文版本。不同语言不重复计数。涵盖 36 个课程知识点，包含 0580 Core 与 Extended、9709 的 P1 至 P6、9231 的 P1 至 P4。课程编号仅说明所涉及的知识点。综合卷按课程混排不同模块，不模拟 Cambridge 官方考卷的组合、时长、分值或等级线。

**组卷**　每个课程包含 10 套独立练习卷，每套 24 题，每个模板各出现两次。30 卷合计使用 720 个互异题号。其余 360 题保留在练习题库中。自选练习对过滤后的题号执行无放回抽样，生成时不会改变已验证的题目参数。难度和分值是作者预设的 1–3 级，尚未由教师标定。完整解答由公式、数值代入和最终结果组成。

**评分范围**　仅检查数值短答。单位已印在输入框旁，可省略或照录，不转换单位。支持括号、四则运算、受限整数次幂、单个百分数、分数和最多六位小数，数字字面量上限 12 字符，答案上限 96 字符。对受限 AST 用 BigInt 有理数交叉相乘判等，拒绝零分母。弹性势能题按三位有效数字的小数或科学计数法作答。计时模式按最终答案给全分或零分，不检查证明、草稿或过程，不自动评分开放题。计时依据本机时钟，重新打开模块时检查过期状态。此模式适合练习，不具备监考或防改时钟功能。

**复习**　收藏卡片后可重新作答、展开提示和解答。正确率以每题最近一次有效提交计。复习建议先按未订正比例排序，再按错题数量排序。学习记录、答案和草稿保存在工作区内。

## Evidence and limitations

The 1,080 bilingual items are variants of 36 original templates. The 30 independent practice papers contain 24 items each, with no reused item IDs. Topics mix modules within a course. No official Cambridge paper format, predictive grade or psychometric calibration is implied. Numeric grading is all or nothing, with fixed displayed units and a dedicated three-significant-figure family. Other answers use exact rational arithmetic. Drafts and proofs are ungraded.

Run `node --test tests/learn.test.js` after installing the pinned dependencies. The tests reconstruct each answer from its item ID, using independent formulas or numerical checks including binomial moments, Simpson integration for quadratics, numerical differentiation and midpoint integration for a continuous expectation. They verify bilingual prompt uniqueness, syllabus codes, domain guards, scalar answer round trips, equivalent fractions, wrong responses, input boundaries and paper composition. Independent teacher review of wording, method, difficulty and grading remains outstanding.

With Python Playwright and Chromium installed, `python tests/learn-ui.py` builds an isolated browser harness in memory and exercises practice, error review, bookmarks, launch and submission of every paper, module filters and automatic submission. This checks the module in Chromium only.

## 证明练习 / Proof practice

另有 4 道证明练习，涉及奇数平方、不等式、恒等式及归纳法。每道题给出条件、一个选择式推理自查点、参考证明和三项评分标准。教师在右侧逐项打分并确认，可保留评语。重新编辑证明会将分数重置为待评。练习与评分记录保存在本地，未设置教师身份认证。

Four standalone proofs sit outside the 1,080-item bank. Only the closed-choice reasoning prompt gives instant feedback. Teachers assess written work manually, assign one mark per criterion and can record feedback. Editing a solution invalidates the previous marks. Local scoring is not access-controlled.

## 章节自测 / Section checks

在考纲面板中另设 187 道单独的双语短答，每章一道，单独保存最近一次答题。检查数值等价，不能判断是否按要求使用指定方法或最简书写。tests/sections.test.js 检查题面唯一性、正误评分和复算表达式。非精确复算允许绝对误差小于 10⁻⁹。校验只验证给定表达式与答案的一致性，不能自动识别自然语言中的歧义。题库覆盖范围见 COVERAGE.csv。

The syllabus panel has 187 separate numerical prompts. A worked solution and check expression accompany each. Their latest results are stored separately from timed practice. The checker validates the value, without judging the requested working or form. Prompt interpretation still requires human review.
