# 从源码到离线包 · Build and verify

本轮使用 Linux x86_64、Node 24.22.3、npm 11.19.1、Python 3.12.14。运行应用只需本地 HTML，所有安装命令仅用于开发与复核。首次准备 npm、Python 和浏览器依赖通常需要联网。不要关闭系统或浏览器安全措施。

## 源码和依赖 / Sources

克隆仓库或解压源码包，在含 package.json 的目录执行下列命令。第一步安装锁定依赖。缓存齐全时可加 --offline。Node 和 npm 只用于开发与构建。ZIP 中不含 Git 历史、依赖源码或离线成品。

Clone or unpack the project and work from the directory containing package.json. A matching npm cache allows installation with --offline. Use the generated files in dist/ for local study. Keep the HTML files in the same folder. The root Routes.html is a build input.

```sh
npm ci --no-audit --no-fund
npm run build
npm test
node scripts/coverage.js
node tests/performance.js
python -m pip install -r tests/requirements.txt
python -m playwright install chromium firefox
```

构建产物为 `dist/Mathematics-Atlas.html`、`dist/Routes.html` 和 `dist/THIRD_PARTY.txt`。esbuild 将 JS、CSS 和数据直接嵌入主文件。CSP 只允许匹配本次脚本摘要的内嵌脚本。文件菜单里的 JSON 含个人工作内容，分享前请检查。

## Independent tests / 独立计算与交互检查

```sh
python tests/reference.py
python tests/step_reference.py
python tests/stats-reference.py
python tests/bank_reference.py
python tests/offline.py
python tests/graph-geo-ui.py
python tests/advanced-ui.py
python tests/stats-ui.py
python tests/learn-ui.py
python tests/teacher-ui.py
python tests/paths-ui.py
```

前四项在本地运行与应用独立的计算。SymPy 解析部分测试生成的可信算式，请勿将外部内容交给该脚本。浏览器检查使用断网配置。Chromium 优先使用系统可执行文件，高数、统计、考试脚本单独打包模块。`offline.py`、`graph-geo-ui.py` 和 `teacher-ui.py` 将完整 HTML 读入浏览器文档。`paths-ui.py` 使用全新 Firefox 临时配置打开本地文件。后三种整页 Chromium 检查及 Firefox 测试均可设置环境变量 `ATLAS_HTML` 指向解压出的主文件。

## Packaging / 打包

以根目录 SHA256SUMS 的明确文件清单为准。打包前核验每个条目、运行构建并核对第三方声明。只输出源码 ZIP 与校验文件。首次核对 ZIP 自身使用独立提供的摘要。下例使用 sha256sum 和 cmp。对其他版本的提交，在复核许可和内容后才可刷新清单，禁止自动纳入目录中的全部文件。

```sh
sha256sum -c SHA256SUMS
python scripts/package.py
python scripts/scan.py dist/packages/Public-Source.zip
(cd dist/packages && sha256sum -c SHA256SUMS.txt)
python scripts/package.py dist/repeat
cmp dist/packages/Public-Source.zip dist/repeat/Public-Source.zip
cmp dist/THIRD_PARTY.txt THIRD_PARTY.txt
```

The source packer verifies the reviewed paths and digests in SHA256SUMS before packaging. It writes only the source ZIP and its checksum. It never enumerates untracked files for inclusion. Review rights and update individual manifest entries for changes before packaging another snapshot. Keep the source, licences and notices together. The local HTML includes LGPL-covered code. See [distribution notes](RIGHTS.md) before considering a separate binary distribution.

CI checks `npm audit --audit-level=low` and uses pip-audit 2.10.1 against the installed test environment including transitive packages. The audited Python environment is independent of the audit tool. In a clean Git checkout, run `python scripts/licenses.py` after the build to check the tracked manifest and the licences of the pinned dependencies. Updates to dependencies require review and regeneration of the notice bundle.

CI uses a full checkout and read-only permissions. It does not publish or deploy. Repeatable ZIP bytes assume identical inputs, Python and compression libraries. Local checks do not certify classroom content or physical-device support.
