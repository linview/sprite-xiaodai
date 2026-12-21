#!/usr/bin/env node
/* 运行时逻辑校验（Node，无第三方依赖）：node tests/verify.mjs
 * v3.1.0 守成 GIF 档断言面：bundle 导出、manifest 结构与素材路径、识别词表 57 场景
 * （45 存量 + 12 idle 待机）与守界反例、可插拔识别器、Preloader 预载协议、Bot 构造副作用
 * 与方法链、排队后写覆盖语义、destroy / error 路径。
 * （v2 帧驱动断言——46 短语 / CADENCE / RNG / 16 帧位模型 / bot 帧实跑——已随 v3 守成形态移除。）
 * 素材像素级校验见 tests/verify_assets.py。 */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

/* --- 极简断言 --- */
let failed = 0;
let passed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? '  → ' + detail : ''}`); }
}
function section(title) { console.log(`\n${title}`); }

/* --- 浏览器 API 桩 ---
 * Image 桩记录全部实例，测试手动触发 onload/onerror 模拟预载完成/失败。
 * 注意：各 bot/agent 的 Preloader 实例隔离、imageLog 全局共享——按「构造时刻切片」
 * 查找本次实例发起的预载 img（imgSince），避免命中上一段测试遗留的同名 src img。 */
const imageLog = [];
globalThis.Image = class {
  constructor() { imageLog.push(this); this._src = ''; this.style = {}; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
globalThis.document = { createElement() { return new globalThis.Image(); } };
const fakeEl = () => {
  const el = {
    style: {},
    _children: [],
    set innerHTML(v) { if (v === '') this._children.length = 0; },
    get innerHTML() { return this._children.length ? '<img>' : ''; },
    appendChild(c) { this._children.push(c); return c; }
  };
  return el;
};
const mark = () => imageLog.length;
/* 帧数档后缀：标准档 _32、idle-blank _16（与 manifest/FRAMES 声明一致） */
const gifSuffix = (theme) => (theme === 'idle-blank' ? '_16.gif' : '_32.gif');
const imgSince = (m, theme) => imageLog.slice(m).find((i) => i.src.endsWith(theme + gifSuffix(theme)));

const api = require(join(ROOT, 'xiaodai.js'));
const { manifest: M, XiaodaiAgent, XiaodaiReactionBot: Bot, classifyMessage, THEMES } = api;

section('1. bundle 导出');
check('导出 manifest / XiaodaiAgent / XiaodaiReactionBot / classifyMessage / THEMES',
  !!M && typeof XiaodaiAgent === 'function' && typeof Bot === 'function' &&
  typeof classifyMessage === 'function' && Array.isArray(THEMES) && THEMES.length === 10);
check('版本号 3.1.0（api.version 与 Bot.VERSION 两处一致）',
  api.version === '3.1.0' && Bot.VERSION === '3.1.0', `${api.version} / ${Bot.VERSION}`);
check('构造器静态属性挂载（classifyMessage / THEMES / VERSION）',
  Bot.classifyMessage === classifyMessage && Bot.THEMES === THEMES && Bot.VERSION === '3.1.0');
check('v2 帧驱动命名空间 Planner 已移除', api.Planner === undefined);

section('2. manifest 结构与素材路径');
check('主题数量 = 10（v3.1 守成 GIF 档：6 情绪 + 4 idle 待机）', M.themes.length === 10, String(M.themes.length));
check('manifest.version = 3.1.0 与 build 对齐', M.version === '3.1.0', M.version);
const themesOk = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed',
  'idle', 'idle-sleepy', 'idle-curious', 'idle-blank']
  .every((id) => M.themes.some((t) => t.id === id));
check('10 个主题齐全（6 情绪 + 4 idle）', themesOk);
/* 帧数档期望表：标准档 32 / 6.4fps / 5s；idle-blank 例外 16 / 8fps / 2s */
const EXPECTED = { 32: { fps: 6.4, ms: 5000 }, 16: { fps: 8, ms: 2000 } };
let missing = [];
let structBad = [];
for (const t of M.themes) {
  if (!existsSync(join(ROOT, t.gif))) missing.push(`${t.id}:${t.gif}`);
  if (t.webp_archive && !existsSync(join(ROOT, t.webp_archive))) missing.push(`${t.id}:${t.webp_archive}`);
  const v = EXPECTED[t.frame_count];
  if (!v || t.fps !== v.fps || t.total_ms !== v.ms || t.loop !== true) {
    structBad.push(`${t.id}:frame_meta`);
  }
  if (!/^[a-z-]+\/[a-z-]+_(32|16)\.gif$/.test(t.gif)) structBad.push(`${t.id}:gif_naming`);
}
check('全部 GIF 交付素材在库；声明 webp_archive 的主题留档在库（idle 无留档不强制）',
  missing.length === 0, missing.slice(0, 3).join(', '));
check('帧元数据按档自洽（32→6.4fps/5s、16→8fps/2s / loop）且 GIF 命名符合 {theme}_{frames}.gif 约定',
  structBad.length === 0, structBad.slice(0, 3).join(', '));
check('manifest.frame 全局段 = 标准档 32 帧 320×364',
  M.frame.count === 32 && M.frame.width === 320 && M.frame.height === 364);

section('3. 识别词表：57 场景全命中（design v3.0 §3.2 定稿 + v3.1 idle 待机扩充）');
const SCENES = [
  /* apologizing ×7 */
  ['抱歉，我刚才答错了', 'apologizing'], ['对不起，是我的失误', 'apologizing'],
  ['不好意思，打扰了', 'apologizing'], ['我错了，这锅我背', 'apologizing'],
  ['这块代码我搞错了', 'apologizing'], ['sorry, my bad', 'apologizing'],
  ['弄错了，改一下', 'apologizing'],
  /* overwhelmed ×8 */
  ['太崩溃了，救命', 'overwhelmed'], ['忙死了，别催', 'overwhelmed'],
  ['扛不住了，要疯', 'overwhelmed'], ['累死了，想辞职', 'overwhelmed'],
  ['事情太多干不完', 'overwhelmed'], ['加班到 996，心态崩', 'overwhelmed'],
  ['头大，搞不定', 'overwhelmed'], ['burnout, exhausted and swamped', 'overwhelmed'],
  /* confused ×8 */
  ['这是什么意思？', 'confused'], ['咋回事，没看懂', 'confused'],
  ['为什么会这样', 'confused'], ['如何使用这个接口', 'confused'],
  ['啥情况，不明白', 'confused'], ['how does this work', 'confused'],
  ['没听懂，费解', 'confused'], ['这个逻辑很奇怪', 'confused'],
  /* working ×8 */
  ['帮我写一个文件', 'working'], ['帮我部署一下', 'working'],
  ['修一下这个 bug', 'working'], ['把数据导出，统计一下', 'working'],
  ['优化一下这段代码', 'working'], ['跑一下测试，看下日志', 'working'],
  ['commit and push to build', 'working'], ['需求文档在哪', 'working'],
  /* answering ×7 */
  ['你好，请介绍一下', 'answering'], ['请问这个怎么理解', 'answering'],
  ['给我讲讲这个方案', 'answering'], ['咨询一下价格', 'answering'],
  ['explain this to me', 'answering'], ['总结一下刚才的讨论', 'answering'],
  ['hello, tell me about it', 'answering'],
  /* waiting ×7（显式待机词） */
  ['稍等，我先这样', 'waiting'], ['等一下，我马上回来', 'waiting'],
  ['今天没事了，就这样吧', 'waiting'], ['先到这，下班休息', 'waiting'],
  ['待机即可', 'waiting'], ['暂停一下手里的活', 'waiting'],
  ['不用了，就这样了', 'waiting'],
  /* idle-sleepy ×3（v3.1 待机·困倦：打盹/哈欠类温和词；「困了/困死」维持 overwhelmed 契约） */
  ['打了个哈欠', 'idle-sleepy'], ['有点犯困，想打个盹', 'idle-sleepy'],
  ['午睡起来还是无精打采', 'idle-sleepy'],
  /* idle-curious ×3（v3.1 待机·好奇张望） */
  ['好奇你在看什么', 'idle-curious'], ['瞅瞅你在干嘛', 'idle-curious'],
  ['探头看看那是什么', 'idle-curious'],
  /* idle-blank ×3（v3.1 待机·发呆放空） */
  ['一直发呆', 'idle-blank'], ['走神了，大脑空白', 'idle-blank'],
  ['让我放空一会儿', 'idle-blank'],
  /* idle ×3（v3.1 待机·俏皮/无聊；「没事做」词长优先于 waiting「没事」） */
  ['好无聊啊', 'idle'], ['没事做，打发时间', 'idle'],
  ['闲得闷得慌，陪我玩', 'idle']
];
check('场景样本数 = 57（45 存量 + 12 idle）', SCENES.length === 57, String(SCENES.length));
let clsBad = [];
for (const [text, want] of SCENES) {
  const got = classifyMessage(text);
  if (got.emotion !== want) clsBad.push(`${text}→${got.emotion}(${want} 期望)`);
}
check('57 场景全部命中预期情绪', clsBad.length === 0, clsBad.slice(0, 4).join(', '));
check('空串 / 纯空白 → waiting 兜底（score 0）',
  classifyMessage('').emotion === 'waiting' && classifyMessage('').score === 0 &&
  classifyMessage('   ').emotion === 'waiting');

section('4. 守界反例：高危单字不误抢');
/* 高危单字（错/累/烦/难/忙/困/急）刻意不收——防「不错/累加/麻烦/好难/帮忙/困难/别急」误报
 * （ISSUE-20261220-001 D1：「急」曾裸收致「不急，慢慢来」落崩溃中，已删词组化）；
   含工作词的句子落 working 是正确归类，断言的是不误抢 overwhelmed/apologizing。
   v3.1 idle 守界：「不困/睡不着」否定语境不落 idle-sleepy（「困」单字不收、
   「睡一会/想睡」词组与否定形不连续匹配）。 */
const GUARD = [
  ['今天天气不错', 'waiting'], ['累加一下数据', 'working'], ['帮个忙呗', 'waiting'],
  ['好难啊，怎么办', 'confused'], ['麻烦你传个文件', 'working'], ['困难户的认定标准', 'waiting'],
  ['不急，慢慢来', 'waiting'], ['别急，文件马上处理好', 'working'],
  ['不困，继续改一下这个 bug', 'working'], ['睡不着，失眠了', 'waiting']
];
let guardBad = [];
for (const [text, want] of GUARD) {
  const got = classifyMessage(text);
  if (got.emotion !== want) guardBad.push(`${text}→${got.emotion}(${want} 期望)`);
}
check('守界反例 10 条全部不误抢', guardBad.length === 0, guardBad.join(', '));
check('急迫词组化后「急死了」仍可达 overwhelmed', classifyMessage('急死了，快点交').emotion === 'overwhelmed');
check('位次权重生效：道歉位次高于工作（「弄错了，改一下」落 apologizing 而非 working）',
  classifyMessage('弄错了，改一下').emotion === 'apologizing');
check('存量困倦契约：强负面「困了」仍落 overwhelmed（idle-sleepy 只收温和打盹词）',
  classifyMessage('困了').emotion === 'overwhelmed');
check('idle 位次低于 answering：「陪我聊聊」落 answering（对话请求优先于待机）',
  classifyMessage('陪我聊聊').emotion === 'answering');
check('idle 词长优先于 waiting：「没事做」落 idle 而非 waiting「没事」',
  classifyMessage('没事做').emotion === 'idle');

section('5. 可插拔识别器');
check('options.classifier 整体覆盖生效',
  classifyMessage('随便什么', () => ({ emotion: 'overwhelmed', matched: 'x', score: 9 })).emotion === 'overwhelmed');
check('自定义 classifier 透传 matched / score',
  classifyMessage('随便什么', () => ({ emotion: 'overwhelmed', matched: 'x', score: 9 })).matched === 'x');
check('自定义 classifier 返回非法主题 → waiting 兜底',
  classifyMessage('随便什么', () => ({ emotion: 'happy' })).emotion === 'waiting');
check('THEMES 基础主题表完整（10 主题）',
  THEMES.join(',') === 'waiting,working,answering,confused,apologizing,overwhelmed,idle,idle-sleepy,idle-curious,idle-blank');

section('6. Preloader 预载协议（Node 桩：手动触发 onload）');
{
  const m0 = mark();
  const agent = new XiaodaiAgent(fakeEl(), { basePath: 'gif/', theme: 'waiting' });
  const p = agent.preloader;
  check('素材寻址约定 {basePath}{theme}_{frames}.gif（标准档 _32 / idle-blank _16）',
    p.path('waiting') === 'gif/waiting_32.gif' && p.path('idle') === 'gif/idle_32.gif' &&
    p.path('idle-blank') === 'gif/idle-blank_16.gif', p.path('idle-blank'));
  check('构造即发起当前主题预载（切片内恰 1 个 waiting img）',
    !!imgSince(m0, 'waiting') && imgSince(m0, 'waiting').src === 'gif/waiting_32.gif');
  let fired = 0;
  p.ready('waiting', () => fired++);   /* loading 中：回调排队（构造回调 + 本回调） */
  check('预载中重复 ready → 回调排队且不重复加载',
    fired === 0 && p.loading.waiting.length === 2 &&
    imageLog.slice(m0).filter((i) => i.src.endsWith('waiting_32.gif')).length === 1);
  imgSince(m0, 'waiting').onload();
  check('onload 后回调全量触发、缓存就绪', fired === 1 && !!p.cache.waiting);
  p.ready('waiting', () => fired++);   /* 缓存命中 → 同步回调 */
  check('缓存命中 → 后续 ready 同步回调', fired === 2);
  /* warmup：其余 9 主题排队预载，逐个 onload 后回调 */
  let warmed = false;
  p.warmup(() => { warmed = true; });
  for (const t of THEMES) {
    const img = imgSince(m0, t);
    if (img && !p.cache[t]) img.onload();
  }
  check('warmup 全主题暖机完成回调', warmed);
  agent.destroy();
}

section('7. Bot 构造副作用与方法链');
{
  const m1 = mark();
  const el = fakeEl();
  const bot = new Bot(el, { basePath: 'gif/', theme: 'answering' });
  check('构造副作用：容器 320×364 inline-block',
    el.style.width === '320px' && el.style.height === '364px' && el.style.display === 'inline-block');
  check('构造内部驱动一个 Agent（GIF 直挂 img 已入容器）', el._children.length === 1 && !!imgSince(m1, 'answering'));
  check('v2 独有 options（liveliness/speed/seed/cadence/layer/autoplay）宽容吸收不报错',
    (() => { new Bot(fakeEl(), { theme: 'waiting', liveliness: 0.8, speed: 0.3, seed: 42, cadence: {}, layer: 'alpha', autoplay: true }); return true; })());
  imgSince(m1, 'answering').onload();
  const st = bot.getState();
  check('getState 快照键集 { version, emotion, pending }',
    Object.keys(st).sort().join(',') === 'emotion,pending,version' && st.version === '3.1.0' &&
    st.emotion === 'answering' && st.pending === null);
  let hit = 0;
  const fn = () => hit++;
  check('on / off 链式返回 this', bot.on('emotion', fn) === bot && bot.off('emotion', fn) === bot);
  bot.on('emotion', fn);
  bot.request({ emotion: 'answering' });   /* 同主题：同步 emit 直发 */
  check('request 同主题：同步 emit emotion 直发', hit === 1);
  bot.off('emotion', fn);
  bot.request({ emotion: 'answering' });
  check('off 移除监听后不再触发', hit === 1);
  bot.destroy();
}

section('8. 排队语义：预载中后写覆盖（issue #2 回归语义延续）');
{
  const m2 = mark();
  const bot = new Bot(fakeEl(), { basePath: 'gif/', theme: 'answering' });
  imgSince(m2, 'answering').onload();   /* 消化构造期预载 */
  const emos = [];
  bot.on('emotion', (e) => emos.push(e.theme));
  bot.request({ emotion: 'confused' });     /* 排队：pending = confused，发起预载 */
  bot.request({ emotion: 'overwhelmed' });  /* 同 tick 双写：pending 被覆盖 */
  check('同 tick 双写后 pending 只保留最后一个', bot.getState().pending === 'overwhelmed');
  imgSince(m2, 'confused').onload();        /* 先完成的旧目标：不得落地 */
  check('被覆盖目标预载完成 → 不产生中间切换', emos.length === 0);
  imgSince(m2, 'overwhelmed').onload();     /* 最新目标落地 */
  check('最新目标落地：emotion 事件 overwhelmed 且状态一致',
    emos.length === 1 && emos[0] === 'overwhelmed' && bot.getState().emotion === 'overwhelmed' &&
    bot.getState().pending === null);
  bot.destroy();
}
{
  /* reactToMessage 链：识别 → 排队 → 落地；reaction 事件载荷字段 */
  const m3 = mark();
  const bot = new Bot(fakeEl(), { basePath: 'gif/', theme: 'waiting' });
  imgSince(m3, 'waiting').onload();
  const reactions = [];
  bot.on('reaction', (e) => reactions.push(e));
  const result = bot.reactToMessage('这是什么意思？');
  const r = reactions[0];
  check('reactToMessage 返回识别结果 { emotion, matched, score, from }（§4.3 四键契约）',
    result.emotion === 'confused' && result.matched === '什么意思' && result.score > 0 &&
    result.from === 'waiting');
  check('reaction 事件载荷字段完整（text/emotion/matched/score/from）',
    !!r && r.text === '这是什么意思？' && r.emotion === 'confused' && r.matched === '什么意思' &&
    r.score === result.score && r.from === 'waiting');
  imgSince(m3, 'confused').onload();
  check('识别后主题切换落地（confused）', bot.getState().emotion === 'confused');
  /* persona.classifier 构造入口 */
  const m4 = mark();
  const bot2 = new Bot(fakeEl(), { basePath: 'gif/', theme: 'waiting', persona: { classifier: () => ({ emotion: 'overwhelmed', matched: 'custom', score: 9 }) } });
  imgSince(m4, 'waiting').onload();
  const r2 = bot2.reactToMessage('今天天气不错');
  check('persona.classifier 构造入口覆盖默认识别', r2.emotion === 'overwhelmed' && r2.matched === 'custom');
  bot.destroy();
  bot2.destroy();
}

section('9. destroy 与 error 路径');
{
  const m5 = mark();
  const el = fakeEl();
  const bot = new Bot(el, { basePath: 'gif/', theme: 'waiting' });
  const errors = [];
  const emos = [];
  bot.on('error', (e) => errors.push(e));
  bot.on('emotion', (e) => emos.push(e.theme));
  bot.request({ emotion: 'working' });
  imgSince(m5, 'working').onerror();   /* 预载失败 */
  check('素材预载失败 → error 事件且 pending 清空、主题不变',
    errors.length === 1 && bot.getState().pending === null && bot.getState().emotion === 'waiting');
  bot.request({ emotion: 'working' });   /* loading 槽已失败清空，重新发起 */
  const errCount = errors.length;
  const emoCount = emos.length;
  bot.destroy();
  imgSince(m5, 'working').onload();   /* destroy 后挂起回调不得落地 */
  check('destroy 后挂起预载完成 → 零事件零落地且容器已清空',
    errors.length === errCount && emos.length === emoCount && el.innerHTML === '');
}

console.log(`\n${failed === 0 ? 'ALL PASS' : 'FAILED'}  passed=${passed} failed=${failed}`);
process.exit(failed === 0 ? 0 : 1);
