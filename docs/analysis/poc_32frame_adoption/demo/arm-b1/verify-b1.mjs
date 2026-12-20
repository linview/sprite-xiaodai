#!/usr/bin/env node
/*
 * verify-b1.mjs — B1 臂（JitterLoop 行为层）Node 断言
 * proposal: docs/analysis/research_32frame_adoption_v2.md
 *   覆盖：H4 机器可验部分（跳变落点 ∈ 稳定帧表、近相位幅度、无过渡帧）、
 *         H6（扰动参数：跳变/停顿频率 ≈ 配置概率、速率因子区间）、
 *         H10 保留项（mulberry32 同 seed 复现、事件协议、§9 同 tick 后写覆盖、
 *         top-8 边界切换零跳帧、destroy 停摆、persona.classifier 可插拔）。
 *
 * 运行：node docs/analysis/poc_32frame_adoption/demo/arm-b1/verify-b1.mjs
 * 判据：任一断言 FAIL → exit 1；全部 PASS → exit 0。
 *
 * 说明：fakeEl 仅为 { style: {} }（运行时只写 background-* 内联样式）；时钟为
 * 注入式 ManualClock，以 10ms tick 快进模拟时间（RUN1/3/7 各 60s）。
 * 构造函数会同步渲染帧 1（首个 frame 事件先于监听挂载，两次跑一致缺失，不影响对比）。
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { XiaodaiB1, THEMES, STABLE, TOP8, VERSION } = require('./xiaodai-b1.js');
const SF = JSON.parse(readFileSync(new URL('../../stable_frames.json', import.meta.url), 'utf8'));
const FRAME_COUNT = 32; /* 与 stable_frames.json frame.count 一致 */

/* ---------- 手动时钟：10ms tick 快进，定时器按到期时刻顺序触发 ---------- */
class ManualClock {
  constructor() { this.now = 0; this._id = 0; this._timers = new Map(); }
  setTimeout(fn, ms) {
    const id = ++this._id;
    this._timers.set(id, { at: this.now + Math.max(0, ms), fn });
    return id;
  }
  clearTimeout(id) { this._timers.delete(id); }
  advance(dt) {
    const end = this.now + dt;
    for (;;) {
      let bestId = null, bestAt = Infinity;
      for (const [id, tm] of this._timers) {
        if (tm.at <= end && tm.at < bestAt) { bestAt = tm.at; bestId = id; }
      }
      if (bestId == null) { this.now = end; return; }
      this.now = bestAt;
      const tm = this._timers.get(bestId);
      this._timers.delete(bestId);
      tm.fn();
    }
  }
}
function runFor(clock, ms, step = 10) {
  for (let done = 0; done < ms; done += step) clock.advance(Math.min(step, ms - done));
}

/* ---------- 场景搭建 ---------- */
function makeBot(opts) {
  const clock = new ManualClock();
  const el = { style: {} };
  const bot = new XiaodaiB1(el, { clock, ...opts });
  const events = [];
  for (const type of ['frame', 'jump', 'pause', 'emotion', 'reaction', 'error']) {
    bot.on(type, (p) => events.push({ t: clock.now, type, ...p }));
  }
  return { bot, clock, el, events };
}
const framesOf = (evts) => evts.filter(e => e.type === 'frame');
const jumpsOf = (evts) => evts.filter(e => e.type === 'jump');
const pausesOf = (evts) => evts.filter(e => e.type === 'pause');
/* 每个「到达」在同一时刻只渲染一次首帧（跳变/切换会在同一 t 追加第二帧） */
function arrivalsOf(evts) {
  const out = [], seen = new Set();
  for (const e of framesOf(evts)) {
    if (seen.has(e.t)) continue;
    seen.add(e.t);
    out.push(e);
  }
  return out;
}

console.log('== verify-b1：B1 臂 JitterLoop 断言（模拟时钟 10ms tick）==');

/* ---------- 场景跑批 ---------- */
const T60 = 60000, T20 = 20000, T30 = 30000, T15 = 15000;

/* RUN1 主统计跑：默认扰动（jump=0.25 / pause=0.15 / liveliness=1），waiting，60s */
const r1 = makeBot({ theme: 'waiting', seed: 424242 });
runFor(r1.clock, T60);

/* RUN2 纯顺序环播：jump=0 & pause=0，working，20s */
const r2 = makeBot({ theme: 'working', seed: 777, jump: 0, pause: 0 });
runFor(r2.clock, T20);

/* RUN3 复现跑：与 RUN1 完全同参，60s（断言 d 的对照） */
const r3 = makeBot({ theme: 'waiting', seed: 424242 });
runFor(r3.clock, T60);

/* RUN4 §9 排队语义：同 tick 双 request（confused → overwhelmed），answering，30s */
const r4 = makeBot({ theme: 'answering', seed: 1000 });
r4.bot.request({ emotion: 'confused' });
r4.bot.request({ emotion: 'overwhelmed' });
const pendingAfterDouble = r4.bot.getState().pending;
runFor(r4.clock, T30);

/* RUN5 识别 + 切换链：waiting → confused → working → overwhelmed → apologizing */
const r5 = makeBot({ theme: 'waiting', seed: 2000 });
runFor(r5.clock, 3000);
r5.bot.reactToMessage('这是什么意思？');
runFor(r5.clock, T15);
r5.bot.request({ emotion: 'working' });
runFor(r5.clock, T15);
r5.bot.reactToMessage('救命，急');
runFor(r5.clock, T15);
r5.bot.request({ emotion: 'apologizing' });
runFor(r5.clock, T15);

/* RUN6 setEmotion 立即切换 + destroy 停摆 */
const r6 = makeBot({ theme: 'waiting', seed: 3000 });
runFor(r6.clock, 2000);
const tBeforeSet = r6.clock.now;
const countBeforeSet = r6.events.length;
r6.bot.setEmotion('apologizing');
runFor(r6.clock, 2000);
const countBeforeDestroy = r6.events.length;
r6.bot.destroy();
runFor(r6.clock, 5000);

/* RUN7 异 seed（RNG 对 seed 敏感性），60s */
const r7 = makeBot({ theme: 'waiting', seed: 424243 });
runFor(r7.clock, T60);

/* RUN8 persona.classifier 覆盖识别 */
const r8 = makeBot({
  theme: 'waiting', seed: 4000,
  persona: { classifier: () => ({ emotion: 'overwhelmed', matched: 'custom', score: 9 }) }
});
r8.bot.reactToMessage('今天天气不错');
runFor(r8.clock, T15);

const allRuns = [r1, r2, r3, r4, r5, r6, r7, r8];
const simTotalMs = T60 + T20 + T60 + T30 + (3000 + T15 * 4) + 9000 + T60 + T15;

/* ---------- 断言 ---------- */
const results = [];
function check(id, name, ok, detail) {
  results.push(ok);
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${id}. ${name}` + (detail ? ` — ${detail}` : ''));
}

/* a. 顺序环播相邻帧差 = 1（含 32→1 环接） */
{
  const ph = framesOf(r2.events).map(f => f.phase);
  let wraps = 0, bad = 0;
  for (let i = 1; i < ph.length; i++) {
    if (ph[i - 1] === 32 && ph[i] === 1) wraps++;
    else if (ph[i] !== ph[i - 1] + 1) bad++;
  }
  check('a', '顺序环播相邻帧差=1（含 32→1 环接）', bad === 0 && wraps >= 2,
    `${ph.length} 帧，环接 ${wraps} 次，违规 ${bad} 处`);
}

/* b. 跳变落点 ∈ 稳定帧表 且幅度 ∈ [2,10]（32 帧环上的环距，跨 32↔1 环接同样成立） */
{
  const jumps = jumpsOf(r1.events);
  let bad = 0, wrapCuts = 0;
  for (const j of jumps) {
    if (!STABLE[j.theme].includes(j.to)) { bad++; continue; }
    const fwd = ((j.to - j.from + FRAME_COUNT - 1) % FRAME_COUNT) + 1; /* 前向环距 1..32 */
    const amp = Math.min(fwd, FRAME_COUNT - fwd);
    if (!(amp >= 2 && amp <= 10)) bad++;
    else if ((j.to < j.from && fwd <= 10) || (j.to > j.from && fwd >= FRAME_COUNT - 10)) {
      wrapCuts++; /* 落点越过 32↔1 环接（前向溢出 / 反向回绕） */
    }
  }
  check('b', '跳变落点全部 ∈ 稳定帧表且环距幅度 ∈ [2,10]', jumps.length > 0 && bad === 0,
    `${jumps.length} 次跳变（其中跨环接 ${wrapCuts} 次），违规 ${bad} 处`);
}

/* c. jump=0 & pause=0 → 无跳变无停顿 */
{
  const jumps = jumpsOf(r2.events), pauses = pausesOf(r2.events);
  check('c', 'jump=0 & pause=0 时无跳变无停顿',
    jumps.length === 0 && pauses.length === 0 && framesOf(r2.events).length > 100,
    `jump 事件 ${jumps.length} 个、pause 事件 ${pauses.length} 个、frame ${framesOf(r2.events).length} 个`);
}

/* d. 同 seed 两次跑：frame 序列与事件序列完全一致（RNG 复现） */
{
  const s1 = JSON.stringify(r1.events), s3 = JSON.stringify(r3.events);
  const f1 = framesOf(r1.events).map(f => `${f.theme}#${f.phase}`),
        f3 = framesOf(r3.events).map(f => `${f.theme}#${f.phase}`);
  const stateEqual = JSON.stringify(r1.bot.getState()) === JSON.stringify(r3.bot.getState());
  check('d', '同 seed 双跑 frame 序列与事件序列逐条一致',
    s1 === s3 && JSON.stringify(f1) === JSON.stringify(f3) && stateEqual,
    `事件 ${r1.events.length}/${r3.events.length} 条、帧 ${f1.length}/${f3.length}、终态一致=${stateEqual}`);
}

/* e. §9 同 tick 双 request：最终生效 overwhelmed，无 confused 中间切换 */
{
  const emotions = r4.events.filter(e => e.type === 'emotion');
  const confusedSeen = r4.events.some(e =>
    (e.type === 'emotion' && e.theme === 'confused') ||
    (e.type === 'frame' && e.theme === 'confused') ||
    (e.type === 'reaction' && e.emotion === 'confused'));
  const emoIdx = r4.events.findIndex(e => e.type === 'emotion');
  const windowFrames = r4.events.slice(0, emoIdx);
  const windowClean = windowFrames.every(e => e.type === 'frame' && e.theme === 'answering');
  check('e', '同 tick 双 request 最终生效 overwhelmed 且无 confused 中间切换',
    pendingAfterDouble === 'overwhelmed' && emotions.length === 1 &&
    emotions[0].theme === 'overwhelmed' && !confusedSeen && windowClean &&
    r4.bot.getState().emotion === 'overwhelmed',
    `pending(双写后)=${pendingAfterDouble}，emotion 事件 ${emotions.map(e => e.theme).join(',')}，` +
    `等待窗口 ${windowFrames.length} 帧纯 playing=${windowClean}，终态=${r4.bot.getState().emotion}`);
}

/* f. reactToMessage('这是什么意思？') → emotion 事件 confused */
{
  const reactions = r5.events.filter(e => e.type === 'reaction');
  const first = reactions[0];
  const emoConfused = r5.events.some(e => e.type === 'emotion' && e.theme === 'confused');
  check('f', `reactToMessage('这是什么意思？') → confused`,
    !!first && first.emotion === 'confused' && first.matched === '什么意思' && emoConfused,
    `reaction {emotion:${first && first.emotion}, matched:'${first && first.matched}'}，confused 切换=${emoConfused}`);
}

/* g. 切主题发生在 top-8 稳定帧上（切换前一帧 ∈ TOP8），切换后新主题从帧 1 起播 */
{
  const issues = [];
  let checked = 0;
  for (const run of [r4, r5]) {
    run.events.forEach((e, i) => {
      if (e.type !== 'emotion' || e.immediate) return;
      checked++;
      const prev = run.events[i - 1], next = run.events[i + 1];
      if (!prev || prev.type !== 'frame' || prev.theme === e.theme || !TOP8[prev.theme].includes(prev.phase)) {
        issues.push(`#${i} 切换前帧 ${prev ? `${prev.theme}#${prev.phase}` : '缺失'} 不在 top-8`);
      }
      if (!next || next.type !== 'frame' || next.phase !== 1 || next.theme !== e.theme) {
        issues.push(`#${i} 切换后未从 ${e.theme} 帧 1 起播`);
      }
    });
  }
  check('g', 'request/reactToMessage 切主题发生在 top-8 稳定帧边界且新主题帧 1 起播',
    checked >= 5 && issues.length === 0,
    `检查 ${checked} 次切换（RUN4 ×1 + RUN5 ×4），违规 ${issues.length}${issues.length ? '：' + issues.join('；') : ''}`);
}

/* h. 跳变 = 相位瞬移：frame(from) → jump → frame(to)，其余帧差恒 +1/环接（无过渡帧） */
{
  let lastFrame = null, pendingJump = null, bad = 0, cutOk = 0;
  for (const e of r1.events) {
    if (e.type === 'jump') { pendingJump = e; continue; }
    if (e.type !== 'frame') continue;
    if (lastFrame) {
      const seq = e.phase === lastFrame.phase + 1 || (lastFrame.phase === 32 && e.phase === 1);
      if (!seq) {
        if (pendingJump && pendingJump.from === lastFrame.phase && pendingJump.to === e.phase) cutOk++;
        else bad++;
      }
    }
    lastFrame = e;
    pendingJump = null;
  }
  const jumps = jumpsOf(r1.events);
  check('h', '跳变处两帧恰为 from→to 无过渡帧，非跳变处帧差恒 +1/环接',
    bad === 0 && cutOk === jumps.length,
    `${cutOk}/${jumps.length} 次瞬移对齐，异常 ${bad} 处`);
}

/* i. 凝视停顿仅落 top-8 帧，时长 ∈ [300,900]ms */
{
  const pauses = pausesOf(r1.events);
  let bad = 0;
  for (const p of pauses) {
    if (!TOP8[p.theme].includes(p.phase)) bad++;
    else if (!(p.duration >= 300 && p.duration <= 900)) bad++;
  }
  check('i', '凝视停顿仅发生在 top-8 稳定帧且时长 ∈ [300,900]ms',
    pauses.length > 0 && bad === 0,
    `${pauses.length} 次停顿，违规 ${bad} 处`);
}

/* j. 扰动频率与配置概率一致（H6 参数有效性） */
{
  const arrivals = arrivalsOf(r1.events);
  const jumps = jumpsOf(r1.events);
  const pauses = pausesOf(r1.events);
  const jumpedT = new Set(jumps.map(j => j.t));
  const top8Arrivals = arrivals.filter(a => TOP8[a.theme].includes(a.phase));
  const pauseEligible = top8Arrivals.filter(a => !jumpedT.has(a.t)).length;
  const jumpRate = jumps.length / arrivals.length;
  const pauseRate = pauses.length / Math.max(1, pauseEligible);
  const ok = jumps.length >= 30 && pauses.length >= 3 &&
    jumpRate >= 0.15 && jumpRate <= 0.35 &&
    pauseRate >= 0.05 && pauseRate <= 0.28;
  check('j', '跳变/停顿频率 ≈ 配置概率（p_jump=0.25、p_pause=0.15）', ok,
    `到达 ${arrivals.length} 次，跳变率 ${jumpRate.toFixed(3)}，top-8 可停顿到达 ${pauseEligible} 次，停顿率 ${pauseRate.toFixed(3)}`);
}

/* k. 速率因子 ∈ [0.92,1.08] 且轮间有变化 */
{
  const rates = framesOf(r1.events).map(f => f.rate);
  const rates2 = framesOf(r2.events).map(f => f.rate);
  const inRange = rs => rs.every(v => v >= 0.92 - 1e-9 && v <= 1.08 + 1e-9);
  const distinct = new Set(rates.map(v => Math.round(v * 1e6)));
  check('k', '每轮速率因子 ∈ [0.92,1.08] 且轮间有变化',
    inRange(rates) && inRange(rates2) && distinct.size >= 2,
    `RUN1 因子样本 ${rates.length} 个、去重 ${distinct.size} 种，区间合规=${inRange(rates) && inRange(rates2)}`);
}

/* l. 事件协议字段完整合法；版本号；getState 键集 */
{
  const INT = v => Number.isInteger(v);
  let bad = [];
  for (const run of allRuns) for (const e of run.events) {
    if (e.type === 'frame' &&
        !(THEMES.includes(e.theme) && INT(e.phase) && e.phase >= 1 && e.phase <= 32 && typeof e.rate === 'number')) bad.push(e);
    if (e.type === 'jump' &&
        !(THEMES.includes(e.theme) && INT(e.from) && INT(e.to) && e.from >= 1 && e.from <= 32 && e.to >= 1 && e.to <= 32)) bad.push(e);
    if (e.type === 'pause' &&
        !(THEMES.includes(e.theme) && INT(e.phase) && INT(e.duration) && e.duration > 0)) bad.push(e);
    if (e.type === 'emotion' && !(THEMES.includes(e.theme) && e.emotion === e.theme)) bad.push(e);
    if (e.type === 'reaction' &&
        !(typeof e.text === 'string' && THEMES.includes(e.emotion))) bad.push(e);
    if (e.type === 'error') bad.push(e);
  }
  const st = r1.bot.getState();
  const keys = Object.keys(st).sort().join(',');
  const ok = bad.length === 0 && st.version === '3.0.0-poc-b1' && VERSION === '3.0.0-poc-b1' &&
    keys === 'emotion,pending,phase,seed,version' && INT(st.phase);
  check('l', '事件协议字段合法、零 error 事件、版本号与 getState 键集正确', ok,
    `违规 ${bad.length} 条，version=${st.version}，getState 键=[${keys}]`);
}

/* m. 内嵌 TOP8/STABLE 与 stable_frames.json 独立派生一致 */
{
  const deriveTop8 = (stability) => stability
    .map((v, i) => ({ frame: i + 1, v }))
    .sort((a, b) => b.v - a.v || a.frame - b.frame)
    .slice(0, 8).map(x => x.frame);
  let bad = [];
  for (const t of THEMES) {
    if (JSON.stringify(deriveTop8(SF.themes[t].stability_by_frame)) !== JSON.stringify([...TOP8[t]])) {
      bad.push(`TOP8[${t}]`);
    }
    if (JSON.stringify(SF.themes[t].stable_frames) !== JSON.stringify([...STABLE[t]])) {
      bad.push(`STABLE[${t}]`);
    }
  }
  check('m', '内嵌 TOP8/STABLE 表与 stable_frames.json 独立派生一致', bad.length === 0,
    bad.length ? `不一致：${bad.join('、')}` : `6 主题 top-8 与稳定帧表全部核对一致`);
}

/* n. destroy 后定时器停摆，零新事件 */
{
  const grew = r6.events.length - countBeforeDestroy;
  check('n', 'destroy 后零新事件（定时器已清除）', grew === 0,
    `destroy 后快进 5000ms，新增事件 ${grew} 个`);
}

/* o. 异 seed 行为序列不同（RNG 对 seed 敏感） */
{
  const differ = JSON.stringify(r1.events) !== JSON.stringify(r7.events);
  check('o', '异 seed（424243 vs 424242）事件序列不同', differ,
    `RUN1 ${r1.events.length} 条 vs RUN7 ${r7.events.length} 条，序列相异=${differ}`);
}

/* p. setEmotion 立即切换：同 tick emotion 事件 + 帧 1 起播（视觉跳变语义保留） */
{
  const emoIdx = r6.events.slice(countBeforeSet).findIndex(e => e.type === 'emotion');
  const emo = emoIdx >= 0 ? r6.events[countBeforeSet + emoIdx] : null;
  const nextFrame = emo ? r6.events[countBeforeSet + emoIdx + 1] : null;
  const ok = !!emo && emo.immediate === true && emo.theme === 'apologizing' && emo.t === tBeforeSet &&
    !!nextFrame && nextFrame.type === 'frame' && nextFrame.phase === 1 && nextFrame.theme === 'apologizing';
  check('p', 'setEmotion 立即切换（同 tick 生效、帧 1 起播）', ok,
    `emotion@t=${emo ? emo.t : '无'}（调用时刻 t=${tBeforeSet}），下一帧 ${nextFrame ? nextFrame.theme + '#' + nextFrame.phase : '无'}`);
}

/* q. persona.classifier 覆盖默认规则识别 */
{
  const react = r8.events.filter(e => e.type === 'reaction')[0];
  const emo = r8.events.filter(e => e.type === 'emotion')[0];
  const ok = !!react && react.emotion === 'overwhelmed' && react.matched === 'custom' &&
    !!emo && emo.theme === 'overwhelmed' && r8.bot.getState().emotion === 'overwhelmed';
  check('q', 'persona.classifier 覆盖默认识别（默认规则不命中串 → 自定义 overwhelmed）', ok,
    `reaction {emotion:${react && react.emotion}, matched:'${react && react.matched}'} → emotion ${emo && emo.theme}`);
}

/* ---------- 汇总 ---------- */
const pass = results.filter(Boolean).length;
console.log('------');
console.log(`汇总：${pass}/${results.length} PASS，FAIL ${results.length - pass}（模拟时长合计 ${(simTotalMs / 1000).toFixed(1)}s）`);
process.exit(pass === results.length ? 0 : 1);
