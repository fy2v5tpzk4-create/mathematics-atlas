# 许可及分发范围 · Rights and redistribution

## 源码包

项目原创代码与随附的原创说明采用根目录 [MIT 许可](../LICENSE)。项目内编写的数学模型、题目生成程序、复习卡、自测和测试样例随源码提供。图形使用本地 Canvas 或 SVG 指令生成。没有附带外部插图、地图、史料、字体、媒体文件或课堂存档。界面图标在本机构建时从 lucide 导入。

考纲对应关系使用课程与模块代码、考季、章节编号、页码和[参考资料链接](SYLLABUS.md)。英文标签根据项目自己的教学示例撰写。核对过的考纲原件、提取文本、官方试题、评分手册、教材和商标图形均不随包提供。课程名称仅用于指向参考范围。项目没有获得或声称获得 Cambridge 认可。

教师示例保留引导语与函数图像。移除了预填问题、答案和评分细则。教师自行输入的活动、评语、成绩、已导出的讲评版均不属于本包。学生可以自行查看的解题步骤、参考证明、章节自测值和自动评分算法保留在源码内。测试使用合成数据。公开源码无法为可重算的练习提供答案保密。

## 构建时取得的依赖

[第三方索引](../THIRD_PARTY) 汇总版本与条款。[完整声明](../THIRD_PARTY.txt) 保留 13 个运行依赖的声明，包括 mathjs 的 Apache 许可和 NOTICE、Lucide 的 ISC 和 Feather 的 MIT 声明。jStat 以自带 LICENSE 为依据。javascript-natural-sort 从文件头确认 MIT 并附许可条款。seedrandom 的 Alea 另有版权声明。构建器 esbuild 的 [MIT 正文](../licenses/esbuild-MIT.txt) 单列。依赖包、构建工具和浏览器本体不在源码 ZIP 内。

mathjs 15.3.0 中的 lruQueue.js 使用 ISC。CSparse 移植代码具有独立的 LGPL-2.1-or-later 声明。当前 esbuild 输出有 18 个带此标记的输入文件贡献了代码。完整声明列出这些路径并附 LGPL 2.1 正文。构建脚本保留原依赖源码，在本地打包压缩。项目 MIT 授权不改变这些条款。

**分发边界**　本清单只适用于 Public-Source.zip。构建出的整合 HTML 含第三方库。若另行分发成品，需另行核实库的相应源码、修改和重新链接所需的材料、许可和通知等义务。单独转发 HTML 或仅随附许可文本不能视为已完成这些核对。本次没有对成品作发布授权或法律认证。

## English

MIT covers original project code and accompanying original documentation. Locally authored practice content, model definitions and synthetic tests are included. Public self-check values, worked examples and computed feedback are inspectable. The starter teacher activity contains a prompt to explore a graph, with no keyed question. No private grading records, exported keys, syllabus extracts, official papers, maps or third-party image files are included. Course identifiers and page numbers refer to publicly documented facts. Lesson labels describe the project's own examples. No endorsement is claimed.

The source archive includes a lockfile and attribution records. Dependency implementations are obtained during installation. Retain the upstream notices in full. The local build includes the mathjs port of CSparse under LGPL-2.1-or-later and an ISC queue implementation. See the per-file credits, source paths and licence texts in THIRD_PARTY.txt. Before redistributing a compiled HTML, separately address the applicable source availability, modification, relinking and notice requirements. This review covers the source archive only and is not a legal opinion.
