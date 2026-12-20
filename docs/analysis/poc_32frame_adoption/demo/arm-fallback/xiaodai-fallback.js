/*!
 * xiaodai-fallback.js — v3.0.0 POC 守成出口运行时（arm-fallback）
 * proposal: docs/analysis/research_32frame_adoption_v2.md（POC 收口段守成交付面）
 *
 * 交付面（守成）：GIF 自循环体现情绪主题 + 响应层工程化。
 *   - GIF 由 <img> 直挂自播（5s 循环，内容真实感全部保留，接受精确循环代价）
 *   - 工程量全部压在响应层：预载完成度检测 + 切换不闪白 + 事件协议 + 可插拔识别器
 *   - frame / phrase / liveliness / seed / speed 等帧驱动 API 不存在（行为层未接入）
 *
 * UMD：浏览器全局 / Node CommonJS。
 */
(function (root, factory) {
  var ns = factory();
  if (typeof module === 'object' && module.exports) {
    /* Node：导出命名空间 { XiaodaiFallback, classifyMessage, THEMES, VERSION } */
    module.exports = ns;
  } else {
    /* 浏览器：构造器直挂全局（new XiaodaiFallback(...) 即可用，与主包 UMD 形态一致），
       辅助 API 挂构造器静态属性。曾把命名空间对象挂到全局导致页面 new 抛 TypeError，已修。 */
    var Ctor = ns.XiaodaiFallback;
    Ctor.classifyMessage = ns.classifyMessage;
    Ctor.THEMES = ns.THEMES;
    Ctor.VERSION = ns.VERSION;
    root.XiaodaiFallback = Ctor;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed'];
  var VERSION = '3.0.0-poc-fallback';

  /* 中英文规则 v0.3.0 增强版（design/system_architecture_v2.0.md §3.2 定案）：
     6 主题全增强——apologizing/confused/working/answering 扩词、overwhelmed 冻结 POC 扩充版、
     waiting 新增显式待机词（位次最低 i=5，加成 1，兜底语义不变）。评分 = 匹配词长 + 位次权重，
     persona.classifier 可整体覆盖。高危单字（累/烦/难）刻意不收，防「累加/麻烦/好难」误报。 */
  function classifyMessage(text, customClassifier) {
    if (typeof customClassifier === 'function') {
      var custom = customClassifier(String(text == null ? '' : text)) || {};
      return {
        emotion: baseOf(custom.emotion || 'waiting'),
        matched: custom.matched || '',
        score: Number(custom.score) || 1
      };
    }
    var s = String(text == null ? '' : text).toLowerCase().trim();
    if (!s) return { emotion: 'waiting', matched: '', score: 0 };
    var rules = [
      { emotion: 'apologizing', re: /(抱歉|对不起|不好意思|失误|我的锅|我错了|我的错|错在我|搞错了|弄错了|写错了|说错了|打错了|发错了|看错了|记错了|走错了|想错了|漏了|误会了|这锅我背|失手|是我问题|打扰了|失礼|冒昧|sorry|apologize|apology)/i },
      { emotion: 'overwhelmed', re: /(崩溃|崩了|受不了|受不了了|太累|好累|心累|累死|累趴|疲惫|乏力|压力|顶不住|扛不住|撑不住|绷不住|急|紧急|炸了|救命|别催|无语|服了|麻了|裂开|破防|无奈|唉|叹气|难搞|搞不定|没辙|没办法了|摆烂|躺平|不想干|不想上班|干不动|干不完|想辞职|烦死|好烦|太烦|烦躁|心塞|心态崩|忙死|忙疯|忙翻|太忙|忙不过来|一堆事|事情太多|活太多|困死|困了|困得|没睡|想睡|要疯|快疯|疯了|头大|头秃|发愁|愁死|内卷|卷不动|加班|996|心力交瘁|精疲力尽|吃不消|burnout|exhausted|swamped|urgent|asap|stressed|overwhelm)/i },
      { emotion: 'confused', re: /(\?|？|不懂|不明白|没明白|没听懂|没懂|没看懂|看不懂|搞不懂|搞不明白|咋|啥|啥意思|啥情况|什么意思|什么情况|什么鬼|什么玩意|疑惑|纳闷|费解|疑问|奇怪|什么叫|为什么|为何|如何|怎么回事|怎么弄|怎么用|怎么办|怎么搞|怎么回|what|why|how|confus|unclear)/i },
      { emotion: 'working', re: /(代码|文件|文档|表格|需求|数据|bug|fix|上线|迭代|测试|优化|重构|联调|评审|review|合并|提测|跟进|翻译|搜一下|找一下|查一下|看一下|看下|过一下|统计|记录|归档|备份|导出|导入|配置|环境|服务|接口|日志|安装|升级|更新|发版|提交|commit|push|重启|启动|运行|生成|处理|执行|分析|汇总|写入|任务|工作|跑一下|改一下|修一下|调一下|检查|部署|发布|打包|整理|排期|推进|code|file|run|build|analyz|task)/i },
      { emotion: 'answering', re: /(你好|请问|介绍|解释|回答|告诉我|帮我|怎么理解|说说|讲讲|聊聊|讲解|说明|咨询|问一下|问个|问下|总结一下|怎么说|科普|hello|hi |explain|answer|tell me)/i },
      { emotion: 'waiting', re: /(等等|等一下|等会|等会儿|稍等|先这样|先到这|就这样吧|就这样了|没事|没事了|不用了|待机|待命|下班|休息|暂停)/i }
    ];
    var best = { emotion: 'waiting', matched: '', score: 0 };
    for (var i = 0; i < rules.length; i++) {
      var m = s.match(rules[i].re);
      if (!m) continue;
      var score = String(m[0] || '').length + (rules.length - i);
      if (score > best.score) {
        best = { emotion: rules[i].emotion, matched: String(m[0] || ''), score: score };
      }
    }
    return best;
  }

  function baseOf(id) {
    var s = String(id || '').replace(/_16$/, '').replace(/_32$/, '');
    return THEMES.indexOf(s) >= 0 ? s : 'waiting';
  }

  /* 预载缓存：decode 完成（浏览器回调节流）才算就绪，切换零闪白。
     同一主题重复 request 只预载一次；预载中的主题排队，后写覆盖先写（与 §9 排队语义一致）。 */
  function Preloader(basePath) {
    this.basePath = basePath;
    this.cache = {};
    this.loading = {};
  }
  Preloader.prototype.path = function (theme) {
    return this.basePath + theme + '_32.gif';
  };
  Preloader.prototype.ready = function (theme, cb) {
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
      var err = new Error('XiaodaiFallback: 素材加载失败 ' + self.path(theme));
      for (var j = 0; j < waiters.length; j++) waiters[j](err);
    };
    img.src = this.path(theme);
  };

  function XiaodaiFallback(el, options) {
    var self = this;
    if (!el) throw new Error('XiaodaiFallback: 需要一个容器元素');
    this.opt = options || {};
    this.basePath = this.opt.basePath || './';
    this.listeners = {};
    this.destroyed = false;
    this.pending = null;      /* { emotion } 预载完成前挂起的目标 */
    this.emotion = baseOf(this.opt.theme || 'waiting');
    this.classifier = (this.opt.persona && this.opt.persona.classifier) || this.opt.classifier || null;
    this.preloader = new Preloader(this.basePath);

    el.style.width = '320px';
    el.style.height = '364px';
    el.style.display = 'inline-block';
    el.style.backgroundSize = '100% 100%';
    var img = document.createElement('img');
    img.width = 320; img.height = 364;
    img.alt = 'xiaodai ' + this.emotion;
    img.style.display = 'block';
    /* 从预载缓存切换（而非裸换 src），保证无闪白 */
    this._setImg = function (theme) {
      var cached = self.preloader.cache[theme];
      if (cached) img.src = cached.src;
      img.alt = 'xiaodai ' + theme;
    };
    el.innerHTML = '';
    el.appendChild(img);
    this.el = el;
    this._setImg(this.emotion);
    this.preloader.ready(this.emotion, function (err) {
      if (err) return self._emit('error', { message: err.message });
      self._setImg(self.emotion);
    });
  }

  XiaodaiFallback.prototype._emit = function (evt, payload) {
    (this.listeners[evt] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { /* 用户回调异常不中断 */ }
    });
  };

  XiaodaiFallback.prototype.on = function (evt, fn) {
    (this.listeners[evt] = this.listeners[evt] || []).push(fn);
    return this;
  };

  XiaodaiFallback.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt] || [];
    var i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
    return this;
  };

  /* 切主题：预载完成后原子切换。预载中再收到新 request 以后写为准（排队语义）。 */
  XiaodaiFallback.prototype.request = function (opts) {
    opts = opts || {};
    var target = baseOf(opts.emotion || this.emotion);
    if (target === this.emotion && !this.pending) {
      if (opts.emotion) this._emit('emotion', { theme: target, emotion: target, matched: '' });
      return this;
    }
    var self = this;
    this.pending = { emotion: target };
    this.preloader.ready(target, function (err) {
      if (self.destroyed) return;
      if (err) { self.pending = null; return self._emit('error', { message: err.message }); }
      /* 后写覆盖：仅在 pending 仍是本次目标时落地 */
      if (!self.pending || self.pending.emotion !== target) return;
      self.pending = null;
      self.emotion = target;
      self._setImg(target);
      self._emit('emotion', { theme: target, emotion: target, matched: '' });
    });
    return this;
  };

  XiaodaiFallback.prototype.setEmotion = function (emotion) {
    return this.request({ emotion: emotion });
  };

  XiaodaiFallback.prototype.reactToMessage = function (text) {
    var result = classifyMessage(text, this.classifier);
    var from = this.emotion;
    this.request({ emotion: result.emotion });
    this._emit('reaction', {
      text: String(text == null ? '' : text),
      emotion: result.emotion,
      matched: result.matched,
      score: result.score,
      from: from
    });
    return result;
  };

  XiaodaiFallback.prototype.getState = function () {
    return {
      version: VERSION,
      emotion: this.emotion,
      pending: this.pending ? this.pending.emotion : null
    };
  };

  XiaodaiFallback.prototype.destroy = function () {
    this.destroyed = true;
    this.listeners = {};
    this.pending = null;
    if (this.el) this.el.innerHTML = '';
  };

  return {
    XiaodaiFallback: XiaodaiFallback,
    classifyMessage: classifyMessage,
    THEMES: THEMES,
    VERSION: VERSION
  };
});
