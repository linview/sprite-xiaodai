/* 首页逻辑（v3 守成 GIF 档）：Hero 实时 Reaction Bot + 情绪图鉴 10 张 GIF 直挂。
 * 暴露 window.__homeView，供 SPA 路由按需初始化。
 * （v2 帧驱动逻辑——PHRASES / CADENCE / 16 帧循环精灵 / pause·play——已随守成形态移除；
 *   GIF 由浏览器自播，无帧驱动定时器。） */
window.__homeView = (function () {
  'use strict';
  var api = { ready: false, bot: null };
  var heroBot = null;
  var galleryAgents = [];
  var $;
  var LABELS = {
    waiting: '等待中', working: '工作中', answering: '问答中',
    confused: '疑惑中', apologizing: '抱歉ing', overwhelmed: '崩溃中',
    idle: '待机·俏皮', 'idle-sleepy': '待机·困倦', 'idle-curious': '待机·好奇', 'idle-blank': '待机·发呆'
  };
  /* 帧数档（与 manifest/Agent FRAMES 一致）：标准档 _32 / 5s；idle-blank 例外 _16 / 2s */
  function gifName(id) { return id + (id === 'idle-blank' ? '_16.gif' : '_32.gif'); }
  function gifMeta(id) { return id === 'idle-blank' ? '16 帧 · 2s 循环' : '32 帧 · 5s 循环'; }

  function buildHero() {
    var Bot = window.XiaodaiReactionBot;
    heroBot = new Bot($('heroStage'), { basePath: 'gif/', theme: 'answering' });
    api.bot = heroBot;

    var pills = $('heroPills');
    Bot.THEMES.forEach(function (id) {
      var b = document.createElement('button');
      b.textContent = LABELS[id] || id;
      b.setAttribute('data-id', id);
      b.onclick = function () { heroBot.request({ emotion: id }); };
      pills.appendChild(b);
    });

    heroBot.on('emotion', function (e) {
      var bs = pills.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        bs[i].classList.toggle('on', bs[i].getAttribute('data-id') === e.emotion);
      }
      $('heroEmotion').textContent = LABELS[e.emotion] || e.emotion;
      $('heroMatched').textContent = e.matched ? '词表「' + e.matched + '」' : '手动切换';
    });

    heroBot.on('error', function () {
      var badge = $('heroBadge');
      badge.className = 'badge confirm';
      badge.textContent = '素材加载失败';
    });

    /* 首页进入即暖机全部主题——任意点击切换零闪白（预载完成度检测演示） */
    $('heroPreload').textContent = '暖机中…';
    heroBot.preloader.warmup(function () {
      $('heroBadge').className = 'badge normal';
      $('heroBadge').textContent = '全部 10 主题已预载';
      $('heroPreload').textContent = '全部就绪 · 切换零闪白';
    });
  }

  function buildGallery() {
    var grid = $('emoGrid');
    window.XiaodaiReactionBot.THEMES.forEach(function (id) {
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
      head.innerHTML = '<h3>' + (LABELS[id] || id) + '</h3><span class="en">' + gifName(id) + '</span>';

      var meta = document.createElement('div');
      meta.className = 'emo-meta';
      meta.innerHTML = '<span>' + gifMeta(id) + '</span><span>GIF 直挂自播</span>';

      var link = document.createElement('a');
      link.className = 'emo-link';
      link.href = '#/bot?emotion=' + id;
      link.textContent = '在 Bot 演示中打开 →';

      body.appendChild(head);
      body.appendChild(meta);
      body.appendChild(link);
      card.appendChild(stage);
      card.appendChild(body);
      grid.appendChild(card);

      /* 图鉴卡片 = 真实交付素材直挂（构造即预载该主题，自播循环） */
      galleryAgents.push(new window.XiaodaiAgent(sprite, { basePath: 'gif/', theme: id }));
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
    $ = function (id) { return document.getElementById(id); };
    buildHero();
    buildGallery();
    bindCopy();
    api.ready = true;
    return api;
  };

  /* GIF 由浏览器自播，无帧驱动定时器——SPA 路由的暂停/恢复为空操作 */
  api.pause = function () {};
  api.resume = function () {};

  return api;
})();
