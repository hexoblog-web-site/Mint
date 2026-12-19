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

预览：👍 [Hexo魔改笔记](https://www.manimblog.cn/)　｜　文档：📖 [本页详细文档](#详细文档)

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
- ✅ 侧栏卡片组：作者卡、日历、最近发布、随便看看（随机）、标签云、分类、网站统计、最新评论
- ✅ Twikoo 评论系统，含侧栏最新评论卡片（1:1 复刻 Butterfly 结构）与 localStorage 缓存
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

> 以下内容按**实际主题文件**编写（v0.2.6 校订）。原作者工作区的像素级复刻笔记、验收脚本和 `_tools/` 素材不属于使用文档，已移除。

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
│  ├─ page.ejs              # 独立页（关于/友链/留言/动态…）
│  ├─ archive.ejs / category.ejs / tag.ejs / 404.ejs
│  ├─ about.ejs / essay.ejs / essay_item.ejs / message.ejs / rss.ejs
│  └─ includes/
│     ├─ head/              # head.ejs（样式入口）、scripts.ejs（脚本入口）
│     ├─ structure/         # header、home_banner、footer
│     ├─ widget/            # sidebar、home_card、cover、breadcrumb、
│     │                     # page_head、category_index、tag_index、flink、toc…
│     └─ overlay/           # console、search_modal、comments
├─ source/
│  ├─ css/base/tokens.css   # ★ 所有颜色/圆角/阴影变量，改主题色只动这里
│  ├─ css/layout/           # 各页面样式
│  ├─ css/vendor/           # 自托管 KaTeX 样式与字体（离线可用）
│  ├─ js/core/ js/modules/  # 原生 JS 交互
│  ├─ images/ fonts/ lib/   # 本地素材，不依赖外部 CDN
│  │  └─ fonts/lxgw-wenkai-screen/  # 可选：卡片标题字体，不入仓库，自行下载（见 §7 字体）
└─ scripts/                 # Hexo 扩展（构建期）
   ├─ mint.js               # 注册总线
   ├─ generators/           # search.json、post-links.json、essay 分页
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
| `favicon` / `avatar` | 站点标识与头像统一写在站点根 `_config.yml`（见 4.2）；主题只保留 `favicon` 兜底，不设 logo / avatar 字段 |
| `navbar` | 导航条全部内容：中部菜单、左侧宫格面板、右侧功能按钮、吸顶 |
| `console` | 右上中控台：头像、问候语、四项指标、最近文章、热门标签。**功能按钮不在这里**——深浅色 / 收起侧栏 / 回顶 / 随机已搬到页面右侧的常驻竖条（`overlay/fab_stack.ejs`，无配置项，跟着页面走） |
| `layout` | 容器宽度、头部高度、内容间距、列表摘要长度 |
| `breadcrumb` | 面包屑开关与样式 |
| `home_banner` | 首页幻灯片：张数、轮播间隔、手动指定文章/图片/渐变 |
| `page_banner` | 页首 banner（`equipment` 装备页 / `essay` 即刻列表页第 1 页）：`label`、`heading`、`tip`、`image`、`position`、`mask` |
| `cover` | 封面自动补图、破图兜底、配色方案 |
| `sidebar` | **侧栏总设置**：位置 `position`、宽度 `width`、卡片顺序 `widgets` |
| `toc` `author` `timecard` `countdown` `archive_calendar` `recentpost` `randompost` `tags` `categories` `recentcomment` `webinfo` `wechat` | 11 张侧栏卡，**键名与 `sidebar.widgets` 里的名字一一对应**，字段见 4.3 |
| `category_index` / `tag_index` | 分类/标签总览页的统计胶囊与每类文章数 |
| `features` | 功能总开关：夜间模式、本地搜索、TOC、代码复制、字数、相关推荐、回顶、RSS |
| `search` | 搜索面板标题、占位符、结果条数与摘要长度 |
| `post` | 目录深度、版权文案、打赏码、RSS 地址 |
| `anchor` | 标题锚点/目录定位：`auto_update`（定位后更新地址栏 hash）、`click_to_scroll`（点标题平滑定位的透明热区），默认均开启 |
| `archives` | 归档页只剩页头年份筛选 `filter_enable`（列表与首页共用卡片，跟 `index_layout` 走） |
| `comments` + 各服务商段 | 评论系统选择（Twikoo / Waline / Artalk / Giscus / Disqus 等） |
| `links` / `friends_link` | 友链页数据、版式、申请加入配置 |
| `essay` | 即刻（横条、标题与每页条数）；留言页内容已迁到站点 `source/_data/message.yml` |
| `wechat` | 公众号条与订阅页共用：`title` / `link` / `subtitle`，以及 `name` / `qrcode` |
| `footer` | 页脚：社交圆钮、链接分组、徽章、版权/备案、运行时间 |
| `cdn` / `inject` | 第三方资源与 head/body 注入（默认全关） |

> 侧栏是四层结构：`aside` 不动，只当轨道；`.toc-float` 是目录专用的**零高悬浮层**；
> `.sticky_layout` 才 `position: sticky`，高度封一屏；里面还有一层 `.aside-inner` 装其余卡片。
>
> 卡片总高超过一屏时（本站首页 ≈1880px，一屏面板 ≈814px），不再把多出来的部分塞进
> 栏内滚动条，而是让 `.aside-inner` 按页面滚动进度整层上移：页面滚到底，位移刚好等于
> 「内容高 − 一屏可用高」，最后一张卡落到面板底缘，一张都不会被留在框外。
> 位移量由 `js/core/sidebar_reveal.js` 量一次（ResizeObserver 盯高度变化），
> 动画本身是 `animation-timeline: scroll(root)`，跑在合成线程上，滚动时不执行脚本。
> 不支持滚动驱动动画的浏览器退回「栏内可滚」兜底；一屏装得下时脚本不加 `.is-reveal`，
> 版面与原来完全一致。详见 `source/css/base/main.css`。
>
> **目录不走卡片流**。它是「阅读工具」，其余卡是「发现内容」，两者对滚动的需求相反：
> 目录要全程在位，卡片看一次就够。所以目录被摘出来挂在 `.toc-float` 上 ——
> 这一层 `height: 0`，在文档流里不占位置，侧栏卡片照旧从第一张卡起排。
> 它靠 sticky 贴着整栏高度独立吸顶：滚过作者卡（120–260px）淡入，一路陪着读到轨道尽头，
> 再由脚本量出的退出区间淡出（零高的 sticky 没法在轨道尽头自己停下，只能算成 `animation-range`）。
> 目录卡自己带**临时隐藏**按钮（点了收起，再滚动 40px 自动回来），底部两格直达
> 「点赞 / 去评论」——目标不存在时自动移除，不留死链。
> 悬浮态的卡片色是 98% + 背景模糊：卡片外壳默认透明，盖在别的卡上会两层字叠一起。

### 4.2 常用示例

**站点标识**（站名 / 明暗站标 / 站点图标：一处配置，全站生效）

站名、站标、favicon 属于站点身份，统一写在站点根 `_config.yml`；**主题 `_config.yml` 不再设置 logo 字段**（站标默认内置 `/images/logo.svg`，`favicon` 仅做兜底）。解析入口是 `mint_brand()`，导航左上角站标、`<link rel="icon">`、SEO JSON-LD 的 logo 都读它。

```yaml
# 站点根目录 _config.yml
logo:
  text: ''                     # 导航站点名；留空用 title
  light: /images/logo.svg      # 亮色站标（导航左上角 27×27）
  dark: ''                     # 暗色站标；留空沿用 light；填不同路径则暗色模式自动切换
favicon: /images/favicon.ico   # 浏览器标签页图标
```

> `logo.dark` 与 `logo.light` 不同时，模板在同一位置输出两张图并按 `html[data-theme="dark"]` 切换，不闪图、不额外请求；相同或留空只输出一张。旧写法 `logo_image` / `logo_text`（站点或主题）与 `navbar.back_menu.logo` 仅在代码层兼容兜底，优先级低于站点 `logo.*`，主题 yml 已不再列出这些字段。

**站点头像**（一处配置，全站生效）

头像只有一个解析入口 `mint_avatar()`，导航、侧栏作者卡、文章页版权、归档、中控台、首屏载入层、关于页、SEO `og:image` 与 JSON-LD 都读它。头像属于站点身份，**只读站点根 `_config.yml` 的 `avatar`**，未配置时使用内置默认 `/images/avatar.svg`；主题 `_config.yml` 不提供任何头像字段（包括 `author.avatar.image`、`console.avatar` 均已移除）。

```yaml
# 站点根目录 _config.yml
avatar: /images/avatar.jpg     # 站内路径或完整外链都可以
```

> 只改根 yml 一行，全站头像同步变化（包括侧栏博主卡、中控台）；主题 yml 中无需也没有任何 `avatar` 配置。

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
    # 宫格底部的胶囊按钮（宫格底部的胶囊按钮），text 与 link 都填才渲染
    bottom:
      text: 全部文章
      link: /archives/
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

  sticky: true             # true = 滚动后导航吸顶
```

> - 不配 `menu` 时用内置默认菜单（首页 / 归档 / 分类 / 标签），不会出现空导航条。
> - `back_menu.enable: false` 关掉宫格后，左侧只剩 logo（不显示悬停图标与面板），手机端菜单按钮不受影响。
> - 常态站标统一读站点根 `_config.yml` 的 `logo.light` / `logo.dark`（见 4.2），主题 yml 不再单设 `back_menu.logo`；`back_menu.logo_hover_icon` 是鼠标悬停时替换它的图标。
>   后者留空就不替换，鼠标经过时 logo 保持原样；主题不提供内置悬停图标。
>   想做成「站标 → 九宫格」的常见效果，填 `ri-apps-fill` 即可（字体图标名见 `source/css/base/icons.css`）。
> - `back_menu.bottom` 是宫格最下面的一条胶囊按钮，`text` 与 `link` 都填了才渲染；任一项留空就整块不出现，
>   面板保持原样。`link` 写站外地址时自动补 `target="_blank"` 与 `rel="external nofollow"`。
> - 旧版 `show_search` / `show_dark_toggle` 仍兼容（等价于 `buttons.search` / `buttons.dark`）。
> 站名与站标优先读站点根 `_config.yml` 的 `logo.text` / `logo.light` / `logo.dark`（见 4.2）；都留空时站名用站点 `title`、站标用内置 `/images/logo.svg`。旧字段 `logo_text` / `logo_image` / `back_menu.logo` 与 `site.xxx` 嵌套写法只在代码层兼容兜底，主题 yml 不再列出。

**侧栏**（`sidebar`：位置、宽度、卡片顺序都在这一段；紧跟在后面的 12 个段是各张卡的参数，顺序与 `widgets` 一致）：

```yaml
sidebar:
  position: right      # right | left | none
  width: 320px
  follow:              # 整列吸顶（sticky_layout）
    enable: true
    top_offset: 66
    bottom_gap: 20
  widgets:             # 顺序即渲染顺序，删掉一行即隐藏
    - toc
    - author
    - wechat
    - timecard
    - countdown
    - archive_calendar
    - recentpost
    - randompost
    - tags
    - categories
    - recentcomment
    - webinfo
```

> `widgets` 里可用值就这 12 个，而且**每一行都对应下面同名的一个配置段**：想调日期卡就找 `timecard:`，
> 想调标签云就找 `tags:`，没有第二套名字，也没有需要记的旧键。
> `toc` 只在文章页渲染（首页自动跳过），`archives` 组件已彻底删除（模板与 CSS 都没了）。
> 每张卡的字段说明见 **4.3 侧栏卡片字段**。

**功能开关**（`features`）：

```yaml
features:
  dark_mode: true       # 跟随系统 + 手动切换 + localStorage 记忆
  local_search: true    # 构建期生成 /search.json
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
  envId: https://twikoo.manimblog.cn
```

> 评论 SDK 已改为 **CDN 加载**（Twikoo v2.0.20）：主源 `registry.npmmirror.com`，依次回退 unpkg / jsdelivr。`source/lib/twikoo.all.min.js` 不再随主题打包，主题体积因此减少约 596 KB。
>
> 主题用构建期生成的 `/search.json` 做本地搜索，**不需要** `hexo-generator-search`；字数统计也由主题 helper 提供。本机额外装了这两个插件，产出的 `search.xml` 不参与主题搜索，留着不影响使用。

### 4.3 侧栏卡片字段

`_config.yml` 里侧栏这部分**不写注释**（配置里只有值，解释全在这一节）。三条通用规则，12 张卡都遵守：

1. **`sidebar.widgets` 管位置** —— 有哪张卡、什么顺序。删掉一行就是隐藏，调整顺序就是换位。
2. **`enable` 管显隐** —— 12 张卡**每张都有且只有这一个开关**，`false` 收起这张卡，位置仍留在列表里；**不写、写空都算开**，免得一句注释把卡关掉还查不出原因。模板里只在循环入口判一次（`sidebar.ejs` 顶部那道闸门），不是每张卡各写一遍。
3. **卡内元素不设开关** —— 结构（有哪些元素、在哪儿）写死在模板与 CSS。这几张都是排好的版式（博主卡封面 95 / 头像跨边 / 名字 55 / 统计 98 / 简介 120 / 按钮 150；日期卡四行绝对定位；倒计时右栏三条各 2rem 刚好铺满 100px），抽掉一块只会留下空洞。想改显示什么，就改文字，而不是拆版式。列表类卡片（最近发布 / 标签 / 分类…）取不到内容时自己隐藏，不需要额外开关。

**键名 = 组件名，只有一个键，没有别名。** `sidebar.widgets` 里写的是 `timecard`，配置段就叫 `timecard:`；写 `tags`，就叫 `tags:`。
旧键名（`author_card` / `calendar` / `tag_cloud` / `category_card` / `recent_comments` / `profile` / `features.toc` /
`layout.sidebar` / `sidebar_widgets` / `sidebar_follow` / `post.toc_depth`）**已删除** —— 写错了就是没生效，不会再出现「改这里、生效的是那里」。

| `widgets` 里的名字 | 配置段 | 这张卡是什么 |
|---|---|---|
| `toc` | `toc` | 文章目录（只出现在文章页） |
| `author` | `author` | 博主名片 |
| `wechat` | `wechat` | 公众号订阅（默认紧跟作者卡，点整条跳 `/rss/`） |
| `timecard` | `timecard` | 日期卡（星期 / 大日期 / 农历） |
| `countdown` | `countdown` | 倒计时 |
| `archive_calendar` | `archive_calendar` | 岁月日历（年份 + 月份篇数） |
| `recentpost` | `recentpost` | 最近发布 |
| `randompost` | `randompost` | 随便看看（随机抽池内文章） |
| `tags` | `tags` | 标签云 |
| `categories` | `categories` | 分类 |
| `recentcomment` | `recentcomment` | 最新评论 |
| `webinfo` | `webinfo` | 网站统计 |

侧栏的位置与宽度只在 `sidebar` 段：`position` / `width` / `follow` / `widgets`，`layout` 段只留容器、头部高度、间距与摘要这些版式参数。

| `sidebar` 字段 | 默认 | 说明 |
|---|---|---|
| `position` | `right` | `left` / `right` / `none`（`none` = 全站不出侧栏；单页想关侧栏仍用页面 front-matter `aside: false`） |
| `width` | `320px` | 同时写进 CSS 变量 `--sidebar-w`；≤1400 时会再收窄到 `clamp(288px, 22vw, 320px)` |
| `widgets` | 见 yml | 有哪张卡、什么顺序 |
| `follow.enable` | `true` | 整列跟随滚动：`false` = 侧栏随页面一起走，不再固定 |
| `follow.top_offset` | `66` | 吸顶时与视口顶部的距离（px），要和导航高度对得上 |
| `follow.bottom_gap` | `20` | 与视口底部的距离（px），决定吸顶层可用高度 = 视口 − top_offset − bottom_gap |

`follow` 是整列吸顶的开关与两处间距，属于侧栏本身而不是某张卡。
`enable: false` 时整栏随页面一起走，不做任何吸顶。

吸顶定位本身是纯 CSS：`aside` 被 grid 拉伸成整行高当轨道，
`.sticky_layout` 用 `position: sticky; top: var(--aside-top)` 吸附，
高度上限 `100vh − top − gap`。一屏装得下时与 Butterfly 原版完全一致；
装不下时优先走滚动驱动的整层上移（`sidebar_reveal.js` 只量尺寸、动画在 CSS）；
不支持的浏览器退回这一层内部可滚（滚动条 4px，常驻淡显、悬停加深），
再长的侧栏也能把最后一张卡滚到 —— Butterfly 原版是直接裁掉的。

目录不在这条链里：它在 `.toc-float` 上独立吸顶，所以「保目录」和「卡片全部可达」不用再二选一
（Butterfly 的取舍是保住头部、裁掉尾部）。

侧栏能读到、但**故意留在别处**的只有下面几个，它们是「全站共用」，不是某张卡的私货，找设置时不用在侧栏段里翻：

| 键 | 谁在用 | 为什么不在卡片段 |
|---|---|---|
| `avatar`（站点 yml） | 博主卡头像、中控台、文章页作者条 | 全站头像只读站点根 yml 这一处，模板统一走 `mint_avatar()` |
| `twikoo.envId` / `region` | 最新评论卡 | 评论服务本身就是全站配置，换环境要一起换 |
| `cover.*` | 最近发布 / 随机推荐的缩略图 | 封面策略全站统一 |
| `engage` / `busuanzi` | 首页统计、页脚访问量 | 与侧栏无关 |


#### 目录卡 `toc`

| 字段 | 默认 | 说明 |
|---|---|---|
| `enable` | `true` | 只影响文章页；首页 / 归档 / 分类本来就没有目录 |
| `depth` | `3` | 收几层标题：以本篇最高级标题为起点算，`3` = 最多三层（h2 打头即 h2/h3/h4）。深度同时作用于侧栏卡与移动端抽屉，两处永远一致 |
| `min_entries` | `3` | 出卡门槛：深度裁剪后的目录条目少于此数就不显示目录卡（桌面卡与窄屏悬浮按钮一起收起）。`0` = 只要有一个标题就出。判据只取条目数——标题少本身就是内容还没长到需要分节的表征，再叠字数门槛既重复也判不准 |

桌面端的目录卡是**悬浮层**，不属于卡片流（`height: 0` 的 `.toc-float` 里，绝对定位撑满栏宽）：

| 行为 | 规则 |
|---|---|
| 何时出现 | 两道门：条目数 ≥ `min_entries`；且页面滚过作者卡（120px 起淡入、260px 到位）。滚回顶部自动消失 |
| 何时离开 | 轨道底边把卡片推出去的那一屏淡出（区间由 `sidebar_reveal.js` 量一次） |
| 临时隐藏 | 卡头右侧的眼睛按钮，点了收起，再滚动 40px 以上自动浮回 |
| 目录过长 | 封顶 `min(64vh, 580px)`，溢出时底部 26px 渐隐提示「还有下文」（`is-toc-overflow`） |
| 直达入口 | 卡底「点赞 / 去评论」两格，滚到文末对应元素；目标不存在时自动移除 |
| 遮挡语汇 | 98% 卡片色 + 背景模糊 + 向下投影，卡片从它底下穿过而不是「被挡没了」 |


#### 博主卡 `author`

| 字段 | 默认 | 说明 |
|---|---|---|
| `enable` | `true` | `false` = 暂时收起，顺序仍保留 |
| `cover.image` | `/images/QEhcc.webp` | 顶部背景；留空 = 主题渐变（白字仍清晰） |
| `avatar.badge` | 空 | 空 / 不写 = 跟随主题（亮色蓝 `#5B76F5`、暗色金 `#FFD873`）；`none` = 不要徽章；填地址 = 恒定的整枚图，内置 `/images/badge-blue.svg`、`/images/badge-gold.svg`。图会铺进 17×17 内圆（外圈 3px 白边由卡片底色生成），自己画请留 2px 透明边 |
| `name.text` | 空 | 空 = 取站点 `author` |
| `description.text` | `记录生活、理财与折腾` | 空 = 这一行不写字，按钮仍钉在 150，版面不动 |
| `stats.labels.posts/tags/categories` | 文章 / 标签 / 分类 | 固定三项，只改文案，不增删 |
| `buttons.github.text/link` | `Follow` / `https://github.com/` | `link` 留空 = 这个按钮不出现 |
| `buttons.email.text/link` | `Email` / 你的邮箱 | 只填地址，`mailto:` 自动补；留空同样不出现 |
| `social.items[].icon` | — | 图片路径，或 `ri-github-fill` 这类 Remix 图标类名 |
| `social.items[].title/link` | — | 悬浮提示、跳转地址 |
| `social.items` 整体 | GitHub + RSS | 留空 = 整块不出现；图标增减不影响版面，⋮ 点开才展开 |

#### 日期卡 `timecard`

| 字段 | 默认 | 说明 |
|---|---|---|
| `enable` | `true` | |
| `week_start` | `sunday` | `sunday` 周日打头 / `monday` 周一打头；只改表头首列，行数不变 |
| `format.week` | `第{week}周 {weekday}` | 左栏第一行（贴顶） |
| `format.solar` | `{year}年{month}月 第{dayOfYear}天` | 左栏第三行（钉底之上） |
| `format.lunar` | `{ganzhi}{animal}年 {lunarMonth}{lunarDay}` | 左栏第四行（钉底） |

`format` 里可用的占位符（写错就原样消失，不会报错）：

| 占位符 | 含义 | 当天示例 |
|---|---|---|
| `{week}` | ISO 周数 | `50` |
| `{weekday}` | 星期 | `周一` |
| `{year}` `{month}` `{day}` | 公历年 / 月 / 日（不补零） | `2026` / `12` / `7` |
| `{dayOfYear}` | 年内第几天 | `341` |
| `{ganzhi}` | 干支 | `丙午` |
| `{animal}` | 生肖 | `马` |
| `{lunarYear}` | 干支 + 生肖 + 年 | `丙午马年` |
| `{lunarMonth}` | 农历月（闰月自带「闰」） | `十月` |
| `{lunarDay}` | 农历日 | `廿九` |
| `{lunar}` | 农历月 + 日 | `十月廿九` |

某一项设成空字符串 = 这一行不写字（位置仍占着，版式不会挤乱）。中间的大号日期、右侧当月小月历由脚本自动生成，没有对应字段。

#### 倒计时卡 `countdown`

| 字段 | 默认 | 说明 |
|---|---|---|
| `enable` | `true` | |
| `title` | `距离春节` | 左栏第一行 |
| `target` | `spring_festival` | `spring_festival` = 用内置农历表算下一个春节（当前为 2027-02-06），**不必每年手改**；也可写固定日 `2026-12-31` 或 `2026-12-31 08:00`。固定日过期后显示负数，那是真实天数，不会自动顺延 |
| `labels.year` / `month` / `week` | `本年` / `本月` / `本周` | 右栏三条进度的文案；位置与条数固定，只换字 |

进度条自动算「本年 / 本月 / 本周」已过百分比与剩余天数，起止取整点边界。

#### 岁月日历 `archive_calendar`

| 字段 | 默认 | 说明 |
|---|---|---|
| `enable` | `true` | |
| `month_style` | `cn` | `cn` = 一月；`en` = Jan；`num` = 01 |
| `count_unit` | `篇` | 月份后的计数单位；留空 = 只显示数字 |
| `max_years` | `0` | 只展示最近 N 年，`0` = 全部；只剩一年时左右箭头自动置灰 |

年份与月份页按同一下标一起平移，所以两边永远对齐；数据在构建时从文章日期聚合，不需要插件。

#### 其余卡片

下面 7 张卡的**第一个字段都是 `enable`**（默认 `true`），作用与上面几张完全一致，表里不再重复列。

| 配置段 | 字段 | 说明 |
|---|---|---|
| `recentpost` | `title` / `count` | 标题、条数（`0` = 全部） |
| | `thumb_width` / `thumb_ratio` / `thumb_radius` / `thumb_gap` / `thumb_zoom` | 缩略图宽度（**用百分比**：侧栏在 1201–1400 会收窄，px 定宽会吃掉文字列；36% 时 320 卡约 101px）、宽高比、圆角、与文字间距、hover 放大峰值（`1` = 不放大） |
| | `meta` / `more_link` / `more_text` | 标题下小字：`date` / `category` / `both` / `none`；`more_link: false` 不显示「更多」 |
| `randompost` | `title` / `count` / `pool` / `refresh_text` | 标题、条数、抽样池（取时间倒序前 N 篇）、换一批按钮文案 |
| | `thumb_*` | 可选：想让随机推荐的缩略图和「最近发布」不一样时，在本卡写 `thumb_width` / `thumb_ratio` / `thumb_radius` / `thumb_gap` / `thumb_zoom` 覆盖；不写就沿用 `recentpost` |
| `tags` | `title` / `more_text` / `count` | 标签云标题、更多文案、显示多少个 |
| | `orderby` / `order` | 排序字段与方向：`orderby: length`（按文章数，默认）/ `name` / `random` 等；`order: -1` 倒序、`1` 正序 |
| `categories` | `title` / `more_text` / `count` | 分类卡；`count: 0` = 全部 |
| `recentcomment` | `title` / `count` / `ttl` / `avatar` | 标题、条数、缓存天数、是否显示头像 |
| | `loading_text` / `empty_text` / `error_text` | 加载中 / 暂无 / 失败 三种状态文案 |
| `webinfo` | `title` / `more_text` / `more_link` | 标题、更多文案与去向（留空则不显示） |
| | `start_date` / `comments` / `rows` | 建站日期（算运行天数）、评论总数（`0` = 不显示这行）、自定义行（填了覆盖默认四项） |
| `wechat` | `title` / `link` / `subtitle` | 公众号条标题、点击去向（RSS / 介绍页 / 任意链接）、悬浮提示 |

#### 三个常见改法

```yaml
# 1) 只想改一行字的写法（日期卡第一行改成「2026 · 第50周」）
timecard:
  format:
    week: "{year} · 第{week}周"

# 2) 倒计时改成元旦，进度条文案不动
countdown:
  title: 距离元旦
  target: 2026-12-31

# 3) 岁月日历只留最近 3 年，月份用数字
archive_calendar:
  month_style: num
  max_years: 3
```

---

## 5. 页面与功能

### 5.1 首页

- **幻灯片**：`home_banner.enable` 控制；`slides` 里手动指定标题/封面/摘要/链接/主题色，留空则按 `posts` 或最新文章自动取。`interval: 0` 关闭自动轮播。每张的 `color` 决定顶部光晕与底部蒙版，毛玻璃遮罩会随切换联动；推荐薄荷绿 `#3EC87C`，另有暖黄 `#FFC93C`、浅紫 `#9B59D0` 可选。
- **列表卡**：模板只有一套 DOM（`layout/includes/widget/home_card.ejs`），样式在 `source/css/layout/home-card.css`，两段式：

  **电脑端（≥1300）**：双列大图卡。一屏两列，封面通栏在上、信息区在下；分类与「最新」角标压在标题上方一行小字，日期沉到卡片底部靠右，不放摘要。悬停描边转品牌色 + 品牌投影，封面 `scale(1.03)`。首页 / 即刻带 `data-mint`，归档 / 分类 / 标签仍是下面的交替版式。

  **卡片比例（`cover.home_ratio`）**：桌面双列卡的封面框比例，默认 `"2.4 / 1"`。整卡高 = 卡宽 ÷ 比例 + 信息区 `min-height: 165px`，1440 下卡宽约 516 → 封面 215、整卡约 380，宽高比约 `1.36:1`。以前写死 `2 / 1` 时封面 258、整卡 423，比例 `1.22:1`，偏方。想更方调小（`2.2 / 1` → `1.29:1`），想更扁调大（`2.5 / 1` → `1.39:1`，与张洪博客的 `1.38:1` 基本一致；`2.6 / 1` → `1.42:1`）。本站封面 1000×500（2:1），`2.4 / 1` 上下各裁 8.3%（`2.6 / 1` 约 11.5%），四字图主体垂直占 31%~68%、上下各留 30% 以上，裁不到字；只影响 ≥1300 的 `data-mint` 卡，平板 / 手机横卡与竖卡仍走 `index_ratio`。

  **平板及以下（≤1299）**：版式整套照 Butterfly 5.7，由 `index_layout` 一个数字切换：

  | `index_layout` | 版式 | 表现 |
  |---|---|---|
  | `1` | 封面在左 | 封面 41.42% / 信息 58.58%，卡高 = 封面宽 ÷ 比例（1440 下 206px） |
  | `2` | 封面在右 | 同上，封面 `order: 1` 换到右侧 |
  | `3` | 左右交替 | 奇偶交替，第 1 张封面在左、第 2 张在右（默认） |
  | `4` | 封面在上 | 封面 100%×230，信息区在下，padding 30/30/25 |
  | `5` | 文字压封面 | 封面铺满整卡 + 深色渐变遮罩 + 白字，信息区 `min-height: 17em` |
  | `6` | 双列瀑布流 | `inline-block` 两列（≥2000 三列），封面在上 230 |
  | `7` | 双列瀑布流 + 文字压封面 | 同 6 的列数，同 5 的压图文字 |

  - 手机（≤767）1–3 自动收成"上图下文"竖卡；4–7 封面统一 230 高、单列。5/7 不加列，它们本来就是铺满。
  - 大于 2000px 时 6/7 变三列。1–3 不设额外断点 —— 它的尺寸全部由卡宽派生（见下）。

  **尺度系统**：1/2/3 的卡高不写死，由 `cover.index_width` 与 `cover.index_ratio` 反推：

  ```
  k = 封面占卡宽（默认 42%，与 Butterfly homepage.styl 的 .post_cover width 一致）
  r = 封面框宽高比（默认 1.7 / 1；封面 1000×500 = 2:1，左右各裁 7.5%）
  卡高 = k × 卡宽 ÷ r    ⟹   卡宽高比 = r ÷ k = 4.05（Butterfly 是 3.44）
  卡高上限 300px（--hc-cover-max），宽卡不再无限长高
  ```

  两个数分工不同：`k` 决定图文分割线（42/58 有主次，50% 会变成对半分，图与字互相抢）；
  `r` 决定封面有多高（Butterfly 卡高写死 16.8em，封面 364×252 = 1.44，图是"又高又窄"
  的竖块；我们卡宽 20%，比例留在 2 时封面只有 215 高，卡扁成一条横杠）。
  本站封面是 2:1：`r = 1.5` 会左右各裁 12.5%，而实测四字图文字左右留白只有 12.5%~13.5%，
  正好切到字边；`r = 1.7` 只裁 7.5%，仍留 5% 空白。`r = 1.7` 下卡高为 0.247 卡宽；
  300px 上限管住无侧栏的宽卡。

  **归档页例外**：`/archives/` 带侧栏、卡宽只有 1039，默认 42% / 1.7 的封面框为 436×257
  （对 2:1 原图左右各裁 7.5%）。`.archive-page`（`layout.ejs` 挂，仅归档页与年份页）把归档页
  改成 `k = 48%`、`r = 16 / 9` 并解掉 300px 上限：封面 499×281（2:1 原图左右各裁 5.6%，
  留白 12.5%，仍余 6.9%），图文 48:52。分类 / 标签 / 首页仍走 `cover.index_*`。

  字号不写死，用 `cqw`（容器宽百分比）跟着卡宽走，保证「每行字数」恒定：
  标题 `clamp(17px, 2.35cqw, 24px)`、摘要 `clamp(13px, 1.5cqw, 15.5px)`、
  元信息 `clamp(11.5px, 1.36cqw, 13.5px)`。系数按「995 卡宽正好等于 Butterfly 实测值」
  反推，上限只做兜底。内距 `4cqw`，卡间距 `var(--gap-block)`（全站白卡之间只有一个数）。
  所以卡片从 992 缩到 720，图文比例与行长都不变，不需要为每个断点单独写一套值。
  - 1/2/3 的信息区垂直居中，但底部额外多 `--hc-lift`（`1cqw`，995 卡宽约 10px）的内距，把整块文字上抬 lift/2，光学重心略高于几何中线。用内距而不是 `transform`，是为了不新建合成层、小字号不发虚。
  - 分类名是 `uncategorized`（Hexo 给未分类文章的默认值）时显示为「未分类」，不再被丢弃；文章完全没写 `categories` 时也兜一个不带链接的「未分类」，元信息行不会缺一项。
  - 摘要由 `index_post_content` 决定：`method: 1` 只用 `description`，`2` 有 description 用它、否则截断正文，`3` 一律截断正文（默认），`false` 不显示；`length` 是截断字数（默认 500）。逻辑与 Butterfly 的 `scripts/common/postDesc.js` 逐字对齐：先 `stripHTML` 再 `truncate`，不把标签算进字数。
  - 元信息由 `post_meta.page` 控制：`date_type`（`created` / `updated` / `both`）、`date_format`（`date` 显示 `YYYY-MM-DD`，`relative` 由 `source/js/modules/home-card.js` 换成"3天前"这类写法）、`categories`、`tags`、`label`（是否显示"发表于""分类于"这类前缀）、`unread`（未读标记）、`avatars`（左下角评论者头像堆）。
  - 电脑端卡片标题上方那行小字：分类 · 最新 · 未读。**最新**只给全站日期最大的那一篇（`is_current('/') && maxDate === article.date`，与 anzhiyu 同判据）；**未读**照 anzhiyu 的做法，就是一个指向本文的 `<a class="unvisited-post">`，不写 JS —— 浏览器自己的 `:visited` 记住读没读过，读过就把字色改成卡片底色（`color: var(--bg-card)`），字还在、看不见。两个都只在 ≥1300 的 héo 卡上出现，平板及以下整行 `display:none`。
  - 评论数由 `comments.card_post_count` 控制，走归档页同一套 `data-twikoo-count` 轻量计数，不加载 Twikoo SDK。
  - **评论者头像堆**：卡片左下角，卡片左下角的 `.comment-avatars`（26px 圆 / 叠 -8 / 1.5px 卡片底色描边 / 悬停放大）。开关是 `post_meta.page.avatars`。目标站用的是他自己云函数里的 `GET_COMMENT_AVATARS`，原版 Twikoo 没有这个 event（实测回 `code 1001`），所以改由 `source/js/modules/home-avatars.js` 组合：先一次 `GET_COMMENTS_COUNT` 拿到本页所有文章的评论数，再只对**确实有评论**的文章逐篇 `GET_RECENT_COMMENTS`（取 12 条、按人去重），因此一页通常只发 `1 + N` 个请求。默认叠 6 个头像，第 7 位起收进 `+N` 胶囊；一篇评论都没有时显示「期待您的评论」，点进去直达 `#post-comment`。服务端不查库，构建不变慢；接口取不到就保持空，不会误报「期待您的评论」。
  - 置顶文章标题前会有橙色图钉（`sticky` / `top` 任一为真即显示），图标沿用 Remix Icon，不用 FontAwesome。
  - 无封面时按 `cover.generated_fallback` 生成双色封面；`cover.index_enable: false` 则整排去掉封面、信息区撑满（`.no-cover`）。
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

主题自带 `archive.ejs`、`category.ejs`、`tag.ejs`，以及分类/标签**总览页**组件。需要在站点 `source/` 下自己建对应页面（见 §6.2），总览页建议加 `aside: false` 让内容独占整行。

**归档页的列表与首页共用同一套卡片**：模板都是 `includes/widget/home_card.ejs`，容器都是 `#home-card-list`，样式都在 `source/css/layout/home-card.css`。所以归档页没有自己的列表样式，版式跟 `index_layout` 走（默认 `3` = 封面左右交替），卡片内容跟 `post_meta.page` / `index_post_content` 走。`archives` 段因此只剩 `filter_enable`（页头年份筛选，≤1200px 自动隐藏）一个开关。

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

- 侧栏优先级：页面 `aside: false` 或 `layout: page-full` → 无侧栏；`aside: true` → 强制显示；都没写则看主题 `sidebar.position`（`right` / `left` / `none`）。

### 6.2 常用独立页（必须自建）

主题包**不含这些页面文件**，需要在站点 `source/` 下自建；否则对应 URL 直接返回 **404**（不是模板渲染报错）。触发方式由 front-matter 决定：

| 页面 | 文件 | 触发字段 | 渲染模板 |
|------|------|----------|----------|
| 分类总览 | `source/categories/index.md` | `type: categories` | `page.ejs` → `includes/widget/category_index.ejs` |
| 标签总览 | `source/tags/index.md` | `type: tags` | `page.ejs` → `includes/widget/tag_index.ejs` |
| 关于 | `source/about/index.md` | `layout: about` | `layout/about.ejs` |
| 友链 | `source/links/index.md` | `type: links` | `page.ejs` → `includes/widget/flink.ejs` |
| 留言板 | `source/message/index.md` | `layout: message` | `layout/message.ejs` |
| 即刻 | `source/essay/index.md` | `layout: essay` | `layout/essay.ejs`（列表）+ `layout/essay_item.ejs`（详情） |
| 朋友圈 | `source/friends/index.md` | `type: friends` | `page.ejs` 朋友圈分支 |
| 订阅页 | `source/rss/index.md` | `layout: rss` | `layout/rss.ejs` + `source/_data/rss.yml` |

`aside: false` 让这些页面通栏显示；`comments: false` 关掉页脚评论框（按需）。

**订阅页内容数据源**：`/rss/` 的每一处文字都在站点 `source/_data/rss.yml`，Hexo 自动加载为 `site.data.rss`；`layout/rss.ejs` 用 `pick(段, 字段, 默认值)` 逐项读取，字段缺失或留空就回退内置默认值，不会渲染成空白。主题 `_config.yml` 里**没有**订阅页的配置段——页面内容全在站点数据文件，侧栏的订阅入口是 `wechat` 那张卡。两个示例：

```yaml
# 改页头大标题
title: 把更新，
highlight: 收进你的阅读器      # 这半句走品牌渐变

# 换掉阅读器推荐（整段删掉这一块就不显示）
readers:
  list:
    - { name: Follow, link: https://follow.is/ }
```

`wechat.name` / `wechat.qrcode` 在本文件里留空时，自动取主题 `_config.yml` 的 `wechat` 段 —— 侧栏公众号卡用的是同一份数据，不必两处维护。

#### 6.2.1 一次建好所有页面

在站点根目录执行：

```bash
mkdir -p source/categories source/tags source/about source/links source/message source/essay source/friends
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

**`source/message/index.md`**

```yaml
---
title: 留言板
layout: message
aside: false
date: 2026-12-05 19:45:00
comments: true          # 留言页的评论区由模板手动 include，这里必须为 true
---
```

**`source/essay/index.md`**

```yaml
---
title: 即刻
layout: essay
aside: false
date: 2026-12-14 18:53:00
comments: false
---
```

即刻的条目不在这里，而在 `source/essay/` 下——一条一个 `.md`：

```yaml
---
title: 工资有限，耐力无限
date: 2026-12-08 22:15:00
layout: essay_item
kind: 悟
place: 打卡机前
mood: 又酸又暖
cover: /uploads/litimg/2026/1208/20261208221500001.jpg
---
```

- `layout: essay_item` 是必须的，缺了它这条不会出现在即刻页；`source/essay/*.md` 与带 `essay: true` 的普通文章合并成同一份即刻流（`mint_essay_pool()`），按 date 倒序。
- `kind` 吃 / 喝 / 玩 / 乐 / 悟 之类的小标签（卡片信息行与详情页头图都显示）；`place` / `mood` 在列表卡片 meta 行与详情页 meta 行出现，留空就不占位。
- `cover` 是列表卡封面，也是详情页头图；不写就走主题的标题取色兜底。
- 这些是 Hexo 的 **page**，不进 `site.posts`：首页、归档、RSS、分类计数都不受影响，但每条有自己的地址，可以分享、被收录、能评论。

两种页面的关系：

| 页面 | 模板 | 版面 |
|---|---|---|
| `/essay/` 列表 | `layout/essay.ejs` | 与首页同一套卡片（`includes/widget/home_card.ejs` + `pagination.ejs`），版式跟 `index_layout` 走，每页 `essay.page_size` 条；第 2..N 页由 `scripts/generators/essay_pager.js` 生成 `/essay/page/N/` |
| `/essay/xxx.html` 详情 | `layout/essay_item.ejs` | 只有一行 `include('post', { essayPage: true })`，直接复用文章页：头图 / 白卡 / 侧栏 / 版权块 / 上一条下一条 / 相关推荐 / 评论 / 分享弹窗 |

`/essay/` 第 1 页顶部可显示与装备页同款的页首 banner，配置在主题 `_config.yml` 的 `page_banner.essay`（与 `page_banner.equipment` 字段一致：`enable` / `label` / `heading` / `tip` / `image` / `position` / `mask`，默认图片 `/images/essay-banner.jpg`）。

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
- `about.css` 合入 `about.css` 分包，`fclite.css` / `message.css` 各有自己的分包；即刻不单独分包（列表页用 core，详情页用 post）；
- 页面 `<head>` 里只会看到 `/css/core.css?v=...` 和对应分包，看不到单文件名是正常的。

改完这些 CSS 后执行 `hexo clean && hexo g` 更新内容 hash，浏览器才会重新拉取。

> **图片归置规则**：主题调用的所有图片统一放在 `themes/mint/source/images/`，构建后输出到 `/images/...`。关于页的 `/images/about/intro-adventure.png`、`/images/about/f3ee544695d2.svg`、`/images/hexo-official.svg` 与 `/images/manim.jpg` 已随主题自带，不用再往站点 `source/images/` 里放。要替换就改主题目录里的同名文件。

**关于页内容数据源**：所有页面文案、图片路径与联系方式已迁到站点 `source/_data/about.yml`，Hexo 自动加载为 `site.data.about`；`layout/about.ejs` 通过 `A(path, fallback)` 读取，字段缺失时回退内置默认值。主题配置 `themes/mint/_config.yml` 不再存放页面正文，换主题或升级主题时内容不会丢。

**留言页内容数据源**：留言页的 `hero` 与 `guide`（「怎么留言」标题、说明、三步步骤、热门话题）同样放在站点 `source/_data/message.yml`，Hexo 自动加载为 `site.data.message`；`layout/message.ejs` 逐项读取，字段缺失时回退内置默认值。主题 `_config.yml` 不再存放 `message` 段，评论区仍由 `theme.comments`（当前 Twikoo）提供。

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
    - { icon: "chart", href: "https://beacon.manimblog.cn", name: "Beacon 统计", state: "自建", desc: "自己写的访问统计与服务监控，PV、点赞和站点状态在一块看。" }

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
    - { icon: "mail", href: "mailto:hello@manimblog.cn", title: "邮箱联系", text: "hello@manimblog.cn" }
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

### 7.1 可选字体：首页列表卡标题的「霞鹜文楷」

首页/分类/标签/归档/即刻/微语等列表卡的**标题**使用 `LXGW WenKai Screen`（霞鹜文楷·屏幕阅读版，SIL OFL 1.1 开源字体），样式只挂在 `#home-card-list .recent-post-info .article-title` 上，正文、摘要、底栏、导航不受影响。字体体积约 4.7MB（97 个按 `unicode-range` 切分的 woff2 子集），**不随主题仓库分发**，请自行下载安装：

| 来源 | 地址 | 说明 |
|------|------|------|
| Web 字体包（推荐） | <https://www.npmjs.com/package/lxgw-wenkai-screen-webfont> · 直链 <https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/> · tarball <https://registry.npmjs.org/lxgw-wenkai-screen-webfont/-/lxgw-wenkai-screen-webfont-1.7.0.tgz> | 已是切好的 woff2 子集 + `@font-face` 样式表，本主题用的就是这一格式；源码仓库 <https://github.com/chawyehsu/lxgw-wenkai-webfont> |
| 官方字体项目 | <https://github.com/lxgw/LxgwWenKai-Screen> （Releases 提供 TTF / OTF 完整字体） | 需要自己再转 woff2，主题默认不直接引用 TTF |
| 原站同款 CDN | <https://cdn.lusyoe.com/blog/fonts/lxgw-wenkai-screen-webfont/style.css> | 本主题最初取用的来源，`style.css` 里同时 import 了 Screen 与 Screen R 两套 |

**安装步骤**（以 Web 字体包 1.7.0 为例，在站点根目录执行）：

```bash
cd themes/mint/source/fonts
curl -LO https://registry.npmjs.org/lxgw-wenkai-screen-webfont/-/lxgw-wenkai-screen-webfont-1.7.0.tgz
tar -xzf lxgw-wenkai-screen-webfont-1.7.0.tgz
mkdir -p lxgw-wenkai-screen/files
cp package/lxgwwenkaiscreen.css lxgw-wenkai-screen/
cp package/files/lxgwwenkaiscreen-subset-*.woff2 lxgw-wenkai-screen/files/
rm -rf package lxgw-wenkai-screen-webfont-1.7.0.tgz
```

包内 `files/` 共 388 个子集（Screen / Screen R / GB / GB R 四套），只拷 `lxgwwenkaiscreen-subset-*.woff2` 这 97 个即可。装好后目录应为：

```
themes/mint/source/fonts/lxgw-wenkai-screen/
├─ lxgwwenkaiscreen.css                 # 97 条 @font-face（family: LXGW WenKai Screen, weight 400）
└─ files/lxgwwenkaiscreen-subset-*.woff2  # 97 个 woff2 子集，约 4.7MB
```

然后照常 `hexo clean && hexo g`。`source/css/_bundle.css` 里那行 `@import "../fonts/lxgw-wenkai-screen/lxgwwenkaiscreen.css"; /* optional */` 会被合并进 `core.css`，字体路径自动改写成 `/fonts/lxgw-wenkai-screen/files/…`；浏览器按 `unicode-range` 只拉取页面实际用到的字块（首页实测 16 块 / 约 824KB）。

**不安装 / 关闭**：目录不存在时构建会安静跳过这行 `optional` 导入，标题自动回退到 `--font-sans` 系统黑体栈，不报错不影响其它页面。想彻底关闭，删掉 `_bundle.css` 中该 `@import` 行即可。字体只有 400 字重，标题的 700 由浏览器合成粗体（原站同样如此）。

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
| 卡片标题不是楷体 / 构建日志提示「可选字体未安装」 | 霞鹜文楷字体未下载，按 §7.1 放到 `themes/mint/source/fonts/lxgw-wenkai-screen/` 后重新生成；不装则回退系统黑体 |

---

## 10. 本机安装记录（2026-12-04）

- **来源**：`D:\360Downloads\hexo\themes\mint`（作者本地测试版 **v0.2.1**，12-04 更新的未推送改动，含 preloader、enter.css、新版布局/样式等 82 个文件改进）。此前先装过 GitHub `master` 的 v0.2.0，后全量替换为本地测试版。工作副本位于 `C:\hexo\themes\mint`，**无 `.git` 历史**（源目录的 `.git` 未带过来）。
- **站点**：`C:\hexo`，Hexo 8.1.2 + Node v22.23.4；`_config.yml` 设 `theme: mint`、`public_dir: public`。
- **依赖**：已安装 `katex ejs hexo-util jpeg-js js-yaml pngjs qrcode`，`hexo-renderer-ejs` 原已存在。
- **验证**：`hexo clean && hexo generate` 干净生成 **206 个文件**（`public/` 共 4.1 MB），无 error/warn；`index.html`、`atom.xml`、`sitemap.xml`、`search.json` 均正常输出。生成日志可见 `[mint] Twikoo SDK 锁定 v2.0.20，3 源降级（主源 npmmirror）`。

### 本机增强（相对 v0.2.1 上游）

1. **瘦身**：删除 `source/lib/twikoo.all.min.js`（596 KB），主题目录 **6.1 MB → 4.4 MB**。
2. **Twikoo 整合（借鉴 Butterfly 架构）**：
   - `plugins.yml` 锁定 SDK 版本（当前 `2.0.20`）；`scripts/events/init.js` 在配置合并阶段读取它，生成 `theme.asset.twikoo_sources` 三源列表。升级只改 `plugins.yml` 一处。
   - `cdn.provider` 可切换 `npmmirror`（国内默认）/ `jsdelivr` / `unpkg` / `custom`；主源之外自动追加另两家作降级。
   - `source/js/modules/comments.js`：Map 缓存 Promise（同一 URL 只注入一次脚本）、15s 超时、三源顺序降级、失败提示 UI、`onCommentLoaded` 灯箱 hook、`window.mintComments.refresh()` 与 `pjax:complete` 重挂载。
   - 评论数批量填充补了 `res[index]` 空值守卫。
3. **最新评论卡片**：侧栏 `recentcomment` 组件（`sidebar.widgets` 里启用），**结构与样式 1:1 复刻 Butterfly `#card-newest-comments`**——`.aside-list > .aside-list-item > a.thumbnail > img + .content > .comment / .name`（方形头像 + 两行摘要 + 「昵称 / 相对时间」）。`source/js/modules/recent_comments.js` 对应 Butterfly 的 `window.newestComments`：`changeContent` 把图片/代码/链接替换成 `[图片]`/`[代码]`/`[链接]`、去标签、150 字截断；`diffDate` 与 `btf.diffDate(date, true)` 同口径（刚刚 / N 分钟前 / N 小时前 / N 天前 / N 个月前 / YYYY-MM-DD）。数据直接调 Twikoo `GET_RECENT_COMMENTS` API（不加载 600KB SDK），带 localStorage TTL 缓存（默认 7 天）、失败回退旧缓存、`escapeHtml` 全量转义防 XSS、pjax 重挂载。配置见 `_config.yml` 的 `recentcomment:` 段。
4. **灯箱**：评论图片 / 最新评论头像点击放大，`Esc` 或点击遮罩关闭；样式在 `cards.css`。

- **回退备份**：`C:\Users\Administrator\WorkBuddy\...\ .workbuddy\downloads\` 下的 `mint-full-before-local-merge/`（覆盖前完整版 v0.2.0 含改造）、`mint-twikoo-bak/`（早期改造文件）、`mint-optimize/`（瘦身前原图与本地 Twikoo）、`README-mint-17k.md`。任何时候可从这些目录回退。
