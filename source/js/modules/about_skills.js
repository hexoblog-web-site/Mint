/* 关于页技术墙：把静态 16 格重建为双行无缝跑马灯。
   只做 DOM 重组，不依赖第三方库；无 JS 时仍是静态图标墙。 */
(function () {
  function init() {
    var grid = document.querySelector('.az-about .about-module__omGEuW__skillsStyleGroup .az-skill-grid');
    if (!grid || grid.dataset.skillMarquee === 'ready') return;

    var tiles = Array.prototype.slice.call(grid.children).filter(function (el) {
      return el.classList && el.classList.contains('az-skill-tile');
    });
    if (!tiles.length) return;

    grid.dataset.skillMarquee = 'ready';
    grid.classList.add('az-skill-marquee');

    function cloneGroup(sourceTiles, hidden) {
      var group = document.createElement('div');
      group.className = 'az-skill-group';
      if (hidden) group.setAttribute('aria-hidden', 'true');
      sourceTiles.forEach(function (tile) {
        var clone = tile.cloneNode(true);
        if (hidden) {
          clone.setAttribute('aria-hidden', 'true');
          clone.removeAttribute('title');
          var img = clone.querySelector('img');
          if (img) img.alt = '';
        }
        group.appendChild(clone);
      });
      return group;
    }

    function buildTrack(modifier, sourceTiles) {
      var track = document.createElement('div');
      track.className = 'az-skill-track ' + modifier;
      track.appendChild(cloneGroup(sourceTiles, false));
      track.appendChild(cloneGroup(sourceTiles, true));
      return track;
    }

    grid.textContent = '';
    grid.appendChild(buildTrack('az-skill-track--a', tiles));
    grid.appendChild(buildTrack('az-skill-track--b', tiles.slice().reverse()));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
