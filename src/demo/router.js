/* SPA 路由：#/ → 首页；#/bot[?emotion=xxx] → Reaction Bot 演示；#anchor → 首页内锚点。
 * 两个视图各自持有动画实例，切换时暂停对方，避免后台空转。 */
(function () {
  'use strict';
  var views = {
    home: document.getElementById('view-home'),
    bot: document.getElementById('view-bot')
  };
  var navCta = document.querySelector('.nav-cta');
  var current = null;

  function parse() {
    var h = location.hash || '';
    var m = /^#\/([a-z]+)(?:\?(.*))?$/.exec(h);
    if (!m) return { name: 'home', query: {}, anchor: h.length > 1 ? h.slice(1) : '' };
    var q = {};
    (m[2] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    return { name: m[1] === 'bot' ? 'bot' : 'home', query: q, anchor: '' };
  }

  function show() {
    var r = parse();
    var name = r.name;

    if (name !== current) {
      if (current === 'home' && window.__homeView) window.__homeView.pause();
      if (current === 'bot' && window.__botView) window.__botView.pause();

      views.home.hidden = (name !== 'home');
      views.bot.hidden = (name !== 'bot');
      if (navCta) navCta.classList.toggle('on', name === 'bot');
      current = name;

      if (name === 'bot') {
        window.__botView.init({ emotion: r.query.emotion });
        window.__botView.resume();
        window.scrollTo(0, 0);
      } else {
        window.__homeView.init();
        window.__homeView.resume();
      }
    } else if (name === 'bot' && r.query.emotion) {
      window.__botView.setEmotion(r.query.emotion);
    }

    if (r.anchor) {
      var el = document.getElementById(r.anchor);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  window.addEventListener('hashchange', show);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (current === 'home' && window.__homeView) window.__homeView.pause();
      if (current === 'bot' && window.__botView) window.__botView.pause();
    } else {
      if (current === 'home' && window.__homeView) window.__homeView.resume();
      if (current === 'bot' && window.__botView) window.__botView.resume();
    }
  });

  show();
})();
