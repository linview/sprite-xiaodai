/* magic-xiaodai 情绪 sprite 播放组件（v3.1.0 守成 GIF 档）
 * 素材按约定寻址：{basePath}{theme}_{frames}.gif（320×364；标准档 _32 / 5 秒循环，
 * 例外 idle-blank _16 / 2 秒——v3.1 增补 idle 待机系列，manifest 声明为准）。
 * GIF 由 <img> 直挂播放，无帧驱动逻辑；预载缓存 + 原子换 src 保证切换零闪白。
 * v2 帧驱动 API（show/goto/next/setSpeed/setLayer/setPlayback…）在 v3 不存在
 * （守成交付面，见 docs/design/system_architecture_v3.0.md §4/§5）。
 *
 * const agent = new XiaodaiAgent(document.querySelector('#avatar'), { theme: 'waiting', basePath: 'gif/' });
 * agent.preloader.ready('answering', () => agent.setEmotion('answering'));  // 暖机后原子切换
 * agent.on('emotion', e => console.log(e.theme));
 */
(function (global) {
  'use strict';

  var THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed',
    'idle', 'idle-sleepy', 'idle-curious', 'idle-blank'];
  var LABELS = {
    waiting: '等待中', working: '工作中', answering: '问答中',
    confused: '疑惑中', apologizing: '抱歉ing', overwhelmed: '崩溃中',
    idle: '待机中·俏皮', 'idle-sleepy': '待机中·困倦', 'idle-curious': '待机中·好奇', 'idle-blank': '待机中·发呆'
  };
  /* 帧数档例外表（v3.1）：未列出主题 = 标准档 32 帧；idle-blank 16 帧 / 2s / 8fps */
  var FRAMES = { 'idle-blank': 16 };
  var FRAME_W = 320;
  var FRAME_H = 364;

  function baseOf(id) {
    var s = String(id || '').replace(/_16$/, '').replace(/_32$/, '');
    return THEMES.indexOf(s) >= 0 ? s : 'waiting';
  }

  /* 预载缓存：decode 完成（onload 回调）才算就绪，切换零闪白。
     同一主题只预载一次；预载中的主题排队回调，后写覆盖先写（与排队语义一致）。 */
  function Preloader(basePath) {
    this.basePath = basePath;
    this.cache = {};
    this.loading = {};
  }
  Preloader.prototype.path = function (theme) {
    return this.basePath + theme + '_' + (FRAMES[theme] || 32) + '.gif';
  };
  Preloader.prototype.ready = function (theme, cb) {
    theme = baseOf(theme);
    if (this.cache[theme]) return cb(null, this.cache[theme]);
    var self = this;
    if (this.loading[theme]) { this.loading[theme].push(cb); return; }
    this.loading[theme] = [cb];
    var img = new Image();
    img.onload = function () {
      self.cache[theme] = img;
      var waiters = self.loading[theme] || [];
      self.loading[theme] = null;
      for (var i = 0; i < waiters.length; i++) waiters[i](null, img);
    };
    img.onerror = function () {
      var waiters = self.loading[theme] || [];
      self.loading[theme] = null;
      var err = new Error('XiaodaiAgent: 素材加载失败 ' + self.path(theme));
      for (var j = 0; j < waiters.length; j++) waiters[j](err);
    };
    img.src = this.path(theme);
  };
  Preloader.prototype.warmup = function (cb) {
    /* 全主题暖机：10 个 {theme}_{frames}.gif 全部预载完成后回调（可省略 cb） */
    var self = this;
    var left = THEMES.length;
    if (typeof cb !== 'function') cb = function () {};
    for (var i = 0; i < THEMES.length; i++) {
      (function (t) {
        self.ready(t, function () { if (--left === 0) cb(); });
      })(THEMES[i]);
    }
  };

  function XiaodaiAgent(el, options) {
    var self = this;
    if (!el) throw new Error('XiaodaiAgent: 缺少挂载元素');
    this.opt = options || {};
    this.basePath = this.opt.basePath || './';
    this.theme = baseOf(this.opt.theme || 'waiting');
    this.listeners = {};
    this.destroyed = false;
    /* v2 兼容吸收：manifest 可选（GIF 档不依赖清单寻址）；
       layer/playback/speed/scale/autoplay 等帧驱动配置已无对应行为，静默忽略。 */
    this.manifest = this.opt.manifest || global.XIAODAI_MANIFEST || null;
    this.preloader = new Preloader(this.basePath);

    el.style.width = FRAME_W + 'px';
    el.style.height = FRAME_H + 'px';
    el.style.display = 'inline-block';
    var img = document.createElement('img');
    img.width = FRAME_W;
    img.height = FRAME_H;
    img.alt = 'xiaodai ' + this.theme;
    img.style.display = 'block';
    el.innerHTML = '';
    el.appendChild(img);
    this.el = el;
    this._img = img;

    /* cache 未命中时仅改 alt（空 src 不发请求），预载完成后落 src —— 首屏零闪白 */
    this._setImg(this.theme);
    this.preloader.ready(this.theme, function (err) {
      if (self.destroyed) return;
      if (err) return self._emit('error', { message: err.message });
      self._setImg(self.theme);
    });
  }

  XiaodaiAgent.prototype._setImg = function (theme) {
    var cached = this.preloader.cache[theme];
    if (cached) this._img.src = cached.src;   /* 从预载缓存原子换 src，无闪白 */
    this._img.alt = 'xiaodai ' + theme;
  };

  /* 切主题：同步换主题并跟随预载（未预载主题会在 ready 后原子落 src） */
  XiaodaiAgent.prototype.setEmotion = function (id) {
    var self = this;
    var target = baseOf(id);
    if (target === this.theme) {
      this._emit('emotion', { theme: target, label: LABELS[target] });
      return this;
    }
    this.theme = target;
    this._setImg(target);
    this.preloader.ready(target, function (err) {
      if (self.destroyed) return;
      if (err) return self._emit('error', { message: err.message });
      self._setImg(target);
    });
    this._emit('emotion', { theme: target, label: LABELS[target] });
    return this;
  };

  XiaodaiAgent.prototype.on = function (evt, fn) {
    (this.listeners[evt] = this.listeners[evt] || []).push(fn);
    return this;
  };

  XiaodaiAgent.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt] || [];
    var i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
    return this;
  };

  XiaodaiAgent.prototype._emit = function (evt, payload) {
    var arr = this.listeners[evt] || [];
    for (var i = 0; i < arr.length; i++) {
      try { arr[i](payload); } catch (e) { /* 用户回调异常不中断 */ }
    }
  };

  XiaodaiAgent.prototype.destroy = function () {
    this.destroyed = true;
    this.listeners = {};
    if (this.el) this.el.innerHTML = '';
    return this;
  };

  global.XiaodaiAgent = XiaodaiAgent;
  if (typeof module !== 'undefined' && module.exports) module.exports = XiaodaiAgent;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
