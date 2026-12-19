#!/usr/bin/env node
/* 运行时逻辑校验（Node，无第三方依赖）：node tests/verify.mjs
 * 覆盖：bundle 导出、manifest 结构与资源路径、16 帧帧位模型、短语帧序连续性、
 *       顿挫倍率区间、情绪识别样例、RNG 可复现性、bot 真实运行时的相邻帧约束。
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

/* --- 浏览器 API 桩：让 bot 能在 Node 里真实跑起来 --- */
globalThis.Image = class { set src(v) { this._src = v; } get src() { return this._src; } };
const fakeEl = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} } });

const api = require(join(ROOT, 'xiaodai.js'));
const { manifest: M, XiaodaiAgent, XiaodaiReactionBot, Planner: P } = api;

section('1. bundle 导出');
check('导出 manifest / XiaodaiAgent / XiaodaiReactionBot / Planner',
  !!M && typeof XiaodaiAgent === 'function' && typeof XiaodaiReactionBot === 'function' && !!P);
check('版本号存在', typeof api.version === 'string' && api.version.length > 0, api.version);

section('2. manifest 结构与资源路径');
check('主题数量 = 12（6×8 帧 + 6×16 帧）', M.themes.length === 12, String(M.themes.length));
const bases = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed'];
check('6 个基础主题齐全', bases.every((b) => M.themes.some((t) => t.id === b) && M.themes.some((t) => t.id === b + '_16')));
let missing = [];
let optionalMissing = [];
let structOk = true;
for (const t of M.themes) {
  /* sheet 是运行时必需；单帧图与 GIF 属于可选预览素材，瘦身后的包不带它们 */
  for (const p of [t.sheet_opaque, t.sheet_alpha]) {
    if (!existsSync(join(ROOT, p))) missing.push(`${t.id}:${p}`);
  }
  for (const p of [t.gif, ...t.frames.map((f) => f.png), ...t.frames.map((f) => f.alpha)]) {
    if (!existsSync(join(ROOT, p))) optionalMissing.push(`${t.id}:${p}`);
  }
  if (t.frames.length !== t.frame_count) structOk = false;
  if (t.frame_count === 16) {
    const kinds = t.frames.map((f) => f.kind);
    if (!kinds.every((k) => ['keyframe', 'interpolated', 'reinterpolated'].includes(k))) structOk = false;
    t.frames.forEach((f, i) => {
      if (i % 2 === 0 && f.kind === 'interpolated') structOk = false;
      if (i % 2 === 1 && f.kind === 'keyframe') structOk = false;
    });
  }
}
check('所有 sheet 路径存在（运行时必需）', missing.length === 0, missing.slice(0, 3).join(', '));
/* 可选素材：全部存在，或整类都不存在（瘦身后）都算通过；只缺一部分才说明包不完整 */
check('单帧 / GIF 路径：齐全或整类缺席（可选素材）',
  optionalMissing.length === 0 || optionalMissing.length === M.themes.reduce(
    (n, t) => n + 1 + t.frames.length * 2, 0),
  `缺失 ${optionalMissing.length} 项`);
check('帧数、帧位类型（偶数位关键帧 / 奇数位插值帧）自洽', structOk);

section('3. 帧位模型');
check('expandKeys([0,2,3]) → [0,1,2,3,4,5,6]',
  JSON.stringify(P.expandKeys([0, 2, 3], { rng: P.makeRng(1) })) === '[0,1,2,3,4,5,6]');
check('isKeyFrame 偶数为关键帧', [0, 1, 2, 15].map(P.isKeyFrame).join() === 'true,false,true,false');
check('keyOfFrame / beatOfFrame 覆盖 16 帧', [0, 1, 14, 15].map(P.keyOfFrame).join() === '0,0,7,7' &&
  [0, 1, 14, 15].map(P.beatOfFrame).join() === '0,1,7,0');

section('4. 短语帧序连续性');
const adjacent = (frames) => frames.every((f, i) => {
  if (i === 0) return true;
  const d = Math.abs(f - frames[i - 1]);
  return d === 0 || d === 1 || d === 15;
});
let phraseCount = 0;
let badPhrase = [];
for (const base of bases) {
  const cfg = P.PHRASES[base];
  for (const kind of ['ambient', 'reaction']) {
    for (const ph of cfg[kind]) {
      phraseCount++;
      if (ph.keys.some((k) => k < 0 || k > 7 || !Number.isInteger(k))) badPhrase.push(ph.name + ':keys');
      for (const seed of [1, 2, 3]) {
        const frames = P.expandKeys([0, ...ph.keys], { rng: P.makeRng(seed) });
        if (!adjacent(frames)) badPhrase.push(`${ph.name}:seed${seed}`);
        if (!P.isKeyFrame(frames[frames.length - 1])) badPhrase.push(`${ph.name}:tail`);
      }
    }
  }
}
check(`短语总数 = 46（当前 ${phraseCount}）`, phraseCount === 46);
check('每条短语展开后相邻帧差 ≤ 1（含 16↔1），且收在关键帧', badPhrase.length === 0, badPhrase.slice(0, 4).join(', '));

const rng = P.makeRng(7);
let spliceBad = 0;
for (let n = 0; n < 200; n++) {
  const a = P.PHRASES[bases[n % 6]];
  const p1 = a.ambient[Math.floor(rng() * a.ambient.length)];
  const p2 = a.reaction[Math.floor(rng() * a.reaction.length)];
  const frames = P.expandKeys([0, ...p1.keys, ...p2.keys], { rng });
  if (!adjacent(frames)) spliceBad++;
}
check('200 次随机拼接：连接处仍逐帧相邻', spliceBad === 0, String(spliceBad));

section('5. 顿挫倍率区间');
const cad = P.DEFAULT_CADENCE;
let micro = [], confirm = [], boost = [];
for (const base of bases) {
  const theme = M.themes.find((t) => t.id === base + '_16');
  for (const kind of ['ambient', 'reaction']) {
    for (const ph of P.PHRASES[base][kind]) {
      const frames = P.expandKeys([0, ...ph.keys], { rng: P.makeRng(11) });
      for (const f of frames) {
        const info = P.cadenceInfo(base, f, ph, cad);
        if (info.type === 'micro') micro.push(info.range);
        if (info.type === 'confirm') {
          confirm.push(info.range);
          if (ph.intent && info.range[0] >= cad.intentBoost[0] - 1e-9) boost.push(info.range);
        }
      }
    }
  }
  if (!theme) check(`主题 ${base}_16 存在`, false);
}
const within = (list, lo, hi) => list.every(([a, b]) => a >= lo - 1e-9 && b <= hi + 1e-9);
check(`micro 帧 ${micro.length} 个：区间落在 0.50~0.85`, within(micro, 0.5, 0.85));
check(`confirm 帧 ${confirm.length} 个：区间落在 1.10~2.00`, within(confirm, 1.10, 2.0));
check(`意图吻合的 confirm 帧 ${boost.length} 个：推到 1.55~2.00`, boost.length > 0 && within(boost, 1.55, 2.0));

section('6. 情绪识别');
const samples = [
  ['这是什么意思？', 'confused'], ['抱歉，我刚才答错了', 'apologizing'], ['太崩溃了，快点！', 'overwhelmed'],
  ['帮我写一个文件', 'working'], ['你好，请介绍一下', 'answering'], ['', 'waiting']
];
let clsBad = [];
for (const [text, want] of samples) {
  const got = P.classifyMessage(text);
  if (got.emotion !== want) clsBad.push(`${text}→${got.emotion}`);
}
check('6 条样例全部命中预期情绪', clsBad.length === 0, clsBad.join(', '));
check('自定义 classifier 覆盖生效',
  P.classifyMessage('随便什么', () => ({ emotion: 'overwhelmed', matched: 'x', score: 9 })).emotion === 'overwhelmed');

section('7. 随机数可复现');
const r1 = P.makeRng(20261212), r2 = P.makeRng(20261212);
check('同 seed 序列一致', Array.from({ length: 5 }, () => r1()).join() === Array.from({ length: 5 }, () => r2()).join());
check('字符串 seed 走哈希且稳定', P.makeRng('abc')() === P.makeRng('abc')());

section('8. bot 真实运行（2 秒）');
const frames = [];
const phrases = [];
const emotionEvents = [];
let cadenceEvents = 0;
const bot = new XiaodaiReactionBot(fakeEl(), { theme: 'answering', liveliness: 0.8, seed: 42, autoplay: true });
bot.on('frame', (e) => frames.push(e.index - 1));
bot.on('phrase', (e) => phrases.push(e.name));
bot.on('emotion', (e) => emotionEvents.push(e));
bot.on('cadence', () => { cadenceEvents++; });
bot.reactToMessage('这是什么意思？');
await new Promise((r) => setTimeout(r, 2000));
const stFinal = bot.getState();
bot.destroy();
check('运行期间产生了帧与短语', frames.length > 3 && phrases.length > 0, `frames=${frames.length} phrases=${phrases.length}`);
check('运行期间相邻帧差 ≤ 1（含 16↔1）', adjacent(frames), frames.join(','));
check('运行期间发出了 cadence 事件', cadenceEvents > 0, String(cadenceEvents));
check('getState() 快照字段完整',
  ['emotion', 'theme', 'frameIndex', 'playing', 'speed', 'liveliness', 'cadence'].every((k) => k in stFinal));
/* issue #1 回归:reactToMessage 命中后主题必须真的切换落地,不能只改 baseId 不切主题 */
check('reactToMessage 命中后主题切换为识别情绪 (confused_16)',
  stFinal.theme === 'confused_16' && stFinal.emotion === 'confused', JSON.stringify(stFinal));
check('主题切换发出了 emotion 事件',
  emotionEvents.some((e) => e.theme === 'confused_16'), JSON.stringify(emotionEvents));

section('9. 主题切换排队（issue #2 回归）');
/* 判据 2:同 tick 连写 request(A) → request(B),单槽位 pending 被覆盖,最终只生效 B。
   在奇数插值帧显示的瞬间(frame 回调内,帧位不会再被同步推进)双写,精确复现
   「双写 pending」窗口:两次 request 都只排队不落地。 */
const bot2 = new XiaodaiReactionBot(fakeEl(), { theme: 'waiting', seed: 7, autoplay: true });
const em2 = [];
bot2.on('emotion', (e) => em2.push(e.theme));
let doubled = false;
await new Promise((resolve) => {
  const bail = setTimeout(resolve, 3000);
  bot2.on('frame', (e) => {
    if (!doubled && (e.index - 1) % 2 === 1) {
      doubled = true;
      clearTimeout(bail);
      bot2.request({ emotion: 'confused' });
      bot2.request({ emotion: 'overwhelmed' });
      resolve();
    }
  });
});
await new Promise((r) => setTimeout(r, 2000));
const st2 = bot2.getState();
check('同 tick 连写 request 最终生效最后一个 (overwhelmed_16)',
  st2.theme === 'overwhelmed_16' && st2.emotion === 'overwhelmed', JSON.stringify(st2));
check('被覆盖的 pending 不产生中间主题切换',
  !em2.includes('confused_16'), JSON.stringify(em2));
bot2.destroy();

/* 判据 3:反馈联动——同 tick 内先 request 切情绪再 playPhrase 该情绪的反应短语,
   主题与动作必须一致落地,不允许抛「未知动作短语」或播旧主题的画面。 */
const bot3 = new XiaodaiReactionBot(fakeEl(), { theme: 'waiting', seed: 9, autoplay: true });
const em3 = [];
const phrases3 = [];
bot3.on('emotion', (e) => em3.push(e.theme));
bot3.on('phrase', (e) => phrases3.push(e.name));
bot3.request({ emotion: 'answering' });
bot3.playPhrase('warm_approve');
await new Promise((r) => setTimeout(r, 2000));
const st3 = bot3.getState();
check('反馈联动:playPhrase(warm_approve) 随主题切到 answering_16 且播出',
  st3.theme === 'answering_16' && st3.emotion === 'answering' && phrases3.includes('warm_approve'),
  JSON.stringify({ theme: st3.theme, emotion: st3.emotion, phrases: phrases3, emotions: em3 }));
bot3.destroy();

console.log(`\n${failed === 0 ? 'ALL PASS' : 'FAILED'}  passed=${passed} failed=${failed}`);
process.exit(failed === 0 ? 0 : 1);
