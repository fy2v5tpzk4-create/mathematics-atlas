# 两条学习路线 · Learning paths

构建后打开 `dist/Routes.html`，也可在绘图首页、概率统计、学习与考试或教师模式的「学习路线」栏选择。菜单 EN / 中文 可随时切换，切换不会换题。

|入口|适用课程与学习任务|可去的工作区|
|---|---|---|
|二次函数图像与方程 `dist/Mathematics-Atlas.html#quad`|0580 Extended E2.5、E2.11，配方、实根和交点。9709 P1 1.1 可展开判别式。|绘图对照、计算器验根|
|概率与树状图 `dist/Mathematics-Atlas.html#prob`|0580 Extended E8.3、E8.4，用树或表确定样本范围。9709 P5 5.3 的条件概率记号放在选学栏。|统计抽样、两次抽红模拟|

[考纲出处](SYLLABUS.md)沿用共同的 2026、2027 考季。0580 2025–2027 第 54 页 E8.4 接受韦恩图、树状图或表格，不要求条件概率记号及公式。本路线用树和表，学生无需写 P(B | A)。9709 的正式记号与独立性乘法判据可在探索区展开。两条路线均为原创练习。

## 走一遍

1. **动手探索**。二次函数先拖 a、h、k，填顶点，选开口和不同实根数，再点「提交预测并观察」。改 k 试试两根、重根和无实根，蓝点对应配方，横轴交点对应令 y = 0。a = 0 会提示退化。概率先按第一球的颜色补上第二层四条边，再判断独立性并检查。点击表中行切换条件组与总体。更换放回规则时，先前填的分支会清空。不可达条件组不要求填写。
2. **短练习**。每次 7 项。各项分开作答，先写等价式或选择分支，再检查定义域、有效根或条件组。数值栏可用 `?` 暂时跳过。
3. **错因反馈**。先读出错的第几步和提示，点击「查看步骤」才展开推导与答案。可到计算器、绘图或统计实验核对，再用「返回路线」回来。临时实验与原工作区分开。
4. **换题再试**。同一种子产生参数不同的第二组 7 项。核对后可以订正，修改后请再次核对。
5. **独立小测**。共 9 项。确认交卷前不显示判分、提示和答案。可以空题交卷，确认后锁定，逐项讲评。返回首页后再次进入可查看成绩。新一轮会替换这条路线的记录，先备份可保留旧轮次。

### 输入与反馈

- 多项式可用展开、配方或因式分解形式。按整条实轴判恒等，约去变量因式仍须检查禁值。支持受限算术、单变量多项式和引擎可验证的二次根式，复杂的等价写法可能提示无法验证。
- 根集可填 `3,-1`、`{-1,3}` 或 `1±2`。根式可用 `sqrt(2)`。重根写一次，空集填 `∅` 或「无实根」。空白没有作答。禁值和剩余解分开检查，反馈区分漏解、增根和两者并存。
- 概率接受 `1/2`、`2/4` 或 `0.5` 等精确等值写法。明确要求两位小数时请写 `0.50`，该项按四舍五入和格式判分。条件组存在但无成功事件时填 0，条件组为空时选择无定义。
- 按结构化步骤逐项核对，每项 1 分。输入框只核对该步骤的数学对象，无法评判自由书写的整篇证明。

### 教师题单与保存

从首页或教师模式点「教师题单」。选路线并填写 0–999999999 的整数种子，例如 5809231。选择单个阶段或三份一起导出。两版使用同一版本、种子、路线、阶段和语言，题序一致。学生题单为静态 HTML，提供题干、选项及留白。教师讲评版另含答案、提示和步骤。浏览器可直接打印为 PDF。「以此种子开始路线」会请求确认已有进度的替换，单纯导出不会改题。

未交卷时，本机阻止导出该轮小测讲评。这是离线学习工具，持有完整程序和种子的人可在独立配置中重新生成题目，不能用作防作弊系统。只发给学生以 `-student.html` 结尾的文件。保存全项目的 JSON 及教师文件应单独保管。

在同一设备、浏览器配置和文件位置重开。自动保存依赖本地存储，私密浏览、文件移动、设备策略或清除数据会影响恢复。「文件 → 导出独立存档」可做 JSON 备份。升级前在旧版导出，再在新版本导入。旧版读回同一项目可能缺少路线功能。

## English quick start

Build the project and open `dist/Routes.html` or choose a path in the graph workspace. Select EN. For quadratics, adjust the sliders and predict the vertex, opening and number of roots before revealing the plot. Compare the vertex form with the intercepts and optionally expand the 9709 discriminant. For probability, complete the second level, decide independence and compare replacement rules. Use the table to switch the conditioning group. Cambridge 0580 Extended E8.4 requires no formal conditional notation. The 9709 section is optional here.

Complete 7 practice parts, inspect the first error, open steps on demand and check 7 new parts. Submit the independent 9-part quiz to see the locked review. Give all roots separated by commas or use ±, `sqrt(n)` and `∅`. Exact fractions are accepted. When two places are requested, include trailing zeroes. A zero success count in a nonempty group differs from an impossible conditioning event.

Use Worksheets to fix a seed and export blank student sheets separately from worked teacher copies. Only distribute `-student.html`. The app is intended for independent practice, with no proctoring. Reopen the same file in the same browser profile to resume and save a JSON backup through Files before moving files or starting a new run.
