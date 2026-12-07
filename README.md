# Mint（绿芥末）

![Mint 主题功能展示](docs/screenshots/preview.png)

> 一张图看全主题：首页 Banner 与双列封面卡片、侧栏卡片组（最新评论 / 网站统计）、文章页吸顶目录、Twikoo 评论区、归档页时间轴。展示图采用**浅青蓝 → 浅紫 → 浅青**三色渐变背景，Banner 取薄荷绿 `#3EC87C` 帧。仿安知鱼多设备展示图，素材见 `docs/screenshots/clean/`，合成源文件 `device_preview.html`。

<table border="0" cellpadding="0" cellspacing="0">
  <tr>
    <td><a href="https://hexo.io/zh-cn/"><img src="https://img.shields.io/badge/Hexo-6%2B-425AEF?style=flat-square" alt="Hexo 6+"></a></td>
    <td><a href="https://nodejs.org/zh-cn/"><img src="https://img.shields.io/badge/Node-18%2B-3EC87C?style=flat-square" alt="Node 18+"></a></td>
    <td><a href="https://github.com/hexoblog-web-site/Mint/blob/master/LICENSE"><img src="https://img.shields.io/badge/License-MIT-3EC87C?style=flat-square" alt="License MIT"></a></td>
    <td><a href="https://github.com/hexoblog-web-site/Mint/tags"><img src="https://img.shields.io/github/v/tag/hexoblog-web-site/Mint?style=flat-square&color=425AEF&label=version" alt="Version"></a></td>
  </tr>
</table>

一款**单一蓝绿色相、零构建链**的 Hexo 主题 —— 简洁、清爽、开箱即用。

> 基于 EJS 模板 + 原生 CSS/JS，**不依赖 webpack / postcss 构建链**。自带首页幻灯片与双列封面卡片、侧栏卡片组、文章页、归档/分类/标签、友链页、本地搜索、数学公式、代码块、打赏/订阅/分享海报与完整页脚。

预览：👍 [Hexo魔改笔记](https://www.laoblog.dpdns.org/)　｜　文档：📖 [本页详细文档](#详细文档)

---

## 💻 安装

在博客根目录里安装最新版【推荐】：

```bash
git clone https://github.com/hexoblog-web-site/Mint.git themes/mint
```

国内网络下 `git clone` 传大文件容易卡住，可改用镜像下载 zip 后解压到 `themes/mint`（zip 方式不含 `.git`，后续更新需重新下载覆盖，见 [§详细文档](#1-安装与启用)）。

安装主题运行依赖：

```bash
npm install --save katex ejs hexo-util jpeg-js js-yaml pngjs qrcode
```

## ⚙ 应用主题

修改博客根目录的 `_config.yml`：

```yaml
theme: mint
public_dir: public
```

然后生成预览：

```bash
hexo clean && hexo g
```

## ✨ 功能特性

- ✅ 无比详实的[使用文档](#详细文档)
- ✅ 首页幻灯片 Banner，毛玻璃遮罩随幻灯片主题色联动
- ✅ 双列封面卡片，四字缩略图 + 中性配色，可切换大图/缩略图双封面
- ✅ 侧栏卡片组：作者卡、日历、最近发布、随机推荐、标签云、分类、网站统计、最新评论
- ✅ Twikoo 评论系统，含最新评论时间轴调用与 localStorage 缓存
- ✅ 文章页吸顶目录、阅读模式、字数/阅读时长统计
- ✅ 本地搜索 / Algolia 搜索
- ✅ 数学公式（KaTeX）与 Mermaid 流程图
- ✅ 代码块复制、语言标签与长代码折叠
- ✅ 15 个标签插件 / 18 个注册名，快速构建图文卡片
- ✅ 分享海报生成、打赏、订阅
- ✅ 友链页、留言板、朋友圈动态页
- ✅ 深色模式、PWA 离线访问
- ✅ 图片灯箱、封面主色提取
- ✅ 自定义 CDN 静态资源
- ✅ 零构建链：EJS + 原生 CSS/JS，改样式即改即见

---

## 📖 详细文档

> 以下内容按**实际主题文件**编写（v0.2.3 校订）。原作者工作区的像素级复刻笔记、验收脚本和 `_tools/` 素材不属于使用文档，已移除。

## 1. 安装与启用

### 1.1 获取主题

```bash
cd /c/hexo
git clone https://github.com/hexoblog-web-site/Mint.git themes/mint
```

本机网络下 `git clone` 传大文件会卡住，改用镜像下载 zip 后解压到 `themes/mint` 即可（见 §10）。**zip 方式没有 `.git` 目录**，以后更新主题需重新下载覆盖，不能 `git pull`。

### 1.2 安装依赖（关键）

主题的 `package.json` 没有声明运行时依赖，但 `scripts/` 会直接 `require` 以下模块。**必须在站点根目录安装**，否则执行 `hexo g` 时报错 `Cannot find module 'katex'`：

```bash
cd /c/hexo
npm install --save katex ejs hexo-util jpeg-js js-yaml pngjs qrcode
npm install --save hexo-renderer-ejs   # 若尚未安装
```

| 模块 | 用途 |
|------|------|
| `katex` | 构建期渲染 `$…$` / `$$…$$` 公式（§5.6） |
| `ejs` | 模板渲染；`hexo-renderer-ejs` 交给 Hexo 调用 |
| `hexo-util` / `js-yaml` | 路径、配置等工具函数 |
| `jpeg-js` / `pngjs` | 处理封面图片尺寸与主色 |
| `qrcode` | 分享海报的二维码构建期编码（§5.8） |

### 1.3 启用主题

编辑**站点根目录** `C:\hexo\_config.yml`：

```yaml
theme: mint
public_dir: public
```

主题自身配置在 `themes/mint/_config.yml`，**不要混淆**：站点配置管 URL/标题/部署，主题配置管外观与功能。

### 1.4 验证安装

```bash
cd /c/hexo
hexo clean && hexo generate
```

看到正常生成、无 `Cannot find module` / `No layout` 报错即成功；再执行 `hexo server` 打开 `http://localhost:4000` 预览。

---

## 2. 主题目录速查

```
themes/mint/
├─ _config.yml              # ★ 主题全部配置，改外观先读这个
├─ layout/
│  ├─ layout.ejs            # 全站骨架：header / main / sidebar / footer / console / scripts
│  ├─ index.ejs             # 首页
│  ├─ post.ejs              # 文章页
│  ├─ page.ejs              # 独立页（关于/友链/推荐/留言/动态…）
│  ├─ archive.ejs / category.ejs / tag.ejs / 404.ejs
│  ├─ about.ejs / recommend.ejs / memos.ejs / message.ejs / moment.ejs
│  └─ includes/
│     ├─ head/              # head.ejs（样式入口）、scripts.ejs（脚本入口）
│     ├─ structure/         # header、home_banner、footer
│     ├─ widget/            # sidebar、home_card、post_card、cover、breadcrumb、
│     │                     # page_head、category_index、tag_index、flink、toc…
│     └─ overlay/           # console、search_modal、comments
├─ source/
│  ├─ css/base/tokens.css   # ★ 所有颜色/圆角/阴影变量，改主题色只动这里
│  ├─ css/layout/           # 各页面样式
│  ├─ css/vendor/           # 自托管 KaTeX 样式与字体（离线可用）
│  ├─ js/core/ js/modules/  # 原生 JS 交互
│  ├─ images/ fonts/ lib/   # 本地素材，不依赖外部 CDN
└─ scripts/                 # Hexo 扩展（构建期）
   ├─ mint.js               # 注册总线
   ├─ generators/           # search.json、post-links.json、memos 分页
   ├─ helpers/              # 封面色、摘要、资源指纹、二维码等
   ├─ filters/              # 公式渲染、封面归一化
   └─ events/ common/ renderer/ tag/
```

> 改样式后记得 `hexo clean && hexo g`：主题会给静态资源 URL 加内容 md5 参数（`mint_asset_v`），重新生成才会换指纹、避开浏览器缓存。

---

## 3. 日常命令

```bash
cd /c/hexo

hexo g        # 生成到 public/
hexo s        # 本地预览，http://localhost:4000
hexo clean    # 清 public/ 缓存；模板/样式改不动时先执行
hexo d        # 按 _config.yml 的 deploy 段部署（见 §8）
```

本机只有 `_config.yml` 一份站点配置，**不要带 `--config _config.mint-test.yml`** 之类的参数（那是原作者多主题调试环境的文件，本机不存在）。

---

## 4. 主题配置（`themes/mint/_config.yml`）

### 4.1 配置分组

| 配置段 | 作用 |
|--------|------|
| `favicon` / `avatar` | 站点图标、站点头像（`avatar` 也可写在站点根 `_config.yml`，优先级更高） |
| `navbar` | 导航条全部内容：中部菜单、左侧宫格面板、右侧功能按钮、吸顶 |
| `console` | 右上中控台：头像、问候语、四项指标、最近文章、热门标签 |
| `recommend` | `/recommend/` 文章推荐页的标题、说明、文章列表 |
| `layout` | 容器宽度、侧栏位置/宽度、内容间距、列表摘要长度 |
| `breadcrumb` | 面包屑开关与样式 |
| `home_banner` | 首页幻灯片：张数、轮播间隔、手动指定文章/图片/渐变 |
| `cover` | 封面自动补图、破图兜底、配色方案 |
| `sidebar_widgets` | **侧栏卡片顺序表**，增删排序只改这里 |
| `sidebar_follow` | 侧栏跟随滚动的偏移与底部留白 |
| `randompost` / `recentpost` / `category_card` | 随机推荐、最近发布、分类卡参数 |
| `category_index` / `tag_index` | 分类/标签总览页的统计胶囊与每类文章数 |
| `tag_cloud` / `webinfo` / `author_card` | 标签云、网站统计、作者卡 |
| `features` | 功能总开关：夜间模式、本地搜索、TOC、代码复制、字数、相关推荐、回顶、RSS |
| `search` | 搜索面板标题、占位符、结果条数与摘要长度 |
| `post` | 目录深度、版权文案、打赏码、RSS 地址 |
| `anchor` | 标题锚点/目录定位：`auto_update`（定位后更新地址栏 hash）、`click_to_scroll`（点标题平滑定位的透明热区），默认均开启 |
| `archives` | 归档页封面、年份筛选、摘要、统计 |
| `comments` + 各服务商段 | 评论系统选择（Twikoo / Waline / Artalk / Giscus / Disqus 等） |
| `links` / `friends_link` | 友链页数据、版式、申请加入配置 |
| `essay` / `memos` / `message` | 即刻条、动态页、留言页 |
| `footer` | 页脚：社交圆钮、链接分组、徽章、版权/备案、运行时间 |
| `cdn` / `inject` | 第三方资源与 head/body 注入（默认全关） |

### 4.2 常用示例

**站点头像**（一处配置，全站生效）

头像只有一个解析入口 `mint_avatar()`，导航、侧栏作者卡、文章页版权、归档、中控台、首屏载入层、关于页、SEO `og:image` 与 JSON-LD 都读它。取值优先级：

1. 站点根 `_config.yml` 的 `avatar`（**推荐写这里**，根配置高于主题配置）
2. 主题 `_config.yml` 的 `avatar`
3. `author_card.avatar`
4. 旧写法 `site.avatar`（兼容保留）
5. 内置默认 `/images/avatar.svg`

```yaml
# 站点根目录 _config.yml
avatar: /images/avatar.jpg     # 站内路径或完整外链都可以
```

> 只改根 yml 一行，全站头像同步变化；`author_card.avatar` 从此只是兜底，不必再两处维护。

**导航条**（`navbar`：导航条拆成三块，配置也按这三块分开）

| 配置段 | 控制哪一部分 |
|---|---|
| `menu` | 中部菜单：明处的几个一级项 + 点开的下拉子项 |
| `back_menu` | 左侧宫格：点左上角徽标才展开的快捷面板（可整体关闭） |
| `buttons` | 右侧按钮：搜索 / 夜间模式 / 中控台 / 回顶… |

条目写法统一为 `显示名: 路径 || 图标`——图标可省；同一菜单下再嵌套一层就是二级下拉。

```yaml
navbar:
  # ① 中部菜单
  menu:
    文库:
      全部文章: /archives/ || ri-file-list-3-fill
      分类列表: /categories/ || ri-folders-fill
    专栏:
      我的项目: /categories/我的项目/ || ri-apps-2-fill
      经验分享: /categories/经验分享/ || ri-lightbulb-fill
    友链:
      友链列表: /links/ || ri-group-fill
    我的:
      关于本站: /about/ || ri-contacts-fill

  # ② 左侧宫格。内容不多的站可以直接关掉：enable: false
  #    图标既能写字体图标（ri-*），也能写图片地址
  back_menu:
    enable: true
    logo: /images/logo.svg         # 常态站标，留空用内置 M 徽标
    logo_hover_icon:               # 悬停替换：填 /images/x.svg 或 ri-xxx，留空即不替换
    groups:
      本站:
        首页: / || ri-home-5-fill
        全部文章: /archives/ || ri-file-list-3-fill
      我的应用:
        某工具: https://example.com/ || /images/app-tool.png
    # 宫格底部的胶囊按钮（仿 heo 站「更多我的项目」），text 与 link 都填才渲染
    bottom:
      text: 更多推荐
      link: /recommend/
      icon:                        # 可填 /images/x.png 或 ri-xxx，留空只显示文字

  # ③ 右侧按钮：true 显示 / false 隐藏
  buttons:
    travellings: true      # 开往
    random: true           # 随机读一篇
    search: true           # 站内搜索
    dark: true             # 深浅色切换
    console: true          # 中控台
    totop: true            # 回到顶部
  travellings_url: https://www.travellings.cn/train.html

  sticky: false            # true = 滚动后导航吸顶
```

> - 不配 `menu` 时用内置默认菜单（首页 / 归档 / 分类 / 标签），不会出现空导航条。
> - `back_menu.enable: false` 关掉宫格后，左侧只剩 logo（不显示悬停图标与面板），手机端菜单按钮不受影响。
> - `back_menu.logo` 是常态显示的站标，`back_menu.logo_hover_icon` 是鼠标悬停时替换它的图标。
>   后者留空就不替换，鼠标经过时 logo 保持原样；主题不提供内置悬停图标。
>   想做成「站标 → 九宫格」的常见效果，填 `ri-apps-fill` 即可（字体图标名见 `source/css/base/icons.css`）。
> - `back_menu.bottom` 是宫格最下面的一条胶囊按钮，`text` 与 `link` 都填了才渲染；任一项留空就整块不出现，
>   面板保持原样。`link` 写站外地址时自动补 `target="_blank"` 与 `rel="external nofollow"`。
> - 旧版 `show_search` / `show_dark_toggle` 仍兼容（等价于 `buttons.search` / `buttons.dark`）。
> 顶层 `logo_text` 留空用站点 `title`，`logo_image` 留空用内置 M 徽标（旧的 `site.xxx` 嵌套写法仍兼容）。

**侧栏卡片**（`sidebar_widgets`，按列表顺序渲染；注释掉某一行即隐藏）：

```yaml
sidebar_widgets:
  - toc            # 目录（仅文章页渲染）
  - author         # 作者卡（旧名 profile 仍兼容）
  - timecard       # 日历卡
  - recentpost     # 最近发布（缩略图列表）
  - randompost     # 随机推荐
  - tags           # 标签云
  - categories     # 分类
  - recentcomment  # 最新评论（读 Twikoo）
  - webinfo        # 网站统计
```

> 也只有这 9 个值可用。`author`、`archives` 两个旧组件已彻底删除（模板 + CSS），
> `wechat`、`countdown`、`archive_calendar` 模板分支还在但没有配置段，需要自行补 yaml 才能用。

**功能开关**（`features`）：

```yaml
features:
  dark_mode: true       # 跟随系统 + 手动切换 + localStorage 记忆
  local_search: true    # 构建期生成 /search.json
  toc: true
  code_copy: true
  wordcount: true       # 主题自带，无需 hexo-wordcount 插件
  related_posts: true
  back_to_top: true
  post_nav: true
  rss: true
```

**评论**（默认 Twikoo，填自己的 envId 即可；`comments.use` 支持逗号分隔多套并带切换按钮）：

```yaml
comments:
  use: Twikoo
twikoo:
  envId: https://twikoo.hexoblog.cn
```

> 评论 SDK 已改为 **CDN 加载**（Twikoo v1.6.44）：主源 `registry.npmmirror.com`，依次回退 unpkg / jsdelivr。`source/lib/twikoo.all.min.js` 不再随主题打包，主题体积因此减少约 596 KB。
>
> 主题用构建期生成的 `/search.json` 做本地搜索，**不需要** `hexo-generator-search`；字数统计也由主题 helper 提供。本机额外装了这两个插件，产出的 `search.xml` 不参与主题搜索，留着不影响使用。

---

## 5. 页面与功能

### 5.1 首页

- **幻灯片**：`home_banner.enable` 控制；`slides` 里手动指定标题/封面/摘要/链接/主题色，留空则按 `posts` 或最新文章自动取。`interval: 0` 关闭自动轮播。每张的 `color` 决定顶部光晕与底部蒙版，毛玻璃遮罩会随切换联动；推荐薄荷绿 `#3EC87C`，另有暖黄 `#FFC93C`、浅紫 `#9B59D0` 可选。
- **列表卡**：双列封面卡，桌面两列、平板两列、手机单列；封面比例 16:9，无封面时按 `cover.generated_fallback` 自动生成。
- **即刻条**：`essay` 配置开启后，在首页导航下方显示横条。

### 5.2 文章页

头图 + 标题 + 标签/日期/字数等 meta 胶囊；正文白卡内依次是正文、版权/作者卡、标签工具条、上一篇/下一篇、相关推荐、评论区。支持：

- 目录（TOC）与代码复制
- 阅读时长与字数（主题自带 helper）
- 正文朗读（浏览器 Web Speech API）
- 打赏 / 订阅 / 分享三个弹窗（收款码与 RSS 地址在 `post.reward` / `post.subscribe`）

**标题锚点开关**（`anchor`，对齐 Butterfly，默认均开启）：

```yaml
anchor:
  auto_update: true       # 点目录/标题定位后，把 #id 写进地址栏（replaceState，不新增历史）
  click_to_scroll: true   # 把标题前空锚点摊成整行透明热区：点标题任意位置平滑定位
```

`click_to_scroll: false` 后锚点回归隐形（标题前不会出现符号），点标题不再滚动；
`auto_update: false` 后定位不再改写地址栏。两项互不影响，目录的高亮/百分比/自动滚动照常工作。

### 5.3 归档 / 分类 / 标签

主题自带 `archive.ejs`、`category.ejs`、`tag.ejs`，以及分类/标签**总览页**组件。需要在站点 `source/` 下自己建对应页面（见 §6.2），总览页建议加 `aside: false` 让内容独占整行。归档页支持年份筛选。

### 5.4 友链页

在 `source/links/index.md` 写 `type: links`（也认 `link` / `flink`），数据放 `source/_data/link.yml`。支持截图卡与横条卡两种版式、头像破图兜底、随机排序、申请加入入口，详见 `_config.yml` 的 `links` 段。

### 5.5 本地搜索

`features.local_search: true` 时，构建期自动生成 `search.json`；点导航放大镜打开全屏搜索面板，可配置标题、占位符、每栏条数、结果上限与摘要长度。

### 5.6 数学公式

`scripts/filters/math.js` 采用两阶段渲染：渲染前把 `$…$` / `$$…$$` 换成占位符，渲染后用 KaTeX 转静态 HTML。资源自托管在 `source/css/vendor/`，**零 CDN、零运行时 JS**。

- 行内公式 `$` 后与闭 `$` 前不能有空白，`$5 元` 不会被误判。
- 文章 front-matter 写 `math: false` 可整篇关闭。
- 渲染失败会回退原文，不会吞内容。
- ⚠️ `hexo server` 的内存缓存不会重跑前置过滤器；以 `hexo g` 产物为准，热更新需重启 server。若 `db.json` 缓存导致渲染管线跳过，删掉 `db.json` 再生成。

### 5.7 代码块

`figure.highlight` 顶部由 JS 注入标题栏：折叠箭头 + 语言名 + 复制按钮。超过 10 行默认折叠，可展开。支持折叠状态记忆。

### 5.8 分享海报

分享弹窗左侧直接生成成品海报（封面 + 分类/日期 + 标题 + 摘要 + 二维码）。二维码在**构建期**编码为 base64 点阵，前端还原绘制；正文朗读、海报生成均不依赖第三方服务。

### 5.9 页脚

统一一套页脚，含社交圆钮、头像回顶、运行时间挂牌、9 列链接分组、徽章、版权/备案/状态灯。所有颜色走 `tokens.css`，明暗自动跟随；配置集中在 `footer` 段。

### 5.10 标签插件（15 个渲染函数 / 18 个注册名）

数量按**渲染函数**算，不按注册名算：`hide` 一个函数占了 `hide` / `hideBlock` / `hideToggle`
三个名字，`btn` 另有 `button` 别名，别名不计入。同一口径下 Butterfly 是 16 个
（19 个注册名），可用 `node tools/count-tags.js` 复算。

对齐 Butterfly 的写作标签，样式全部落在 `css/layout/tag-plugins.css`（列表/表格等原生语法仍归 `css/base/markdown.css`）：

| 标签 | 语法 | 说明 |
| --- | --- | --- |
| `note` | `{% note type icon 标题 %}…{% endnote %}` | 六种语气；类型也认 `blue/green/red` 等颜色名 |
| `tabs` | `{% tabs 组名, 默认页 %}<!-- tab 标题 -->…{% endtabs %}` | 选项卡，DOM 走 `li.tab` 契约 |
| `timeline` | `{% timeline %}<!-- tl 日期 \| 标题 -->…{% endtimeline %}` | 复用有序列表的竖轴 + 圆点，只把编号换成日期 |
| `gallery` | `{% gallery 列数 %}![]()…{% endgallery %}` | 图片网格，复用正文灯箱 |
| `mermaid` | `{% mermaid %}graph LR …{% endmermaid %}` | 流程图/时序图，页面有块才加载库 |
| `chartjs` | `{% chartjs %}{JSON}{% endchartjs %}` | 直接写 Chart.js 原生配置 |
| `series` | `{% series 名称 %}标题一, 标题二{% endseries %}` | 系列目录，当前篇自动高亮 |
| `btn` | `{% btn 'url', 文字, 图标, 样式 %}` | 别名 `button`；样式 `outline/center/larger/block` |
| `label` | `{% label 文字 颜色 %}` | 行内胶囊，七色 |
| `hide` | `{% hide 标题 %}…{% endhide %}` | 原生 `<details>`；另有 `hideInline` 行内写法 |
| `inlineImg` | `{% inlineImg 地址 高度 %}` | 行内小图标 |
| `score` | `{% score 4.5 %}` / `{% score 8.6, 10 %}` | 星级，支持自定义满分 |
| `flink` | `{% flink %}- class_name: …{% endflink %}` | YAML 友链卡片组，头像破图回退首字母 |
| `link` | `{% link 标题, 站点名, 地址, 头像 %}` | 单个链接卡片；老文章兼容格式，类名沿用 `.tag-Link` |

⚠️ 关键实现细节：Hexo 是「先 Markdown、后展开标签」，标签正文默认**不经过** Markdown 渲染器。所以 `note/tabs/hide/timeline` 的正文都会经 `scripts/common/tag-render.js` 再跑一次 renderer，块内写列表、代码块、公式才有效。

### 5.11 PWA 与阅读模式

- **PWA**（`pwa.enable`）：构建期生成 `/manifest.json`、`/sw.js` 与 192/512/maskable/180 图标（`scripts/common/icon-png.js` 纯 JS 画像素，不依赖 sharp）。缓存策略：文档 network-first、静态资源 stale-while-revalidate（资源 URL 自带内容哈希，不会串版本）；每次构建换 cache 名，旧缓存自动删除。`pwa.sw: false` 可只保留 manifest。
- **阅读模式**（`features.reading_mode`）：文章页右下角按钮，或按 `Esc` 退出。隐藏导航/侧栏/头图/评论/页脚，正文收到 46rem 单栏、17.5px/2.05；状态存 `sessionStorage`，只在本会话内保持。

---

## 6. 写作与建页

### 6.1 文章 front-matter

```yaml
---
title: 我的第一篇文章
date: 2026-12-04 20:00:00
updated: 2026-12-04 21:00:00
categories: [技术, Hexo]
tags: [博客, 教程]
cover: /images/my-cover.jpg   # 不填则按 cover 配置自动生成
excerpt: 一句话摘要
math: false                   # 可选：关闭公式渲染
aside: false                  # 可选：该页不显示侧栏
---
```

- 侧栏优先级：页面 `aside: false` 或 `layout: page-full` → 无侧栏；`aside: true` → 强制显示；都没写则看主题 `layout.sidebar`（`right` / `left` / `none`）。
- 推荐文章可在 `recommend.featured` 里手动列标题或路径，留空则自动取置顶/最早文章。

### 6.2 常用独立页（必须自建）

主题包**不含这些页面文件**，需要在站点 `source/` 下自建；否则对应 URL 直接返回 **404**（不是模板渲染报错）。触发方式由 front-matter 决定：

| 页面 | 文件 | 触发字段 | 渲染模板 |
|------|------|----------|----------|
| 分类总览 | `source/categories/index.md` | `type: categories` | `page.ejs` → `includes/widget/category_index.ejs` |
| 标签总览 | `source/tags/index.md` | `type: tags` | `page.ejs` → `includes/widget/tag_index.ejs` |
| 关于 | `source/about/index.md` | `layout: about` | `layout/about.ejs` |
| 友链 | `source/links/index.md` | `type: links` | `page.ejs` → `includes/widget/flink.ejs` |
| 文章推荐 | `source/recommend/index.md` | `layout: recommend` | `layout/recommend.ejs` |
| 留言板 | `source/message/index.md` | `layout: message` | `layout/message.ejs` |
| 微语 | `source/memos/index.md` | `layout: memos` | `layout/memos.ejs` |
| 朋友圈 | `source/friends/index.md` | `type: friends` | `page.ejs` 朋友圈分支 |

`aside: false` 让这些页面通栏显示；`comments: false` 关掉页脚评论框（按需）。

#### 6.2.1 一次建好所有页面

在站点根目录执行：

```bash
mkdir -p source/categories source/tags source/about source/links source/recommend source/message source/memos source/friends
```

然后按下面的完整内容逐个创建文件。

**`source/categories/index.md`**

```yaml
---
title: 分类
type: categories
aside: false
date: 2026-12-05 19:40:00
comments: false
---
```

**`source/tags/index.md`**

```yaml
---
title: 标签
type: tags
aside: false
date: 2026-12-05 19:40:00
comments: false
---
```

**`source/about/index.md`**

```yaml
---
title: 关于
layout: about
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

**`source/links/index.md`**

```yaml
---
title: 友链
type: links
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

**`source/recommend/index.md`**

```yaml
---
title: 文章推荐
layout: recommend
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

**`source/message/index.md`**

```yaml
---
title: 留言板
layout: message
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

**`source/memos/index.md`**

```yaml
---
title: 微语
layout: memos
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

**`source/friends/index.md`**

```yaml
---
title: 朋友圈
type: friends
aside: false
date: 2026-12-05 19:45:00
comments: false
---
```

建完后重新生成并部署：

```bash
hexo clean && hexo g
```

#### 6.2.2 样式文件在哪里

这些页面的样式**不会**以 `category-index.css`、`taxonomy-page.css`、`about.css` 等名字单独出现在浏览器请求里。主题在构建期由 `scripts/events/css_bundle.js` 按 `source/css/_bundle.css` 的顺序合并分包：

- `category-index.css` / `tag-index.css` / `taxonomy-page.css` 已合入 **`/css/core.css`**；
- `about.css` 合入 `about.css` 分包，`fclite.css` / `memos.css` / `message.css` 各有自己的分包；
- 页面 `<head>` 里只会看到 `/css/core.css?v=...` 和对应分包，看不到单文件名是正常的。

改完这些 CSS 后执行 `hexo clean && hexo g` 更新内容 hash，浏览器才会重新拉取。

> **图片归置规则**：主题调用的所有图片统一放在 `themes/mint/source/images/`，构建后输出到 `/images/...`。关于页的 `/images/about/intro-adventure.png`、`/images/about/f3ee544695d2.svg`、`/images/hexo-official.svg` 与 `/images/manim.jpg` 已随主题自带，不用再往站点 `source/images/` 里放。要替换就改主题目录里的同名文件。

**关于页内容数据源**：所有页面文案、图片路径与联系方式已迁到站点 `source/_data/about.yml`，Hexo 自动加载为 `site.data.about`；`layout/about.ejs` 通过 `A(path, fallback)` 读取，字段缺失时回退内置默认值。主题配置 `themes/mint/_config.yml` 不再存放页面正文，换主题或升级主题时内容不会丢。

#### 📄 备份：`source/_data/about.yml` 完整内容（本地丢失时复制下方代码恢复）

```yaml
# Mint 主题关于页内容
# 模板读取：site.data.about
# 说明：这里只存页面内容；卡片结构、SVG 图标、布局样式仍保留在 themes/mint/layout/about.ejs

profile:
  title: "关于本站"
  avatar: "/images/avatar.jpg"
  tags_left:
    - "🤖️ 数码科技爱好者"
    - "🔍 分享与热心帮助"
    - "🏠 智能家居小能手"
    - "🔨 设计开发一条龙"
  tags_right:
    - "专修交互与设计 🤝"
    - "脚踏实地行动派 🏃"
    - "团队小组发动机 🧱"
    - "壮汉人狠话不多 💢"

wish:
  title: "博主心愿"
  subtitle: "把复杂的数学，讲成看得懂的故事"
  image: "/images/about/intro-adventure.png"

blog:
  title: "博客介绍"

skills:
  title: "技能"
  subtitle: "开启创造力"
  tiles:
    - { title: "Java", background: "#ffffff", image: "/images/java.png" }
    - { title: "Docker", background: "#57b6e6", image: "/images/docker.png" }
    - { title: "Photoshop", background: "#4082c3", image: "/images/photoshop.png" }
    - { title: "Node", background: "#333333", image: "/images/node.png" }
    - { title: "Webpack", background: "#2e3a41", image: "/images/webpack.png" }
    - { title: "Pinia", background: "#ffffff", image: "/images/pinia.png" }
    - { title: "Python", background: "#ffffff", image: "/images/python.png" }
    - { title: "Vite", background: "#937df7", image: "/images/vite.png" }
    - { title: "Flutter", background: "#4499e4", image: "/images/flutter.png" }
    - { title: "Vue", background: "#b8f0ae", image: "/images/vue.png" }
    - { title: "React", background: "#222222", image: "/images/react.png" }
    - { title: "CSS3", background: "#2c51db", image: "/images/css3.png" }
    - { title: "JS", background: "#f7cb4f", image: "/images/js.png" }
    - { title: "HTML", background: "#e9572b", image: "/images/html.png" }
    - { title: "Git", background: "#df5b40", image: "/images/git.png" }
    - { title: "Apifox", background: "#e65164", image: "/images/apifox.png" }

careers:
  title: "生涯"
  subtitle: "博客的发展"
  items:
    - { date: "2026-11-10", text: "调整网站的整体风格" }
    - { date: "2026-05-13", text: "关于页焕新，建站历程成线" }
    - { date: "2025-09-02", text: "启用简约 Logo，告别文字站名" }
    - { date: "2025-02-01", text: "文章破百，重整标签与分类" }
    - { date: "2024-11-20", text: "接入 CDN，访问更稳" }
    - { date: "2024-08-15", text: "博客开张，写下第一篇" }

hobbies:
  title: "特长"
  subtitle: "生活不止代码，还有热爱"
  items:
    - { icon: "code", title: "编程开发", desc: "热爱编程，享受解决问题" }
    - { icon: "book", title: "阅读学习", desc: "坚持阅读，持续充电" }
    - { icon: "pen", title: "技术写作", desc: "记录笔记，分享知识" }
    - { icon: "game", title: "休闲娱乐", desc: "劳逸结合，享受生活" }

personality:
  title: "性格与价值观"
  subtitle: "执政官 ESFJ-A · 外向、可靠、热心"
  paragraphs:
    - "外向、务实、乐于照顾身边的人——这是「执政官」给我的标签。我习惯把复杂的事讲成大家都能听懂的样子，也在意每句话有没有说清楚。写下的每一篇，都是把「我懂了」变成「你也懂了」的尝试。"
  lead: "在"
  links:
    - { text: "16personalities", href: "https://www.16personalities.com/", rel: "noopener nofollow" }
    - { text: "执政官", href: "https://www.16personalities.com/ch/esfj-%E4%BA%BA%E6%A0%BC", rel: "noopener external nofollow" }
  middle: "了解更多关于"
  image: "/images/about/f3ee544695d2.svg"
  image_alt: "人格"

maxim:
  title: "座右铭"
  subtitle: "生活明朗，万物可爱"
  text: "道虽迩，不行不至；事虽小，不为不成。"
  translation: "路再近，不走也到不了；事再小，不做也成不了。"
  source: "——《荀子 · 修身》"

story:
  title: "心路历程"
  subtitle: "边学边做，边做边记"
  paragraphs:
    - "最开始写博客，只是想给自己留个备忘。那时在自学 Manim，一个动画效果调半天，查到的资料要么太零碎，要么直接给一段代码不解释。于是我把踩过的坑、调通的参数、终于跑出来的那几秒画面，一条条记下来。没想到这些随手记的笔记，后来成了这个博客最早的骨架。"
    - "慢慢地，我发现把东西讲给别人听，自己才真的懂。写教程时得先想清楚：这一步为什么这么写、换个参数会怎样、初学者最容易卡在哪。为了回答这些问题，我常常要回头把 API 再翻一遍，把例子重跑一遍。看似是在整理知识，其实每一次都在重新学习。"
    - "后来陆续加了 GeoGebra 的动态几何课件，也把文章按主题归进分类和标签。站点从几篇零散的笔记，长成了今天这个有章法的样子。中间改过好几次版式，删掉过花哨但没用的东西，最后留下的，是我觉得真正对阅读有帮助的部分——干净、好读、能照着做。"
    - "这个博客没什么宏大的目标，就是边学边做、边做边记。如果某篇教程刚好帮你少走了一段弯路，或者让你觉得“原来这个也能做”，那这些熬夜写下的文字就没有白费。往后的日子，还会继续写下去，写那些值得被记下来的东西。"
  sign: "谢谢你来读我的故事。"

projects:
  title: "我的项目"
  subtitle: "动手做出来的才算数"
  items:
    - { icon: "cube", href: "https://github.com/hexoblog-web-site/Mint", name: "Mint 主题", state: "开源", desc: "本站正在用的 Hexo 主题，关于页、文章卡与暗色模式都在这里持续打磨。" }
    - { icon: "chart", href: "https://beacon.laoblog.dpdns.org", name: "Beacon 统计", state: "自建", desc: "自己写的访问统计与服务监控，PV、点赞和站点状态在一块看。" }

now:
  title: "最近在整改的事儿"
  subtitle: "手上的活儿，摊开给你看"
  items:
    - { title: "关于页整体重构", desc: "把十几个模块重新排序，删掉从模板搬来的示例数据，换成本站真实内容。", date: "2026-11" }
    - { title: "全站标题样式收口", desc: "以「内容导航」为基准，统一每个卡片的图标、字号与分隔线。", date: "2026-11" }
    - { title: "平板与手机断点修正", desc: "照片卡、联系卡、十年之约在窄屏的挤压与错位逐个收掉。", date: "2026-11" }
    - { title: "行距与留白统一", desc: "全页每行间距归到 18px，卡片内边距按同一套刻度走。", date: "2026-11" }

ten_years:
  title: "十年之约"
  subtitle: "不忘初心，持续记录，坚持分享。"
  start: "2024-08-15"
  target: "2034-08-15"
  quote: "“ 认真记录的每一天，都是最好的投资。 ”"

content_nav:
  title: "内容导航"
  subtitle: "从这里找到想看的内容"
  cats_label: "按分类浏览"
  posts_label: "入门推荐"
  cta_text: "浏览全部文章"
  cta_href: "/archives/"

site_data:
  title: "站点数据"
  subtitle: "一点一点攒出来的"
  boxes:
    - { label: "文章", unit: "篇", key: "posts" }
    - { label: "分类", unit: "个", key: "categories" }
    - { label: "标签", unit: "个", key: "tags" }
    - { label: "运行天数", unit: "天", key: "days" }

community:
  title: "站长常去+一个值得常看的社区"
  link: "https://hexo.io/zh-cn/"
  image: "/images/hexo-official.svg"
  image_alt: "Hexo 官方网站"
  author_label: "站长推荐"
  category_label: "博客框架"
  post_title: "Hexo · 快速、简洁且高效的博客框架"
  excerpt: "Node.js 驱动的静态博客框架，Markdown 写作、插件生态丰富。本站正是用它搭建，主题魔改的每一步都从这里起步。"
  date_label: "持续更新"
  cta: "访问官网"

architecture:
  title: "网站架构"
  subtitle: "能静态就不查库"
  units:
    - { role: "构建", name: "hexo", note: "Markdown → 静态 HTML" }
    - { role: "运行时", name: "node", note: "统计 / 评论 / 探活" }
  lead: "前台只有静态文件，服务都放在后台。"

recommend:
  title: "精选文章"
  subtitle: "挑几篇还算用心的"

reader:
  title: "感恩读者"
  subtitle: "谢谢你，愿意读到这里"
  paragraphs:
    - "感谢每一个认真读到这里的人。你的停留、留言和回访，都会让这个小站变得更有温度。"
    - "这里不追求喧闹，只希望成为一处可以慢下来读几行字的地方。若某篇文章刚好与你相遇，那就是很好的缘分。"

contact:
  title: "联系与足迹"
  subtitle: "邮箱、订阅与友链"
  items:
    - { icon: "mail", href: "mailto:hello@laoblog.dpdns.org", title: "邮箱联系", text: "hello@laoblog.dpdns.org" }
    - { icon: "rss", href: "/atom.xml", title: "RSS 订阅", text: "订阅我的最新文章" }
    - { icon: "sitemap", href: "/sitemap.xml", title: "站点地图", text: "查看全部页面" }
    - { icon: "link", href: "/links/", title: "友链", text: "看看同路人" }
```

> 恢复方法：在站点根目录新建 `source/_data/`，把上面代码保存为 `about.yml`，然后执行 `hexo clean && hexo g` 即可。注意 `ten_years` 只保留 `start` / `target` / `quote`，进度与里程碑由脚本实时计算，不要回填旧快照字段。

**关于页「十年之约」**：`source/_data/about.yml` 只保留 `start` / `target` 与引言；进度条、已同行时长、剩余时间与里程碑全部由 `source/js/modules/about_ten_years.js` 按起止日期和浏览器当前时间实时计算。里程碑规则：已经过的年份逐年显示（金色），未到的年份按 1/3、2/3、终点跳跃显示（蓝色）；构建期 EJS 也输出一份兜底值，无需手填任何日期快照或里程碑数字。

**关于页「博客介绍」**：`layout/about.ejs` 的 `az-mission-card` 标题读取 `site.data.about.blog.title`，副标题读取 `config.description`（无则回退 `config.subtitle`），正文由 `config.title`、`config.keywords`、`site.posts` / `site.categories` 数量拼出，改 `_config.yml` 后重新生成即可同步。

**关于页「社区推荐」**：`az-community-card` 指向 Hexo 官网 `https://hexo.io/zh-cn/`，封面用主题自带的 `themes/mint/source/images/hexo-official.svg`。

**关于页「内容导航」动态调用**：`layout/about.ejs` 顶部从 `site.categories` 按文章数降序取前 4 个分类（副标题显示篇数），从 `site.posts` 随机取 3 篇文章（副标题显示所属分类与日期）。均为构建时生成，每次 `hexo g` 随机文章会变化；完全无硬编码分类/文章 ID，新增文章后自动纳入。

---

## 7. 自定义外观

1. **主题色**：只改 `source/css/base/tokens.css`，色相、圆角、阴影、明暗两套变量都在里面；侧栏/页脚组件不要自己硬编码颜色。
2. **图片素材**：主题调用的图片统一在 `themes/mint/source/images/`，替换同名文件即可（作者头像、封面兜底图、徽章、打赏码等），不用改模板。文章正文的图片走 `public/uploads/`，不放在 `source/` 下。
3. **夜间模式**：`features.dark_mode` 开启后跟随系统 + 手动切换 + 记忆。
4. **第三方资源**：`cdn` / `inject` 段默认全关；需要统计或额外脚本时再开，主题本体零外部请求。
5. **资源缓存**：`scripts/helpers/asset.js` 给 CSS/JS 自动加内容 md5 参数，改完文件跑一次 `hexo g` 浏览器就会重拉，无需硬刷。
6. **首页 Banner 配色**：在 `themes/mint/_config.yml` 的 `home_banner.slides[].color` 设置每张幻灯片主题色（同时影响顶部光晕、底部蒙版与毛玻璃）。推荐把首帧设为绿色，与展示图和主题定位一致：

   ```yaml
   home_banner:
     slides:
       - title: 首页推荐文章
         cover: /uploads/xxx/thumb.png
         excerpt: 一句话摘要
         link: /articles/xxx.html
         color: "#3EC87C"   # 薄荷绿，推荐默认
   ```

   当前主题包示例中的三色为 `#FFC93C`（暖黄）、`#9B59D0`（浅紫）、`#3EC87C`（薄荷绿）；`cover` 也支持直接写 CSS 渐变值。

---

## 8. 部署

站点 `_config.yml` 的部署段：

```yaml
deploy:
  - type: git
    repo: manimblog-server:/www/git/hexo.git
    branch: main
```

```bash
hexo clean && hexo g && hexo d
```

部署的是 `public/` 目录（本机 `public_dir: public`）。原作者多主题环境下 `public_mint/` / `public_anzhiyu/` 共用同一远端、误用配置会覆盖线上；**本机只有一套配置，不存在这个问题**，但跑 `hexo d` 前仍建议确认当前 `theme` 与 `public_dir`。

---

## 9. 常见问题

| 现象 | 原因 / 处理 |
|------|------------|
| `Cannot find module 'katex'` 等 | 主题依赖未装：执行 §1.2 的 `npm install --save katex ejs hexo-util jpeg-js js-yaml pngjs qrcode` |
| `No layout`、页面空白 | `_config.yml` 没写 `theme: mint`，或 `themes/mint` 目录不在正确位置 |
| 改了样式但页面没变 | `hexo clean && hexo g` 重新生成，浏览器开新标签页；资源 URL 带 md5 指纹，不重新生成不会更新 |
| 公式变回 `$t$` 原文 | `hexo server` 内存缓存不重跑前置过滤器；以 `hexo g` 产物为准，必要时删 `db.json` 重启 |
| 搜索没结果 | 确认 `features.local_search: true` 且生成了 `public/search.json`；主题用的是 `search.json`，不是插件的 `search.xml` |
| 评论不显示 | 检查 `comments.use` 与 Twikoo `envId`；SDK 走 CDN（npmmirror 主源，unpkg / jsdelivr 兜底），浏览器需能访问；`comments.enable` 关闭时显示空态卡 |
| 导航「关于/友链」404 | 没在 `source/` 下建对应页面，见 §6.2 |
| 文章卡片没有封面 | 检查 `cover.index_enable`，或在文章 front-matter 指定 `cover:`；`cover.generated_fallback: true` 时会自动生成 |

---

## 10. 本机安装记录（2026-12-04）

- **来源**：`D:\360Downloads\hexo\themes\mint`（作者本地测试版 **v0.2.1**，12-04 更新的未推送改动，含 preloader、enter.css、新版布局/样式等 82 个文件改进）。此前先装过 GitHub `master` 的 v0.2.0，后全量替换为本地测试版。工作副本位于 `C:\hexo\themes\mint`，**无 `.git` 历史**（源目录的 `.git` 未带过来）。
- **站点**：`C:\hexo`，Hexo 8.1.2 + Node v22.23.4；`_config.yml` 设 `theme: mint`、`public_dir: public`。
- **依赖**：已安装 `katex ejs hexo-util jpeg-js js-yaml pngjs qrcode`，`hexo-renderer-ejs` 原已存在。
- **验证**：`hexo clean && hexo generate` 干净生成 **206 个文件**（`public/` 共 4.1 MB），无 error/warn；`index.html`、`atom.xml`、`sitemap.xml`、`search.json` 均正常输出。生成日志可见 `[mint] Twikoo SDK 锁定 v1.6.44，3 源降级（主源 npmmirror）`。

### 本机增强（相对 v0.2.1 上游）

1. **瘦身**：`recommend-banner.png`（1.28 MB）转 `recommend-banner.jpg`（186 KB），`layout/recommend.ejs` 引用同步改；删除 `source/lib/twikoo.all.min.js`（596 KB）。主题目录 **6.1 MB → 4.4 MB**。
2. **Twikoo 整合（借鉴 Butterfly 架构）**：
   - `plugins.yml` 锁定 SDK 版本（当前 `1.6.44`）；`scripts/events/init.js` 在配置合并阶段读取它，生成 `theme.asset.twikoo_sources` 三源列表。升级只改 `plugins.yml` 一处。
   - `cdn.provider` 可切换 `npmmirror`（国内默认）/ `jsdelivr` / `unpkg` / `custom`；主源之外自动追加另两家作降级。
   - `source/js/modules/comments.js`：Map 缓存 Promise（同一 URL 只注入一次脚本）、15s 超时、三源顺序降级、失败提示 UI、`onCommentLoaded` 灯箱 hook、`window.mintComments.refresh()` 与 `pjax:complete` 重挂载。
   - 评论数批量填充补了 `res[index]` 空值守卫。
3. **最新评论卡片**：侧栏新增 `recentcomment` 组件（`sidebar_widgets` 里启用），`source/js/modules/recent_comments.js` 直接调 Twikoo `GET_RECENT_COMMENTS` API（不加载 600KB SDK），带 localStorage TTL 缓存（默认 7 天）、失败回退旧缓存、`escapeHtml` 全量转义防 XSS、pjax 重挂载。配置见 `_config.yml` 的 `recent_comments:` 段。
4. **灯箱**：评论图片 / 最新评论头像点击放大，`Esc` 或点击遮罩关闭；样式在 `cards.css`。

- **回退备份**：`C:\Users\Administrator\WorkBuddy\...\ .workbuddy\downloads\` 下的 `mint-full-before-local-merge/`（覆盖前完整版 v0.2.0 含改造）、`mint-twikoo-bak/`（早期改造文件）、`mint-optimize/`（瘦身前原图与本地 Twikoo）、`README-mint-17k.md`。任何时候可从这些目录回退。
