'use strict';

/* 内置默认层（第 1 层）
 * 抄 butterfly 的分层配置：
 *   scripts/common/default_config.js  →  themes/mint/_config.yml  →  _config.mint.yml
 * 优先级从低到高，由 scripts/events/init.js 在 before_generate 里 deepMerge。
 * 这里只放「缺了会报错」的兜底值，实际生效值以主题 yml 和站点覆盖层为准。
 */
module.exports = {
  comments: {
    use: null,
    text: true,
    lazyload: false,
    count: false,
    card_post_count: false,
    custom_html: null
  },
  valine: {
    appId: null, appKey: null, pageSize: 10, avatar: 'mp', lang: 'zh-CN',
    placeholder: null, guest_info: 'nick,mail,link', recordIP: false,
    serverURLs: null, bg: null, emojiCDN: null, enableQQ: true,
    requiredFields: 'nick,mail', visitor: false, master: null, friends: null,
    tagMeta: '博主,小伙伴,访客', option: null
  },
  waline: {
    serverURL: null, bg: null, pageview: false, meta_css: false,
    imageUploader: true, option: null
  },
  twikoo: { envId: null, region: null, visitor: false, option: null },
  artalk: { server: null, site: null, visitor: false, vote: false, option: null },
  giscus: {
    repo: null, repo_id: null, category_id: null,
    light_theme: 'light', dark_theme: 'dark', js: null, option: null
  },
  disqus: { shortname: null, apikey: null },
  disqusjs: { shortname: null, apikey: null, option: null },
  livere: { uid: null },
  gitalk: {
    client_id: null, client_secret: null, repo: null, owner: null,
    admin: null, option: null
  },
  utterances: {
    repo: null, issue_term: 'pathname', light_theme: 'github-light',
    dark_theme: 'photon-dark', js: null, option: null
  },
  remark42: { host: null, siteId: null, option: null },
  facebook_comments: {
    app_id: null, user_id: null, pageSize: 10, order_by: 'social', lang: 'zh_CN'
  },
  cdn: {
    mathjax: false, mermaid: false, twikoo: null, valine: null,
    waline_js: null, waline_css: null, artalk_js: null, artalk_css: null,
    gitalk_js: null, gitalk_css: null, disqusjs_js: null, disqusjs_css: null
  }
};
