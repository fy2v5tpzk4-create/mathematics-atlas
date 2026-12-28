# Contributing · 贡献

Original project code is under the MIT licence. Submit only material you may distribute under compatible terms. Obtain agreement on rights before accepting external changes. Keep fixes on local branches. No automatic publication.

1. Reproduce against a committed revision. Give mode, course, year, module, question ID, seed, language, domain and smallest failing input. Use synthetic data. Never submit student records, protected papers or keys.
2. Follow [interfaces](docs/INTERFACES.md). Preserve the seven modes, standalone HTML, local state, migration and language switch. Add no external service. Record upstream licences and lockfile changes. Use original bilingual examples.
3. Add a failing counterexample, reference calculation from a separate method and a test for neighbouring valid cases. Review every changed algebra step, branch, endpoint, excluded value and numeric tolerance. Return an explicit unsupported status if the result is untrustworthy.
4. Follow the [bank policy](docs/BANK.md). Keep permanent IDs, test generated parameter combinations and scoring. Verify student and teacher exports separately. Rebuild manifests only after independent review.
5. Run [build and test](docs/BUILD.md). Document limitations, update CHANGELOG and attach redacted results. The local CI definition has no deployment task. A correctness regression blocks promotion.

原创代码采用 MIT。只提交权属清晰且允许再分发的材料，附上来源和许可。使用本地分支，先复现并补失败用例，再修改代码。数学变更须给出定义域、分支、误差、独立复算和反例。题库修订保留永久题号，逐参数验证命题、解法和评分。保留双语、离线、存档迁移与学生版答案隔离。严禁上传学生资料、密钥和未授权教材。按构建文档执行测试，更新清单和变更记录。数学问题未关闭时暂停晋级。
