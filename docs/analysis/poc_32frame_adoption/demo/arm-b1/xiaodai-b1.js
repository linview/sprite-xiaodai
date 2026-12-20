/*!
 * xiaodai-b1.js — v3.0.0 POC B1 臂运行时（JitterLoop 行为层）
 * version: 3.0.0-poc-b1
 * proposal: docs/analysis/research_32frame_adoption_v2.md
 *   - 「推荐方案 B1 设计骨架」：四层结构中的行为层（JitterLoop）+ 响应层实现
 *   - 图 2 状态机：环播 →（稳定帧触发）凝视停顿 / 跳变 → 环播
 *   - 假设表：H4（稳定帧跳变无可见断裂·机器可验部分）、H6（扰动参数）、
 *     H10 保留项（mulberry32 RNG 复现、事件协议、§9 同 tick 后写覆盖排队语义）
 * 素材：../assets/sheets/<theme>_32_stable.webp（2 行 × 16 帧，画布 5120×728），
 *   帧 n（0-based i）位于 x=(i%16)*320、y=floor(i/16)*364；元素 320×364。
 *
 * 行为层（替代 v2.0.x 46 短语编排层）：
 *   - 基线：32 帧逐帧顺序环播 1..32 → 环接回 1，基础帧时长 156ms；
 *   - 速率扰动：每轮循环采样速率因子 0.92~1.08（liveliness 线性收窄，=0 时恒 1）；
 *   - 跳变（jump cut，相位瞬移，无过渡帧）：稳定帧到达时以 p_jump 触发，
 *     落点 = 当前相位 ±(2..10) 帧内的稳定帧随机选一。
 *     ※ 切片 1 实测：0.95 阈值下 6 主题稳定帧表退化为全集（32/32 全过，
 *       见 stable_frames.json），跳变约束不能只靠形状稳定表——由「近相位幅度
 *       ≤10」承担内容差兜底，落点仍校验 ∈ 该主题稳定帧表（本版本为全集）；
 *   - 凝视停顿：仅 top-8 高稳定帧（stability_by_frame 降序前 8）到达时以
 *     p_pause 停 300~900ms 后继续；
 *   - 随机流统一 mulberry32(seed)（与 v2.0.x 同实现），同 seed 行为序列可复现。
 *
 * 响应层：request({emotion}) 置 pending，播到下一个 top-8 稳定帧即切换
 * （换 sheet + 新主题相位 = 帧 1——帧 1 为实测跨主题锚点，IoU 0.874+），发
 * emotion 事件；预载中的后写覆盖先写（§9 排队语义：同 tick 双 request 最终
 * 生效最后一个）。等待窗口内不叠加扰动（切换节奏可预期）。
 * reactToMessage(text)：与 v2.0.x 同源的中英文规则识别（classifyMessage），
 * persona.classifier 可整体覆盖。
 *
 * 事件协议：frame {theme, phase, rate} / jump {theme, from, to} /
 *   pause {theme, phase, duration} / emotion {theme, emotion, matched[, immediate]} /
 *   reaction {text, emotion, matched, score, from}（error 仅素材加载失败时出现）。
 *   事件时序：跳变处 [frame(from), jump, frame(to)]；停顿处 [frame(P), pause, frame(P+1)]；
 *   切换处 [frame(边界帧·旧主题), emotion, frame(1·新主题)]。
 *
 * UMD：浏览器全局 XiaodaiB1 = 构造器本身（与主包 xiaodai.js 同约定，页面直接 new；
 *   classifyMessage/THEMES/STABLE/TOP8/VERSION 挂构造器静态属性）；
 *   Node CommonJS 导出命名空间对象 { XiaodaiB1, ... }（verify-b1.mjs 注入 clock 驱动）。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.XiaodaiB1 = api.XiaodaiB1;
    root.XiaodaiB1.classifyMessage = api.classifyMessage;
    root.XiaodaiB1.THEMES = api.THEMES;
    root.XiaodaiB1.STABLE = api.STABLE;
    root.XiaodaiB1.TOP8 = api.TOP8;
    root.XiaodaiB1.VERSION = api.VERSION;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '3.0.0-poc-b1';
  var THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed'];

  /* —— 素材几何：2 行 × 16 帧 sheet —— */
  var FRAME_COUNT = 32;
  var FRAME_W = 320, FRAME_H = 364;
  var SHEET_COLS = 16;
  var SHEET_W = SHEET_COLS * FRAME_W;   /* 5120 */
  var SHEET_H = 2 * FRAME_H;            /* 728 */

  /* —— JitterLoop 参数默认档（proposal H6）—— */
  var BASE_MS = 156;                    /* 基础帧时长 */
  var RATE_SPAN = 0.08;                /* 每轮速率因子 ±8% */
  /* 跳变近相位幅度约束：默认窄跳变档 jumpMax=3（design v2.0 §4 定案，盲评 ±10 档有跳帧感收窄而来），
     0~1 = 关闭跳变；10 为 POC 宽档，仅经 opt.jumpMax / URL 显式指定可达（对照用） */
  var JUMP_MIN = 2, DEFAULT_JUMP_MAX = 3;
  var PAUSE_MIN = 300, PAUSE_MAX = 900;/* 凝视停顿时长区间 */
  var DEFAULT_JUMP = 0.25;
  var DEFAULT_PAUSE = 0.15;
  var DEFAULT_LIVELINESS = 1;
  var DEFAULT_SEED = 20261212;         /* 与 v2.0.x 默认 seed 一致 */

  /* 稳定帧表（stable_frames.json，thresholds.stable_iou_min = 0.95）。
     切片 1 实测 6 主题 32/32 帧全部通过形状稳定阈值 → 表退化为全集，因此
     跳变合法性另叠加「近相位幅度 ∈ [2,10]」内容差条件；停顿与主题切换边界
     改用下方 TOP8。若未来素材产出非退化表，替换 STABLE 各数组即可，机制零改动。 */
  var FULL = [];
  for (var fi = 1; fi <= FRAME_COUNT; fi++) FULL.push(fi);
  var STABLE = {
    waiting: FULL, working: FULL, answering: FULL,
    confused: FULL, apologizing: FULL, overwhelmed: FULL
  };

  /* top-8 高稳定帧：stability_by_frame 降序取前 8（并列按帧号升序），由
     stable_frames.json 派生（verify-b1.mjs 会独立重派生并断言一致）。
     用途：① 凝视停顿的落点；② request() 主题切换的边界帧。 */
  var TOP8 = {
    waiting: [24, 25, 26, 27, 16, 23, 9, 17],
    working: [15, 13, 14, 28, 16, 17, 18, 25],
    answering: [14, 27, 13, 3, 4, 15, 28, 10],
    confused: [24, 3, 2, 11, 20, 21, 25, 26],
    apologizing: [9, 10, 26, 25, 18, 23, 24, 17],
    overwhelmed: [18, 19, 7, 17, 10, 13, 14, 11]
  };
  Object.freeze(TOP8);
  Object.keys(TOP8).forEach(function (k) { Object.freeze(TOP8[k]); });
  Object.freeze(STABLE.waiting);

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

  /* mulberry32 种子随机（与 v2.0.x src/xiaodai-reaction-bot.js 同实现，H10 复现保留项） */
  function seedToNumber(seed) {
    if (typeof seed === 'number' && isFinite(seed)) return Math.floor(seed) >>> 0;
    var str = String(seed == null ? '' : seed);
    if (!str) return (Date.now() >>> 0);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function makeRng(seed) {
    var s = seedToNumber(seed);
    return function () {
      s |= 0;
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrapPhase(p) {
    return ((p - 1) % FRAME_COUNT + FRAME_COUNT) % FRAME_COUNT + 1;
  }
  function clamp01(n) {
    var x = Number(n);
    return isFinite(x) ? Math.max(0, Math.min(1, x)) : 0;
  }
  function numOr(n, fallback) {
    var x = Number(n);
    return isFinite(x) ? x : fallback;
  }

  var DEFAULT_CLOCK = {
    setTimeout: function (fn, ms) { return setTimeout(fn, ms); },
    clearTimeout: function (id) { return clearTimeout(id); }
  };

  function XiaodaiB1(el, options) {
    if (!el) throw new Error('XiaodaiB1: 需要一个容器元素');
    var self = this;
    this.opt = options || {};
    this.el = el;
    this.basePath = this.opt.basePath != null ? String(this.opt.basePath) : '../../';
    this.listeners = {};
    this.destroyed = false;

    /* 扰动参数（H6 可调；liveliness 门控三类扰动：概率线性缩放、速率区间线性收窄） */
    this.jump = this.opt.jump == null ? DEFAULT_JUMP : clamp01(this.opt.jump);
    this.pause = this.opt.pause == null ? DEFAULT_PAUSE : clamp01(this.opt.pause);
    /* 跳变幅度上限（盲评反馈：跳帧感 → URL/滑杆调窄验证连贯性；<2 时 _pickJumpTarget
       候选为空返回 null，自动退回顺序播放 = 关闭跳变，机制零改动） */
    this.jumpMax = Math.max(0, numOr(this.opt.jumpMax, DEFAULT_JUMP_MAX));
    this.liveliness = this.opt.liveliness == null ? DEFAULT_LIVELINESS : clamp01(this.opt.liveliness);
    this.speed = Math.max(0.05, numOr(this.opt.speed, 1) || 1); /* demo 时间缩放（URL ?speed=） */

    this.seed = this.opt.seed != null ? this.opt.seed : DEFAULT_SEED;
    this.rng = makeRng(this.seed);
    this.classifier = (this.opt.persona && this.opt.persona.classifier) || this.opt.classifier || null;

    this.emotion = baseOf(this.opt.theme || this.opt.emotion || 'waiting');
    this.pending = null;   /* §9 排队语义：同 tick 后写覆盖先写，top-8 边界落地 */
    this.phase = 1;
    this.rate = 1;
    this._timer = null;
    this.clock = this.opt.clock || DEFAULT_CLOCK;

    /* 容器 = 逐帧寻址窗口（v2 Agent 骨架复用，2 行 sheet 行列计算） */
    el.style.width = FRAME_W + 'px';
    el.style.height = FRAME_H + 'px';
    el.style.display = 'inline-block';
    el.style.backgroundRepeat = 'no-repeat';
    el.style.backgroundSize = SHEET_W + 'px ' + SHEET_H + 'px';

    this._setSheet(this.emotion);
    this._preloadAll();
    this._sampleRate();   /* 第 0 轮速率因子 */
    this._render(1);      /* 相位 = 帧 1 起播（帧 1 为跨主题锚点） */
    this._schedule(this._frameMs());
  }

  XiaodaiB1.prototype._emit = function (evt, payload) {
    (this.listeners[evt] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { /* 用户回调异常不中断 */ }
    });
  };
  XiaodaiB1.prototype.on = function (evt, fn) {
    (this.listeners[evt] = this.listeners[evt] || []).push(fn);
    return this;
  };
  XiaodaiB1.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt] || [];
    var i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
    return this;
  };

  XiaodaiB1.prototype.sheetPath = function (theme) {
    return this.basePath + 'assets/sheets/' + theme + '_32_stable.webp';
  };
  XiaodaiB1.prototype._setSheet = function (theme) {
    this.el.style.backgroundImage = 'url("' + this.sheetPath(theme) + '")';
  };
  /* 预载全部 6 主题 sheet（浏览器）：切换走已解码缓存，零闪白（proposal 图 3 预载） */
  XiaodaiB1.prototype._preloadAll = function () {
    if (this.opt.preload === false) return;
    if (typeof Image === 'undefined') return; /* Node 校验环境无 Image */
    var self = this;
    this._preloadCache = this._preloadCache || {};
    THEMES.forEach(function (theme) {
      if (self._preloadCache[theme]) return;
      var img = new Image();
      img.onerror = function () {
        self._emit('error', { message: 'XiaodaiB1: 素材加载失败 ' + self.sheetPath(theme) });
      };
      img.src = self.sheetPath(theme);
      self._preloadCache[theme] = img;
    });
  };

  XiaodaiB1.prototype._render = function (phase) {
    this.phase = phase;
    var i = phase - 1;
    this.el.style.backgroundPosition =
      (-(i % SHEET_COLS) * FRAME_W) + 'px ' + (-(Math.floor(i / SHEET_COLS)) * FRAME_H) + 'px';
    this._emit('frame', { theme: this.emotion, phase: phase, rate: this.rate });
  };

  /* 每轮循环（32→1 顺序环接点，含第 0 轮）采样速率因子 0.92~1.08；
     liveliness 线性收窄区间，=0 时恒 1。跳变越过环接点时当前因子延续。 */
  XiaodaiB1.prototype._sampleRate = function () {
    var r = this.rng();
    this.rate = 1 + (r * 2 - 1) * RATE_SPAN * this.liveliness;
  };

  XiaodaiB1.prototype._frameMs = function () {
    return Math.max(16, Math.round(BASE_MS / (this.rate * this.speed)));
  };

  XiaodaiB1.prototype._schedule = function (ms) {
    var self = this;
    this._timer = this.clock.setTimeout(function () {
      self._timer = null;
      self._advance();
    }, Math.max(0, ms));
  };

  XiaodaiB1.prototype._advance = function () {
    if (this.destroyed) return;
    var wraps = this.phase === FRAME_COUNT; /* 顺序环接 32→1 */
    if (wraps) this._sampleRate();
    this._arrive(wraps ? 1 : this.phase + 1);
  };

  /* 到达一帧：先渲染发 frame 事件，再按优先级处理响应层切换 / 跳变 / 停顿。
     RNG 消费次序固定（触发类按位置消费，动作类仅命中时消费），保证同 seed 可复现：
     每次到达消费 1 次跳变触发；未跳变的 top-8 到达再消费 1 次停顿触发。 */
  XiaodaiB1.prototype._arrive = function (phase) {
    this._render(phase);

    /* 1) 响应层优先：pending 目标在 top-8 稳定帧边界落地；等待窗口内不叠加扰动 */
    if (this.pending) {
      if (TOP8[this.emotion].indexOf(phase) >= 0) this._applyPending();
      else this._schedule(this._frameMs());
      return;
    }

    /* 2) 跳变：稳定帧到达时以 p_jump 触发（稳定帧表现退化为全集 → 每次到达均 roll）；
          落点 = 近相位 ±(2..10) 内稳定帧随机选一，相位瞬移，无过渡帧 */
    if (STABLE[this.emotion].indexOf(phase) >= 0 &&
        this.rng() < this.jump * this.liveliness) {
      var target = this._pickJumpTarget(phase);
      if (target != null) {
        this._emit('jump', { theme: this.emotion, from: phase, to: target });
        this._render(target);
        this._schedule(this._frameMs());
        return;
      }
      /* 无合法落点（稳定帧表为空时才可能）：退回顺序播放 */
    }

    /* 3) 凝视停顿：仅 top-8 高稳定帧到达时以 p_pause 停 300~900ms 后继续 */
    if (TOP8[this.emotion].indexOf(phase) >= 0 &&
        this.rng() < this.pause * this.liveliness) {
      var ms = Math.round(PAUSE_MIN + this.rng() * (PAUSE_MAX - PAUSE_MIN));
      this._emit('pause', { theme: this.emotion, phase: phase, duration: ms });
      this._schedule(Math.round(ms / this.speed));
      return;
    }

    this._schedule(this._frameMs());
  };

  XiaodaiB1.prototype._pickJumpTarget = function (phase) {
    var stable = STABLE[this.emotion];
    var cands = [];
    for (var d = JUMP_MIN; d <= this.jumpMax; d++) {
      /* 正向 d 与反向 -d 逐对枚举，保证 32 帧环上 |d| ≤ 10 时落点两两不重合 */
      addCand(phase + d);
      addCand(phase - d);
    }
    function addCand(p) {
      var t = wrapPhase(p);
      if (t !== phase && stable.indexOf(t) >= 0 && cands.indexOf(t) < 0) cands.push(t);
    }
    if (!cands.length) return null;
    return cands[Math.floor(this.rng() * cands.length)];
  };

  /* top-8 边界落地：换 sheet + 新主题相位 = 帧 1；先发 emotion 再渲染帧 1，
     事件序 = [frame(边界帧·旧主题), emotion, frame(1·新主题)]。 */
  XiaodaiB1.prototype._applyPending = function () {
    var target = this.pending;
    this.pending = null;
    if (!target || target === this.emotion) { this._schedule(this._frameMs()); return; }
    this.emotion = target;
    this._setSheet(target);
    this._emit('emotion', { theme: target, emotion: target, matched: '' });
    this._render(1);
    this._schedule(this._frameMs());
  };

  /* 请求切换情绪：置 pending，播到下一个 top-8 稳定帧即切换。
     同 tick 多次 request 后写覆盖先写（§9 排队语义）；同主题请求为 no-op。 */
  XiaodaiB1.prototype.request = function (opts) {
    if (this.destroyed) return this;
    opts = opts || {};
    var target = baseOf(opts.emotion || this.emotion);
    if (target === this.emotion && !this.pending) return this;
    this.pending = target;
    return this;
  };

  /* 立即切换（v2.0.x 语义保留：会跳回帧 1，可能有视觉跳变；吸收未决 pending）。 */
  XiaodaiB1.prototype.setEmotion = function (emotion) {
    if (this.destroyed) return this;
    var target = baseOf(emotion);
    if (target === this.emotion) return this;
    this.pending = null;
    if (this._timer != null) { this.clock.clearTimeout(this._timer); this._timer = null; }
    this.emotion = target;
    this._setSheet(target);
    this._emit('emotion', { theme: target, emotion: target, matched: '', immediate: true });
    this._render(1);
    this._schedule(this._frameMs());
    return this;
  };

  XiaodaiB1.prototype.reactToMessage = function (text) {
    if (this.destroyed) return null;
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

  XiaodaiB1.prototype.getState = function () {
    return {
      version: VERSION,
      emotion: this.emotion,
      phase: this.phase,
      pending: this.pending,
      seed: this.seed
    };
  };

  XiaodaiB1.prototype.setSeed = function (seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    return this;
  };
  XiaodaiB1.prototype.setJump = function (p) {
    if (isFinite(Number(p))) this.jump = clamp01(p);
    return this;
  };
  XiaodaiB1.prototype.setPause = function (p) {
    if (isFinite(Number(p))) this.pause = clamp01(p);
    return this;
  };
  XiaodaiB1.prototype.setJumpMax = function (v) {
    if (isFinite(Number(v))) this.jumpMax = Math.max(0, Number(v));
    return this;
  };

  XiaodaiB1.prototype.destroy = function () {
    this.destroyed = true;
    if (this._timer != null) { this.clock.clearTimeout(this._timer); this._timer = null; }
    this.listeners = {};
    this.pending = null;
    if (this.el && this.el.style) this.el.style.backgroundImage = '';
  };

  return {
    XiaodaiB1: XiaodaiB1,
    classifyMessage: classifyMessage,
    THEMES: THEMES,
    STABLE: STABLE,
    TOP8: TOP8,
    VERSION: VERSION
  };
});
