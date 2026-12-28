> 0.3.0 更新与限制 / Current audit · [专项记录](MODEL_AUDIT.md)

# 概率统计实验室 · Probability and statistics

## 50 个可操作实验

左栏切换实验，中间修改数据或导出，右栏修改参数并查看数值。区间含两端。长尾分布的图窗可能截断尾部，面积通过分布函数计算。橙线对应叠加曲线、回归、移动平均或模拟的理论值。报告 JSON 包含原始数据、参数、图表坐标、结果和检验步骤，请按学生数据妥善保管。

|编号|可改变的对象和观察量|相关考纲，部分覆盖|
|---|---|---|
|01–12|频数表、直方图、箱线图、线性回归、残差、累积频数、折线、分组均值、百分比柱状图、移动平均、标准化、均值自助抽样|0580 C9/E9，9709 5.1、6.4|
|13–24|二项、泊松、几何、正态、t、χ²、指数、均匀、超几何、负二项、三角、独立正态样本均值分布。部分分布有概率生成函数 G(t)|9709 5.4、5.5、6.1、6.3、6.4，9231 4.1、4.5|
|25–36|双骰和、最大值、同点、硬币计数、放回或不放回抽球、贝叶斯树、并集、独立交集、条件概率、生日碰撞、排列组合与指定对象入样、连续正面|0580 C8/E8，9709 5.2、5.3|
|37–50|单样本 Z、单样本 t、Welch t、合并方差 t、配对 t、单比例和双比例 Z、拟合优度和独立性 χ²、符号、符号秩、秩和、相关、二项精确检验|9709 6.4、6.5，9231 4.2–4.4|

## 方法与限制

- CSV 支持最多 3000 行，200000 字节，X、Y 数值，逗号、分号或制表符分隔。可选 X,Y 标头，无引号或多行字段。空单元格、NA、null 表示缺失。可编辑文本和分页表格。单列工具用 X，配对方法删除不完整数对，两独立样本分别删除缺失。检验列联表要求完整计数。样本方差除以 n−1，总体方差除以 n。经验分位数用零起算位置 (n−1)q 插值，箱须延至最大和最小值。考题指定其他约定时需重新计算。
- Discrete PMFs use bounded combinatorics and log probabilities. Geometric counts trials through the first success. Negative binomial counts failures before the rth success. Continuous laws rely on jStat. Normal right tails from 5σ use 48 levels of the continued fraction for the Mills ratio. Display and numerical calculations use binary64. Extreme tails, near-degenerate samples and decisions near α require independent checks. A zero p from underflow is labelled as below numerical resolution.
- Monte Carlo uses a seeded 32-bit LCG with multiplier 1664525 and increment 1013904223. The series shows qualifying hits divided by eligible trials so far. Birthday draws are uniform over 365 days, dice independent and fair. Maximum 50000 replicates. Bootstrap limits total draws to 5 million. These are classroom demonstrations. Simulation agreement cannot prove a probability law.
- Independent-sample mean tests assume normal observations. Paired analysis applies a one-sample t test to differences. Welch uses approximate degrees of freedom. Mean intervals always use two-sided 1−α coverage. Proportion Z requires expected counts ≥10 and χ² requires each expected count ≥5. Goodness of fit takes fully specified expected counts. No fitted-parameter correction. Independence uses two columns and multiple rows. Correlation uses Pearson r under bivariate normality.
- Signed ranks use a subset-sum probability recurrence and rank sums count subsets by size and total rank, up to 35 observations without ties. Discrete two-sided p is twice the smaller inclusive tail capped at 1. Sign and binomial tests accept up to 500 trials. Rejection means p ≤ α. Failure to reject does not establish the null.
- Scope excludes a general event graph editor, arbitrary user-defined distributions, unequal class-width histograms, fitted-parameter χ², arbitrary alternative hypotheses, automatic checks of sampling design, and dedicated Type II error or power experiments. The JSON report includes calculation formulae and selected intermediate test quantities. It does not provide full symbolic derivations. No independent teacher or physical-device sign-off.

## Evidence

Run `node --test tests/stats.test.js` for the six test groups. Reference values were cross-checked with SciPy stats PMF/CDF/PPF, chi-square, independent rank, paired signed-rank, Pearson and one-sample t routines alongside hand-computable checks. `python tests/stats-ui.py` uses Playwright with Chromium to exercise all 50 default selectors and charts, comparison, a grid edit and three export callbacks. This isolated UI check does not verify file permissions on a physical device.
