# 模块接口 / Interfaces

Each ES module exports `mount(ctx)` and may return a cleanup function. Dispose observers, timers and listeners before replacing a view. The root remounts on language, theme and mode changes. The seven mode keys are `calc`, `graph`, `geo`, `advanced`, `stats`, `learn` and `teacher`.

|Field|Contract|
|---|---|
|`left,main,right`|独立滚动的 DOM 面板。主视图使用相对定位。窄屏时侧栏覆盖画布。|
|`state,all`|当前模式的 JSON 对象和所有模式的状态映射。不可持久化函数、DOM 或 BigInt。|
|`save(), go(id), course()`|请求防抖保存、切换模式、打开考纲。|
|`lang,theme,t(zh,en)`|zh/en，light/dark，选择本地化文案。|
|`esc(value), toast(message)`|不可信文本写入 HTML 前转义，或直接用 textContent。提示条接收纯文本。|
|`download(name,data,mime)`|生成本地下载，data 是字符串或 Blob。|

## Mathematical API

* `parse(text,precise=false,defs={})` returns a validated mathjs AST. Precise constants use BigNumber. Name and function allowlists protect the evaluator. No script strings, user assignments, property access or arbitrary calls. The calculator handles its own single-letter definition syntax outside evaluation.
* `calculate(text,{angle,digits,fixed,scope,defs,action})` returns `{status,value,approx?,steps?,code?}`. Values are presentation strings. Status is exact, symbolic, approx, undefined, none, unsupported or error. Steps carry rule, from, to and condition. Actions are auto, solve, factor, diff, integrate, domain and range. The API also accepts expand and simplify for polynomial collection. A consistent rank-deficient system returns unsupported with a rank notice when a parametric family cannot be displayed. Scope values and unary definitions are parsed again with a recursion budget.
* `compileReal(text,angle='rad')` returns a fast closure accepting named numeric variables. Compile errors throw. Nonfinite and unsupported real sample values return NaN to break paths. A sample cannot certify a domain or prove nonexistence.
* `bank(lang)` returns exercise records with permanent numeric IDs. `grade(item,text)` returns a constrained grading status. Proof rubrics remain separate. All display labels originate locally.
* Coordinate data, geometry constraint nodes, statistical experiments and learning attempts retain their own typed-by-convention schemas. See each mode's document and defaults in its mount function. Stored workspaces use version 2 with mode, language, theme, optional bookmarks and all. Migration accepts v1 modules. Older unknown or future formats fail closed at the root. Submodule validation varies. Only import trusted archives.

## Learning paths · 0.2.0-alpha.2

`installPaths(ctx)` integrates with the seven existing modes. It returns a mounted learning view, a temporary experiment state for the relevant existing mode, or null. Optional v2 archive fields include `paths.quad`, `paths.prob`, active `pathView` and temporary `pathLab`. Each route stores the seed, stage 0–4, exploration data, three independent drafts, completion and review flags. All task answers are regenerated from the versioned code and seed. The ordinary mode states remain separate.

`paper(track,seed,round,t)` produces a task and ordered fields. Seed range is 0–999999999. Rounds 0, 1, 2 are practice, retry and quiz. `check(field,input)` returns a diagnosis code. `printable(task,false)` projects a student-safe subset before static rendering. See [route tests](BUILD.md).
