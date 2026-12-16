/* Reaction Bot 演示页逻辑（保留原 preview-reaction-bot.html 的全部控件与行为）
 * 暴露 window.__botView，供 SPA 路由按需初始化 / 暂停 / 恢复；独立页面直接调用 init()。 */
window.__botView = (function () {
  'use strict';
  var api = { ready: false, bot: null };
  var bot = null;

  api.init = function (opts) {
    if (api.ready) {
      if (opts && opts.emotion) api.setEmotion(opts.emotion);
      return api;
    }
    var M = window.XIAODAI_MANIFEST;
    var Bot = window.XiaodaiReactionBot;
    var P = Bot.Planner;
    var $ = function (id) { return document.getElementById(id); };
    var labels = {};
    M.themes.forEach(function (t) { labels[t.id.replace(/_16$/, '')] = t.label.replace(' · 16帧稳定版', ''); });

    bot = new Bot($('stage'), {
      theme: (opts && opts.emotion) || 'answering',
      liveliness: 0.65,
      speed: 0.3,
      seed: 20261212
    });
    api.bot = bot;
    var traceCount = 0;
    var cadenceTick = 0;

    function themeName(id) { return labels[id] || id; }

    function buildThemePills() {
      $('themePills').innerHTML = '';
      P.BASE_THEMES.forEach(function (id) {
        var b = document.createElement('button');
        b.className = 'pill' + (bot.baseId === id ? ' on' : '');
        b.textContent = themeName(id);
        b.onclick = function () { bot.setEmotion(id); };
        $('themePills').appendChild(b);
      });
    }

    function buildFilm() {
      var theme = M.themes.filter(function (t) { return t.id === bot.themeId; })[0];
      if (!theme) return;
      $('film').innerHTML = '';
      theme.frames.forEach(function (f, i) {
        var fig = document.createElement('figure');
        if (f.kind === 'interpolated' || f.kind === 'reinterpolated') fig.className = 'interp';
        if (f.png) {
          var img = document.createElement('img');
          img.src = f.png;
          img.alt = f.label;
          fig.appendChild(img);
        } else {
          // 精简运行时包不带单帧图：直接从 sheet 切出这一帧（显示尺寸 52×59）
          var W = 52, H = 59;
          var cell = document.createElement('div');
          cell.className = 'cell';
          cell.title = f.label;
          cell.style.backgroundImage = 'url("' + theme.sheet_alpha + '")';
          cell.style.backgroundSize = (W * theme.frame_count) + 'px ' + H + 'px';
          cell.style.backgroundPosition = (-(i * W)) + 'px 0';
          fig.appendChild(cell);
        }
        var cap = document.createElement('div');
        cap.textContent = String(i + 1);
        fig.appendChild(cap);
        $('film').appendChild(fig);
      });
    }

    function fillPhraseSelect() {
      var cfg = P.PHRASES[bot.baseId];
      var all = cfg.ambient.concat(cfg.reaction);
      $('phraseSelect').innerHTML = all.map(function (p) {
        return '<option value="' + p.name + '">' + p.name + (p.intent ? ' · ' + p.intent : '') + '</option>';
      }).join('');
    }

    function buildBeatmap() {
      var cfg = P.CADENCE[bot.baseId] || {};
      var theme = M.themes.filter(function (t) { return t.id === bot.themeId; })[0];
      $('beatmap').innerHTML = '';
      for (var b = 0; b < 8; b++) {
        var meta = cfg[b];
        var type = (meta && typeof meta === 'object') ? meta.type : 'normal';
        var label = (theme && theme.frames[b * 2]) ? theme.frames[b * 2].label : '拍 ' + (b + 1);
        var div = document.createElement('div');
        div.className = 'beat ' + type;
        div.innerHTML = '<b>拍 ' + (b + 1) + '</b>' + label;
        $('beatmap').appendChild(div);
      }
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
      w.textContent = who === 'user' ? '用户' : '小黛';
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
      buildFilm();
      fillPhraseSelect();
      buildBeatmap();
      pushTrace('切换情绪 → <b>' + themeName(e.emotion) + '</b>');
    });

    bot.on('phrase', function (e) {
      $('phrase').textContent = e.name + ' · ' + e.kind + (e.intent ? ' · ' + e.intent : '');
      var line = e.frames.map(function (i) { return i + 1; }).join(' → ');
      $('frames').textContent = '帧路径：' + line;
      if (e.kind !== 'micro') {
        pushTrace(themeName(e.emotion) + ' / ' + e.name + ' [' + e.frames.length + '帧]' + (e.intent ? ' · ' + e.intent : ''));
      }
    });

    bot.on('frame', function (e) {
      $('cap').textContent = e.label;
      $('sub').textContent = e.id + ' · 第 ' + e.index + ' / 16 帧 · ' + e.durationMs + ' ms';
      $('progress').style.width = (e.index / 16 * 100) + '%';
      $('state').textContent = (bot.playing ? '播放中' : '暂停') + ' · ' + themeName(bot.baseId);
      var figs = $('film').querySelectorAll('figure');
      for (var i = 0; i < figs.length; i++) figs[i].classList.toggle('on', i === e.index - 1);
    });

    bot.on('cadence', function (e) {
      var badge = $('cadenceBadge');
      if (e.type === 'normal') {
        badge.className = 'cadence-badge normal';
        badge.textContent = '';
      } else {
        badge.className = 'cadence-badge ' + e.type;
        badge.textContent = (e.type === 'micro' ? '微表情' : '确认状态') + ' ×' + e.factor.toFixed(2);
      }
      var beats = $('beatmap').querySelectorAll('.beat');
      for (var i = 0; i < beats.length; i++) beats[i].classList.toggle('on', i === e.beat);
      if (e.type !== 'normal' && cadenceTick++ % 2 === 0) {
        pushTrace('顿挫 ' + (e.type === 'micro' ? '压缩' : '延长') + ' ×' + e.factor.toFixed(2) + ' · ' + (e.label || '拍 ' + (e.beat + 1)));
      }
    });

    bot.on('reaction', function (e) {
      if (e.meta && e.meta.text) {
        pushTrace('消息命中「' + (e.meta.matched || '默认') + '」→ <b>' + themeName(e.emotion) + '</b>');
      }
    });

    $('rLive').oninput = function () {
      var v = Number(this.value);
      $('vLive').textContent = v.toFixed(2);
      bot.setLiveliness(v);
    };
    $('rSpeed').oninput = function () {
      var v = Number(this.value);
      $('vSpeed').textContent = v.toFixed(2) + 'x';
      bot.setSpeed(v);
    };
    $('applySeed').onclick = function () { bot.setSeed($('seed').value); pushTrace('随机种子 → ' + $('seed').value); };
    $('toggle').onclick = function () {
      if (bot.playing) { bot.pause(); this.textContent = '播放'; }
      else { bot.start(); this.textContent = '暂停'; }
    };
    Array.prototype.forEach.call($('layerSeg').querySelectorAll('button'), function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call($('layerSeg').querySelectorAll('button'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        var v = b.getAttribute('data-v');
        bot.setLayer(v);
        $('stageBox').classList.toggle('checker', v === 'alpha');
      };
    });
    $('playPhrase').onclick = function () { bot.playPhrase($('phraseSelect').value); };

    function applyCadence() {
      var c = Number($('rMicro').value);
      var h = Number($('rConfirm').value);
      $('vMicro').textContent = '×' + c.toFixed(2);
      $('vConfirm').textContent = '×' + h.toFixed(2);
      bot.setCadence({
        enabled: $('cadenceToggle').classList.contains('on'),
        micro: [Math.max(0.35, c - 0.15), Math.min(0.95, c + 0.15)],
        confirm: [Math.max(1.05, h - 0.375), Math.min(2.2, h + 0.375)],
        intentBoost: [Math.max(1.40, h - 0.075), Math.min(2.2, h + 0.375)]
      });
    }
    $('rMicro').oninput = applyCadence;
    $('rConfirm').oninput = applyCadence;
    $('rMicro').onchange = $('rConfirm').onchange = function () {
      bot.request({ emotion: bot.baseId, kind: 'ambient', source: 'cadence-config' });
    };
    $('cadenceToggle').onclick = function () {
      this.classList.toggle('on');
      this.textContent = '顿挫感：' + (this.classList.contains('on') ? '开' : '关');
      applyCadence();
      bot.request({ emotion: bot.baseId, kind: 'ambient', source: 'cadence-toggle' });
    };

    function send() {
      var text = $('input').value.trim();
      if (!text) return;
      appendMsg('user', text);
      $('input').value = '';
      var r = bot.reactToMessage(text);
      appendMsg('bot', '收到。我切到「' + themeName(r.emotion) + '」，用 ' + r.phrase + ' 回应你。');
    }
    $('send').onclick = send;
    $('input').onkeydown = function (e) { if (e.key === 'Enter') send(); };

    var SAMPLES = ['这是什么意思？', '抱歉，我刚才答错了', '太崩溃了，快点！', '帮我写一个文件', '你好，请介绍一下'];
    SAMPLES.forEach(function (text) {
      var b = document.createElement('button');
      b.className = 'pill';
      b.textContent = text;
      b.onclick = function () { $('input').value = text; send(); };
      $('samples').appendChild(b);
    });

    buildThemePills();
    buildFilm();
    fillPhraseSelect();
    buildBeatmap();
    appendMsg('bot', '你好，我是小黛。发一句话试试看，我会根据语气切换动作和情绪。');

    api.ready = true;
    return api;
  };

  api.setEmotion = function (id) { if (api.ready && bot) bot.setEmotion(id); };
  api.pause = function () { if (api.ready && bot && bot.playing) { bot.pause(); document.getElementById('toggle').textContent = '播放'; } };
  api.resume = function () { if (api.ready && bot && !bot.playing) { bot.start(); document.getElementById('toggle').textContent = '暂停'; } };

  return api;
})();
