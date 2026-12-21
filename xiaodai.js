/*!
 * xiaodai.js v3.1.0 — magic-xiaodai 情绪 sprite + Reaction Bot
 * 单文件 · 零依赖 · 浏览器全局 / CommonJS 双模式
 *
 * 内含三部分：
 *   1. XIAODAI_MANIFEST      资源清单（v3 守成 GIF 档：6 主题 {theme}_32.gif 直挂）
 *   2. XiaodaiAgent          GIF 直挂播放组件（预载缓存 + 原子换 src，无帧驱动逻辑）
 *   3. XiaodaiReactionBot     响应层编排：情绪识别 + 预载排队 + 事件协议 + 可插拔识别器
 *
 * 素材按约定寻址：{basePath}{theme}_32.gif（320×364，5 秒循环自播）
 *
 * 浏览器：
 *   <script src="xiaodai.js"></script>
 *   const bot = new XiaodaiReactionBot(document.getElementById('avatar'), { basePath: 'gif/', theme: 'answering' });
 *   bot.reactToMessage('这是什么意思？');
 *
 * CommonJS / Node：
 *   const { XiaodaiReactionBot, classifyMessage, THEMES, manifest } = require('./xiaodai.js');
 *
 * v2 帧驱动 API（Planner / playPhrase / cadence / liveliness / seed…）在 v3 不存在，
 * 见 docs/design/system_architecture_v3.0.md §4。
 *
 * 本文件由 tools/build.mjs 生成，请改 src/ 下的源码后重新构建。
 */
(function (root, __nodeModule) {
  var window = root;              /* 供内部模块探测全局对象（Node 下为 globalThis） */
  var __shim = { exports: {} };
  var module = __shim;            /* CommonJS shim：三个模块各自写入 shim，互不覆盖 */

  /* ================= 1/3 资源清单（来自 manifest.json） ================= */
  root.XIAODAI_MANIFEST = {"name":"magic-xiaodai emotion sprites","version":"3.1.0","source":"magic-xiaodai.png","character_lock":"同一角色：深棕长直发 / 白色针织开衫 + 白衬衫领 / 写实柔光半身像","delivery":"v3.1.0 守成 GIF 档（design v3.0 §5 + v3.1 增补）：10 主题（6 情绪 + 4 idle 待机）{theme}_{frames}.gif 直挂自播 + 响应层工程化（预载零闪白 / 排队语义 / 事件协议 / 可插拔识别器）","frame":{"width":320,"height":364,"count":32,"note":"标准档 32 帧 / 5s / 6.4fps；例外 idle-blank 16 帧 / 2s / 8fps（125ms·帧⁻¹，变化少降帧率，帧数以各 theme 声明为准）","layout":"video-sample-32（留档 sheet 为 2 行 × 16 列，5120×728）","unit":"px","format":"GIF（交付档）/ WebP（留档）","archive_sheet_width":5120,"archive_sheet_height":728},"usage":{"delivery":"gif/<id>_<frames>.gif：320×364 直挂（<img> 自播），标准档 5 秒循环（idle-blank 2 秒），运行时预载完成后原子切换，零闪白","runtime":"xiaodai.js：浏览器全局直挂 XiaodaiAgent / XiaodaiReactionBot（classifyMessage / THEMES / VERSION 挂构造器静态属性）；Node require 得命名空间 { XiaodaiAgent, XiaodaiReactionBot, classifyMessage, THEMES }","assets_convention":"素材按 {basePath}{theme}_{frame_count}.gif 约定寻址（标准档 _32、idle-blank _16），basePath 指向素材目录（如 'gif/'）；无需逐主题配置路径","classifier":"内置中英文规则情绪识别（design v3.0 §3.2 词表定稿），可经 options.classifier / options.persona.classifier 整体替换","archive_note":"v2 8/16 帧 PNG sheet 素材与素材管线已随 2026-12-21 仓库精简移除（含历史重写）；本版 32 帧 WebP 留档（webp_archive 字段）保留库内作校验门禁依赖；v2 定版交付物见 GitHub Release v2.0.0 / v2.0.1 附件"},"themes":[{"id":"waiting","label":"等待中","en":"Waiting","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/waiting_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/waiting_32_stable.webp"},{"id":"working","label":"工作中","en":"Working","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/working_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/working_32_stable.webp"},{"id":"answering","label":"问答中","en":"Answering","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/answering_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/answering_32_stable.webp"},{"id":"confused","label":"疑惑中","en":"Confused","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/confused_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/confused_32_stable.webp"},{"id":"apologizing","label":"抱歉ing","en":"Apologizing","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/apologizing_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/apologizing_32_stable.webp"},{"id":"overwhelmed","label":"崩溃中","en":"Overwhelmed","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/overwhelmed_32.gif","webp_archive":"docs/analysis/poc_32frame_adoption/assets/sheets/overwhelmed_32_stable.webp"},{"id":"idle","label":"待机中·俏皮","en":"Idle (Playful)","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/idle_32.gif"},{"id":"idle-sleepy","label":"待机中·困倦","en":"Idle (Sleepy)","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/idle-sleepy_32.gif"},{"id":"idle-curious","label":"待机中·好奇","en":"Idle (Curious)","frame_count":32,"fps":6.4,"loop":true,"total_ms":5000,"gif":"gif/idle-curious_32.gif"},{"id":"idle-blank","label":"待机中·发呆","en":"Idle (Blank)","frame_count":16,"fps":8,"loop":true,"total_ms":2000,"gif":"gif/idle-blank_16.gif"}]};

  /* ================= 2/3 XiaodaiAgent（src/xiaodai-agent.js） ================= */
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

  /* ================= 3/3 XiaodaiReactionBot（src/xiaodai-reaction-bot.js） ================= */
/* magic-xiaodai Reaction Bot 编排器（v3.0.0 守成 GIF 档）
 * 移植自 POC 守成出口运行时（docs/analysis/poc_32frame_adoption/demo/arm-fallback/xiaodai-fallback.js，已双端验证；蓝本目录已随 STORY-1-02 POC 清理退役，git 历史可溯）。
 *
 * 交付面（守成）：GIF 自循环体现情绪主题 + 响应层工程化。
 *   - 内部驱动一个 XiaodaiAgent（GIF 直挂），预载完成度检测 + 切换不闪白 + 事件协议 + 可插拔识别器
 *   - frame / phrase / liveliness / seed / speed / cadence 等帧驱动 API 不存在（行为层未接入）
 *   - v2 options 基线兼容：basePath / theme / persona.classifier 语义保留；
 *     liveliness / speed / seed / cadence / layer / autoplay 等帧驱动配置宽容吸收（静默忽略）
 *
 * const bot = new XiaodaiReactionBot(document.getElementById('avatar'), { basePath: 'gif/', theme: 'answering' });
 * bot.reactToMessage('这是什么意思？');   // 识别情绪 → 预载完成原子切主题
 * bot.on('reaction', e => console.log(e.emotion, e.matched));
 * bot.preloader.ready('working', () => {});   // 暖机：预载完成后切换零闪白
 *
 * CommonJS / Node：
 *   const { XiaodaiReactionBot, classifyMessage, THEMES, VERSION } = require('./xiaodai-reaction-bot.js');
 */
(function (global) {
  'use strict';

  var THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed',
    'idle', 'idle-sleepy', 'idle-curious', 'idle-blank'];
  var VERSION = '3.1.0';

  /* 中英文规则词表（design v3.0 §3.2 定稿 + v3.1 idle 待机扩充）：
     6 情绪主题 = v0.3.0 定稿（round-2 全主题增强、overwhelmed 冻结 POC 扩充版、waiting 显式待机词兜底）；
     v3.1 增补 4 个 idle 待机主题（素材包 v3.0.0-v5），位次插在 answering 与 waiting 之间。
     评分 = 匹配词长 + 位次权重（rules 位次：apologizing > overwhelmed > confused > working > answering
     > idle-sleepy > idle-curious > idle-blank > idle > waiting）。
     「困了/困死/想睡/没睡」等强负面困倦词维持 overwhelmed（存量实测契约不動）；
     idle-sleepy 只收打盹/哈欠类温和待机词。persona.classifier / options.classifier 可整体覆盖。
     高危单字（错/累/烦/难/忙/困）刻意不收，防「累加/麻烦/好难/帮忙/困难/忙里偷闲」「不困」误报。 */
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
      { emotion: 'overwhelmed', re: /(崩溃|崩了|受不了|受不了了|太累|好累|心累|累死|累趴|疲惫|乏力|压力|顶不住|扛不住|撑不住|绷不住|紧急|急死|急疯|炸了|救命|别催|无语|服了|麻了|裂开|破防|无奈|唉|叹气|难搞|搞不定|没辙|没办法了|摆烂|躺平|不想干|不想上班|干不动|干不完|想辞职|烦死|好烦|太烦|烦躁|心塞|心态崩|忙死|忙疯|忙翻|太忙|忙不过来|一堆事|事情太多|活太多|困死|困了|困得|没睡|想睡|要疯|快疯|疯了|头大|头秃|发愁|愁死|内卷|卷不动|加班|996|心力交瘁|精疲力尽|吃不消|burnout|exhausted|swamped|urgent|asap|stressed|overwhelm)/i },
      { emotion: 'confused', re: /(\?|？|不懂|不明白|没明白|没听懂|没懂|没看懂|看不懂|搞不懂|搞不明白|咋|啥|啥意思|啥情况|什么意思|什么情况|什么鬼|什么玩意|疑惑|纳闷|费解|疑问|奇怪|什么叫|为什么|为何|如何|怎么回事|怎么弄|怎么用|怎么办|怎么搞|怎么回|what|why|how|confus|unclear)/i },
      { emotion: 'working', re: /(代码|文件|文档|表格|需求|数据|bug|fix|上线|迭代|测试|优化|重构|联调|评审|review|合并|提测|跟进|翻译|搜一下|找一下|查一下|看一下|看下|过一下|统计|记录|归档|备份|导出|导入|配置|环境|服务|接口|日志|安装|升级|更新|发版|提交|commit|push|重启|启动|运行|生成|处理|执行|分析|汇总|写入|任务|工作|跑一下|改一下|修一下|调一下|检查|部署|发布|打包|整理|排期|推进|code|file|run|build|analyz|task)/i },
      { emotion: 'answering', re: /(你好|请问|介绍|解释|回答|告诉我|帮我|怎么理解|说说|讲讲|聊聊|讲解|说明|咨询|问一下|问个|问下|总结一下|怎么说|科普|hello|hi |explain|answer|tell me)/i },
      { emotion: 'idle-sleepy', re: /(打哈欠|哈欠|打盹|瞌睡|犯困|午睡|补觉|眯一会|眯一会儿|睡一会|睡一会儿|伸懒腰|无精打采|打不起精神|sleepy|yawn|drowsy|doze)/i },
      { emotion: 'idle-curious', re: /(好奇|张望|瞅瞅|瞧一瞧|东看看|西看看|看了看四周|探头|探脑袋|这是什么|那是什么|curious|look around|peek)/i },
      { emotion: 'idle-blank', re: /(发呆|放空|出神|走神|神游|愣住|呆住|大脑空白|呆呆|愣愣|zone out|space out|daze)/i },
      { emotion: 'idle', re: /(无聊|好闲|闲得|没事做|打发时间|解解闷|闷得慌|陪我玩|跟我玩|聊聊天|bored|boring|kill time)/i },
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

  function XiaodaiReactionBot(el, options) {
    var self = this;
    if (!el) throw new Error('XiaodaiReactionBot: 缺少挂载元素');
    this.opt = options || {};
    this.basePath = this.opt.basePath || './';
    this.listeners = {};
    this.destroyed = false;
    this.pending = null;      /* { emotion } 预载完成前挂起的目标 */
    this.emotion = baseOf(this.opt.theme || 'waiting');
    this.classifier = (this.opt.persona && this.opt.persona.classifier) || this.opt.classifier || null;
    /* manifest 可选（GIF 档按约定寻址，不依赖清单） */
    this.manifest = this.opt.manifest || global.XIAODAI_MANIFEST || null;

    var Agent = global.XiaodaiAgent;
    if (typeof Agent !== 'function') {
      throw new Error('XiaodaiReactionBot: 缺少 XiaodaiAgent（请先加载 xiaodai-agent.js，或使用单文件 xiaodai.js）');
    }
    this.agent = new Agent(el, {
      basePath: this.basePath,
      theme: this.emotion,
      manifest: this.manifest
    });
    this.preloader = this.agent.preloader;   /* 暖机接口：preloader.ready / preloader.warmup */

    /* Agent 层素材加载失败透传（构造期首主题预载在 Agent 内发起） */
    this.agent.on('error', function (e) { self._emit('error', e); });
  }

  XiaodaiReactionBot.prototype._emit = function (evt, payload) {
    var arr = this.listeners[evt] || [];
    for (var i = 0; i < arr.length; i++) {
      try { arr[i](payload); } catch (e) { /* 用户回调异常不中断 */ }
    }
  };

  XiaodaiReactionBot.prototype.on = function (evt, fn) {
    (this.listeners[evt] = this.listeners[evt] || []).push(fn);
    return this;
  };

  XiaodaiReactionBot.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt] || [];
    var i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
    return this;
  };

  /* 切主题：预载完成后原子切换。预载中再收到新 request 以后写为准（排队语义）。 */
  XiaodaiReactionBot.prototype.request = function (opts) {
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
      /* 后写覆盖：仅最新目标落地 */
      if (!self.pending || self.pending.emotion !== target) return;
      self.pending = null;
      self.emotion = target;
      self.agent.setEmotion(target);   /* cache 已命中：同步原子换 src */
      self._emit('emotion', { theme: target, emotion: target, matched: '' });
    });
    return this;
  };

  XiaodaiReactionBot.prototype.setEmotion = function (emotion) {
    return this.request({ emotion: emotion });
  };

  XiaodaiReactionBot.prototype.reactToMessage = function (text) {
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
    result.from = from;   /* §4.3 契约：返回值含切换前主题 */
    return result;
  };

  XiaodaiReactionBot.prototype.getState = function () {
    return {
      version: VERSION,
      emotion: this.emotion,
      pending: this.pending ? this.pending.emotion : null
    };
  };

  XiaodaiReactionBot.prototype.destroy = function () {
    this.destroyed = true;
    if (this.agent) this.agent.destroy();
    this.listeners = {};
    this.pending = null;
    return this;
  };

  /* 辅助 API 挂构造器静态属性（浏览器全局直挂形态，与主包 UMD 一致） */
  XiaodaiReactionBot.classifyMessage = classifyMessage;
  XiaodaiReactionBot.THEMES = THEMES;
  XiaodaiReactionBot.VERSION = VERSION;

  global.XiaodaiReactionBot = XiaodaiReactionBot;
  if (typeof module !== 'undefined' && module.exports) {
    /* Node：导出命名空间（单文件 xiaodai.js 由 build.mjs 聚合导出） */
    module.exports = {
      XiaodaiReactionBot: XiaodaiReactionBot,
      classifyMessage: classifyMessage,
      THEMES: THEMES,
      VERSION: VERSION
    };
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));

  /* ================= 聚合导出 ================= */
  var api = {
    version: '3.1.0',
    manifest: root.XIAODAI_MANIFEST,
    XiaodaiAgent: root.XiaodaiAgent,
    XiaodaiReactionBot: root.XiaodaiReactionBot,
    classifyMessage: root.XiaodaiReactionBot && root.XiaodaiReactionBot.classifyMessage,
    THEMES: root.XiaodaiReactionBot && root.XiaodaiReactionBot.THEMES,
    createAgent: function (el, options) { return new root.XiaodaiAgent(el, options); },
    createBot: function (el, options) { return new root.XiaodaiReactionBot(el, options); }
  };
  root.Xiaodai = api;
  if (__nodeModule) __nodeModule.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this),
  typeof module !== 'undefined' && module.exports ? module : null);
