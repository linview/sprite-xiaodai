/* 首页逻辑：Hero 里的实时 Reaction Bot + 情绪图鉴里的 6 个 16 帧循环精灵。
 * 暴露 window.__homeView，供 SPA 路由在离开首页时暂停、回来时恢复。 */
window.__homeView = (function () {
  'use strict';
  var api = { ready: false };
  var heroBot = null;
  var agents = [];
  var M, P, $;

  function themeLabel(id) {
    for (var i = 0; i < M.themes.length; i++) {
      if (M.themes[i].id === id + '_16') return M.themes[i].label.replace(' · 16帧稳定版', '');
    }
    return id;
  }

  function themeEn(id) {
    for (var i = 0; i < M.themes.length; i++) {
      if (M.themes[i].id === id + '_16') return M.themes[i].en.replace(' (16f stabilized)', '');
    }
    return id;
  }

  function buildHero() {
    heroBot = new window.XiaodaiReactionBot($('heroStage'), {
      theme: 'answering',
      liveliness: 0.7,
      speed: 1,
      seed: 20261212
    });

    var pills = $('heroPills');
    P.BASE_THEMES.forEach(function (id) {
      var b = document.createElement('button');
      b.textContent = themeLabel(id);
      b.setAttribute('data-id', id);
      b.onclick = function () { heroBot.request({ emotion: id, kind: 'reaction', source: 'hero' }); };
      pills.appendChild(b);
    });

    heroBot.on('emotion', function (e) {
      var bs = pills.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-id') === e.emotion);
    });

    heroBot.on('phrase', function (e) {
      $('heroPhrase').textContent = e.name + (e.intent ? ' · ' + e.intent : '');
      var seq = e.frames.map(function (i) { return i + 1; });
      $('heroPath').textContent = seq.length > 10
        ? seq.slice(0, 9).join('→') + '→…（' + seq.length + ' 帧）'
        : seq.join('→');
    });

    heroBot.on('frame', function (e) {
      $('heroFrame').textContent = e.id + ' · 第 ' + e.index + '/16 帧 · ' + e.label;
    });

    heroBot.on('cadence', function (e) {
      var badge = $('heroBadge');
      if (e.type === 'normal') {
        badge.className = 'badge normal';
        badge.textContent = '正常节奏 ×1.00';
      } else {
        badge.className = 'badge ' + e.type;
        badge.textContent = (e.type === 'micro' ? '微表情' : '确认状态') + ' ×' + e.factor.toFixed(2);
      }
    });
  }

  function buildGallery() {
    var grid = $('emoGrid');
    P.BASE_THEMES.forEach(function (id) {
      var cfg = P.PHRASES[id];
      var cad = P.CADENCE[id] || {};
      var phrases = cfg.ambient.length + cfg.reaction.length;
      var micro = 0, confirm = 0;

      var card = document.createElement('article');
      card.className = 'emo-card';

      var stage = document.createElement('div');
      stage.className = 'emo-stage';
      var sprite = document.createElement('div');
      sprite.id = 'emo-' + id;
      stage.appendChild(sprite);

      var body = document.createElement('div');
      body.className = 'emo-body';

      var head = document.createElement('div');
      head.className = 'emo-head';
      head.innerHTML = '<h3>' + themeLabel(id) + '</h3><span class="en">' + themeEn(id) + '</span>';

      var beats = document.createElement('div');
      beats.className = 'beats';
      for (var b = 0; b < 8; b++) {
        var meta = cad[b];
        var type = (meta && typeof meta === 'object') ? meta.type : 'normal';
        if (type === 'micro') micro++;
        if (type === 'confirm') confirm++;
        var bar = document.createElement('i');
        if (type !== 'normal') bar.className = type;
        bar.title = '拍 ' + (b + 1) + '：' + ((meta && meta.label) || '正常节奏');
        beats.appendChild(bar);
      }

      var meta2 = document.createElement('div');
      meta2.className = 'emo-meta';
      meta2.innerHTML = '<span>' + phrases + ' 条短语</span>' +
        (micro ? '<span>micro ×' + micro + '</span>' : '') +
        (confirm ? '<span>confirm ×' + confirm + '</span>' : '');

      var link = document.createElement('a');
      link.className = 'emo-link';
      link.href = '#/bot?emotion=' + id;
      link.textContent = '在 Bot 演示中打开 →';

      body.appendChild(head);
      body.appendChild(beats);
      body.appendChild(meta2);
      body.appendChild(link);
      card.appendChild(stage);
      card.appendChild(body);
      grid.appendChild(card);

      agents.push(new window.XiaodaiAgent(sprite, {
        theme: id + '_16',
        playback: 'loop',
        scale: 0.75,
        layer: 'alpha'
      }));
    });
  }

  function bindCopy() {
    var btn = $('copyCode');
    if (!btn) return;
    btn.onclick = function () {
      var text = $('codeSample').textContent;
      var done = function () {
        btn.textContent = '已复制';
        setTimeout(function () { btn.textContent = '复制'; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { btn.textContent = '复制失败'; }
        document.body.removeChild(ta);
      }
    };
  }

  api.init = function () {
    if (api.ready) return api;
    M = window.XIAODAI_MANIFEST;
    P = window.XiaodaiReactionBot.Planner;
    $ = function (id) { return document.getElementById(id); };
    buildHero();
    buildGallery();
    bindCopy();
    api.ready = true;
    return api;
  };

  api.pause = function () {
    if (!api.ready) return;
    if (heroBot && heroBot.playing) heroBot.pause();
    for (var i = 0; i < agents.length; i++) agents[i].pause();
  };

  api.resume = function () {
    if (!api.ready) return;
    if (heroBot && !heroBot.playing) heroBot.start();
    for (var i = 0; i < agents.length; i++) agents[i].play();
  };

  return api;
})();
