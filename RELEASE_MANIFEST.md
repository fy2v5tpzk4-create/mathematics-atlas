# Mathematics Atlas · 0.3.0-rc.1

**Public-Source.zip · 公开源码发布清单**　[中文](README.md) · [English](README.en.md) · [第三方索引](THIRD_PARTY) · [许可边界](docs/RIGHTS.md)

基于审核过的 `Public-Source.zip`，SHA-256 为 `0a77f5fe1f468358901fe0fba256e9948fe4fd3dd0c4b7b058534debe7de650c`。保留 RC 版本与七个工作区。仅修补依赖安全问题、更新许可和说明并强化 CI。`src/`、`tests/` 和全部课程清单与审核版逐字节相同。

## 包内目录

共 120 个普通文件，解压根目录即项目根目录。[SHA256SUMS](SHA256SUMS) 按路径列出除它自身以外 119 个文件的 SHA-256。解压后可执行 `sha256sum -c SHA256SUMS`。

|位置|数量|来源及用途|
|---|---:|---|
|根目录|17|标准 MIT、第三方索引及正文、发布清单、逐文件摘要、双语说明、治理文件、npm 元数据、构建与路线入口|
|`src/`|45|项目代码、样式、自编题目及卡片数据。图形由代码生成|
|`tests/`|25|Node 测试、独立参考计算、合成测试输入、浏览器脚本与测试依赖清单|
|`scripts/`|4|课程清单、敏感信息与许可核对、按审核清单打包|
|`docs/`|21|课程索引、活动与练习卷编号、题库清单、教学指南、算法、适用范围与构建说明|
|`licenses/`|3|ISC、LGPL 2.1、esbuild MIT 文本|
|`.github/`|5|只读 CI、三个 Issue 模板、一个 PR 模板|

## 历史、授权和排除项

- 对照既有 RC 源码 ZIP，原仓库 123 个跟踪文件逐字节一致。核查当前可见完整本地历史的 10 个提交、43 个树对象和 264 个文件对象，文件扫描包含 3 个未关联对象。没有在原仓库提交、删改或重写历史。未检查不可见的远程副本。
- 旧对象中有按外部资料提取的英文栏目、教师示例解答及内部审核状态。仅从已审查路径建立新快照。保留课程代码、编号、页码和来源链接，重写英文标签并重新生成两个相关索引。移除预填的教师题目、答案和评分细则。更新测试核对初始内容，模板结果根据参数核算。
- 只保留项目原创的公开教学内容、代码、合成测试和必要的许可声明。没有 Git 元数据、旧打包文件、旧运行日志、依赖实现、预构建应用、个人存档、教师版答卷、外部图片、地图、史料、考纲原件或教材摘录。保留学生自查的解答和评分运算，详见 [授权说明](docs/RIGHTS.md)。
- 13 个运行依赖的许可及声明见 [THIRD_PARTY.txt](THIRD_PARTY.txt)。fflate 按 [GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98) 升级至 0.8.3，旧版署名保留在 [索引](THIRD_PARTY) 中。其余锁定版本不变。公开版权联系方式予以保留。

## 如何复核

按照 [构建说明](docs/BUILD.md) 安装、构建和测试。GitHub Actions 按提交执行依赖审计、历史扫描、许可证核对、数学和浏览器回归、离线运行及打包验证。具体执行结果见 [工作流记录](https://github.com/fy2v5tpzk4-create/mathematics-atlas/actions/workflows/ci.yml)。专项文档中既有记录仅对应开发阶段，不能替代目标提交的检查。自动化不构成独立教师审核、实体设备验证或法律意见。完整考纲覆盖和 1.0 验收仍未完成。

## English release notes

This independent source tree starts from the reviewed archive identified above. It contains 120 files including a 119-entry SHA-256 inventory. Application source, course data and tests match the approved baseline. The fflate security update, notices, documentation, checks and manifest are the only changes. Public learning solutions and synthetic verification cases remain visible. No prior Git history, private classroom data, exported keys or prebuilt application is included. MIT covers the original code. Dependencies retain their terms, including the LGPL-covered CSparse port in mathjs. See the linked workflow for per-commit results and the README for limitations.
