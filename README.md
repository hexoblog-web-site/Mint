# Mint（绿芥末）· Hexo 主题 — 接手说明文档

> 适用对象：接手本主题开发 / 维护的同学。
> 当前版本：**v0.2.0** ｜ 最后更新：2026-11-28
> 一句话定位：**以单一蓝绿色相为视觉基线的零构建链 Hexo 主题**，首页、侧栏、内容页与页脚均 1:1 复刻 `blog.zhheo.com`。

---

## 0. 三句话先搞清楚的事（否则容易踩坑）

1. **输出目录不是 `public/`，是 `public_mint/`**。
   站点主配置 `_config.mint-test.yml` 里写了 `public_dir: public_mint`；默认 `_config.yml` 仍是 `public_dir: public` + `theme: Sugar`，**不带 `--config` 跑命令会生成到别处**。
   旧的 `public/` 残留目录 2026-11-14 复核已不存在，当前只有 `public_mint/`（本站）与 `public_anzhiyu/`（另一主题）。本地预览 / 部署一律以 `public_mint/` 为准。
2. **预览命令**：
   ```bash
   cd /c/hexo
   npx hexo clean --config _config.mint-test.yml   # 必要时清 public_mint
   npx hexo g      --config _config.mint-test.yml   # 生成到 public_mint/
   npx hexo s      --config _config.mint-test.yml   # 本地服务
   ```
3. **零构建链**：EJS 模板 + 原生 CSS + 原生 JS，**不依赖任何 Hexo 插件、不跑 webpack/postcss**。
   站点需安装 `hexo-renderer-ejs`（Hexo 7 默认不自带）。所有配色集中在 `source/css/base/tokens.css`，改主题色只动那一个文件。

---

## 1. 主题由来与设计基线

| 模块 | 复刻来源 | 说明 |
|------|----------|------|
| 视觉色相 / 整体调性 | `blog.zhheo.com`（何兆伦主题） | 单一色相（H 205–221°）+ 高调明度 + 3% 点睛蓝 |
| 导航条 / 中控台 / 即刻 | `blog.zhheo.com` | `#nav` 四段式 + `#console` 弹层 |
| 首页幻灯片 / 列表卡片 | `blog.zhheo.com` | 双列封面卡 + 轮播大横幅 |
| 侧栏「今日热门 / 公众号 / 标签云 / 网站统计」 | `blog.zhheo.com` | 四张卡 1:1 |
| 页脚 | `blog.zhheo.com` | `#footer_deal` / `#heo-footer` / `#footer-bar` 全结构 1:1（§7） |
| 侧栏「做客卡片 / 时间卡 / 倒计时 / 岁月日历」 | `blog.cancin.cn` | 早期 1:1 |

**关键约束（来自 anzhiyu 原版的侧栏卡片）**：anzhiyu 用 `1rem = 20px`（JS `setFontSize` 动态设根字号）。
Mint 没有照搬它的根字号机制，而是**把原站 px 几何值按本主题自己的 rem（1rem=16px 约定）折算后写死**，所以侧栏与页脚样式独立、不依赖原站运行时字体缩放。

---

## 2. 目录结构与关键文件

```
themes/mint/
├─ _config.yml                 # 主题全部配置（注释极详，改配置先读这个）
├─ RULES.md                    # ★ 借鉴 Butterfly 的开发规则（新增内容前先读）
├─ layout/
│  ├─ layout.ejs               # 总骨架：header / essay_bar / main / sidebar / footer / console / scripts
│  │                            #   侧栏三级判定：layout.sidebar → page.aside → layout: page-full
│  ├─ index.ejs                # 首页（幻灯片 + 列表 + 分页）
│  ├─ post.ejs / page.ejs / archive.ejs / category.ejs / tag.ejs   ← 页面级模板，必须留根
│  └─ includes/                # 组件模板（按职责分组，页面级模板不可移入）
│     ├─ head/       head.ejs（样式入口，顺序不可调）  scripts.ejs（脚本入口）
│     ├─ structure/  header.ejs  home_banner.ejs  footer.ejs
│     ├─ widget/     sidebar.ejs  post_card.ejs  cover.ejs
│     │              pagination.ejs  toc.ejs  essay_bar.ejs
│     │              category_index.ejs（分类总览页）  tag_index.ejs（标签总览页）
│     │              breadcrumb.ejs（面包屑，全站自动层级）
│     └─ overlay/    console.ejs  search_modal.ejs  comments.ejs
├─ source/
│  ├─ css/
│  │   ├─ base/     tokens.css（所有变量） icons.css file-icons.css main.css
│  │   │            highlight.css scrollbar.css responsive.css
│  │   ├─ layout/   list.css cards.css banner.css footer.css essay.css post.css
│  │   │            taxonomy-page.css（/categories/ 与 /tags/ 共用页头+统计）
│  │   │            category-index.css  tag-index.css（两页各自的卡片层）
│  │   │            breadcrumb.css（面包屑，非首页加载）
│  │   └─ nav/      导航专用 6 个（既有分组，保持）
│  ├─ js/
│  │   ├─ core/     main.js sidebar.js nav.js
│  │   └─ modules/  banner.js list.js cards.js randompost.js footer.js
│  │                essay.js search.js post.js
│  ├─ fonts/  images/         # 字体与全部附件（CSS 内一律根相对引用）
│  └─ ...
└─ scripts/                    # Hexo 自定义扩展（按职责分组，Hexo 递归加载）
   ├─ mint.js                 # ★ 注册总线：唯一入口，分组文件只导出 register 函数
   ├─ common/                 # utils.js（共享纯函数） resolver.js（共用封面决策）
   ├─ helpers/                # tags / view / content / asset
   ├─ filters/                # normalize.js（before_post_render 封面归一化）
   ├─ generators/             # search_index（search.json） post_links（post-links.json）
   └─ renderer/               # ejs_include.js（让原生 include 拿到 filename）
```

> ⚠️ 改侧栏 / 页脚 / 随机推荐这三块，重点看 `sidebar.ejs` + `footer.ejs` + `scripts.ejs` + 对应的 `cards.css` / `footer.css` + `randompost.js` / `footer.js`。

---

## 3. 配置总览（`_config.yml` 各段）

| 配置段 | 作用 | 备注 |
|--------|------|------|
| `site` | logo / 标题 / favicon | |
| `navbar` | 导航条（内容已写死在 `header.ejs`，此段的 `menu` 仅留作兼容） | `show_search` 控制全屏搜索面板 |
| `console` | 中控台弹层数据（头像/问候/四项指标/最近文章/必看/标签） | |
| `layout` | 容器宽度 1400 / 侧栏 393 / 列表 944；列表三档断点 | 列表宽度不变，余量给侧栏 |
| `home_banner` | 首页幻灯片（取最近 N 篇 / 手动指定） | `interval:0` 关自动轮播 |
| `cover` | 统一生成封面（写 `cover_title` 即出图，无需作图） | 差异化能力 |
| `sidebar_widgets` | **侧栏组件顺序表**，见下表 | 增删排序只改这里 |
| `randompost` / `category_card` | 随机推荐 / 分类卡参数 | |
| `breadcrumb` | 面包屑（按页面自动生成层级） | 见 §6.8 |
| `category_index` | **分类总览页** `/categories/`（页头面板 + 统计胶囊 + 每分类最新 N 篇） | 见 §6.5 |
| `tag_index` | **标签总览页** `/tags/`（同款骨架，2 列卡片 + 每标签最新 N 篇） | 见 §6.6 |
| `wechat` / `hotpost` / `tag_cloud` / `webinfo` | 四张 zhheo 风格侧栏卡 | |
| `author_card` | 做客卡片（图全在 `images/`） | |
| `features` | 暗色/本地搜索/目录/代码复制/字数/相关/回顶/TOC/RSS | |
| `search` | 全屏搜索面板（走本地 `/search.json`） | |
| `post` / `comments` / `links` | 文章页 / 评论插槽 / 友链页 | |
| `essay` | 即刻短文横条 | |
| `footer` | **页脚**（zhheo 1:1 配置，见 §7） | 同时兼容旧字段 `social/list.project/footerBar.*` |
| `cdn` / `inject` | 第三方资源（默认全关）/ head·bottom 注入 | |

### 侧栏组件顺序（`sidebar_widgets`）

```yaml
sidebar_widgets:
  - profile          # 做客卡片（cancin 风）
  - wechat           # 公众号订阅（zhheo #card-wechat）
  - timecard         # 时间卡
  - countdown        # 春节倒计时
  - archive_calendar # 岁月日历
  - hotpost          # 今日热门（编号榜单，10 色）
  - randompost       # 随机推荐（借热门框架，刷新换 5 篇）
  - tags             # 标签云（zhheo #card-home-tags）
  - webinfo          # 网站统计（zhheo #card-webinfo）
  - categories       # 分类（借热门框架，双列 + hover 篇数）
```

> 早期「站内搜索」侧栏组件已**移除**，搜索改走导航条放大镜的全屏面板（`search.js` + `/search.json`）。

### 侧栏开关：三级判定（`layout.ejs`）
优先级从高到低，前一级命中就不再往下看：

| 级别 | 写法 | 效果 |
|---|---|---|
| ① 页面 front-matter | `aside: false` 或 `layout: page-full` | 该页**无侧栏**，内容独占整行（`data-sidebar="none"`） |
| ② 页面 front-matter | `aside: true` | 强制出侧栏（全局设 `none` 时也能单页开） |
| ③ 主题配置 | `_config.yml` → `layout.sidebar` | `right` / `left` / `none`，全站默认 |

- 命中 `none` 时：不输出 `<aside class="mint-sidebar">`、`.mint-container` 输出 `data-sidebar="none"`（`main.css` 已有单列栅格）、中控台里的「收起侧栏」按钮也一并隐藏（`console.ejs` 收 `sidebarMode` 入参）。
- `sidebar.js` 找不到 `.mint-sidebar` 会直接 `return`，无侧栏页面不会报错。
- 当前 `source/categories/index.md` 与 `source/tags/index.md` 都写了 `aside: false`，所以这两个总览页天然无侧栏。

---

## 4. 首页（幻灯片 + 列表卡片）

- **幻灯片**（`home_banner.ejs` + `banner.css` + `banner.js`）：12px 圆角大横幅，左下标题 + `★ 标签` + 指示点，右下左右箭头；底色取文章 `main_color`，底部 120px 同色渐变蒙版托白字；自动轮播 `interval` 毫秒。
- **列表卡片**（`home_card.ejs` + `home-card.css`），三档响应式：
  - **封面**：16:9 内嵌在卡片白底内衬里（桌面 20px / 平板与手机 14px），自身 10px 圆角，四周留白均匀——对齐线上列表卡的「白卡纸」形态，不再顶到卡边。
  - **桌面 ≥1024px**：两列，标题 18px。
  - **平板 768–1023px**：两列，标题 15.5–16px 流式跟随卡宽，长标题不折行。
  - **手机 ≤767px**：单列，标题 16px，摘要放一行。
  三档只改字号与内衬，卡片内部结构不变；配色全部走 `tokens.css`，明暗自动跟随。

---

## 5. 今日热门（10 色配色）

`sidebar.ejs` 的 `widget === 'hotpost'` 渲染编号榜单；无阅读量统计时按 `top → 最新` 取，也可用 `theme.hotpost.posts` 手动指定顺序。
序号 `1–10` 各一个底色（白字，暗色同样适用）；第 11 条起落回浅槽样式。hover 时整条反相（主题色底 → 卡片底色 + 深色数字）。

| 序号 | 颜色 | 色值 |
|------|------|------|
| 1 | 红 | `#E5484D` |
| 2 | 橙 | `#E8730C` |
| 3 | 金 | `#D9A404` |
| 4 | 绿 | `#12A25C` |
| 5 | 青 | `#0E9AA7` |
| 6 | 蓝 | `#1D7FD6` |
| 7 | 靛 | `#3B5BDB` |
| 8 | 紫 | `#7A4DE8` |
| 9 | 品红 | `#B23BC0` |
| 10 | 灰蓝 | `#5B6B7C` |

配色写在 `source/css/layout/cards.css` 的 `.post-rank[data-rank="1"…"10"]`。要换色只改这里。

---

## 6. 侧栏定制组件

### 6.1 公众号订阅（`wechat`）
一条 60px 高绿色渐变横条（135deg `#a2d65e → #56ab2f`，12px 圆角），整条可点；样式 1:1 抄 zhheo `#card-wechat`。配置：`title / link / subtitle`。

### 6.2 标签云（`tags`）
1:1 复刻 zhheo `#card-home-tags`：`＃` + 标签名 + 灰底篇数徽标。配置：`tag_cloud.count`。

### 6.3 网站统计（`webinfo`）
1:1 复刻 zhheo `#card-webinfo`：文章总数 / 建站天数 / 全站字数 / 最后更新。
**性能提示**：全站字数由 `mint_total_words()` helper **进程级记忆化**（构建期只算一次），切勿改成每页 `site.posts.forEach` 重算——否则构建会从 16s 涨到 60s+。

### 6.4 分类卡（`categories`）— 借热门框架 + 双列 + hover 篇数
- 复用「今日热门」卡片骨架（`.card-widget > .item-headline + 列表`）。
- `.category-grid` 是 **2 列 grid**，每行两个分类。
- 篇数默认藏起来，**鼠标滑过该分类时**在右侧浮出（`opacity:0; translateX(4px)` → hover 显现）；**触屏**（`@media (hover:none)`）常显篇数。
- 配置：`category_card.title / more_text / count`（0 = 全部，按篇数倒序）。

### 6.5 分类总览页 `/categories/`（`category_index`）— 对齐 blog.zhheo.com
结构：
1. **页面通栏** `.mint-page-head`（公共组件 `page-head.css` + `page_head.ejs`，渲染在导航下方）：左边「🏠 首页 › 分类」，右边统计胶囊。标题默认取页面 `title`（分类），`category_index.title` 只用来覆盖文案、`{count}` 换成分类数；原来那句 48px 的「查看不同领域的 N 个分类。」已删除。
2. **统计胶囊** `.tag-page-stats`：分类 / 文章 / 标签，挂在面板右侧，透明胶囊 + hover 浮白卡（`show_stats: false` 关）。
3. **分类卡** `.category-list-item`：左侧 140px 竖标（图标 + 名称 + 篇数），右侧 **2 列网格**列出该分类最新 `posts_per_category`（默认 8）篇标题；手机竖标转横向铺满、标题转单列。

- **无侧栏**：靠 `source/categories/index.md` 的 front-matter `aside: false`，**不动全局 `layout.sidebar`**。
- **数据**：`site.categories` 原生遍历，`c.posts` 按 `date` 毫秒值倒序取前 N（不用 Warehouse 的 `'-date'` 链式语法，避免 Query 被改写）；排序 `sort: count`（篇数降序，同 zhheo）/ `name`；`show_empty: false` 默认隐藏 0 篇分类。
- **落地文件**：`layout/includes/widget/category_index.ejs`、`source/css/layout/category-index.css`（仅本页加载）、`page.ejs` 的 `page.type === 'categories'` 分支、`head.ejs` 条件挂载。
- ⚠️ 分类页**不再渲染** `post-header`（通用标题），也不 include 通用面包屑：标题与路径都在导航下方的通栏里，唯一的 `h1` 由面包屑的 `big` 模式给出。

### 6.6 标签总览页 `/tags/`（`tag_index`）— 对齐 blog.zhheo.com
与分类总览页共用**页面通栏 + 统计胶囊**（`page-head.css` / `page_head.ejs` + `taxonomy-page.css`），卡片层各自独立。差异是为「50 个标签」这个体量做的，别把两页抄成一份：

| | 分类页 | 标签页 |
|---|---|---|
| 卡片容器 | **单列** flex | **2 列** grid |
| 竖标宽度 | 140px | 120px |
| 右侧标题 | **2 列** grid，8 条 | **单列** flex，3 条 |
| 统计顺序 | 分类 / 文章 / 标签 | 标签 / 文章 / 分类（当前页排最前） |

- **标签名允许两行**（`-webkit-line-clamp: 2`）：zhheo 原版是单行 ellipsis，因为它标签名只有 2-4 字；本站有「Manim边学边做」「坐标系与函数」这类，单行会被截成「Manim边...」等于没信息。实测两端 50 个名字零截断。手机竖标保持 88px（收到 76px 时「Manim边学边做」两行放不下，换来的 12px 只够标题多 1 个字）。
- **数据**：复用 `mint_tags`（`limit: 0` + `orderby: length`，已处理空标签与排序），拿不到 helper 时退回 `site.tags`；`t.posts` 同样按 `date` 倒序取前 `posts_per_tag`。
- **落地文件**：`layout/includes/widget/tag_index.ejs`、`source/css/layout/tag-index.css`、`page.ejs` 的 `page.type === 'tags'` 分支、`head.ejs` 条件挂载。
- ⚠️ `page.ejs` 的面包屑要同时排除 `categories` 与 `tags`：两页的「首页 › 标签」已经在通栏里，再渲染通用面包屑会重复。

### 6.7 随机推荐（`randompost`）— 静态站无服务端的随机方案
静态站没有服务端随机，方案分两步：
1. **构建期**：`sidebar.ejs` 把最近 `pool`（默认 40）篇文章序列化为 JSON，嵌入 `<script type="application/json" class="random-post-pool">`（`<` 已转义为 `\u003c` 防注入），字段 `{t,u,c}`（标题/链接/分类）。
2. **前端**：`randompost.js` 每次加载（含刷新）用 Fisher–Yates 洗牌抽 `count`（默认 5）条，渲染成与「今日热门」完全相同的条目结构；点右上角「换一批」就地重抽（排除与当前批完全相同的组合，最多重试 3 次），图标带旋转动画 `rp-spin`。
- 文本一律走 `textContent`，标题含 `< > &` 也不破版。
- 配置：`randompost.title / count / pool / refresh_text`。

### 6.8 面包屑导航（`breadcrumb`）— 对齐 mirage 的 `get_breadcrumbs()`
信息架构照搬 mirage：「首页 › 分类 › 正文」，但正文层用**真实文章标题**（mirage 写死泛称 Content），并且分类名可点回该分类归档。

| 页面 | 输出层级 | 位置 |
|---|---|---|
| 文章 | 首页 › 分类 › 分类名 › 标题 | `#post` 白卡内、正文之前（带 `--divider` 底部细分线） |
| 分类详情 | 首页 › 分类 › 分类名 | **页面通栏**（`big` 模式，末项即 h1） |
| 标签详情 | 首页 › 标签 › 标签名 | 同上 |
| 归档 | 首页 › 归档 [› 年份] | 同上 |
| 分类 / 标签总览 | 首页 › 分类 / 标签 | 同上 |
| 独立页 | 首页 › 标题 | `.mint-page` 顶部 |
| 首页、/page/N/、友链、朋友圈 | **不渲染** | — |

- **两种形态**：普通模式（13.5px 胶囊链）用于文章页与独立页；`big` 模式把**末项升格成 `<h1 class="mint-page-head-title">`**（22px/700），用于导航下方那条页面通栏——`首页 › 分类` 里的「分类」既是面包屑的当前位置，也是页面唯一的标题，不再另写一份图标 + 箭头 + h1。
- **视觉**：起点「首页」是全条唯一的品牌色胶囊（`--brand-tint` 底 + 房子图标，hover 变实心 `--brand` + 白字浮起）；中间层纯文字、hover 浮淡紫底；当前项 `--c-heading` 加粗 + 省略号。全部走 tokens，暗色与四种品牌色自动跟随。
- **两个坑**：
  1. 分隔符是 `.mint-breadcrumb__item + .mint-breadcrumb__item::before` 伪元素，**不能做成独立节点**——flex-wrap 换行时独立的分隔符会单独留在行尾变成孤箭头。
  2. 容器**必须用 `div[role=list]` 而不是 `ol/li`**：`markdown.css` 的 `#article-container ... ol:not(li ol)` 会给任何 `ol` 套上「卡片底 + 01/02 编号 + 竖线」的正文列表样式，面包屑会被整片污染。
- **移动端**：文章页隐藏最后一项（标题就在下方 `h1`），收成「首页 › 分类 › 分类名」，倒数第二层提成当前项样式，避免折行与半截标题。
- **落地文件**：`layout/includes/widget/breadcrumb.ejs`（`divider` / `big` / `titleOverride` 三个可选参数）、`source/css/layout/breadcrumb.css`（`head.ejs` 里非首页加载）。通栏之外只剩 `post.ejs` / `page.ejs` 各一行 include。

### 6.8.1 页面通栏 `page-head.css` — 归档 / 分类总览 / 标签总览 / 分类标签详情共用

```
导航条（全宽 60px）
┌──────────────────────────────────────────────────────────────┐
│ [🏠 首页] › 分类                      📁 11   📄 264   🏷 50 │   ← 通栏：与内容区同宽，圆角卡片
└──────────────────────────────────────────────────────────────┘
正文
```

**为什么单独占一行**：页头原先跟列表挤在同一块白卡里（总览页）或散成「面包屑 / 标题 / 年份长条」三段（归档页）。单独成条后，路径与标题合并在一条横线上（见 §6.8 的 `big` 模式），右侧信息区靠右，页面结构变成「导航 / 页面条 / 正文」三层。

| 层 | 做法 |
|---|---|
| 容器 | `.mint-page-head`：`width: calc(100% - 48px)`、`max-width: calc(--container - 48px)`、`margin:16px auto 0`。**不能铺满视口**——整条顶到屏幕边缘会越过内容边界，与下方列表左右都错位 |
| 内容 | `.mint-page-head__inner`：flex、`gap:12px 20px`、`padding:14px 22px`；`flex-wrap` 让窄屏右侧信息能整段落到第二行 |
| 面包屑 | 直接 include `breadcrumb.ejs`（`big:true`）。**不是另写一套**：起点「首页」复用 `is-home` 胶囊，箭头复用 `.item + .item::before`（这里放大到 7px/2px 配 22px 标题），末项由组件输出 h1 |
| 标题 | 就是面包屑末项，样式 `.mint-page-head-title`：22px / 700 / `letter-spacing:.5px`（中文两字标题在 22px/700 下容易糊成一块，Mint 的封面标题同样加字距）。**不能叫 `.archive-title`**——那是列表卡标题（18px/600 + `margin-bottom:12px`），同名规则会把页头 h1 整条覆盖掉（实测踩过） |
| 右侧区 | 各页自己放，统一 `margin-left:auto` 靠右：归档页是年份胶囊 + 计数，总览页是统计胶囊（分类/文章/标签），详情页是「共 N 篇」 |
| 正文衔接 | `#body-wrap.has-page-head .mint-container` 的 `padding-top` 从 `--gap-section`(60/32) 收到 16px；分类/标签总览页的 `.mint-page` 白卡同时去掉（`.has-tax-index`），否则列表会被两层内距往里挤两圈 |

- **年份页** `/archives/2024/`：面包屑自动变成「首页 › 归档 › 2024」，「归档」可点回总览；右侧仍是年份胶囊（当前年高亮）+「共 264 篇，2026 年 86 篇」。
- `<768px`：padding 收 `12px 16px`，标题 20px；归档页的 `.archive-filter` 用 `order:3` + `width:100%` 换到第二行横向滚动，绝不折行把条撑高。
- **落地文件**：`layout/includes/widget/page_head.ejs`（三行式：`[🏠] › 标题` + 右侧按页面类型分支）、`source/css/layout/page-head.css`（`head.ejs` 里归档 / 总览 / 分类标签详情五类页面加载，须排在 `breadcrumb.css` 之后）、`source/css/layout/archive.css`（只剩 `.archive-filter` / `.archive-count`）、`source/css/layout/taxonomy-page.css`（只剩统计胶囊）。原来各页模板里的 `header.mint-page-head` 结构、`h1.mint-page-head-title` 全部删除。

### 6.9 做客卡片 / 时间卡 / 倒计时 / 岁月日历
早期 1:1 复刻 `blog.cancin.cn`，数据全部本地生成；图都在 `source/images/`（`author-cover.svg` / `avatar.*` / `icon-*.svg` / `QEhcc.webp`）。换图直接替换同名文件。

---

## 7. 页脚（blog.zhheo.com 1:1）

> **2026-11-14 重写**：原先按 `anzhiyu` 复刻的页脚（`#footer-wrap` / 运行时间挂牌 / 5 枚 shields 徽章）与目标站首页页脚差很多，现已整体换成 `blog.zhheo.com` 的 `#footer`。全站统一，首页与文章页共用同一套。

`footer.ejs` + `footer.css` + `footer.js`，抓样基线存于 `C:\hexo\_tools\ref-zhheo-post\footer-ref.json`：

```
#footer            1430×532 · flex column · gap 20 · align center · margin-top 24
                   background: linear-gradient(transparent 0%, #fff 25%)
                   （两档 token：outer / group 24 · in 20，见 §7.3）
 ├ #footer_deal    778×72   · 8 个 32×32 深底圆钮（margin 20px 27px）
 │                           + 中间 50×50 圆头像（margin 0 20px，点击回顶）
 ├ #workboard      288×66   · 挂牌 / 运行时间上下两行居中，行距 20（§7.2）
 ├ #heo-footer     1200×200 · 9 × .footer-group / space-between / padding 0 20
 │                           .footer-title 16px·700·lh32·margin-left 8
 │                           .footer-item  16px·lh16·padding 8·圆角 99px
 ├ #ghbdages       675×20   · 5 枚本地 shields SVG（§7.1）
 └ #footer-bar     1430×99  · #f7f7f9 底 / .footer-bar-links 1400·padding 20px 30px
     .footer-bar-left   © + 20px 作者头像 + 12px 备案组 + 绿点状态灯
     .footer-bar-right  5 个 14px 快捷链接 + CC 4.0 图标组
```

- **已移除**：`#anzhiyu-footer`（4 列分组）、`#footer-wrap`（旧外壳）。
  `#ghbdages` 5 枚徽章与 `#workboard` 上下班挂牌均于 2026-11-14 按需求重新接入（§7.1 / §7.2），沿用本地素材、零外部图片请求；`footer.js` 重新绑定 `#runtimeTextTip`。
- **颜色全部走 `tokens.css`**：圆钮底 `--text-heading` / 图标 `--bg-card` → 亮色深底白图标、暗色浅底深图标；底栏 `--bg-subtle`；不维护第二套页脚色值。
- **配置**（`footer:` 段）：`runtime`（上班摸鱼，§7.2）、`bdageitem`（5 枚徽章，§7.1）、`socialBar.left/right`（各 4 个，icon 用本地 Remix 类名）、`groups`（9 列；列可加 `random` 刷新按钮 / `more` 更多链接）、`bar_links`（右侧 5 链接）、`since` / `copyright_holder` / `icp` / `police` / `status_text` / `show_powered_by` / `cc`。旧字段 `social` / `list.project` / `footerBar.*` 仍兼容。
- **响应式**（对齐目标站 390 视口实测）：≤767 隐藏中间头像，8 个圆钮保持 `20px 27px` 排成两行（144 高），链接区改 flex 两列，底栏版权 / 备案 / 状态灯 / 快捷链接全部居中。
- **实测**：1440 下 `#footer` 486、`#footer_deal` 778×72、`#heo-footer` 1200×200 / 9 列、`#footer-bar` 98，头像居中偏差 0；明暗 / 390 手机端 / 文章页四组零 JS 报错、零横向溢出。
- **版权行三段对齐（2026-11-14 修正）**：`©…By` / 20px 站长头像 / 站名必须严格同一水平线。两个坑：
  1. `main.css` 的 `.author-avatar`（侧栏 58px 作者卡）带 `margin-bottom: 12px`，**类名撞车**会命中页脚这枚 20px 头像；flex 居中按 margin box 计算，头像内容上浮 6px。已在 `#footer .author-avatar` 显式 `margin: 0; flex: 0 0 20px` 并锁定尺寸。
  2. 粗体中文的 ink 中心比 CSS 行盒中心高约 2px（`©…By` 前缀高 0.5px）。三段统一锁成 `height/line-height: 20px` 后，再用 `transform: translateY(2px / .5px)` 按视觉中心补偿（只影响绘制、不撑开容器）。实测 `prefixVsAvatar` / `nameVsAvatar` 均为 **0px**，明暗 / 手机端 / 文章页一致。
  > 桌面端整行仍是左对齐（目标站原样 1:1），手机端整组水平居中；若要桌面端也整行居中，改 `.footer-bar-links` 的左右分区即可。

### 7.1 徽章区 `#ghbdages`（5 枚本地 shields SVG）

- **素材源头**：`themes/anzhiyu/source/img/` 下 5 枚，早前已复制进 `themes/mint/source/images/` 并输出到 `public_mint/images/`，三处 md5 逐字节一致，宽度 `101 / 119 / 95 / 113 / 167 × 20`。页脚重写成 zhheo 版时 `footer:` 段漏配 `bdageitem`、模板也没输出，文件一直没被引用。现已在 `_config.yml` 的 `footer.bdageitem` 配齐 5 项，`footer.ejs` 用 `url_for()` 输出（中文文件名自动转义），**零外部图片请求**。
- **位置与样式**：沿用原版顺序（`#heo-footer` 之后、`#footer-bar` 之前），flex wrap 居中、只锁 `height:20px` 不锁宽度，保证 `naturalWidth` 原样输出；手机端折两行，390 视口零横向溢出；暗色下 `opacity:.82`，hover 还原。
- **上下间距（2026-11-14 修正）**：`#heo-footer` 自带 `margin-bottom:32`、`#footer-bar` 自带 `margin-top:20`，是「两段式」页脚的遗留留白；中间插入徽章区后叠加 `#footer` 的 `gap`，实测变成**上 64 / 下 52**，既不一致也偏大。现给启用徽章的页脚打 `.has-badges` 类补一段留白；间距全部由 `--footer-gap-outer/in/group` 三个 token 驱动，`#footer` 用 `gap: var(--footer-gap-in)`，组间补偿写 `calc(var(--footer-gap-group) - var(--footer-gap-in))`，组内段补 0。**改档位只需动三个变量，不再手算补偿**；`margin-top` 只管外边界、不参与底部计算。当前实测 `heo→badges 24` / `badges→bar 20`。未启用徽章时不加类，其余区块保持原 1:1 基线。详见 §7.3。
- **实测**：亮 / 暗 / 390 手机 / 文章页 5 枚 `complete:true` 且 `naturalWidth` 全对，零 404、零 JS 报错；`#footer` 高 494，`#footer_deal` 778×72、`#heo-footer` 1200×200、`#footer-bar` 1440×90 均未变，版权行三段对齐未回归。
- 注：`Theme-AnZhiYu` / `CDN-多吉云` / `Source-Github` 三枚是早期沿用 AnZhiYu 的历史素材，图案文字与本站实际（Mint 主题、自建服务器）不完全一致，故配置里的 `message` 用中性描述，未写死不实信息；换图案直接替换同名 SVG 即可。

### 7.2 上班摸鱼 `#workboard`（AnZhiYu 组件回接，1:1 对齐原版渲染）

> **对照依据**：线上 `blog.anheyu.com` 已改版成 Next.js（抓样里零 `footer-wrap` / `workboard`），不能当基线。以本地 `themes/anzhiyu/source/css/_layout/footer.styl`、`_extra/runtime/runtime.css`、`layout/includes/third-party/runtime/runtime-js.pug` 为准。

- **素材源头**：`themes/anzhiyu/source/img/安知鱼-上班摸鱼中.svg`(130×20) 与 `安知鱼-下班啦.svg`(108×20)，与 `source/images/`、`public_mint/images/` 三处 md5 一致；`url_for()` 把中文文件名 percent 编码，静态服务实测 200。
- **布局（第一版做错、已修正）**：原版 `#footer-wrap` 是普通 block + `text-align:center`，所以**挂牌独占一行、运行时间第二行，两行都居中**；不是横排一行。现 `#workboard` 改 `display:block`，img 用原版 `width:100%; max-width:130px; height:auto`（下班牌 intrinsic 108 会被等比拉到 130，与原版一致）。
- **黑底胶囊是原版的 bug**：`runtime.css` 写的是 `div#runtime`，但 `runtime-js.pug` 生成的是 `<span id="runtime">`（两处），**选择器不匹配 → 胶囊样式从未生效**，原版时分秒就是普通文字。现按原版实际渲染去掉胶囊；`footer.runtime.capsule: true` 可切回黑底 180px 胶囊 + 暗色青字闪光（部分站点见到的旧观感），CSS 只作用于 `#workboard.capsule #runtime`。
- **心跳**：原版 `heartbeat-bounce 2s ease-in-out infinite` 红色缩放跳动，现用 `mint-heartbeat-bounce` 复刻；图标换成本地 Remix `ri-heart-pulse-line`（原版依赖 `anzhiyufont`，Mint 未引）。
- **位置**：`#footer_deal` 之后、`#heo-footer` 之前（沿用原版「链接分组之前」的相对位置；Mint 的 copyright 在底栏里）。**刻意不放底部**，避免改动 `#heo-footer → #ghbdages → #footer-bar` 的分组节奏（现为 24 / 20）。桌面 288×66（两行 + 20px 行距），`#footer` 高 532；间距规则见 §7.3。
- **配置**：`footer.runtime.{enable, launch_time, work_start, work_end, capsule, work_img, work_description, offduty_img, offduty_description}`。`launch_time` 用带时区 ISO 8601（`2026-01-01T00:00:00+08:00`，与 `since: 2026` 对齐），避开原版 `new Date("MM/DD/YYYY")` 歧义；只有 `enable: true` 才输出。
- **实现**：配置一次性写进 `#workboard` 的 `data-*`，`footer.js` 只读 DOM；`Date.parse` 失败静默跳过。每秒更新天数 / 时分秒，静态 HTML 也预算好天数。原版只在「下班」换图、**不会切回**上班图，这里每次 tick 都按当前小时决定，跨时段停留也能正确回切。
- **实测（4009 / 1440）**：board 288×66、`#runtime` 背景透明且颜色走 token；`deal→board 20` / `img→tip 20` / `board→heo 20` / `heo→badges 24` / `badges→bar 20`；强制 10 点 → 130px 上班挂牌、20 点 → 108px 下班挂牌，两次都 `complete:true`；亮 / 暗 / 390 手机 / 文章页零 404、零 JS 报错、零横向溢出。验收脚本 `_tools/_workboard_verify.js`（组件）、`_tools/_footer_gaps_verify.js`（间距）。
- 注：20 点属下班时段所以显示「下班啦」，这是原版时间逻辑；想**一直显示「上班摸鱼中」**把 `work_start: 0` + `work_end: 24` 即可。挂牌图案自带「安知鱼」字样，换成本站文字需替换同名 SVG；原版「月入 25k」个人梗已换成本站中性文案。

### 7.3 页脚间距（2026-11-14 四轮调整后的最终值）

设计原则：**数值种类尽量少、组内 < 组间、先划语义组再给值**。三组为 A 社交/站点状态（圆钮·挂牌·运行时间）、B 9 列链接、C 署名元信息（徽章·底栏）。

| 相邻段 | 档位 | 最终值 | 实现 |
|---|---|---|---|
| 内容 / 分页 → 圆钮行（带头像） | 外边界 | **24px** | `#footer margin-top: var(--footer-gap-outer)`；`main.css` 的 padding-bottom 已归零 |
| 圆钮 → 挂牌 | A 组内 | **20px** | `#footer gap: var(--footer-gap-in)` |
| 挂牌 → 运行时间 | A 组内 | **20px** | `#workboard img.boardsign { display:block; margin: 0 auto var(--footer-gap-in) }` |
| 运行时间 → 链接区 | A→B（按需求保持组内） | **20px** | 同一个 gap；方案 B 才会抬到组间档 |
| 链接区 → 徽章 | B→C 组间 | **24px** | `gap 20 + calc(group − in) = 4` |
| 徽章 → 底栏 | C 组内 | **20px** | `gap 20 + 0`，`#footer-bar` 补偿归零 |

**变量化**（声明在 `footer.css` 的 `#footer` 上，`≤767px` 共用）：`--footer-gap-outer: 24px` / `--footer-gap-in: 20px` / `--footer-gap-group: 24px`。`.has-badges` 的组间补偿一律 `calc(var(--footer-gap-group) - var(--footer-gap-in))`，组内段补 0。**改档位只动这三个值**，CSS 注释刻意不写死数值以免漂移；未启用徽章时不加类，`#heo-footer` / `#footer-bar` 保持 1:1 基线的 32 / 20。

- 演进：第一轮（20:25）上半段统一 30px（根因是 `.mint-container` 的 `padding-bottom:60` 叠加 `#footer margin-top:60` = 120px）；第二轮（20:40）保留第一段 30、其余三段收到 20；第三轮（20:47，方案 A）把底部 `40/40` 改为 `32/20`，修掉「组间与组内同值」的层级压平；第四轮（20:55）用户要求 `outer 30→24` / `group 32→24`，`in 20` 不变 → `24/20/20/20/24/20`。
- **层级差提醒**：组间 24 与组内 20 只差 4px（1.2 倍），低于常用的 1.5~2 倍，眯眼测试下 B→C 的分组边界较弱，桌面截图可见徽章几乎贴住 9 列链接的最后一行。若想**不改用户指定的 24** 就恢复层级，把 `--footer-gap-in` 降到 16（24/16 = 1.5）即可，一处变量搞定。
- **实测（4009 / 1440）**：桌面 `content→footer 24` / `pag→footer 24` / `deal→board 20` / `img→tip 20` / `board→heo 20` / `heo→badges 24` / `badges→bar 20`；board 288×66、`#footer` 540→532；390 手机与文章页同值，零 404、零 JS 报错、零横向溢出。脚本 `_tools/_footer_gaps_verify.js`（内置数值断言，DESKTOP / MOBILE / POST 三场景 CHECK）。
- 视觉重量提醒：挂牌是带内部白边的图片、运行时间是 12px 小字、链接标题是 16px 粗体，盒边界等距 ≠ 视觉等距；若再微调按墨迹边界量（参见 §7 版权行的像素墨迹中心法）。手机端折行后可单独把 `--footer-gap-in` 降到 16、`--footer-gap-group` 降到 20。
- 脚本判据注意：文章页的 `#pagination` 是「上一篇 / 下一篇」导航、不在页脚上方，第一段一律用 `content_to_footer` 判定，别用 `pag_to_footer`。
- 注意 `.mint-container[data-sidebar]` 的 `padding-bottom` 是**全站**归零，归档 / 分类 / 标签 / 文章页的「内容 → 页脚」也随之统一成 24px；`padding-top: var(--gap-section)` 没动，首页「即刻条 → 幻灯片 10px」的修复不受影响。

---

## 8. 颜色与明暗

- 所有 CSS 变量集中在 `source/css/base/tokens.css`：色相、圆角 `--radius-card`、阴影、明暗两套。
- 明暗自动跟随系统 + 手动切换 + `localStorage` 记忆（`features.dark_mode`）。
- **暗色导航白边已修复（2026-11-14）**：根因是 `nav-vars.css` 暗色块的 `--heo-glass-inset-shadow` 用了 `inset 0 0 0 1px rgba(255,255,255,.05)` + 顶部 `.08` 白色高光，落在深色胶囊上就是一圈白描边；同时 `--heo-card-border(#3d3d3f)` / `--heo-card-bg(#1b1c20)` 与 tokens 各写了一套硬编码。现已把导航的基础色 / 边框 / 遮罩 / 玻璃内阴影全部收口到 `tokens.css`（新增 `--nav-glass-inset` / `--nav-maskbg` / `--nav-maskbgdeep`，复用 `--line` / `--bg-card` / `--text-heading` / `--bg-subtle`），`nav-vars.css` 的暗色块只保留主题蓝与阴影。实测暗色下导航 `box-shadow` 为 `rgb(42,56,70) 1px inset`，白色描边消失。

---

## 9. 接手待办 / 注意事项

- [x] 首页幻灯片 + 双列卡片 + 分页 ✅
- [x] 今日热门 10 色 + 1:1 对齐 ✅
- [x] 公众号 / 标签云 / 网站统计 三卡 1:1 ✅
- [x] 页脚 zhheo 1:1（8 圆钮 + 9 列 + 浅灰底栏，明暗 / 移动端实测）✅ — 见 §7
- [x] 侧栏分类双列 + hover 篇数 ✅
- [x] 删除侧栏搜索、新增随机推荐（刷新换批）✅
- [x] 页脚 `footer.js` 已接入 `scripts.ejs`（现在只做头像回顶 + 友链换一批）
- [x] 旧 `public/` 残留 — 2026-11-14 复核已不存在，无需清理；`public_mint/` 3098 文件 / 246M，`public_anzhiyu/` 649 文件 / 7M。
- [x] 部署指向核查 — 三份配置 `_config.yml` / `_config.mint-test.yml` / `_config.anzhiyu-test.yml` 的 `public_dir` 分别为 `public` / `public_mint` / `public_anzhiyu`，`deploy` **都指向** `root@manimblog-server:/www/git/hexo.git` 的 `main` 分支；共用同一远端，误用配置会覆盖线上，跑 `hexo d` 前必须确认 `--config`。注：`.deploy_git` 缓存当前停在 `master`、HEAD 是 08:39 的旧产物且不是 mint 内容，实际部署以 `public_dir` 为准。
- [x] 导航条暗色白边 — 已按 §8 收口到 token，明暗实测通过。
- [x] 页脚重写为 zhheo 版 — 移除运行时间挂牌 / 徽章 / 4 列分组，改为 4+头像+4 圆钮、9 列链接、居中备案底栏；首页与文章页共用，四组场景截图验证通过。
- [x] 预览服务改走纯静态产物 — `hexo s` 曾把 `/js/main.js` 返回成旧主题的 1856 行脚本（触发 3 条 `rightside` 空引用报错），现用静态服务直接伺服 `public_mint/`，产物与磁盘一致。
- [x] **浏览器缓存坑（18:50）**：静态服务原先不发 `Cache-Control`，HTML 里 CSS/JS 也是裸路径 `/css/footer.css`，浏览器按启发式缓存一直复用旧副本 —— 表现为「截图是新的、本地预览还是旧的」。现已在 `scripts/helpers/asset.js` 注册 `mint_asset_v`（取主题 `source/` 下文件内容的 md5 前 8 位，按路径记忆化），`head.ejs` / `scripts.ejs` 全量改成 `url_for(p) + '?v=' + hash`（首页 26 个资源）：文件一改 URL 就变，浏览器必然重拉；未改动的资源 URL 稳定，仍可长缓存。预览静态服务同时给所有响应加 `Cache-Control: no-store, max-age=0, must-revalidate` + `Pragma/Expires`。以后只要跑一次 `hexo g`，不需要硬刷。
- [x] **首页即刻条 → 幻灯片间距**：`.mint-container` 通用 `padding-top: var(--gap-section)`(60px) 是给没有即刻条的页面避开固定导航的，首页导航下已有 50px 即刻横条，叠加后实测空出 60px。已在 `essay.css` 末尾用 `#body-wrap.home-first-page .mint-container { padding-top: 10px }` 只收首页，与 `.home-center` 的 `margin-bottom:10px` 同节奏；归档 / 分类 / 标签仍 60px，文章页独立骨架不受影响。实测 60 → 10px，亮/暗/390 手机端一致。
- [x] **侧栏整体跟随滚动**：`layout/includes/widget/sidebar.ejs` 输出 `data-follow-*`；`source/js/core/sidebar.js` 按 `min(top_offset, 视口高 - 侧栏内容高 - bottom_gap)` 算出负 `top` 写进 `--sidebar-follow-top`；`main.css` 在 ≥1000px 给 `.mint-sidebar` 设 `position:sticky` + `align-self:start`。整栏先随文档滚，滚到自身底部贴视口底时吸住，接近页脚释放；10 张卡全程可见、无内部滚动条。配置在 `_config.yml` 的 `sidebar_follow`（`enable/top_offset/bottom_gap`）。**别用「末尾几张卡包 .sticky_layout」那版**：循环体里做开关判断会每轮输出 `</div>`，实际只包住 1 张卡。
- [x] **页脚版权行以「2026」数字为对齐基准**：`By` 的 `y` 有下伸，按整段墨迹中心补偿会把数字抬高约 1.6px。另外 `main.css` 的 `.author-name`(15px/500，侧栏作者卡) 会撞车命中页脚站名，必须显式写回 16px/700。最终 `.copyright-prefix: translateY(-.5px)` / `.author-name: translateY(1.5px)`，4x 截图像素实测数字、站名、头像圆心三者差 < 0.15px。
- [x] **徽章区 `#ghbdages`（19:35）**：从 `themes/anzhiyu/source/img/` 溯源 5 枚本地 shields SVG（三处 md5 一致），补 `footer.bdageitem` 配置 + `footer.ejs` 输出 + `footer.css` 样式；并把上下间距从上 64 / 下 52 统一收到 **各 40px**。亮 / 暗 / 390 手机 / 文章页实测 5 枚全部加载成功、零 404、零 JS 报错。见 §7.1。
- [x] **上班摸鱼 `#workboard`（19:50 接入 / 20:05 按原版 1:1 修正）**：从 `themes/anzhiyu/source/img/` 回接两张挂牌 + 运行时间，补 `footer.runtime` 配置、`footer.ejs` 输出、`footer.css` 样式、`footer.js` 每秒刷新与上下班双向切图。第一版误做成横排一行 + 黑底胶囊；对照原版 `footer.styl` / `runtime.css` 后改为**上下两行居中 + 普通文字 + 心跳跳动动画**，并留 `capsule` 开关兼容旧观感。位置在页脚上部，`#heo-footer → #ghbdages → #footer-bar` 的上下各 40px 未回归。亮 / 暗 / 390 手机 / 文章页实测零 404、零 JS 报错。见 §7.2。
- [x] **页脚上半段间距（20:25）**：按截图把「分页 → 页脚 / 圆钮行 → 挂牌 / 挂牌 → 运行时间 / 运行时间 → 链接区」统一到 **30px**。根因是 `.mint-container` 的 `padding-bottom:60` 叠加 `#footer margin-top:60` 造成 120px；收归一处后 `margin-top:30`，`gap:32→30`，挂牌改 block + `margin-bottom:30`。`.has-badges` 两处补 `8→10` 抵消 gap 变化，底部徽章上下**仍各 40px**。见 §7.3。
- [x] **第二轮收紧（20:40）**：用户反馈 30px 仍偏松，要求「头像与分页保持 30px，其余改 20px」。`#footer gap: 30→20`（桌面 + 手机）、挂牌 `margin-bottom: 30→20`；为守住早期单独验收的底部 40/40，`.has-badges` 两处补偿 `10→20`（`20+20=40`）。`margin-top: 30` 一动未动。实测 4007 三场景 `30/20/20/20/40/40` 全 PASS，board 288×66、`#footer` 568。见 §7.3。验收脚本已加数值断言，且修正文章页第一段判据（用 `content_to_footer`，别用「上一篇/下一篇」的 `#pagination`）。
- [x] **第三轮：方案 A 分组节奏（20:47）**：用户选定 A（`30/20/20/20/32/20`）。底部 `40/40` → `32/20`：`.has-badges #heo-footer` 补偿 20 → `calc(group − in)=12`、`.has-badges #footer-bar` 20 → 0。同时把三档抽成 `--footer-gap-outer/in/group` token，`#footer gap`、挂牌 margin、手机端全部改用变量，补偿不再手算。实测 4008 三场景全 PASS，`#footer` 568→540。见 §7.3。
- [x] **第四轮：`outer 30→24` / `group 32→24`（20:55）**：只改两个 token，`--footer-gap-in: 20` 不变；`calc(group − in)` 自动从 12 变 4，其余 CSS 一行未动 —— 变量化的收益直接兑现。最终 `24/20/20/20/24/20`，`#footer` 540→532。实测 4009 三场景全 PASS。代价：组间/组内只差 4px（1.2 倍），分组边界变弱，§7.3 记了补救建议（`in→16`）。
- [ ] **预览端口**：`hexo s` 与早先的 4000 / 4002 / 4003 / 4004 / 4005 / 4006 / 4007 / 4008 服务都可能被旧标签缓存住旧版 HTML/CSS。现用 `node _tools/serve_public.js 4009` 纯静态伺服 `public_mint/`，响应带 `no-store`；换版本后优先开新端口，别在旧标签里刷新。验收脚本 `_tools/_badge_verify.js`（徽章）、`_tools/_workboard_verify.js`（上班摸鱼）、`_tools/_footer_gaps_verify.js`（间距，内置断言）、`_tools/_measure_footer_type.js`（排版测量）。

> 改动均有注释头（`/* 1:1 复刻 xxx */`）写在模板/样式/JS 顶部，索引请搜 `1:1` 或 `复刻`。

---

## 10. 常用命令速查

```bash
# 预览（默认 4000 端口）
npx hexo s --config _config.mint-test.yml

# 生成
npx hexo g --config _config.mint-test.yml

# 清空再生成（模板改不动时）
npx hexo clean --config _config.mint-test.yml && npx hexo g --config _config.mint-test.yml

# 部署（按 _config.mint-test.yml 的 deploy 段，rsync 到服务器）
npx hexo d --config _config.mint-test.yml
```

> 站点根配置 `_config.mint-test.yml` 的 `theme: mint` 指向本主题；其余主题（如 `anzhiyu`）在 `_config.anzhiyu-test.yml`，互不干扰。

---

## 11. 内容页（1:1 复刻 `blog.zhheo.com/p/st6h457x.html`）

2026-11-14 新增。**只作用于文章页**：`layout.ejs` 用 `is_post()` 分支，首页 / 归档 / 原侧栏骨架完全不动。

2026-11-15 变更：文章页专属侧栏 `post_aside.ejs`（5 张复刻卡）已删除，改用首页同款 `sidebar.ejs`；内容页内距 24 / 间距 15 / 正文 944 / 侧栏 393，与首页分栏像素级对齐。

| 区块 | 量化基线（1440 视口，取自目标页 `getComputedStyle`） |
|------|--------------------------------------------------|
| `.post-hero` | 1440×480，文章封面 + 暖灰褐遮罩；导航白字直接浮在头图上（去掉玻璃胶囊） |
| `#post-info` | 1400 容器 / 24 内距：标签胶囊 + 42px·1.38 白色标题 + 6 枚 meta 胶囊 |
| `.post-cover-aside` | 300×169 / 16px 圆角 / 半透明玻璃 + 圆头像 |
| `#content-inner` | 1400 / 24 内距 / flex gap 15 / margin-top 10（与首页分栏对齐） |
| `#post` | 944 白卡 / 12px 圆角 / padding 20 40 / 内容宽 862 |
| `.mint-sidebar` | 393：复用首页同款 `sidebar.ejs`，由 `sidebar_widgets` 驱动的 10 张卡 |

`#post` 内顺序：正文(862，17px·1.7) → 版权/作者卡 → 标签工具条 → 下一篇(862×152) → 相关推荐(2 张 862×198 全宽卡) → 评论区。

2026-11-15 变更：文章页顶部的「文章摘要卡」（`.post-ai` / HeoGPT / 提问框）与「本文支持播客陪读」横条（`#post-podcast`）已整体删除，正文成为 `#post` 的第一个子元素；对应样式与脚本分支同期清理。

**落地文件**：`layout/post.ejs`、`layout/includes/widget/sidebar.ejs`（侧栏，与首页共用）、`source/css/layout/post.css`、`source/js/modules/post.js`；`head.ejs` / `scripts.ejs` 按 `is_post()` 条件挂载，`layout.ejs` 给 `#body-wrap` 加 `post-page` 类作 CSS 作用域。

**导航白字清单**：文章页导航浮在头图上，`post.css` 开头那组 `.post-page #nav …` 负责把导航文字与图标改成白色，`nav-fixed` 时再改回深色。**新增任何导航元素都必须同步加进这份清单**，否则会落回 `nav-base.css` 的深色规则（`#body-wrap` 在文章页同时带 `page` 与 `post-page` 两个类，`.page .back-home-button{color:var(--heo-fontcolor)}` 会命中）。2026-11-15 的九宫格变黑就是这个漏项：左侧宫格 `#nav .back-home-button` 及内部 `<i>` 不在 `a` / `.site-page` 选择器覆盖范围内，白色头图上直接显示成 `#16182F`。修复同时补了固定态的悬停白字（固定态底色是 `--heo-main` 紫，深色字对比度不够）。

**数据降级**（原站依赖服务端 / 第三方，Mint 保持零外部依赖）：
- 正文朗读：`post.js` 用浏览器 Web Speech API 朗读正文，可暂停 / 继续，入口是头图 meta 行里的波形按钮；未引入原站音频与 HeoGPT 服务。
- 热度 / 评论数 / 赞助位：用字数、阅读时长、站点导航卡替代，胶囊与卡片结构保持 1:1。
- 评论区：`comments.enabled: false` 时显示「评论区暂未开放」空态卡。

**响应式**：≤1300 侧栏收窄；≤1100 隐藏右栏与头图副卡；≤768 头图 360、标题 26px、相关推荐单列。明暗两套与首页回归均验证通过，移动端零横向溢出、零 JS 报错。

> ⚠️ EJS 注释必须写 `<%# ... %>`。写成 `<%-- ... --%>` 会被解析成 `<%-` 输出标签导致编译失败，Hexo 会**静默跳过整个 `layout.ejs`**（生成结果只剩 body 片段），排查时先看生成 HTML 有没有 `<!DOCTYPE html>`。
>
> 参考素材（目标页 HTML、7 份 CSS、首屏/全页截图、量化指标 `metrics.json`）已下载到 `C:\hexo\_tools\ref-zhheo-post\`，仅供对照，主题运行时不依赖。

---

## 12. 正文排版：列表流程轴 + 表格彩刊 + 构建期公式

2026-11-15 新增。三份能力都在同一个文件 `source/css/base/markdown.css` 里（列表 M.1–M.4 / 表格 M.6），只作用于正文容器（`#article-container`），首页 / 归档 / 侧栏不受影响。

### 12.1 列表（`source/css/base/markdown.css`）

样式骨架移植自 `themes/Sugar/source/css/sugar-markdown.css`，配色换成 Aurora 色阶：**无序 = 靛紫**（并列要点）、**有序 = 青**（先后步骤），同一套骨架只换色相。

| 层级 | 表现 |
|------|------|
| 顶层 `ul` / `ol` | 圆角 12 卡片（`#F7F5FF` / `#F1FAFC`），内距 `16px 20px 16px 46px`，`counter(mflow, decimal-leading-zero)` 生成 `01 / 02 / 03` |
| 列表项 | `display:list-item` + `list-style-position:inside`：编号走 `::marker`、圆点走 `::before`（11px 空心环）、竖线走 `::after`（1px，末项 `display:none`），三者互不占用 |
| 嵌套子列表 | `li ul` 去卡片去边框，24px 缩进 + 7px 实心圆点（带 3px 光晕）；`li ol` 恢复原生 `1. 2. 3.` |
| 松散列表 | `li > p:first-child { display: inline }`，否则块级 `<p>` 会把 `::marker` 挤到单独一行 |

配色变量定义在 `:root`（紫）与 `ol` 上（青），**子列表继承父级色相**——`ul` 里的子列表仍是紫、`ol` 里的自动变青，层级不串色。暗色模式单独一套（卡片 `#1B1940` / `#10333F`）。

特异性策略：`#article-container.post-content.post-content`（ID + 重复类，1-2-x）正面压过 `.post-body ul`(0,1,1) 与 `#article-container ul`(1,0,1)，**全程零 `!important`**。独立页用 `#article-container.mint-page.mint-page` 并列。

实测（1440 视口，`8c283640` / `d0f76481`）：顶层卡片底 `rgb(247,245,255)`、编号色 `rgb(67,56,202)`、圆点边 `rgb(124,108,240)`、竖线 `rgb(201,194,240)`；5 个顶层 ul + 8 个嵌套 ul、3 个顶层 ol + 2 个嵌套 ol 识别全部正确；390px 下零横向溢出。

### 12.2 表格（`markdown.css` 的 M.6 段）

设计参考「彩刊 Vivid」的表格皮肤（连续渐变刊头 / 首列色点 / 渐变强调字），配色从它的蓝-紫-粉-橙换成 Aurora（刊头 `#5B57F2 → #8B5CF6 → #F0508C`，色点四色循环为靛/紫/粉/青）。

| 部位 | 做法 |
|------|------|
| 外壳 | `border-collapse:separate` + `border-spacing:0`（collapse 模式下圆角会缺角）、圆角 12、`0 6px 22px` 轻阴影 |
| 刊头 | 渐变写在 `thead tr` 上、`th` 设 `transparent` —— 写 `th` 上会变成「每格各渐变一次」，不是一条连续刊头 |
| 表体 | 只画 `border-bottom` 行线 + 极浅列线；偶数行 `#FAF9FF` 斑马纹 |
| 首列 | `::before` 画 7px 圆点，`nth-child(4n+N)` 四色循环 + 3px 同色光晕；hover 时 `::after` 出一条 3px 渐变竖条 |
| 强调字 | `td strong` 用 `background-clip:text` 染成渐变字，Markdown 里原有的 `**加粗**` 自动生效，不用改任何文章 |
| 行内代码 | `#F3EFFE` 底 / `#7C3AED` 字；表头里的代码改半透明白玻璃，否则在渐变上糊成一团 |

三条硬约束：所有选择器都带 `:not(.highlight table)`（代码块的行号也是 table）；禁止 `white-space:nowrap`（否则长命令撑出横向滚动条）；单元格 `overflow-wrap:anywhere` 让长 URL 折行。

对齐细节：首列圆点用 `top: calc(11px + 0.825em - 3.5px)` 而不是 `top:50%` —— 单元格高度由最高的列决定，`top:50%` 在首列文字换行时会把圆点甩到第二行。11px 走 `--tb-cell-pt` 变量，移动端同步改成 8px。

实测：刊头渐变、`border-collapse:separate`、圆角 12、四色圆点（`rgb(91,87,242)` / `rgb(139,92,246)` / `rgb(240,80,140)`）、斑马纹 `rgb(250,249,255)`、渐变字 `background-clip:text` 全部命中；代码块内 27 张 table 未被染色（仍是 `collapse` / 圆角 0 / 透明底）。

### 12.3 公式（`scripts/filters/math.js`）

**两阶段渲染**，绕开 markdown 渲染器对公式原文的破坏：

1. `before_post_render` —— 在 md 原文里把 `$$…$$` / `$…$` 换成占位符 `MINTMATH{INLINE|DISPLAY}nEND`，公式原文存进模块级 Map；代码块 / 行内代码整体跳过。
2. `after_post_render` —— 把 HTML 里的占位符换成 `katex.renderToString(..., { output: 'html' })` 的静态 HTML。

为什么必须前置：`hexo-renderer-marked` 会把 `=` 转成 `&#x3D;`、吃掉 `\left\{` 的反斜杠、把 `\\` 变 `<br>`，事后不可逆。

安全边界：行内公式要求 `$` 后非空白、闭 `$` 前非空白（避免 `$5 元` 被误判）；渲染失败回退原文而非吞内容；front-matter 写 `math: false` 可整篇关闭。

KaTeX 资源自托管在 `source/css/vendor/`（`katex.min.css` + 60 个字体，1.2MB），零运行时 JS、零 CDN。

实测：34 个页面、252 个 KaTeX 节点，正文残留 `$…$` 为 0，占位符残留 0。

> ⚠️ 改完 md 后 `hexo server` 的内存缓存不会重跑 `before_post_render`，页面会出现「公式变回 `$t$` 原文」的假象。以 `hexo g` 产物为准；必须热更新时重启 server。
>
> ⚠️ Hexo 的 `db.json` 缓存会在 md 未变时跳过整条渲染管线（`after_post_render` 不执行）。验证公式前先 `mv db.json db.json.bak` 强制全量。

---

## 13. 代码块与文章页三按钮

### 13.1 代码块（`js/modules/code.js` + `css/base/highlight.css`）

标题栏由 JS 注入到 `figure.highlight` 顶部：折叠箭头 + 大写语言名 + 复制按钮。表格结构一律不动（把 `pre` 包进 `div` 会拆散 `td` 布局）。

两种折叠互不干扰：

| 类型 | 触发 | 行为 |
|------|------|------|
| 整块收起 | 点标题栏左侧箭头 | 加 `is-closed`，`> table { display:none }`，只剩 34px 标题栏 |
| 超长折叠 | 行数 > 10（空行也计） | 加 `has-expand`，默认只露前 10 行，底部盖渐变遮罩 + 胶囊按钮「展开全部 N 行」；点开变「收起代码」 |

**行数不能数 `textContent` 的换行** —— Hexo highlight 用 `<br>` 分行，`textContent` 里没有 `\n`，数出来永远是 1 行。要数 `.gutter .line` / `.code .line` 的 span 个数。

**裁切高度是量出来的**：`--code-fold-h` = 第 10 行底边相对 figure 顶部的距离，由 JS 写入 inline style；CSS 用 `max-height: calc(var(--code-fold-h) + var(--code-fade-h))`。把遮罩高度也加进去，渐变才整段落在第 10 行之下 —— 否则「说好 10 行」实际只能看清 8 行。写死像素不行：等宽字体族在各系统行高差 1~2px。

**高度限制必须写在 `figure` 上**，不能写 `table`：`display:table` 的 `max-height` 各浏览器语义不一致（实测 Chrome 直接不生效）。`figure` 是普通 block，配合已有的 `overflow:hidden` 一定可靠。

> ⚠️ `is-closed` 时必须把 `.code-expand-btn` 一起 `display:none`。它是 `absolute; bottom:0` + `z-index:3`，figure 缩到 34px 后 72px 高的遮罩会整个盖住标题栏 —— 用户想点箭头展开，点到的是遮罩，会卡在「收起代码」条上再也回不去。

### 13.2 三按钮弹窗（`js/modules/dialog.js` + `post.css` 末段）

版权卡三个按钮改成 `button[data-modal-open]`，各弹一个 `role="dialog" aria-modal="true"` 的面板：

| 按钮 | 弹窗内容 |
|------|----------|
| 打赏作者 | 支付宝 / 微信两张收款码并排（品牌色描边区分），底部一句说明 |
| 订阅 | RSS 绝对地址 + 一键复制 + 阅读器建议 + 「直接打开订阅源」 |
| 分享 | 链接 + 复制 + 微信/微博/QQ/X/Telegram/邮件 六个入口 |

数据源在 `_config.yml`：

```yaml
post:
  reward:
    enable: true
    alipay: /images/reward-alipay.svg     # 换成自己的收款码即可
    wechat: /images/reward-wechat.svg
    text: 若本文对你有帮助，可以请作者喝杯咖啡 ☕
  subscribe:
    rss: /atom.xml
```

写 `reward: false` 则按钮退回跳转 `/about/`。默认两张二维码是**占位图**（图上直接写着要替换的文件名），放在 `source/images/`。

实现要点：

- 开合：点按钮开、点遮罩 / 点 × / 按 ESC 关；开时 `body.mint-modal-open { overflow:hidden }` 锁滚动
- 焦点：弹窗打开后焦点落在面板本身（`tabindex="-1"`），不是第一个按钮 —— 屏幕阅读器才会把整个 dialog 读一遍
- 复制：优先 `navigator.clipboard`，降级 `execCommand`；按钮会切成「已复制」+ 绿底 1.8s
- 微信分享：微信没有网页分享入口，点它改为复制链接，并把底部提示改成「链接已复制，打开微信粘贴给好友」
- RSS 地址必须绝对化：`url_for('/atom.xml')` 出来是相对路径，粘到 Feedly 里会被解析成 Feedly 自己的域名

移动端 ≤768：面板改成底部弹层（`align-items:flex-end` + 只留上方圆角 + `env(safe-area-inset-bottom)`）。

实测：三个弹窗均能打开 / ESC 关 / 遮罩关 / × 关，`bodyLocked` 正确切换；RSS 复制出 `https://www.manimblog.cn/atom.xml`；微信按钮切换提示与「已复制」态；暗色面板 `#171A2E`、遮罩 `rgba(4,5,14,.68)`；390px 下三列均分、零横向溢出、0 JS 错误。

### 13.3 分享海报（`js/modules/poster.js` + `scripts/helpers/qr.js` + `mint_plain_excerpt`）

分享弹窗左边直接是**成品海报**，不是缩微示意卡、也没有「点一下看大图」的第二跳。版式参考 blog.vtheme.cn 的图文卡：

| 区块 | 内容 |
|------|------|
| 卡片 | 白卡 670×1120、圆角 30，浮在 Aurora 浅渐变（`#F4F5FC → #F6F1F8` + 三点光晕）上 |
| 配图 | 顶部 16:9 通栏（670×377），只圆上面两角、下缘平接正文；无封面时画品牌渐变 + 标题首字水印 |
| 元信息 | 分类胶囊（品牌软底）+ 日期 |
| 标题 | 42/38/34/30 自适应，最多 2 行；仍超宽时第 3 行省略 |
| 摘要 | 24px / 行高 42，最多 5 行，超出省略 |
| 页脚 | 分隔线 + 60px 品牌渐变方块（站点首字）+ 站点名 / 扫码阅读全文 + 148px 二维码 |

正文块（元信息 + 标题 + 摘要）在「配图下缘 → 分隔线」之间**垂直居中**，所以标题一行、五行摘要都不会在中间留一个大洞。

**为什么从深色底改成白卡**：本站封面多是 Manim 的黑底渲染帧，深图叠深底整张海报是一片黑，用户的原话是「啥也没有」。白卡能把黑色封面框出边界，配图才读得出来。

几个必须记住的坑：

- **二维码在构建期算**：`qr_pack(absoluteUrl)` 把点阵按位打包成 base64（33×33 → 184 字符），前端 `atob` 还原成 1px/模块的离屏画布再放大绘制。不要为了画方块在前端打包 QR 库（qrcode 浏览器包 ~20KB）。
- **位打包必须对称**：助手按 `bytes[i>>3] |= 128 >> (i&7)` 打包，前端就按 `(bin.charCodeAt(i>>3) >> (7-(i&7))) & 1` 还原。单测 `_tools/_unit_qr.js` 校验 mismatch=0 与三个定位图案。
- **摘要不能从渲染后的 HTML 抽**：KaTeX 同时输出 MathML 与 `<annotation>`，剥完标签会剩「ttf(t)f(t)」这类重复串；代码块、表格也会混进正文。所以 `mint_plain_excerpt` 从 `_content` 的 markdown 原文按语法逐层剥（代码块 / `$$` / `$` / 图片 / 链接 / 标签插件 / 表格 / 列表符），尽量停在句末，最后把中文之间被换行压出来的空格再吃回去。
- **`textAlign` 是画布上的全局状态**：画完右对齐的日期接着画胶囊，忘了改回 `left` 会让胶囊文字整体右对齐并溢出画布左侧（实测文字跑到 x<0 被裁掉一半）。
- **中文要避头尾**：逐字断行会把「“」留在行尾、把「，」甩到行首。`balanceCJK()` 在断行后修一遍边界 —— 行尾的开引号挪到下一行，行首的收尾标点收回上一行（允许轻微超宽，比甩一个孤零零的标点好看）。
- **跨域封面会污染画布**：`toDataURL` 抛 `SecurityError`。同源 / 相对路径直接画；外部 URL 先设 `crossOrigin='anonymous'`，仍失败就重画一版无封面海报兜底。
- **canvas 不能长按保存**，所以生成后转成 `<img src="data:image/png">` 展示；下方另有「保存海报」走 `<a download>`。
- 绘制时机由 `dialog.js` 打开分享弹窗时抛的 `mint:share-open` 事件触发（`document.dispatchEvent`），两个模块不互相 require；海报只在第一次打开时画，`done` 标记避免重复计算。

实测：封面版 / 无封面版 / 47 字长标题三张均 1500×2400 正常输出；桌面 660px 面板下左 250 + 右 340，平台三行按 `space-between` 撑满、无大块空白；暗色面板协调；390px 下海报单列 300px 居中、保存按钮同宽、零横向溢出；262 篇文章页全部有海报结构、0 JS 错误。

---

## 14. 友链页（Butterfly flink 迁移）

2026-11-15 新增。数据契约与渲染顺序取自 Butterfly 5.7.2 `layout/includes/page/flink.pug`，视觉按 Mint / Aurora 重做，不搬 BF 的 `flink.styl`（那份是 3 列浮动 + `:before` 缩放遮罩，和本站卡片语言不搭）。

**落地文件**

| 文件 | 职责 |
| --- | --- |
| `scripts/common/flink.js` | 纯函数：锚点生成、洗牌、脏数据过滤、`flink_style` 映射、tag 语义归一 |
| `scripts/helpers/flink.js` | `mint_flinks()`：三级数据源 + 构建期读 JSON |
| `layout/includes/widget/flink.ejs` | 渲染（一套 DOM，两种版式） |
| `layout/page.ejs` | `isFlink` 判定（`type` 与 `layout` 都认 link / links / flink） |
| `source/css/layout/flink.css` | 仅友链页加载（`head.ejs` 里按页面类型条件挂载） |

**数据源优先级（`mint_flinks`）**

1. `page.flink_url` —— 站内 JSON，**构建期**读盘（相对 `source/`，找不到会再试 `source/_data/`）。
   BF 是浏览器 `fetch` 后拼 HTML 塞进 `.flink`；静态站没必要多一次请求 + 一次重排，JS 关掉也不该整页空白，所以改成构建期。
   只支持站内路径，远程地址会 `log.warn` 并忽略。
2. `site.data.link` —— `source/_data/link.yml`，BF 标准位置，推荐用这个。
3. `theme.links.groups` —— mint 旧格式（`{name, items:[{url,desc}]}`），只为兼容保留。

**支持的字段**（BF 四个 + 本站 `link.yml` 里实际存在的 AnZhiYu 扩展）

```yaml
- class_name: 推荐          # 组名，anchor = #flink-<slug>（标点/空白换 '-'，中文保留）
  class_desc: 优秀博主      # 组描述
  flink_style: flexcard     # flexcard / telescopic → 16:9 截图卡；anzhiyu / 省略 → 横条卡
  hundredSuffix: "!100"     # 远程头像尺寸后缀（本地路径不拼，拼了必 404）
  link_list:
    - name: 站点名
      link: https://example.com   # 也接受 url
      avatar: /images/a.png
      descr: 一句话              # 也接受 desc
      siteshot: /uploads/s.jpg   # 截图卡用；缺省 → 首字渐变，不请求第三方截图服务
      color: vip                 # vip / speed 预设徽章，或任意色值当背景
      tag: 技术                  # 徽章文字；不写 color 则是常规徽章
      recommend: true            # 没有 tag 时显示「推荐」
```

**与 Butterfly 有意不同的三处**（BF 的实现经不起用，不照抄）

- `random` 洗牌：BF 用 `lists.sort(() => Math.random() - 0.5)`，比较函数不稳定（结果有偏，部分引擎会直接抛「排序比较不一致」）；这里 Fisher-Yates，且不动原数组。
- 锚点：BF 的 `replace(/[\p{P}\p{S}]/gu,'-')` 会留下 `a---b`，且 `\p{P}` 不含空格（空格属 `\p{Z}`），会生成带空格的 id；这里把标点/符号/空白一起换掉再折叠。
- 条目校验：BF 不校验，缺 `link` 的空行会渲染出一个点了没反应的卡片；这里直接丢弃，整组空了就不出这一组。

**渲染顺序**：默认「友链卡在上、正文在下」（BF 语义）。正文顶部会自动加 `1px` 分隔线（`.flink-content`）。想反过来把 `_config.yml` 的 `links.content_first` 设 `true`。

**兜底链**（不新增外部请求）

- 头像破图 → `links.error_img`（默认 `/images/avatar.svg`），再失败露出首字渐变块；
- 截图破图 → `onerror` 直接把 `<img>` 移除，露出下面按站点名哈希取色的首字渐变（`mint_cover_colors`）；
- 完全没数据 → 渲染 `.flink-empty` 提示条，写清数据该放哪里，而不是白板。

**验收**：`_tools/_unit_flink.js` 12 项（三套数据形态 / 版式映射 / 脏数据 / tag 五态 / hundredSuffix / 锚点 / 洗牌 / JSON 读盘）；浏览器实测 `/links/` 14 条 = 2 组（截图卡 10 + 横条卡 4）、3 列 / 2 列、anchor 跳转正常、`rel="noopener external nofollow"` 全覆盖；`flink.css` 只在友链页加载；首页/归档/分类/标签/关于/文章页零变化；暗色、820 平板、390 手机均零横向溢出、0 JS 错误。`content_first` 与 `flink_url` 各自单独端到端跑过一遍（临时页已删）。

> ⚠️ 本站 `link.yml` 里有 6 个素材挂在 `/uploads/allimg/2026/0202/…` 与 `/uploads/allimg/2026/0306/avatar.jpg`，这些文件在项目里并不存在（`public/uploads/2026/0202` 整个目录都没有），所以那几张截图/头像走的是兜底渐变。补图后不用改代码。
