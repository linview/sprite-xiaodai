#!/usr/bin/env node
/* 构建脚本：src/ → 交付物
 *   xiaodai.js                  单文件程序（manifest + XiaodaiAgent + XiaodaiReactionBot）
 *   index.html                  单页 SPA（首页 + #/bot Reaction Bot 演示）
 *   preview-reaction-bot.html   独立保留的 Reaction Bot 演示页
 *
 * 用法：node tools/build.mjs
 * 依赖：Node ≥ 16，无第三方包。 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DEMO = join(SRC, 'demo');
const VERSION = '3.1.0';

/* 可选参数（供 tools/pack_min.py 生成精简运行时包时使用）：
 *   --manifest=<path>  用指定的 manifest.json 内联进 xiaodai.js
 *   --out=<dir>        产物输出目录（默认仓库根）
 *   --skip-demo        只构建 xiaodai.js，不构建 demo 页面 */
const arg = (name) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};
const MANIFEST = arg('manifest') ? resolve(arg('manifest')) : join(ROOT, 'manifest.json');
const OUT = arg('out') ? resolve(arg('out')) : ROOT;
const SKIP_DEMO = process.argv.includes('--skip-demo');

const read = (p) => readFileSync(p, 'utf8');
const write = (p, s) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, s);
  console.log(`  ✓ ${relative(ROOT, p)}  ${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`);
};

/* 给 CSS 加作用域前缀：把每个选择器前面加上 scope，:root/body/html 替换为 scope。
 * 逐字符扫描，@media / @supports 块内会重新进入「选择器模式」。 */
function scopeCss(css, scope) {
  let out = '';
  let sel = '';
  const stack = [];
  /* 先去掉注释：注释会被当成选择器的一部分被加上前缀，导致整条规则失效 */
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const ch of css) {
    if (ch === '{') {
      const s = sel.trim();
      if (s.startsWith('@')) {
        stack.push('at');
        out += s + '{';
      } else {
        stack.push('rule');
        out += (s ? scopeSelector(s, scope) : s) + '{';
      }
      sel = '';
    } else if (ch === '}') {
      stack.pop();
      out += '}';
      sel = '';
    } else if (ch === ';' && stack.length === 0) {
      out += sel + ';';
      sel = '';
    } else if (stack.length && stack[stack.length - 1] === 'rule') {
      out += ch; // 规则体内原样复制
    } else {
      sel += ch;
    }
  }
  return out + sel;
}

function scopeSelector(selector, scope) {
  return selector
    .split(',')
    .map((part) => {
      const p = part.trim();
      if (!p) return p;
      if (/^(:root|html|body)$/i.test(p)) return scope;
      return `${scope} ${p}`;
    })
    .join(',');
}

/* ---------------- xiaodai.js ---------------- */
function buildBundle() {
  const manifest = JSON.parse(read(MANIFEST));
  const agent = read(join(SRC, 'xiaodai-agent.js'));
  const bot = read(join(SRC, 'xiaodai-reaction-bot.js'));

  const out = `/*!
 * xiaodai.js v${VERSION} — magic-xiaodai 情绪 sprite + Reaction Bot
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
  root.XIAODAI_MANIFEST = ${JSON.stringify(manifest)};

  /* ================= 2/3 XiaodaiAgent（src/xiaodai-agent.js） ================= */
${agent}
  /* ================= 3/3 XiaodaiReactionBot（src/xiaodai-reaction-bot.js） ================= */
${bot}
  /* ================= 聚合导出 ================= */
  var api = {
    version: '${VERSION}',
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
`;
  write(join(OUT, 'xiaodai.js'), out);
}

/* ---------------- demo 页面 ---------------- */
function buildDemo() {
  const shell = read(join(DEMO, 'shell.css'));
  const homeCss = scopeCss(read(join(DEMO, 'home.css')), '#view-home');
  const botCss = scopeCss(read(join(DEMO, 'bot.css')), '#view-bot');
  const homeHtml = read(join(DEMO, 'home.html'));
  const botHtml = read(join(DEMO, 'bot.html'));
  const homeJs = read(join(DEMO, 'home.js'));
  const botJs = read(join(DEMO, 'bot.js'));
  const routerJs = read(join(DEMO, 'router.js'));

  const fill = (tpl, map) => {
    const out = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in map ? map[k] : m));
    const left = out.match(/\{\{\w+\}\}/g);
    if (left) throw new Error(`模板存在未替换占位符：${left.join(', ')}`);
    return out;
  };

  write(join(OUT, 'index.html'), fill(read(join(DEMO, 'index.template.html')), {
    CSS_SHELL: shell,
    CSS_HOME: homeCss,
    CSS_BOT: botCss,
    HTML_HOME: homeHtml,
    HTML_BOT: botHtml,
    JS_HOME: homeJs,
    JS_BOT: botJs,
    JS_ROUTER: routerJs
  }));

  /* 独立页：bot 视图直接可见，返回链接指向 index.html，去掉「独立页面打开」自引用 */
  const standaloneBot = botHtml
    .replace('<section id="view-bot" class="view" hidden>', '<section id="view-bot" class="view">')
    .replace('href="#/"', 'href="index.html"')
    .replace(/\s*<a href="preview-reaction-bot\.html" id="standaloneLink">[^<]*<\/a>/, '');

  write(join(OUT, 'preview-reaction-bot.html'), fill(read(join(DEMO, 'standalone.template.html')), {
    CSS_SHELL: shell,
    CSS_BOT: botCss,
    HTML_BOT: standaloneBot,
    JS_BOT: botJs
  }));
}

console.log('building xiaodai-sprite …');
buildBundle();
if (!SKIP_DEMO) buildDemo();
console.log('done.');
