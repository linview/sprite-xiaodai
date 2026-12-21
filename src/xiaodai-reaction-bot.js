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
