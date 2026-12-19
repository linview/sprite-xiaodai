/* magic-xiaodai 情绪 sprite 前端组件
 * 资源清单来自 window.XIAODAI_MANIFEST（单文件 xiaodai.js 已内联）
 * 无第三方依赖，可直接用 <script> 引入；也可 import 后传入 options.manifest。
 *
 * const agent = new XiaodaiAgent(document.querySelector('#avatar'), { theme: 'waiting' });
 * agent.setEmotion('answering');   // 问答中
 * agent.setEmotion('confused');    // 疑惑中
 * agent.on('frame', e => console.log(e.label));
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    basePath: './',
    theme: 'waiting',
    layer: 'alpha',        // 'alpha' | 'opaque'
    playback: 'pingpong',  // 'pingpong' | 'loop'
    speed: 1,
    scale: 1,
    autoplay: true
  };

  function extend(a, b) {
    var o = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = a[k];
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k];
    return o;
  }

  function XiaodaiAgent(el, options) {
    if (!el) throw new Error('XiaodaiAgent: 缺少挂载元素');
    this.opt = extend(DEFAULTS, options || {});
    this.manifest = this.opt.manifest || global.XIAODAI_MANIFEST;
    if (!this.manifest) {
      throw new Error('XiaodaiAgent: 缺少 manifest（XIAODAI_MANIFEST 未注入且未传入 options.manifest）');
    }
    this.el = el;
    this.listeners = {};
    this.cache = {};
    this.theme = null;
    this.seq = [];
    this.pos = 0;
    this.playing = false;
    this.timer = null;
    this._initStyle();
    this.setEmotion(this.opt.theme);
    if (this.opt.autoplay) this.play();
  }

  XiaodaiAgent.prototype._initStyle = function () {
    var f = this.manifest.frame;
    var s = this.opt.scale;
    var n = this.theme ? this.theme.frame_count : 8;
    var st = this.el.style;
    st.width = (f.width * s) + 'px';
    st.height = (f.height * s) + 'px';
    st.backgroundRepeat = 'no-repeat';
    // 8 帧 sheet 2560px、16 帧 5120px；按当前主题帧数自适应，不写死宽度
    st.backgroundSize = (f.width * n * s) + 'px ' + (f.height * s) + 'px';
    st.imageRendering = 'auto';
  };

  XiaodaiAgent.prototype._sheetPath = function (theme) {
    // 精简运行时包可能只带透明 sheet（没有 sheet_opaque），此时 opaque 图层回退到 alpha
    var p = (this.opt.layer === 'opaque' ? theme.sheet_opaque : theme.sheet_alpha) || theme.sheet_alpha;
    return this.opt.basePath.replace(/\/$/, '') + '/' + p;
  };

  XiaodaiAgent.prototype._preload = function (theme) {
    var p = this._sheetPath(theme);
    if (this.cache[p]) return;
    var img = new Image();
    img.src = p;
    this.cache[p] = img;
  };

  XiaodaiAgent.prototype._buildSeq = function () {
    if (this.opt.playback === 'pingpong' && this.theme.pingpong_order) {
      this.seq = this.theme.pingpong_order.slice();
    } else {
      this.seq = [];
      for (var i = 0; i < this.theme.frame_count; i++) this.seq.push(i);
    }
  };

  XiaodaiAgent.prototype.setEmotion = function (id) {
    var found = null, i;
    for (i = 0; i < this.manifest.themes.length; i++) {
      if (this.manifest.themes[i].id === id) { found = this.manifest.themes[i]; break; }
    }
    if (!found) throw new Error('XiaodaiAgent: 未知情绪主题 ' + id);
    // 预加载全部主题，切换时不闪白
    for (i = 0; i < this.manifest.themes.length; i++) this._preload(this.manifest.themes[i]);
    this.theme = found;
    this._buildSeq();
    this.pos = 0;
    this._initStyle(); // 不同帧数模式 sheet 宽度不同，重算 background-size
    this.el.style.backgroundImage = 'url("' + this._sheetPath(found) + '")';
    this.show(this.seq[0]);
    this._emit('emotion', { theme: found.id, label: found.label });
    if (this.playing) this._schedule();
    return this;
  };

  /** 在 8 帧原版与 16 帧稳定版之间切换；baseId 为原始主题 id（如 answering） */
  XiaodaiAgent.prototype.setVariant = function (baseId, frames) {
    var id = Number(frames) === 16 ? (baseId + '_16') : baseId;
    return this.setEmotion(id);
  };

  XiaodaiAgent.prototype.show = function (index) {
    var f = this.manifest.frame;
    this.el.style.backgroundPosition = (-(index * f.width * this.opt.scale)) + 'px 0';
    var meta = this.theme.frames[index];
    var payload = {
      theme: this.theme.id,
      themeLabel: this.theme.label,
      index: index + 1,
      frameCount: this.theme.frame_count,
      id: meta.id,
      label: meta.label,
      durationMs: meta.duration_ms
    };
    this._emit('frame', payload);
    return payload;
  };

  XiaodaiAgent.prototype._schedule = function () {
    var self = this;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.playing || !this.theme) return;
    var index = this.seq[this.pos];
    this.show(index);
    var dur = Math.max(30, this.theme.frames[index].duration_ms / this.opt.speed);
    this.timer = setTimeout(function () {
      self.pos = (self.pos + 1) % self.seq.length;
      self._schedule();
    }, dur);
  };

  XiaodaiAgent.prototype.play = function () {
    this.playing = true;
    this._schedule();
    this._emit('play', {});
    return this;
  };

  XiaodaiAgent.prototype.pause = function () {
    this.playing = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this._emit('pause', {});
    return this;
  };

  XiaodaiAgent.prototype.setSpeed = function (v) {
    this.opt.speed = Math.max(0.1, Number(v) || 1);
    if (this.playing) this._schedule();
    return this;
  };

  XiaodaiAgent.prototype.setScale = function (v) {
    this.opt.scale = Math.max(0.1, Number(v) || 1);
    this._initStyle();
    this.show(this.seq[this.pos]);
    return this;
  };

  XiaodaiAgent.prototype.setLayer = function (layer) {
    this.opt.layer = (layer === 'opaque') ? 'opaque' : 'alpha';
    this._preload(this.theme);
    this.el.style.backgroundImage = 'url("' + this._sheetPath(this.theme) + '")';
    return this;
  };

  XiaodaiAgent.prototype.setPlayback = function (mode) {
    this.opt.playback = (mode === 'loop') ? 'loop' : 'pingpong';
    this._buildSeq();
    this.pos = 0;
    if (this.playing) this._schedule(); else this.show(this.seq[0]);
    return this;
  };

  XiaodaiAgent.prototype.goto = function (index) {
    this.pause();
    var i = Math.max(0, Math.min(this.theme.frame_count - 1, Number(index) || 0));
    var p = this.seq.indexOf(i);
    this.pos = (p >= 0) ? p : 0;
    return this.show(i);
  };

  XiaodaiAgent.prototype.next = function () {
    this.pause();
    this.pos = (this.pos + 1) % this.seq.length;
    return this.show(this.seq[this.pos]);
  };

  XiaodaiAgent.prototype.prev = function () {
    this.pause();
    this.pos = (this.pos - 1 + this.seq.length) % this.seq.length;
    return this.show(this.seq[this.pos]);
  };

  XiaodaiAgent.prototype.on = function (evt, fn) {
    (this.listeners[evt] || (this.listeners[evt] = [])).push(fn);
    return this;
  };

  XiaodaiAgent.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt];
    if (!arr) return this;
    if (!fn) { delete this.listeners[evt]; return this; }
    this.listeners[evt] = arr.filter(function (f) { return f !== fn; });
    return this;
  };

  XiaodaiAgent.prototype._emit = function (evt, payload) {
    var arr = this.listeners[evt] || [];
    for (var i = 0; i < arr.length; i++) arr[i](payload);
  };

  XiaodaiAgent.prototype.destroy = function () {
    this.pause();
    this.listeners = {};
    this.el.style.backgroundImage = '';
    return this;
  };

  global.XiaodaiAgent = XiaodaiAgent;
  if (typeof module !== 'undefined' && module.exports) module.exports = XiaodaiAgent;
})(typeof window !== 'undefined' ? window : this);
