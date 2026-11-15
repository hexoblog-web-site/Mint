# 友链集成说明与进度（beacon-monitor × mint 主题）

> 文档生成时间：2026-11-15
> 用途：跨账号交接。下个账号接手时先读这一份。

---

## 一、总体架构

- **数据源**：`beacon-monitor` 后台（部署在腾讯云境外轻量 49.51.132.72）暴露
  `GET /api/e/link.json`，返回 Butterfly 格式的**分组**友链：
  `[{ class_name, class_desc, link_list: [{ name, link, avatar, descr }] }]`
  - 按 `friend_link.group_name` 分组；CORS 已放开（`access-control-allow-origin: *`）。
- **渲染端**：mint 主题新增 `source/js/mint-flink.js`，读者打开友链页时由浏览器
  **运行时 fetch** 该接口并渲染；审核通过即生效，**无需重新生成整站**。
- **对外域名**：`beacon.manimblog.cn`（宝塔 nginx 反代 → 本机 `127.0.0.1:8090`）。

数据流：
```
beacon 后台审核友链 → friend_link 表(group_name 分组)
        ↓ /api/e/link.json（按组输出）
浏览器(mint-flink.js) 运行时 fetch → 渲染 .flink-group / .flink-list（3 列逐行）
```

---

## 二、后端改动（仓库 hexoblog-web-site/beacon-monitor，已推送 commit 967be93）

1. `server/friends.js`
   - `friend_link` 表迁移新增 `group_name` 列（默认 `'未分组'`）；
   - 启动迁移从 `note` 里的「分组:X」**回填历史数据**（小伙伴 79、推荐 9）；
   - `createLink` / `updateLink` 支持 `group_name`；`publicLinks()` 已 `SELECT group_name`。
2. `server/index.js`
   - `/api/e/link.json` 由单一分组改为**按 group_name 分组输出**，分组顺序以首条友链
     所属分组出现先后为准（与后台一致）。
3. 部署
   - 服务器路径 `/opt/beacon-monitor`，容器名 `beacon-monitor`，镜像本地 `docker compose build`；
   - nginx `beacon.manimblog.cn.conf` → `proxy_pass http://127.0.0.1:8090`；
   - `.env` **必须含 `HOST_PORT=8090`**（此前缺失会去抢 twikoo 的 8080，导致容器起不来）；
   - 数据卷 `./data:/data`（SQLite `beacon-monitor.db`，WAL 模式），重建容器不丢数据。
4. 已入库数据：安知鱼 `blog.anheyu.com/link` 共 **88 条**（去重后 88，1 条 blog.liushen.fun 重复跳过），
   分两组：**推荐(9) / 小伙伴(79)**。

---

## 三、前端改动（mint 主题，本次待入库）

1. `source/js/mint-flink.js`（新增）
   - 运行时 fetch `theme.links.api_url`；兼容 Butterfly「数组 / 单对象」两种形态；
   - 按分组渲染多个 `.flink-group`；头像破图退首字渐变块（与主题封面同款哈希取色）；
   - 外链统一 `target=_blank rel="noopener external nofollow"`。
2. `source/css/layout/flink.css`（修改）
   - `.flink-list` 改为 **3 列网格**（`repeat(3, minmax(0,1fr))`），逐行显示、**无横向滚动**；
   - 平板 ≤999px → 2 列；手机 ≤689px → 1 列。
3. `layout/page.ejs`（修改）
   - flink 分支：配置 `theme.links.api_url` 时输出
     `<div id="mint-flink" data-flink-api=...>` + 引入 `mint-flink.js`；否则回退原 `flink.ejs`。
4. `_config.yml`（修改）
   - `links.api_url: https://beacon.manimblog.cn/api/e/link.json`

---

## 四、如何生效

- **前端**：本机 `hexo g`（或 `hexo d` 部署）重新生成博客即可，无需动后端。
- **后端**：仅改代码才需 `cd /opt/beacon-monitor && docker compose up -d --build`；
  日常增删友链在 beacon 后台操作，前端自动同步。

---

## 五、进度说明

### 已完成 ✅
- beacon 后端 `group_name` 分组列 + 数据回填 + 接口按组输出（已 push 967be93）；
- 安知鱼 88 条友链入库并正确分组（推荐 9 / 小伙伴 79）；
- mint 主题运行时渲染友链、3 列逐行布局、破图首字兜底；
- 部署链路（域名 / 反代 / 端口 / 数据卷）打通，容器健康运行。

### 待办 / 遗留 ⏳
- RSS / 朋友圈（`friend_post`）未抓取（`feed_state` 空），`/api/e/moments.json` 暂无内容；
- beacon 后台暂无「友链分组管理」UI（分组目前靠入库脚本 / 接口传 `group_name` 维护）；
- AUTO_UPDATE / watchtower 未开启（beacon 升级需手动 `docker compose up -d --build`）；
- 主题改动尚未推送到远程仓库（本机刚 `git init`，待加 remote）；
- 历史 `note` 中的 tag（标签）仍存于 note 文本，未独立成列。

---

## 六、切换账号交接要点

- **代码仓库**
  - beacon-monitor：`git@github.com:hexoblog-web-site/beacon-monitor.git`（main，最新 967be93）
  - mint 主题：本机 `C:/hexo/themes/mint`（本次才 `git init`，需
    `git remote add origin <你的主题仓库>` 后 `git push -u origin main`）
- **服务器 SSH**：`manimblog-server`（49.51.132.72，私钥 `~/.ssh/manimblog_deploy`，root）
- **beacon 后台**：https://beacon.manimblog.cn
  - 登录密码见服务器 `/opt/beacon-monitor/.env` 的 `ADMIN_PASSWORD`（切勿提交到公开仓库）
- **数据库**：服务器 `/opt/beacon-monitor/data/beacon-monitor.db`（请勿手删；重建容器数据在卷里）
