# Mathematics Atlas

**0.3.0-rc.1 · 公开源码快照** · [CI 记录](https://github.com/fy2v5tpzk4-create/mathematics-atlas/actions/workflows/ci.yml)　[English](README.en.md) · [发布清单](RELEASE_MANIFEST.md) · [第三方声明](THIRD_PARTY.txt)

一个中英双语的离线数学工作区。所有计算、绘图、练习和评分在本机运行，无账号、服务器、遥测或在线答题服务。课程参考 0580、9709 和 9231 共同的 2026–2027 考季。Atlas 与 Cambridge 没有隶属或认可关系，练习均为非官方材料。

## 构建和启动

从 GitHub 下载源码并解压，或克隆仓库后进入项目目录。以下命令在含 `package.json` 的目录执行。参考环境为 Node 24.22.3 和 npm 11.19.1。安装依赖通常需要联网，已有完整对应缓存时可在第一条命令加 `--offline`。

```sh
npm ci --no-audit --no-fund
npm run build
npm test
```

用允许本地 JavaScript 并支持 BigInt 的现代浏览器打开 **`dist/Mathematics-Atlas.html`**。学习路线入口是 **`dist/Routes.html`**。保留两个文件在同一目录。运行时无需 Node、Python 或网络。根目录的 `Routes.html` 是构建输入。部分移动文件预览器和受管浏览器会禁止执行本地脚本，请保留设备安全措施。

## 开始学习

在绘图首页选择「二次函数图像与方程」或「概率与树状图」。每条路线依次进入预测、练习、反馈、换题和小测。使用顶栏切换语言、主题和两侧面板。窄屏可以横向滚动模式栏。[路线说明](docs/ROUTES.md) · [教学指南](docs/TEACHING.md)

|工作区|可以试试|
|---|---|
|[计算器](docs/MATH.md)|输入 `(x^2-1)/(x-1)=2` 检查禁值，或用 `f(x) := x^2+1` 定义函数。|
|[图像](docs/graph.md)|拖动参数 a 观察割线。第 45 个模型可切换曲面交线。|
|[几何](docs/geo.md)|先构造，再用移动工具拖动自由点，观察依赖对象更新。|
|[高等数学](docs/advanced.md)|在一阶方程工具输入 `x-y`，比较两种步长与解析参考。|
|[概率统计](docs/stats.md)|改变分布参数，指定种子重放模拟。|
|[学习与考试](docs/learn.md)|从考纲卡片进入自测和练习，或选计时训练。|
|[教师工作区](docs/teacher.md)|用自编内容或模板制作活动，分别导出题单。|

## 已知限制

- 维持 RC 状态，尚未达到 1.0 验收条件。187 个章节各有一次自测，36 个章节提供系列练习。独立数学教师审核及实体 iPad Safari、Windows、macOS 测试仍待完成。
- 符号运算、方程和自动步骤限于支持的形式。采样可能漏掉间断和交点。有限次拖动不能证明定理。训练不具备防作弊能力，开放式证明由教师评阅。
- 自动保存依赖浏览器和文件位置。隐私模式、清理存储、移动文件和并发编辑可能造成进度丢失。请通过「文件」导出 JSON 备份。存档是明文，可能含答案与评语，只分享检查过的学生版。
- 源码含公开自测的参考值和计算规则。不要用源码或完整应用代替无答案的学生题单。

[题库规范](docs/BANK.md) · [逐题清单](docs/BANK_INVENTORY.csv) · [练习卷](docs/PAPERS.csv) · [考纲记录](docs/SYLLABUS.md) · [覆盖矩阵](docs/COVERAGE.csv) · [活动索引](docs/ACTIVITIES.csv)

## 维护和许可

原创代码与随附的项目原创文档按 [MIT](LICENSE) 分发。第三方许可分别适用，详见 [授权边界](docs/RIGHTS.md)。`private: true` 用于防止误发 npm 包。CI 仅执行检查，没有部署步骤。

[构建测试](docs/BUILD.md) · [接口](docs/INTERFACES.md) · [安全](SECURITY.md) · [贡献](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md) · [变更记录](CHANGELOG.md)
