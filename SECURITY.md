# Security / 安全

No telemetry, accounts, hosted assets, remote solver or service worker. The single file constrains resources with CSP and a script digest. Input expressions use an allowlisted AST. Formula execution is synchronous. The engine has limits but cannot guarantee bounded time for arbitrary malicious expressions or data. Load trusted files only. Do not disable browser protections. Check the distribution checksum against a trusted copy.

Archives, history, exam notes, inserted images, answers and teacher marks are local plaintext. Anyone with the browser profile or exported archive may read them. Keep backups outside the browser. A previous autosave may persist. Clear storage on shared computers after securely exporting required records. No identity, encryption or proctoring is provided. Use synthetic data in reproductions. Privately inform the project maintainer before publishing a vulnerability. No public vulnerability inbox has been configured.

本程序不发送遥测信息。只导入可信 JSON、表格及图片。表达式采用受限 AST，计算同步执行，极端输入仍可能耗尽内存或长时间占用界面。不要关闭浏览器保护。存档、备用自动保存、错题、答案和教师反馈均为本地明文。请勿向学生分发教师存档。共用设备需另存必要记录后清除相应本地存储。发现安全问题请先私下联系维护者，勿附真实学生资料。尚未设置公开安全邮箱。

## Maintenance checks · 维护检查

Run `python scripts/scan.py dist/packages/*.zip` in a full local checkout after packaging. The scan examines tracked files, Git commit, tag and blob objects, and every member of the supplied ZIPs. It checks common token formats, quoted credential assignments, key headers, credential URLs, private paths, student identifiers, unexpected email addresses and sensitive filenames. It lists the category and path of a match, never the credential. Known upstream notice addresses are retained. Without Git metadata it can only examine the unpacked tree and supplied archives.

This is a pattern scan. It cannot establish the absence of secrets, detect every encoding, assess dependency vulnerabilities or replace a rights review. A match blocks release pending private investigation. If a real credential is exposed, isolate the artifact and notify the owner to revoke it. Do not publish the data, rewrite history or make a public advisory without authorization.

维护时请在完整仓库中检查历史和最终压缩包。扫描结果只说明规则匹配情况，不构成安全认证。发现敏感内容应立即停止分发，私下通知所有者并核实吊销需要。不要公开粘贴泄露内容或擅自改写历史。接受公开报告前须先建立私密联系渠道。
