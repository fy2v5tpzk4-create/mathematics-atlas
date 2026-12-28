# 教师工作区 · Teacher workspace

在左侧选定课程、难度、关键词后按种子抽题。抽题采用固定 32 位线性同余序列和部分 Fisher–Yates 洗牌，不重复抽取相同记录。相同题库、筛选条件与记录顺序才能复现。综合卷使用学习模块的原题，另存为可编辑副本，均为非官方材料。

Use the left panel to filter and draw questions. The integer seed controls a 32-bit linear congruential sequence and a partial Fisher–Yates shuffle. Sampling is without replacement by record. Reproducibility requires the same ordered candidates. Mixed papers are editable copies of the unofficial practice papers.

- 按顶部按钮添加内容。点选后在右侧编辑。三种参数模板仅接受 −99 至 99 的整数。一次方程检验唯一根，二次方程检验相异双根，等差和以逐项累加核对。
- Append blocks above the page. Select any block to edit it on the right. Templates check a unique linear solution, two distinct real quadratic roots, or an arithmetic sum by direct summation. Parameters are integers from −99 to 99.
- 修改题干、分数、答案或评分细则后，请逐题人工复核。教师评分只保存在本机和教师 JSON，建议先复制活动再批阅。答案开关控制普通导出，教师存档始终含答案与反馈。不要向学生分发教师存档。
- Review edited questions before exporting the key. Manual review records a teacher decision. It does not verify arbitrary authored maths. Duplicate the activity for each marked script. Manual scores and feedback remain private to the workspace and teacher JSON. Never distribute those archives to students. Check free text and image captions for inadvertent disclosures.
- 绘图按弧度制在固定窗口内以 1201 个点采样。拖动几何顶点可调整多边形。严格分析和约束作图请使用对应模式。每份活动最多 150 项，单图限 PNG/JPEG 750 KB，存储受浏览器与总存档大小限制。
- Graphs are discrete samples in radians, not certified bounds or roots. Drag vertices to change polygons. Use the dedicated modes for analysis and constraints. Limit 150 blocks per activity, PNG/JPEG up to 750 KB each, subject to the global archive and browser limits.
- Formula blocks use Unicode text. HTML and Word output are static. DOCX uses editable text and tables with PNG figures. CSV is text only. Printing uses the browser dialog. PDF availability depends on the operating system. Edit the JSON activity in Atlas to reuse the interactive figures.
