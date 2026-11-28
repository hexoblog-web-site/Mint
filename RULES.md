# mint 主题开发规则 · 借鉴 Butterfly 的边界与流程

> 建立：2026-11-15 ｜ 适用：`C:\hexo\themes\mint`（Hexo 7 / EJS / 纯 CSS）
> 只读参考库：`C:\hexo\themes\butterfly` 5.7.2（与 `_refs/butterfly-5.7.2-orig` 逐字节一致，Apache-2.0）
> 用途：**整改现有版块**与**新增内容**时，统一按本规则判断要不要借、怎么借、怎么验收。

---

## 0. 一句话原则

**mint 是宿主，Butterfly 是只读依赖库。**
「站在巨人肩膀上」= 借 `scripts/` 层的算法与架构；**不等于**住进巨人的房子（把主题切成 Butterfly 再换皮）。

最核心的一条架构纪律：

> **数据层与渲染层分离。**
> Butterfly 的 helper 常把 HTML 字符串直接拼好返回（如 `related_post.js`、`aside_archives.js`），
> mint 的 helper **只返回数据**，渲染一律交回 EJS 模板。
> 借鉴时必须切掉 BF 的 HTML 输出部分，只保留算法。`scripts/helpers/tags.js::mint_tags` 是标准范例。

---

## 1. 硬红线（任何整改 / 新增均不得违反）

| # | 禁止 |
|---|---|
| 1 | 复制或改写 `themes/butterfly/layout/**`、`themes/butterfly/source/css/**` |
| 2 | 把站点 `_config.yml` 的 `theme` 改成 `butterfly` 做「换皮」（已实测翻车：圆角 `!important` 覆盖、`#nav.nav-fixed` 白底、`main.js` 空指针、favicon 404） |
| 3 | 修改只读规范库 `themes/butterfly/**` 与 `_refs/butterfly-5.7.2-orig/**` |
| 4 | 在 helper 里拼接 HTML / 类名 / 内联 `style` 并返回 |
| 5 | 用 `!important` 去压别的样式；样式一律改 mint 自己的 css 源码 |
| 6 | 在侧栏 / 卡片栏**新增调用点**，除非该需求明确就是加版块 |
| 7 | 不经验证就清空 `public/`（见 §7 陷阱） |

---

## 2. 三层借鉴矩阵

| 层 | 内容 | 借法 | 理由 |
|---|---|---|---|
| `scripts/` 插件层 | helper / filter / generator / tag | ✅ **最该借，可整文件复制** | Hexo 7 `load_plugins.js::loadScripts` 用 `hexo-fs.listDir` **递归**列出所有 `.js`，逐文件 `loadPlugin` 直接执行文件体并注入全局 `hexo`。**目录名不参与语义**，注册了不调用就不生效，零样式耦合 |
| 取数算法 / options 语义 | 排序、截断、兜底、配置化 | ✅ **借语义 + 修正缺陷** | 只改数据层，零可见变化 |
| `layout/` + `source/css/` | Pug mixin / 48 个 stylus / 80 处 `!important` | ❌ **绝对不借** | 会把 mint 的 DOM 塞进 BF 类名体系，每加一块都要打权重战，是持续复利的债 |

**结构差异不是功能差距**：BF 29 个脚本（21 helper / 7 filter / 2 generator / 19 tag / 1 event）只是拆分粒度。原先 mint 2 个脚本（`mint.js` 332 行 + `renderer.js`）功能完整，但一个文件混了 11 helper / 1 filter / 2 generator，改一处要看全文件。

**2026-11-15 批次 0 已按职责分组**：`scripts/{common,helpers,filters,generators,renderer}/` 六组 + `mint.js` 作为**唯一注册总线**。分组文件只导出 `register(hexo)` 函数、不自执行，避免 Hexo 递归加载时重复注册；`renderer/ejs_include.js` 是独立补丁，保留自执行。`mint.js` 同时导出 `registerMint` 供 `_tools` 单测 require，旧入口不破。结构见 §2.1。

**但模板 / 样式的「目录组织」属于架构，可以借**（2026-11-15 批次 0 已落地）：借的是 BF「页面级模板留 `layout/` 根、组件收进 `includes/` 按职责分目录」这条**原则**，不是它的 Pug / stylus / 类名。矩阵里「绝对不借」指的是**文件与 DOM/CSS 内容**，与目录组织不冲突。

### 2.1 目录约定（新增内容必须放对位置）

```
layout/*.ejs                     页面级模板（index/post/page/archive/category/tag/layout）—— 留根，不可移走
layout/includes/head/           head.ejs（样式入口）、scripts.ejs（脚本入口）
layout/includes/structure/      header / home_banner / footer
layout/includes/widget/         sidebar（首页/内容页共用）/ post_card / cover / pagination / toc / essay_bar / category_index / tag_index / breadcrumb
layout/includes/overlay/        console / search_modal / comments
source/css/base/                tokens / icons / file-icons / main / highlight / scrollbar / responsive
source/css/layout/              list / cards / banner / footer / essay / post / home-card / archive / flink / taxonomy-page / category-index / tag-index / breadcrumb
source/css/nav/                 导航专用（既有分组，保持）
source/js/core/                 main / sidebar / nav
source/js/modules/              banner / list / cards / randompost / footer / essay / search / post
scripts/mint.js                注册总线（唯一入口；分组文件只导出 register 函数）
scripts/common/                utils.js（共享纯函数） resolver.js（共用封面决策）
scripts/helpers/               tags / view / content / asset（helper.register）
scripts/filters/               normalize.js（before_post_render）
scripts/generators/            search_index / post_links
scripts/renderer/              ejs_include.js（EJS include filename 补丁，自注册）
```

**新增脚本的落点**：helper 进 `helpers/`、filter 进 `filters/`、generator 进 `generators/`、共享纯函数进 `common/`；新文件必须在 `scripts/mint.js` 的 `REGISTRARS` 里挂上，否则 Hexo 不会注册它（`common/` 除外，它无副作用）。

- **CSS 内所有资源引用必须根相对**（`/images/…`、`/fonts/…`），禁止 `../images/`，否则再次分组必断链。
- **资源入口只有两处**：`includes/head/head.ejs` 的 `<link>`、`includes/head/scripts.ejs` 的 `<script>`；加载顺序不可调整（`tokens.css` 在前、`responsive.css` 在后）。
- `mint_asset_v()` 按 `source/ + 路径` 解析，路径改了 helper 不用动；`?v=` 基于内容 hash。
- `include()` 按 `filename` 相对解析，同目录内可用 `./xxx`，跨目录一律写 `includes/<分组>/<文件>`。
- **脚本文件名用一个单词表示这一层做的动作/角色，不要重复领域词**：领域由所属目录与文件头注释表达。封面领域三层即 `filters/normalize.js` / `common/resolver.js` / `helpers/view.js`。
- **列表类页面复用同一套卡片组件，不复制实现**：首页与分类页都用 `includes/widget/post_card.ejs` + `includes/widget/pagination.ejs`，差异只在「是否 include 幻灯片」「是否带归档标题」。新增同类页面只写页面级模板里的 include 组合，不要另写一套 DOM。
- **「总览页」与「列表页」是两种页面，不共用组件**：`/categories/`、`/tags/` 这类**总览页**（type 由 front-matter 指定、内容是分类/标签本身而不是文章）走 `page.ejs` 的 type 分支 + 各自 widget；`/categories/xxx/` 这类**列表页**才用 `post_card.ejs` + `pagination.ejs`。总览页的专属 CSS 只在 `head.ejs` 里按 `page.type` 条件加载，不塞进 `main.css`，避免全站多背一份选择器。
- **页面级开关优先于主题级配置**：要「只让某一页没有侧栏」，写 front-matter `aside: false`，不要去改 `theme.layout.sidebar`（那会连累全站）。判定逻辑集中在 `layout.ejs` 顶部，新增同类页面级开关照此办理，不要让单个页面模板自己去判断骨架。
- **同一组件的多实例要区分配色时，用容器级变量覆盖，不写第二套选择器**：色阶与文字色只在 `base/tokens.css` 定义（`:root` 给兜底，各实例容器覆盖 `--rank-N` / `--rank-ink`），组件规则一律写 `var(--rank-N)`。热门与随机推荐的序号即此模式：模板与 `randompost.js` 零改动，JS 动态重建 DOM 后颜色仍随容器继承。新增同色系组件照此办理，禁止在组件 CSS 里硬编码第二份色值。
- **分页路径必须补 `pagination_dir`**：`hexo-pagination` 给的 `page.base` 只到列表根（首页 `''`、分类 `categories/manim/`），不含 `format` 里的 `page/` 段。`pagination.ejs` 统一用 `page.base + config.pagination_dir + '/'` 拼页码链接，否则分类/标签/归档的分页全指向 404；首页 base 为空时仍退回 `/page/`。

---

## 3. 新增内容 / 整改的决策流程（逐条走）

1. **先说这个新内容需要什么数据**（取哪些、按什么排、取几个、空了怎么办），而不是先看 BF 长什么样。
2. **查 BF 有没有对应能力**：在 `themes/butterfly/scripts/` 里找 helper / filter / generator；找不到就自己写，但仍按 §5 范式收口到 `scripts/`。
3. **读完整源码再判断**，重点看三件事：
   - 是否读 `hexo.theme.config.*` / `this.theme.*`（配置耦合）
   - 是否 `this._p(...)` / `fragment_cache` / Font Awesome 图标 / BF 专有类名
   - **是否在 helper 里直接拼 HTML**（有则必须切掉）
4. **判定缺陷，不盲从**：BF 的 `cloudTags` 是「先 `limit` 后 `sort`」，`limit:9` 取不到热度 Top9 —— mint 已反向修正为「先 filter → sort → limit」。任何借鉴都要过这一关。
5. **选借法**：零配置耦合 → 可整文件复制（遵守 §8 合规）；有耦合 → 借算法、换配置源、输出交回 EJS。
6. **落点**：数据逻辑按职责进 `scripts/helpers/ · filters/ · generators/` 对应文件（并挂到注册总线，见 §2.1），渲染进对应的 `layout/includes/**/*.ejs`（按 §2.1 分组选目录），不改 CSS 除非需求就是改版式。
7. **按 §6 验收**，并把结论追加到工作日志。

---

## 4. 能力对照表（可借清单，按优先级 / 耦合度）

| 能力 | BF 文件 | BF 做法 | 配置 / 渲染耦合 | 借法 | mint 现状与落点 | 优先级 |
|---|---|---|---|---|---|---|
| 标签取数 | `helpers/page.js::cloudTags` | options 化（`source/limit/orderby/order`）、`limit=0` 全量 | 读 `theme.card_tags`，含字号/随机色等样式层 | **已完成**：借 options 语义，修正为先 sort 后 limit，纯数据返回 | `scripts/mint.js::mint_tags`，四个模板各 1 处调用 | 范例 |
| 相关文章 | `helpers/related_post.js` | 按**共享标签数计权** + 随机兜底 + 封面/描述/日期 | `theme.related_post.limit/date_type`、`this._p()`、`post.postDesc`、`pagination-related` 类名、FA 图标，**helper 内直接拼 HTML** | 只借「权重计分算法」，输出交回 EJS | mint 生效实现在 `layout/post.ejs:60-73`（命中标签取 2 篇、不足补最新）；原 `layout/_partials/related.ejs` 是**无任何 include 的死文件**（批次 0 已归档到 `_refs/mint-relocation-retired/`），勿以它为准。升级时按权重排序即可 | **高** |
| 系列文章 | `helpers/series.js` + `scripts/tag/series.js` | `{% series %}` 构建 `hexo._seriesGroups`，`groupPosts` 按 date/title 排序 | 跨文件成对耦合 + `theme.aside.card_post_series` | 成对借，需自建 mint 配置项 | mint 无。**Manim / GeoGebra 连载正好适配** | 中 |
| 归档侧栏取数 | `helpers/aside_archives.js` | monthly/yearly 聚合 + count + order/limit + moment locale | `config.archive_dir/timezone/language`、`this._p`、返回 HTML | 只借数据聚合部分 | mint `layout/archive.ejs` 仅按年份平铺；侧栏暂无归档卡 | 中 |
| 分类层级 | `helpers/aside_categories.js` | `parent` 建树 + `depth` + `expand` | `config.category_dir`、`this._p('aside.more_button')`、返回 HTML | 借树构建算法 | mint 侧栏已有分类卡，先核对再决定 | 中 |
| 归档计数 | `helpers/getArchiveLength.js` | `fragment_cache` 按年/月/日计数 | `config.archive_generator` | 借计数算法 | mint 无 | 低 |
| 内联标签插件 | `scripts/tag/*.js`（13 文件 / 19 个 `tag.register`） | `{% note %}` `{% tabs %}` `{% mermaid %}` `{% timeline %}` 等 | 独立、零耦合 | 按需整文件复制 + 保留 LICENSE | mint 无；`_posts` 只用了 Hexo 内置 `{% post_link %}`（6 处）与 GeoGebra `{%n}` 占位符（4 处，非 Hexo 语法） | 按需 |
| 随机封面 | `filters/random_cover.js` | `before_post_render` 归一化 | `theme.cover.*` | 借语义 | **已完成** `mint.js` 的 `before_post_render` + `mint_cover` | 已完成 |
| 懒加载 | `filters/post_lazyload.js` | 替换 `img src` | `theme.lazyload.*` | 不借 | **已有** 10 处 `loading="lazy"` | 不需要 |
| 注入机制 | `helpers/inject_head_js.js` | 生成大段内联 JS（darkmode / pjax / theme_color） | 强耦合 BF 配置 | 不借；`inject.head/bottom` 的**思路**可参考 | mint 目前写死在 `includes/head/head.ejs` | 低 |
| 404 / CDN / stylus / welcome / init | `events/*.js`、`common/default_config.js` | 生成 404、CDN 合并、Stylus 渲染器、欢迎语、默认配置深合并 | 绑定 BF 技术栈 | 不借 | mint 用 `source/404.md`、19 个纯 CSS、直接读 `_config.yml` | 不借 |

> **注意**：`scripts/tag/` 是 Hexo **内联标签插件**（`{% note %}` 之类），与文章标签 taxonomy 无关。tags 取数逻辑在 `helpers/page.js::cloudTags`，不要找错地方。

---

## 5. 标准落地范式（以 `mint_tags` 为准）

1. 读 BF 源码 → 写出「借什么 / 不借什么 / 为什么」的判断（先说思路）。
2. 改造前抓 **DOM 基线**：`node _tools/_tags_dom_snapshot.js _tools/_tags_baseline.json`
3. 在 `scripts/helpers/*.js` 写**纯数据 helper**，用 options 收口；模板只传 options，不直接碰 `site.tags` / `site.posts`。
4. 边界必测：空数据源、`source` 显式传 `undefined`（用 `hasOwnProperty` 区分「没传」与「传了空值」）、不污染原数组、排序稳定性。
5. 生成 → 抓 DOM 后快照 → 逐字节 diff。
6. 追加工作日志，记录判断依据与可回滚点。

---

## 6. 验收标准

**默认「零可见变化」**，除非该需求明确就是改版块。每完成一次借鉴必须全部通过：

| 检查 | 命令 / 标准 |
|---|---|
| 构建 | `npx hexo generate` 零报错 |
| 逻辑单测 | 新增 helper 照 `_tools/_mint_tags_logic_test.js` 写，全绿（现 14/14） |
| DOM diff | `node _tools/_tags_dom_snapshot.js _tools/_tags_after.json` 后与 `_tools/_tags_baseline.json` 比对，**0 处差异** |
| 整站回归 | `node _tools/_mint_after_rollback_verify.js` → `PASS`：0 同源 404 / 0 JS 错误 / 0 破图 |
| CSS | 该次改动若非版式需求，`source/css/**` **0 个文件被修改** |
| 调用点 | 侧栏 / 卡片栏调用点数量不变、DOM 类名不变 |
| 预览 | `node _tools/serve_public.js 4027 public` → `http://127.0.0.1:4027` |

---

## 7. 已知陷阱

- **`source/uploads/` 只有 3 个文件，文章却引用 2897 张 `/uploads/litimg|allimg/` 图片**：这些是手动放在 `public/uploads/` 的线上资源。`hexo clean` 或移走 `public/` 会全丢，必须先备份再合并回来。长期应迁进 `source/uploads/`。
- **不清 `public/` 直接换主题会残留上一主题静态资产**：曾出现 `public/js/main.js` 是 Butterfly 的 33KB 版、mint 页面引用后全站 `addEventListener` 空指针。换主题必须清 `public` + `db.json` 再全新生成。
- **BF「先 limit 后 sort」是缺陷**，任何涉及 TopN 的借鉴都要改成先排序后截断。
- **BF helper 普遍读 `hexo.theme.config.*` / `this._p()`**，直接复制会 `undefined`；必须换成 mint 的配置读取。
- **`common/default_config.js` 不注册任何东西**，只导出配置对象给 `events/init.js` require —— 这正说明目录名无语义。
- 历史截图 `mint-tags-*.png`（08:57）属于**已回滚**的第二轮 Butterfly 结构化版本，不代表当前 DOM。当前结构为 `.card-home-tags > .card-tag-cloud` / `.taxonomy-cloud` / `.post-bottom-tools > .post-tag`。

---

## 8. 合规（Apache-2.0）

Butterfly `package.json` 标注 **Apache-2.0**，附 `themes/butterfly/LICENSE`。

- **整文件复制**进 mint：保留原版权声明与 LICENSE 副本，修改过的文件须标注变更，并在主题内保留 NOTICE 说明来源。
- **只借算法思路、自己重写**：不涉及复制，但仍建议在 helper 注释里注明「对齐 Butterfly X 语义」及差异点（现有 `mint_tags` 注释即此写法）。
- mint 目前有 `package.json` 但**无 LICENSE 文件**；对外分发前需补齐。

---

## 9. 路径速查

| 用途 | 路径 |
|---|---|
| 宿主主题 | `C:\hexo\themes\mint` |
| 只读规范库（原版） | `C:\hexo\themes\butterfly` ＝ `C:\hexo\_refs\butterfly-5.7.2-orig` |
| 站点配置 | `C:\hexo\_config.yml`（`theme: mint`） |
| 主题配置 | `C:\hexo\themes\mint\_config.yml` |
| 注册总线 | `C:\hexo\themes\mint\scripts\mint.js` |
| 数据逻辑 | `scripts\{common,helpers,filters,generators,renderer}\`（见 §2.1） |
| 页面级模板 | `C:\hexo\themes\mint\layout\*.ejs`（7 个，留根） |
| 组件模板 | `C:\hexo\themes\mint\layout\includes\{head,structure,widget,overlay}\*.ejs` |
| 样式 / 脚本 | `source/css/{base,layout,nav}\`、`source/js/{core,modules}\`（见 §2.1） |
| 验证脚本 / 本地服务 | `C:\hexo\_tools\` |
| 搬迁计划与验收基线 | `C:\hexo\_refs\mint-relocation-plan.md`、`_refs\relocation-before\`、`_refs\relocation-after\` |
| 备份与快照 | `C:\hexo\_refs\`（`mint-before-relocation`、`mint-before-tags-rollback`、`heo-nav-port`、`public-butterfly-stale`、`butterfly-src`） |

## 10. 待办（未开工，需明确指令）

- `themes/mint/_config.yml` 的 `container_width: 1400px` → 用户此前要求 **1440px**，尚未改。
