/*!
 * xiaodai.js v2.0.2 — magic-xiaodai 情绪 sprite + Reaction Bot
 * 单文件 · 零依赖 · 浏览器全局 / CommonJS 双模式
 *
 * 内含三部分：
 *   1. XIAODAI_MANIFEST      资源清单（6 个主题 × 32 帧 v3 单档）
 *   2. XiaodaiAgent          sprite 播放组件（2 行 × 16 列 sheet 寻址）
 *   3. XiaodaiReactionBot    随机动作短语编排 + 情绪顿挫感 + 消息情绪识别
 *
 * 浏览器：
 *   <script src="xiaodai.js"></script>
 *   const bot = new XiaodaiReactionBot(document.getElementById('avatar'), { theme: 'answering' });
 *   bot.reactToMessage('这是什么意思？');
 *
 * CommonJS / Node：
 *   const { XiaodaiReactionBot, Planner, manifest } = require('./xiaodai.js');
 *
 * 本文件由 tools/build.mjs 生成，请改 src/ 下的源码后重新构建。
 */
(function (root, __nodeModule) {
  var window = root;              /* 供内部模块探测全局对象（Node 下为 globalThis） */
  var __shim = { exports: {} };
  var module = __shim;            /* CommonJS shim：三个模块各自写入 shim，互不覆盖 */

  /* ================= 1/3 资源清单（来自 manifest.json） ================= */
  root.XIAODAI_MANIFEST = {"name":"magic-xiaodai emotion sprites","version":"2.0.2","source":"v3_assets_v4（HappyWan Prime 5s 情绪视频直采 × 6 主题，POC worktree 专用）","character_lock":"同一角色：深棕长直发 / 白色针织开衫 + 白衬衫领 / 写实柔光半身像","frame":{"width":320,"height":364,"count":32,"layout":{"rows":2,"cols":16},"unit":"px","sheet_width":5120,"sheet_height":728,"format":"WebP","key_positions":"0-based 0,4,8,…,28 共 8 个（逻辑关键帧编号 0..7），每 4 帧一个"},"usage":{"alpha":"../../assets/sheets/<theme>_32_stable.webp 用于任意背景","step":"background-position: -((i%16)*320)px -(floor(i/16)*364)px（帧 i 0-based，2 行 × 16 列）","loop":true,"playback_note":"Reaction Bot 用动作短语随机编排（关键位边界切换）；裸顺序硬循环 1..32→1 亦可（环接 IoU ≥ 0.94），数值见 docs/analysis/poc_32frame_adoption/stable_frames.json","component":"xiaodai-agent.js (XiaodaiAgent，依赖 window.XIAODAI_MANIFEST)","variants":"POC：每主题仅 32 帧单档，主题 id 即基础 id（waiting 等，无 _16 后缀）。"},"themes":[{"id":"waiting","label":"等待中","en":"Waiting","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/waiting_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]},{"id":"working","label":"工作中","en":"Working","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/working_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]},{"id":"answering","label":"问答中","en":"Answering","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/answering_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]},{"id":"confused","label":"疑惑中","en":"Confused","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/confused_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]},{"id":"apologizing","label":"抱歉中","en":"Apologizing","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/apologizing_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]},{"id":"overwhelmed","label":"崩溃中","en":"Overwhelmed","frame_count":32,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":5000,"sheet_alpha":"../../assets/sheets/overwhelmed_32_stable.webp","stable_frames":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32],"frames":[{"index":1,"id":"k1","label":"关键位 1","duration_ms":156,"kind":"keyframe"},{"index":2,"id":"h02","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":3,"id":"h03","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":4,"id":"h04","label":"过渡 1→2","duration_ms":156,"kind":"interpolated"},{"index":5,"id":"k2","label":"关键位 2","duration_ms":156,"kind":"keyframe"},{"index":6,"id":"h06","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":7,"id":"h07","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":8,"id":"h08","label":"过渡 2→3","duration_ms":156,"kind":"interpolated"},{"index":9,"id":"k3","label":"关键位 3","duration_ms":156,"kind":"keyframe"},{"index":10,"id":"h10","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":11,"id":"h11","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":12,"id":"h12","label":"过渡 3→4","duration_ms":156,"kind":"interpolated"},{"index":13,"id":"k4","label":"关键位 4","duration_ms":156,"kind":"keyframe"},{"index":14,"id":"h14","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":15,"id":"h15","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":16,"id":"h16","label":"过渡 4→5","duration_ms":156,"kind":"interpolated"},{"index":17,"id":"k5","label":"关键位 5","duration_ms":156,"kind":"keyframe"},{"index":18,"id":"h18","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":19,"id":"h19","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":20,"id":"h20","label":"过渡 5→6","duration_ms":156,"kind":"interpolated"},{"index":21,"id":"k6","label":"关键位 6","duration_ms":156,"kind":"keyframe"},{"index":22,"id":"h22","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":23,"id":"h23","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":24,"id":"h24","label":"过渡 6→7","duration_ms":156,"kind":"interpolated"},{"index":25,"id":"k7","label":"关键位 7","duration_ms":156,"kind":"keyframe"},{"index":26,"id":"h26","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":27,"id":"h27","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":28,"id":"h28","label":"过渡 7→8","duration_ms":156,"kind":"interpolated"},{"index":29,"id":"k8","label":"关键位 8","duration_ms":156,"kind":"keyframe"},{"index":30,"id":"h30","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":31,"id":"h31","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"},{"index":32,"id":"h32","label":"过渡 8→1","duration_ms":156,"kind":"interpolated"}]}],"interpolation":{"required_method":"video-sampled","note":"POC（C 臂）：32 帧全部为视频模型直采稳定帧（相邻 IoU ≥ 0.95、环接 ≥ 0.94，逐帧口径见 docs/analysis/poc_32frame_adoption/stable_frames.json），不经 8→16 工程插值管线；帧位模型为 8 关键位 × 4 帧间隔。","reference_script":"tools/import_v3_assets.py","approved_sets":["waiting","working","answering","confused","apologizing","overwhelmed"]}};

  /* ================= 2/3 XiaodaiAgent（src/xiaodai-agent.js） ================= */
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

  /* sheet 布局（行 × 列）取自 manifest.frame.layout；v3 为 2 行 × 16 列（5120×728），
     兼容无 layout 字段的旧单行 manifest（按主题帧数退化为 1 行 N 列）。 */
  XiaodaiAgent.prototype._layout = function () {
    var lo = (this.manifest.frame && this.manifest.frame.layout) || {};
    return {
      cols: lo.cols || (this.theme ? this.theme.frame_count : 32),
      rows: lo.rows || 1
    };
  };

  XiaodaiAgent.prototype._initStyle = function () {
    var f = this.manifest.frame;
    var s = this.opt.scale;
    var l = this._layout();
    var st = this.el.style;
    st.width = (f.width * s) + 'px';
    st.height = (f.height * s) + 'px';
    st.backgroundRepeat = 'no-repeat';
    // 32 帧 sheet 2 行 × 16 列 5120×728（规避移动端 8192px 纹理上限）；行列从 manifest 读取，不写死
    st.backgroundSize = (f.width * l.cols * s) + 'px ' + (f.height * l.rows * s) + 'px';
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

  /** 兼容保留：v3 起每主题只有 32 帧单档，baseId 即主题 id，frames 参数不再有 8/16 之分 */
  XiaodaiAgent.prototype.setVariant = function (baseId) {
    return this.setEmotion(baseId);
  };

  XiaodaiAgent.prototype.show = function (index) {
    var f = this.manifest.frame;
    var l = this._layout();
    /* 2 行 sheet 行列寻址：帧 i（0-based）位于 x=(i%cols)*W、y=floor(i/cols)*H */
    var x = -((index % l.cols) * f.width * this.opt.scale);
    var y = -(Math.floor(index / l.cols) * f.height * this.opt.scale);
    this.el.style.backgroundPosition = x + 'px ' + y + 'px';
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

  /* ================= 3/3 XiaodaiReactionBot（src/xiaodai-reaction-bot.js） ================= */
/* magic-xiaodai 个性化 reaction bot
 * 零依赖。与 xiaodai-agent.js 一同内联于单文件 xiaodai.js。
 *
 * 目标：在 32 帧稳定素材内，不再固定 1→32 顺序循环，而是用「动作短语 + 随机停留 + 安全边界切换」
 * 组合出流畅、不重复、有活人感的随机反应；再用「顿挫感」语义标注给微表情提速、给确认状态留白。
 *
 * 用法：
 *   <script src="xiaodai.js"></script>
 *   const bot = new XiaodaiReactionBot(document.querySelector('#avatar'), {
 *     theme: 'answering', liveliness: 0.7, speed: 1
 *   });
 *   bot.reactToMessage('这是什么意思？');
 *   bot.setEmotion('working');
 *   bot.playPhrase('type_burst');
 *   bot.setCadence({ micro: [0.5, 0.8], confirm: [1.25, 2.0] });
 *
 * CommonJS / Node：
 *   const Bot = require('./xiaodai-reaction-bot.js');
 *   Bot.Planner.expandKeys([0, 2, 3], { rng: Bot.Planner.makeRng(1) });
 */
(function (global) {
  'use strict';

  var FRAME_COUNT = 32;
  var BASE_THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed'];

  /*
   * 动作短语用「逻辑关键帧编号 0..7」描述，对应 32 帧 sheet 的 0,4,8,...,28 帧
   * （8 个关键位，每 4 帧一个）。关键位之间的 3 帧是插值帧。expandKeys() 会把任意
   * 关键帧序列展开成逐帧连续路径，因此任何两条短语的连接都不会跳帧。
   */
  var PHRASES = {
    waiting: {
      rest: 0,
      ambient: [
        { name: 'idle_blink', keys: [0, 1, 0], weight: 4, intent: 'blink' },
        { name: 'glance_pair', keys: [0, 2, 3, 2, 0], weight: 3, intent: 'peek' },
        { name: 'quick_peek', keys: [0, 2, 3, 2, 0], weight: 2, intent: 'peek' },
        { name: 'chin_rest', keys: [0, 4, 5, 6, 7, 0], weight: 2 },
        { name: 'slow_wait', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 1 }
      ],
      reaction: [
        { name: 'attentive_wait', keys: [0, 1, 2, 3, 2, 0], weight: 2, intent: 'peek' },
        { name: 'thoughtful_wait', keys: [0, 4, 5, 6, 7, 0], weight: 2 },
        { name: 'quick_blink', keys: [0, 1, 0], weight: 1, intent: 'blink' }
      ]
    },
    working: {
      rest: 0,
      ambient: [
        { name: 'focus_typing', keys: [0, 1, 2, 3, 4, 5, 7, 0], weight: 3 },
        { name: 'pause_nod', keys: [0, 5, 6, 7, 0], weight: 3, intent: 'confirm' },
        { name: 'micro_focus', keys: [0, 1, 2, 1, 0], weight: 2 },
        { name: 'type_burst', keys: [0, 2, 3, 4, 3, 4, 5, 7, 0], weight: 2 },
        { name: 'nod_approve', keys: [0, 5, 6, 7, 0], weight: 2, intent: 'approve' }
      ],
      reaction: [
        { name: 'start_task', keys: [0, 1, 2, 3, 4, 7, 0], weight: 3 },
        { name: 'deep_work', keys: [0, 2, 3, 4, 5, 6, 7, 0], weight: 2, intent: 'confirm' },
        { name: 'brief_nod', keys: [0, 5, 6, 7, 0], weight: 1, intent: 'approve' }
      ]
    },
    answering: {
      rest: 0,
      ambient: [
        { name: 'listen_breath', keys: [0, 1, 0], weight: 3 },
        { name: 'microlook', keys: [0, 1, 2, 1, 0], weight: 2 },
        { name: 'small_gesture', keys: [0, 2, 3, 4, 3, 0], weight: 2 },
        { name: 'explain_loop', keys: [2, 3, 4, 5, 6, 7, 0], weight: 1 }
      ],
      reaction: [
        { name: 'quick_reply', keys: [0, 1, 2, 6, 7, 0], weight: 3 },
        { name: 'full_explain', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 2, intent: 'approve' },
        { name: 'nod_reply', keys: [0, 1, 0, 1, 2, 6, 7, 0], weight: 2, intent: 'approve' },
        { name: 'warm_approve', keys: [0, 1, 6, 7, 0], weight: 2, intent: 'approve' }
      ]
    },
    confused: {
      rest: 0,
      ambient: [
        { name: 'small_frown', keys: [0, 1, 0], weight: 3 },
        { name: 'tilt_think', keys: [0, 2, 3, 4, 3, 7, 0], weight: 3 },
        { name: 'glance_up', keys: [0, 4, 5, 4, 7, 0], weight: 2 },
        { name: 'full_puzzle', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 1 }
      ],
      reaction: [
        { name: 'ask_clarify', keys: [0, 1, 2, 3, 5, 7, 0], weight: 3 },
        { name: 'think_aloud', keys: [0, 2, 3, 4, 5, 6, 7, 0], weight: 2 },
        { name: 'blink_reset', keys: [0, 1, 7, 0], weight: 1, intent: 'blink' }
      ]
    },
    apologizing: {
      rest: 0,
      ambient: [
        { name: 'soft_smile', keys: [0, 1, 0], weight: 3 },
        { name: 'glance_down', keys: [0, 2, 3, 2, 0], weight: 3 },
        { name: 'small_bow', keys: [0, 2, 3, 4, 5, 6, 7, 0], weight: 2, intent: 'apology' }
      ],
      reaction: [
        { name: 'sorry_brief', keys: [0, 1, 2, 3, 6, 7, 0], weight: 2, intent: 'apology' },
        { name: 'sorry_full', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 3, intent: 'apology' },
        { name: 'sincere_apology', keys: [0, 2, 3, 4, 5, 6, 7, 0], weight: 3, intent: 'apology' },
        { name: 'sorry_glance_up', keys: [0, 2, 3, 4, 6, 7, 0], weight: 2, intent: 'peek' }
      ]
    },
    overwhelmed: {
      rest: 0,
      ambient: [
        { name: 'forced_smile', keys: [0, 1, 0], weight: 3 },
        { name: 'sigh_micro', keys: [0, 2, 3, 6, 7, 0], weight: 3, intent: 'sigh' },
        { name: 'forehead', keys: [0, 3, 4, 5, 6, 7, 0], weight: 2, intent: 'sigh' },
        { name: 'full_melt', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 1, intent: 'sigh' }
      ],
      reaction: [
        { name: 'stressed_reply', keys: [0, 1, 2, 3, 4, 6, 7, 0], weight: 3 },
        { name: 'meltdown', keys: [0, 1, 2, 3, 4, 5, 6, 7, 0], weight: 2, intent: 'sigh' },
        { name: 'quiet_sigh', keys: [0, 2, 3, 6, 7, 0], weight: 2, intent: 'sigh' },
        { name: 'helpless_sigh', keys: [0, 3, 4, 6, 7, 0], weight: 2, intent: 'sigh' }
      ]
    }
  };

  /*
   * 顿挫感：每个主题 8 个逻辑关键帧的语义标注。
   * micro    = 眨眼 / 偷看 / 微颔首这类稍纵即逝的微表情，帧间隔压缩到 x0.5~0.8；
   * confirm  = 由衷赞许 / 衷心道歉 / 叹气无奈这类需要被确认的状态，帧间隔拉长到 x1.25~2.0；
   * 其余保持 x1.0 正常节奏。只改变时长，不改变帧序，因此连续性约束不受影响。
   */
  var CADENCE = {
    waiting: {
      0: 'normal', 1: { type: 'micro', label: '轻眨眨眼', intents: ['blink', 'peek'] },
      2: { type: 'micro', label: '视线左移 · 偷看', intents: ['peek'] },
      3: { type: 'micro', label: '视线右移 · 偷看', intents: ['peek'] },
      4: 'normal', 5: 'normal',
      6: { type: 'confirm', label: '轻舒一口气 · 无奈', intents: ['sigh', 'helpless', 'wait'] },
      7: 'normal'
    },
    working: {
      0: 'normal', 1: 'normal', 2: 'normal', 3: 'normal', 4: 'normal',
      5: { type: 'confirm', label: '短暂停顿 · 确认', intents: ['confirm', 'pause'] },
      6: { type: 'micro', label: '微颔首', intents: ['nod', 'approve'] },
      7: 'normal'
    },
    answering: {
      0: 'normal', 1: 'normal', 2: 'normal', 3: 'normal', 4: 'normal', 5: 'normal',
      6: { type: 'confirm', label: '收尾微笑 · 由衷赞许', intents: ['approve', 'praise'] },
      7: 'normal'
    },
    confused: {
      0: 'normal', 1: 'normal', 2: 'normal', 3: 'normal', 4: 'normal', 5: 'normal', 6: 'normal',
      7: { type: 'micro', label: '轻眨回神', intents: ['blink', 'reset'] }
    },
    apologizing: {
      0: 'normal', 1: 'normal', 2: 'normal', 3: 'normal',
      4: { type: 'confirm', label: '手抚胸前 · 衷心道歉', intents: ['apology', 'sincere'] },
      5: { type: 'confirm', label: '轻躬致歉 · 衷心道歉', intents: ['apology', 'sincere'] },
      6: { type: 'micro', label: '抬眼试探 · 偷看', intents: ['peek'] },
      7: 'normal'
    },
    overwhelmed: {
      0: 'normal', 1: 'normal', 2: 'normal', 3: 'normal', 4: 'normal',
      5: { type: 'confirm', label: '低头疲惫', intents: ['sigh', 'helpless'] },
      6: { type: 'confirm', label: '无声叹气 · 无奈', intents: ['sigh', 'helpless'] },
      7: 'normal'
    }
  };

  var DEFAULT_CADENCE = {
    enabled: true,
    micro: [0.5, 0.8],
    confirm: [1.25, 2.0],
    intentBoost: [1.55, 2.0]
  };

  function extend(a, b) {
    var o = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = a[k];
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k];
    return o;
  }

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) v = lo;
    return Math.max(lo, Math.min(hi, v));
  }

  /* v3 起每主题只有 32 帧单档，主题 id 即基础 id（waiting 等）；
     baseOf 保留对旧 `_16` 后缀 id 的容错，themeIdOf 不再追加任何后缀。 */
  function baseOf(id) {
    return String(id || '').replace(/_16$/, '');
  }

  function themeIdOf(baseId) {
    return baseOf(baseId);
  }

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

  /* 可复现随机数：同一个 seed 一定得到同样的动作编排，方便调试和 A/B 对照。 */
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

  function weightedPick(list, rng, bias, excludeName) {
    if (!list || !list.length) return null;
    var pool = list.slice();
    if (excludeName && pool.length > 1) {
      var filtered = pool.filter(function (p) { return p.name !== excludeName; });
      if (filtered.length) pool = filtered;
    }
    var weights = [], total = 0, i, w;
    for (i = 0; i < pool.length; i++) {
      w = Number(pool[i].weight);
      if (!isFinite(w) || w < 0) w = 1;
      if (bias && bias[pool[i].name] != null) w *= Math.max(0, Number(bias[pool[i].name]) || 0);
      weights.push(w);
      total += w;
    }
    if (!(total > 0)) return pool[Math.floor(rng() * pool.length)];
    var r = rng() * total;
    for (i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function isKeyFrame(index) {
    return Number(index) % 4 === 0;
  }

  /* 关键位（%4）帧取自身关键帧；插值帧取「正在走向」的目标关键帧，便于顿挫感提前进入/退出。 */
  function keyOfFrame(index) {
    return (((Math.floor(Number(index) / 4)) % 8) + 8) % 8;
  }

  function beatOfFrame(index) {
    return (((Math.ceil(Number(index) / 4)) % 8) + 8) % 8;
  }

  /* 根据主题语义标注和短语意图，算出这一帧应该被压缩还是被拉长。 */
  function cadenceInfo(baseId, index, phrase, cadence) {
    var beat = beatOfFrame(index);
    var meta = CADENCE[baseOf(baseId)] && CADENCE[baseOf(baseId)][beat];
    var type = 'normal', label = '', intents = [];
    if (meta && typeof meta === 'object') {
      type = meta.type || 'normal';
      label = meta.label || '';
      intents = meta.intents || [];
    }
    var result = { beat: beat, type: type, label: label, range: [1, 1], factor: 1 };
    if (!cadence || cadence.enabled === false || type === 'normal') return result;

    var isKey = isKeyFrame(index);
    var lo, hi;
    if (type === 'micro') {
      lo = cadence.micro[0];
      hi = cadence.micro[1];
      if (!isKey) { lo = Math.min(1, lo + 0.05); hi = Math.min(1, hi + 0.05); }
    } else if (type === 'confirm') {
      lo = cadence.confirm[0];
      hi = cadence.confirm[1];
      /* 插值帧只轻微放缓，真正的停顿留给状态帧本身。 */
      if (!isKey) { lo = 1.10; hi = Math.min(1.35, hi); }
      /* 短语意图与状态语义吻合时，推向区间上限，体现诚意。 */
      if (phrase && phrase.intent && intents.indexOf(phrase.intent) >= 0 && isKey) {
        lo = cadence.intentBoost[0];
        hi = cadence.intentBoost[1];
      }
    } else {
      return result;
    }
    if (hi < lo) hi = lo;
    result.range = [lo, hi];
    return result;
  }

  function sampleCadence(info, rng) {
    if (!info || info.type === 'normal') return 1;
    return info.range[0] + rng() * (info.range[1] - info.range[0]);
  }

  /* 返回关键帧步数（带方向）。8 个关键帧成环，最长路不会超过 4 步。 */
  function shortestKeySteps(from, to, prefer, rng) {
    from = ((from % 8) + 8) % 8;
    to = ((to % 8) + 8) % 8;
    if (from === to) return 0;
    var forward = (to - from + 8) % 8;
    var backward = forward - 8;
    if (forward < -backward) return forward;
    if (-backward < forward) return backward;
    if (prefer === 'forward') return forward;
    if (prefer === 'backward') return backward;
    return (rng && rng() < 0.5) ? forward : backward;
  }

  /*
   * 把 [0,2,3] 这类关键帧短语展开成 32 帧 sheet 的连续索引：
   * [0,1,2,…,12]（相邻关键位间走 4 帧，环接 7→0 跨帧 28..31→0）。相邻帧永远只差 ±1，不产生跳帧。
   */
  function expandKeys(keys, options) {
    options = options || {};
    var rng = options.rng || Math.random;
    var n = options.frameCount || FRAME_COUNT;
    var direction = options.direction || 'auto';
    var frames = [];

    function push(frame) {
      frame = ((frame % n) + n) % n;
      if (!frames.length || frames[frames.length - 1] !== frame) frames.push(frame);
    }

    if (!keys || !keys.length) return frames;
    push(Number(keys[0]) * 4);
    for (var i = 0; i < keys.length - 1; i++) {
      var from = ((Number(keys[i]) % 8) + 8) % 8;
      var to = ((Number(keys[i + 1]) % 8) + 8) % 8;
      var keySteps = shortestKeySteps(from, to, direction, rng);
      var dir = keySteps < 0 ? -1 : 1;
      var frameSteps = Math.abs(keySteps) * 4;
      for (var s = 1; s <= frameSteps; s++) push(from * 4 + dir * s);
    }
    return frames;
  }

  function findPhrase(baseId, name, kind) {
    var cfg = PHRASES[baseOf(baseId)];
    if (!cfg || !name) return null;
    var pools = kind ? [cfg[kind]] : [cfg.reaction, cfg.ambient];
    for (var p = 0; p < pools.length; p++) {
      var pool = pools[p] || [];
      for (var i = 0; i < pool.length; i++) {
        if (pool[i].name === name) return pool[i];
      }
    }
    return null;
  }

  function normalizePhrase(baseId, phrase, kind) {
    if (!phrase) return null;
    if (Object.prototype.toString.call(phrase) === '[object Array]') {
      return { name: 'manual_' + phrase.join('_'), keys: phrase.slice(), weight: 1, intent: null };
    }
    if (typeof phrase === 'string') return findPhrase(baseId, phrase, kind);
    if (phrase.keys && Object.prototype.toString.call(phrase.keys) === '[object Array]') {
      return {
        name: phrase.name || 'manual',
        keys: phrase.keys.slice(),
        weight: phrase.weight == null ? 1 : phrase.weight,
        direction: phrase.direction || 'auto',
        intent: phrase.intent || null
      };
    }
    return null;
  }

  function pickPhrase(baseId, kind, rng, bias, excludeName) {
    var cfg = PHRASES[baseOf(baseId)] || PHRASES.waiting;
    var pool = cfg[kind] || cfg.ambient;
    return weightedPick(pool, rng, bias, excludeName);
  }

  function frameDuration(theme, index, liveliness, rng, cadence) {
    var meta = theme.frames[index] || {};
    var base = Number(meta.duration_ms);
    if (!isFinite(base) || base <= 0) base = 120;
    var jitterRange = 0.05 + 0.18 * liveliness;
    var factor = 1 + (rng() - 0.5) * 2 * jitterRange;
    var cf = cadence && cadence.factor != null ? cadence.factor : 1;
    /* 有明确顿挫感标注时不再叠加随机停留，避免拉长超出语义倍率。 */
    if (cf === 1 && isKeyFrame(index) && rng() < 0.16 + 0.42 * liveliness) {
      factor *= 1 + rng() * (0.12 + 0.62 * liveliness);
    }
    return Math.max(24, Math.round(base * factor * cf));
  }

  /* 规则情绪识别，可被 persona.classifier 覆盖。返回情绪 + 命中词，便于前端埋点。 */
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
      { emotion: 'apologizing', re: /(抱歉|对不起|不好意思|失误|我的锅|sorry|apologize|apology)/i },
      { emotion: 'overwhelmed', re: /(崩溃|受不了|太累|压力|顶不住|急|紧急|炸了|救命|别催|urgent|asap|stressed|overwhelm)/i },
      { emotion: 'confused', re: /(\?|？|不懂|不明白|奇怪|什么叫|为什么|怎么回事|怎么弄|what|why|how|confus|unclear)/i },
      { emotion: 'working', re: /(代码|文件|表格|运行|生成|处理|执行|分析|汇总|写入|查一下|任务|工作|code|file|run|build|analyz|task)/i },
      { emotion: 'answering', re: /(你好|请问|介绍|解释|回答|告诉我|帮我|怎么理解|hello|hi |explain|answer|tell me)/i }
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

  var DEFAULTS = {
    manifest: null,
    agent: null,
    basePath: './',
    theme: 'answering',
    layer: 'alpha',
    speed: 1,
    liveliness: 0.65,
    seed: 20261212,
    persona: null,
    classifier: null,
    cadence: null
  };

  function XiaodaiReactionBot(el, options) {
    var self = this;
    this.opt = extend(DEFAULTS, options || {});
    this.listeners = {};
    this.queue = [];
    this.pending = null;
    this.timer = null;
    this.playing = false;
    this.currentIndex = 0;
    this.currentKey = 0;
    this.currentPhrase = null;
    this.lastPhraseName = '';
    this.baseId = baseOf(this.opt.theme);
    this.themeId = themeIdOf(this.baseId);
    this.speed = clamp(this.opt.speed, 0.25, 3);
    this.liveliness = clamp(this.opt.liveliness, 0, 1);
    this.rng = makeRng(this.opt.seed);
    this.persona = extend({ name: 'xiaodai', phraseBias: {} }, this.opt.persona || {});
    this.cadence = extend(extend({}, DEFAULT_CADENCE), this.opt.cadence || this.persona.cadence || {});

    this.manifest = this.opt.manifest ||
      (this.opt.agent && this.opt.agent.manifest) ||
      global.XIAODAI_MANIFEST;
    if (!this.manifest || !this.manifest.themes) {
      throw new Error('XiaodaiReactionBot: 缺少 manifest（XIAODAI_MANIFEST 未注入且未传入 options.manifest）');
    }

    if (this.opt.agent) {
      this.agent = this.opt.agent;
    } else {
      if (!el) throw new Error('XiaodaiReactionBot: 缺少挂载元素');
      if (!global.XiaodaiAgent) {
        throw new Error('XiaodaiReactionBot: 缺少 XiaodaiAgent，请先引入 xiaodai-agent.js 或传入 options.agent');
      }
      this.agent = new global.XiaodaiAgent(el, {
        manifest: this.manifest,
        basePath: this.opt.basePath,
        theme: this.themeId,
        layer: this.opt.layer,
        playback: 'loop',
        speed: 1,
        autoplay: false
      });
    }

    this._frameHandler = function (payload) { self._emit('frame', payload); };
    this.agent.on('frame', this._frameHandler);

    this.setEmotion(this.opt.theme, { silent: true, phrase: false });
    if (this.opt.autoplay !== false) this.start();
  }

  XiaodaiReactionBot.prototype._findTheme = function (id) {
    for (var i = 0; i < this.manifest.themes.length; i++) {
      if (this.manifest.themes[i].id === id) return this.manifest.themes[i];
    }
    return null;
  };

  XiaodaiReactionBot.prototype.setEmotion = function (themeId, opts) {
    opts = opts || {};
    var base = baseOf(themeId || this.baseId);
    var id = themeIdOf(base);
    var theme = this._findTheme(id);
    if (!theme || theme.frame_count !== FRAME_COUNT) {
      throw new Error('XiaodaiReactionBot: 主题需要 32 帧稳定素材，未找到 ' + id);
    }

    if (opts.clearTimer !== false && this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.queue = [];
    this.pending = null;
    this.baseId = base;
    this.themeId = id;
    this.theme = theme;
    this.agent.setEmotion(id);

    var frame = opts.frame == null ? 0 : clamp(Math.round(opts.frame), 0, FRAME_COUNT - 1);
    this.currentIndex = frame;
    this.currentKey = keyOfFrame(frame);
    this.agent.show(frame);
    this.currentPhrase = null;

    if (!opts.silent) {
      this._emit('emotion', { emotion: base, theme: id, label: theme.label });
    }
    if (this.playing && opts.phrase !== false) {
      this._nextPhrase();
      if (opts.immediate !== false) this._tick();
    }
    return this;
  };

  XiaodaiReactionBot.prototype.setVariant = function () {
    throw new Error('XiaodaiReactionBot 固定使用 32 帧稳定素材（v3 单档，无 8/16 帧变体）');
  };

  XiaodaiReactionBot.prototype.start = function () {
    if (this.playing) return this;
    this.playing = true;
    if (!this.queue.length) this._nextPhrase();
    this._emit('play', { emotion: this.baseId });
    this._tick();
    return this;
  };

  XiaodaiReactionBot.prototype.resume = XiaodaiReactionBot.prototype.start;

  XiaodaiReactionBot.prototype.pause = function () {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.playing = false;
    this._emit('pause', { emotion: this.baseId });
    return this;
  };

  XiaodaiReactionBot.prototype.stop = function () {
    this.pause();
    this.queue = [];
    this.pending = null;
    this.currentPhrase = null;
    this._emit('stop', { emotion: this.baseId });
    return this;
  };

  XiaodaiReactionBot.prototype.setSpeed = function (v) {
    this.speed = clamp(v, 0.25, 3);
    this._emit('config', { speed: this.speed, liveliness: this.liveliness });
    return this;
  };

  XiaodaiReactionBot.prototype.setLiveliness = function (v) {
    this.liveliness = clamp(v, 0, 1);
    this._emit('config', { speed: this.speed, liveliness: this.liveliness });
    return this;
  };

  XiaodaiReactionBot.prototype.setSeed = function (seed) {
    this.opt.seed = seed;
    this.rng = makeRng(seed);
    this._emit('config', { seed: seed });
    return this;
  };

  /* 顿挫感配置：micro=[0.5,0.8] 压缩微表情，confirm=[1.25,2.0] 拉长确认状态。 */
  XiaodaiReactionBot.prototype.setCadence = function (cfg) {
    cfg = cfg || {};
    var next = extend(this.cadence, cfg);
    if (cfg.micro) next.micro = [clamp(cfg.micro[0], 0.2, 1), clamp(cfg.micro[1], 0.2, 1)];
    if (cfg.confirm) next.confirm = [clamp(cfg.confirm[0], 1, 3), clamp(cfg.confirm[1], 1, 3)];
    if (cfg.intentBoost) next.intentBoost = [clamp(cfg.intentBoost[0], 1, 3), clamp(cfg.intentBoost[1], 1, 3)];
    if (next.micro[1] < next.micro[0]) next.micro[1] = next.micro[0];
    if (next.confirm[1] < next.confirm[0]) next.confirm[1] = next.confirm[0];
    if (next.intentBoost[1] < next.intentBoost[0]) next.intentBoost[1] = next.intentBoost[0];
    this.cadence = next;
    this._emit('config', { cadence: this.cadence });
    return this;
  };

  XiaodaiReactionBot.prototype.setPersona = function (persona) {
    persona = persona || {};
    this.persona = extend(this.persona, persona);
    if (persona.speed != null) this.setSpeed(persona.speed);
    if (persona.liveliness != null) this.setLiveliness(persona.liveliness);
    if (persona.cadence != null) this.setCadence(persona.cadence);
    if (persona.seed != null) this.setSeed(persona.seed);
    this._emit('persona', { name: this.persona.name || 'xiaodai' });
    return this;
  };

  XiaodaiReactionBot.prototype.setLayer = function (layer) {
    this.agent.setLayer(layer);
    return this;
  };

  /* 请求一段动作。只有在关键帧边界才切换，避免在插值帧上硬切造成跳变。 */
  XiaodaiReactionBot.prototype.request = function (spec) {
    spec = spec || {};
    if (!this.playing) this.start();

    var base = baseOf(spec.emotion || this.baseId);
    /* baseId 不在此处提前改写:真正切主题的是 _applyPending() 里对 baseId 的对比,
       提前改会让该对比恒 false,setEmotion 永不执行(issue #1/#2)。baseId 的更新交给
       setEmotion() 在关键帧落地时写入;request() 内部一律用局部 base。 */
    var kind = spec.kind || 'reaction';
    var phrase = normalizePhrase(base, spec.phrase, kind);
    if (!phrase && kind !== 'ambient') {
      phrase = pickPhrase(base, 'reaction', this.rng, this.persona.phraseBias, this.lastPhraseName);
    }

    var event = {
      emotion: base,
      source: spec.source || 'api',
      kind: kind,
      phrase: phrase ? phrase.name : null,
      /* 保留解析后的短语对象：自定义短语/手动短语的 name 不在池里，只带 name 会在切换时回落到随机短语。 */
      phraseRef: phrase || null,
      meta: spec.meta || null
    };
    this.pending = event;

    this._emit('reaction', event);
    if (isKeyFrame(this.currentIndex)) {
      if (this.timer) { clearTimeout(this.timer); this.timer = null; }
      this._applyPending();
      this._tick();
    }
    return event;
  };

  XiaodaiReactionBot.prototype.reactToMessage = function (text, opts) {
    opts = opts || {};
    var classifier = this.persona.classifier || this.opt.classifier;
    var result = classifyMessage(text, classifier);
    var emotion = opts.emotion || result.emotion;
    var event = this.request({
      emotion: emotion,
      phrase: opts.phrase || null,
      kind: 'reaction',
      source: 'message',
      meta: { text: String(text == null ? '' : text), matched: result.matched, score: result.score }
    });
    return {
      emotion: emotion,
      matched: result.matched,
      score: result.score,
      phrase: event.phrase
    };
  };

  XiaodaiReactionBot.prototype.playPhrase = function (name, opts) {
    opts = opts || {};
    /* baseId 只代表「已生效主题」。反馈联动常在同 tick 内先 request({emotion}) 再
       playPhrase 该情绪的反应短语(如 warm_approve/sorry_brief):此时切换尚未落地,
       得按 pending 的目标情绪找短语,否则会按旧主题抛「未知动作短语」,且切换请求
       被本次 playPhrase 覆盖后 emotion 也一并带走,保证主题与动作一致落地(issue #2)。 */
    var base = (this.pending && this.pending.emotion) || this.baseId;
    var phrase = findPhrase(base, name, opts.kind);
    if (!phrase) throw new Error('XiaodaiReactionBot: 未知动作短语 ' + name);
    return this.request({
      emotion: base,
      phrase: phrase,
      kind: opts.kind || 'manual',
      source: 'api'
    });
  };

  XiaodaiReactionBot.prototype._nextPhrase = function () {
    if (this.pending) {
      this._applyPending();
      return;
    }
    if (!isKeyFrame(this.currentIndex)) return;

    var cfg = PHRASES[this.baseId] || PHRASES.waiting;
    var rest = cfg.rest || 0;
    if (this.currentKey === rest &&
        this.lastPhraseName !== 'breath_pause' &&
        this.rng() < 0.14 + 0.34 * this.liveliness) {
      this.queue = [{
        index: this.currentIndex,
        durationMs: Math.round(260 + this.rng() * 620)
      }];
      this.currentPhrase = {
        name: 'breath_pause',
        kind: 'micro',
        emotion: this.baseId,
        frames: [this.currentIndex]
      };
      this.lastPhraseName = 'breath_pause';
      this._emit('phrase', this.currentPhrase);
      return;
    }

    var phrase = pickPhrase(this.baseId, 'ambient', this.rng, this.persona.phraseBias, this.lastPhraseName);
    this._enqueuePhrase(phrase || PHRASES.waiting.ambient[0], 'ambient');
  };

  XiaodaiReactionBot.prototype._applyPending = function () {
    var event = this.pending;
    if (!event) return false;
    if (!isKeyFrame(this.currentIndex)) return false;
    this.pending = null;

    if (event.emotion && event.emotion !== this.baseId) {
      this.setEmotion(event.emotion, {
        frame: this.currentIndex,
        silent: false,
        phrase: false
      });
    }

    var fallbackKind = event.kind === 'ambient' ? 'ambient' : 'reaction';
    var phrase = (event.phraseRef && event.phraseRef.keys ? event.phraseRef : null) ||
      normalizePhrase(this.baseId, event.phrase, event.kind) ||
      pickPhrase(this.baseId, fallbackKind, this.rng, this.persona.phraseBias, this.lastPhraseName);
    return this._enqueuePhrase(phrase, event.kind || 'reaction', event);
  };

  XiaodaiReactionBot.prototype._enqueuePhrase = function (phrase, kind, sourceEvent) {
    if (!isKeyFrame(this.currentIndex)) return false;

    phrase = normalizePhrase(this.baseId, phrase, kind) || { name: 'idle', keys: [this.currentKey], weight: 1 };
    var keys = [this.currentKey].concat(phrase.keys.slice());
    var frames = expandKeys(keys, {
      rng: this.rng,
      frameCount: FRAME_COUNT,
      direction: phrase.direction || 'auto'
    });
    if (!frames.length) frames = [this.currentIndex];

    var steps = [], cadences = [], i;
    for (i = 0; i < frames.length; i++) {
      var info = cadenceInfo(this.baseId, frames[i], phrase, this.cadence);
      info.factor = Number(sampleCadence(info, this.rng).toFixed(3));
      cadences.push(info);
      steps.push({
        index: frames[i],
        durationMs: frameDuration(this.theme, frames[i], this.liveliness, this.rng, info),
        cadence: info
      });
    }
    this.queue = steps;
    this.currentPhrase = {
      name: phrase.name || 'manual',
      kind: kind || 'ambient',
      emotion: this.baseId,
      intent: phrase.intent || null,
      keys: phrase.keys.slice(),
      frames: frames.slice(),
      cadences: cadences,
      source: sourceEvent ? sourceEvent.source : 'scheduler',
      meta: sourceEvent ? sourceEvent.meta : null
    };
    this.lastPhraseName = this.currentPhrase.name;
    this._emit('phrase', this.currentPhrase);
    return true;
  };

  XiaodaiReactionBot.prototype._tick = function () {
    if (!this.playing) return;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.queue.length) this._nextPhrase();
    if (!this.queue.length) return;

    var step = this.queue.shift();
    this.currentIndex = step.index;
    this.currentKey = keyOfFrame(step.index);
    this.agent.show(step.index);
    if (step.cadence) {
      this._emit('cadence', {
        frame: step.index,
        beat: step.cadence.beat,
        type: step.cadence.type,
        label: step.cadence.label,
        factor: step.cadence.factor,
        range: step.cadence.range.slice(),
        phrase: this.currentPhrase ? this.currentPhrase.name : null,
        intent: this.currentPhrase ? this.currentPhrase.intent : null
      });
    }

    var self = this;
    this.timer = setTimeout(function () {
      self.timer = null;
      if (!self.playing) return;
      if (self.pending && isKeyFrame(self.currentIndex)) self._applyPending();
      self._tick();
    }, Math.max(24, step.durationMs / this.speed));
  };

  XiaodaiReactionBot.prototype.getState = function () {
    var meta = this.theme && this.theme.frames[this.currentIndex];
    return {
      emotion: this.baseId,
      theme: this.themeId,
      frameIndex: this.currentIndex + 1,
      frameId: meta ? meta.id : null,
      label: meta ? meta.label : null,
      phrase: this.currentPhrase ? {
        name: this.currentPhrase.name,
        kind: this.currentPhrase.kind,
        intent: this.currentPhrase.intent,
        frames: this.currentPhrase.frames.slice(),
        cadences: this.currentPhrase.cadences
      } : null,
      playing: this.playing,
      pending: !!this.pending,
      speed: this.speed,
      liveliness: this.liveliness,
      cadence: this.cadence
    };
  };

  XiaodaiReactionBot.prototype.on = function (evt, fn) {
    (this.listeners[evt] || (this.listeners[evt] = [])).push(fn);
    return this;
  };

  XiaodaiReactionBot.prototype.off = function (evt, fn) {
    var arr = this.listeners[evt];
    if (!arr) return this;
    if (!fn) { delete this.listeners[evt]; return this; }
    this.listeners[evt] = arr.filter(function (f) { return f !== fn; });
    return this;
  };

  XiaodaiReactionBot.prototype._emit = function (evt, payload) {
    var arr = this.listeners[evt] || [];
    for (var i = 0; i < arr.length; i++) arr[i](payload);
  };

  XiaodaiReactionBot.prototype.destroy = function () {
    this.stop();
    if (this.agent && this.agent.off) this.agent.off('frame', this._frameHandler);
    if (this.agent && this.agent.destroy) this.agent.destroy();
    this.listeners = {};
    return this;
  };

  XiaodaiReactionBot.Planner = {
    FRAME_COUNT: FRAME_COUNT,
    BASE_THEMES: BASE_THEMES.slice(),
    PHRASES: PHRASES,
    CADENCE: CADENCE,
    DEFAULT_CADENCE: DEFAULT_CADENCE,
    makeRng: makeRng,
    weightedPick: weightedPick,
    shortestKeySteps: shortestKeySteps,
    expandKeys: expandKeys,
    isKeyFrame: isKeyFrame,
    keyOfFrame: keyOfFrame,
    beatOfFrame: beatOfFrame,
    cadenceInfo: cadenceInfo,
    sampleCadence: sampleCadence,
    frameDuration: frameDuration,
    findPhrase: findPhrase,
    pickPhrase: pickPhrase,
    classifyMessage: classifyMessage
  };

  global.XiaodaiReactionBot = XiaodaiReactionBot;
  if (typeof module !== 'undefined' && module.exports) module.exports = XiaodaiReactionBot;
})(typeof window !== 'undefined' ? window : this);

  /* ================= 聚合导出 ================= */
  var api = {
    version: '2.0.2',
    manifest: root.XIAODAI_MANIFEST,
    XiaodaiAgent: root.XiaodaiAgent,
    XiaodaiReactionBot: root.XiaodaiReactionBot,
    Planner: root.XiaodaiReactionBot && root.XiaodaiReactionBot.Planner,
    createAgent: function (el, options) { return new root.XiaodaiAgent(el, options); },
    createBot: function (el, options) { return new root.XiaodaiReactionBot(el, options); }
  };
  root.Xiaodai = api;
  if (__nodeModule) __nodeModule.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this),
  typeof module !== 'undefined' && module.exports ? module : null);
