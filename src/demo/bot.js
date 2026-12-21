/* Reaction Bot 演示页逻辑（v3 守成 GIF 档）
 * 消息输入 → 识别切主题 / 主题按钮 → request / 暖机按钮 → 预载零闪白 / 事件 trace。
 * 暴露 window.__botView，供 SPA 路由按需初始化；独立页面直接调用 init()。
 * （v2 帧驱动控件——film/beatmap/cadence/liveliness/speed/seed/layer/playPhrase——已随守成形态移除。） */
window.__botView = (function () {
  'use strict';
  var api = { ready: false, bot: null };
  var bot = null;
  var LABELS = {
    waiting: '等待中', working: '工作中', answering: '问答中',
    confused: '疑惑中', apologizing: '抱歉ing', overwhelmed: '崩溃中',
    idle: '待机·俏皮', 'idle-sleepy': '待机·困倦', 'idle-curious': '待机·好奇', 'idle-blank': '待机·发呆'
  };

  api.init = function (opts) {
    if (api.ready) {
      if (opts && opts.emotion) api.setEmotion(opts.emotion);
      return api;
    }
    var Bot = window.XiaodaiReactionBot;
    var $ = function (id) { return document.getElementById(id); };

    bot = new Bot($('stage'), {
      basePath: 'gif/',
      theme: (opts && opts.emotion) || 'answering'
    });
    api.bot = bot;
    var traceCount = 0;

    function themeName(id) { return LABELS[id] || id; }

    function buildThemePills() {
      $('themePills').innerHTML = '';
      Bot.THEMES.forEach(function (id) {
        var b = document.createElement('button');
        b.className = 'pill' + (bot.emotion === id ? ' on' : '');
        b.textContent = themeName(id);
        b.onclick = function () { bot.request({ emotion: id }); };
        $('themePills').appendChild(b);
      });
    }

    function pushTrace(html) {
      var d = document.createElement('div');
      d.innerHTML = '[' + (++traceCount) + '] ' + html;
      $('trace').insertBefore(d, $('trace').firstChild);
      while ($('trace').children.length > 14) $('trace').removeChild($('trace').lastChild);
    }

    function appendMsg(who, text) {
      var row = document.createElement('div');
      row.className = 'msg ' + who;
      var w = document.createElement('div');
      w.className = 'who';
      w.textContent = who === 'user' ? '用户' : '小戴';
      var b = document.createElement('div');
      b.className = 'bubble';
      b.textContent = text;
      row.appendChild(w);
      row.appendChild(b);
      $('chat').appendChild(row);
      $('chat').scrollTop = $('chat').scrollHeight;
    }

    bot.on('emotion', function (e) {
      buildThemePills();
      $('cap').textContent = themeName(e.emotion);
      $('sub').textContent = e.theme + ' · 32 帧 GIF · 5s 循环直挂';
      $('state').textContent = themeName(bot.getState().emotion) +
        (bot.getState().pending ? '（预载中…）' : '');
      pushTrace('切换情绪 → <b>' + themeName(e.emotion) + '</b>');
    });

    bot.on('reaction', function (e) {
      if (e.text) {
        pushTrace('消息命中「' + (e.matched || '默认') + '」→ <b>' + themeName(e.emotion) + '</b>');
      }
    });

    bot.on('error', function (e) {
      pushTrace('素材错误：' + e.message);
    });

    $('warmup').onclick = function () {
      pushTrace('预载全部 10 主题…');
      bot.preloader.warmup(function () { pushTrace('全部就绪，后续切换零等待（零闪白）'); });
    };
    $('bgToggle').onclick = function () {
      $('stageBox').classList.toggle('dark');
    };

    function send() {
      var text = $('input').value.trim();
      if (!text) return;
      appendMsg('user', text);
      $('input').value = '';
      var r = bot.reactToMessage(text);
      appendMsg('bot', '收到。我切到「' + themeName(r.emotion) + '」' + (r.matched ? '（命中 ' + r.matched + '）' : '') + '。');
    }
    $('send').onclick = send;
    $('input').onkeydown = function (e) { if (e.key === 'Enter') send(); };

    var SAMPLES = [
      '这是什么意思？', '抱歉，我刚才答错了', '太崩溃了，快点！',
      '帮我写一个文件', '你好，请介绍一下', '等一下，先这样'
    ];
    SAMPLES.forEach(function (text) {
      var b = document.createElement('button');
      b.className = 'pill';
      b.textContent = text;
      b.onclick = function () { $('input').value = text; send(); };
      $('samples').appendChild(b);
    });

    buildThemePills();
    $('cap').textContent = themeName(bot.emotion);
    $('sub').textContent = bot.emotion + ' · 32 帧 GIF · 5s 循环直挂';
    $('state').textContent = themeName(bot.emotion);
    appendMsg('bot', '你好，我是小戴。发一句话试试看，我会根据语气切换情绪主题；也可以先点「预载全部 10 主题」再切换，观察零闪白。');

    api.ready = true;
    return api;
  };

  api.setEmotion = function (id) { if (api.ready && bot) bot.request({ emotion: id }); };
  /* GIF 由浏览器自播，无帧驱动定时器——SPA 路由的暂停/恢复为空操作 */
  api.pause = function () {};
  api.resume = function () {};

  return api;
})();
