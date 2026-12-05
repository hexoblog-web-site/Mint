'use strict';

const ejs = require('ejs');

// hexo-renderer-ejs@2 调用 ejs.render(text, locals) 时没有传第三个 options，
// 导致 EJS 原生 include 拿不到 filename。这里补全 filename，使主题可用标准 include 语法。
// 这是独立的渲染器补丁，不依赖注册总线，保留自执行注册。
function registerEjsInclude(hexo) {
  function renderer(data, locals) {
    return ejs.render(data.text, locals, { filename: data.path });
  }

  renderer.compile = function (data) {
    return ejs.compile(data.text, { filename: data.path });
  };

  hexo.extend.renderer.register('ejs', 'html', renderer, true);
}

if (typeof hexo !== 'undefined' && hexo && hexo.extend) {
  registerEjsInclude(hexo);
}

module.exports = registerEjsInclude;
