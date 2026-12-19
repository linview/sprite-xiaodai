/*!
 * xiaodai.js v2.0.1 — magic-xiaodai 情绪 sprite + Reaction Bot
 * 单文件 · 零依赖 · 浏览器全局 / CommonJS 双模式
 *
 * 内含三部分：
 *   1. XIAODAI_MANIFEST      资源清单（12 个主题：6×8 帧原版 + 6×16 帧稳定版）
 *   2. XiaodaiAgent          sprite 播放组件（8 / 16 帧通用）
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
  root.XIAODAI_MANIFEST = {"name":"magic-xiaodai emotion sprites","version":"2.0.1","source":"magic-xiaodai.png","character_lock":"同一角色：深棕长直发 / 白色针织开衫 + 白衬衫领 / 写实柔光半身像","frame":{"width":320,"height":364,"count":8,"layout":"horizontal-1x8","unit":"px","sheet_width":2560,"sheet_height":364,"format":"PNG","variants":{"8":2560,"16":5120}},"usage":{"opaque":"sheets/<id>_opaque.png 用于浅色卡片","alpha":"sheets/<id>_alpha.png 用于任意背景","step":"background-position: -N*320px 0","loop":true,"playback_note":"默认用 pingpong_order 播放 1..8,7..2 循环；硬循环 1..8->1 存在可见接缝，数值见各主题 continuity.loop_seam_mae","component":"xiaodai-agent.js (XiaodaiAgent，依赖 window.XIAODAI_MANIFEST)","variants":"原 8 帧主题 id 保持 <id>；稳定版 16 帧主题 id 为 <id>_16。XiaodaiAgent.setEmotion(id) 与 setVariant(baseId, 8|16) 均可切换。","compare":"preview-16.html：8 帧与 16 帧并排同步播放，共享速度滑块"},"themes":[{"id":"waiting","label":"等待中","en":"Waiting","frame_count":8,"fps":5,"loop":true,"total_ms":1640,"sheet_opaque":"sheets/waiting_opaque.png","sheet_alpha":"sheets/waiting_alpha.png","gif":"gif/waiting.gif","webp_alpha":"gif/waiting_alpha.webp","continuity":{"adjacent_mae":[4.3,1.77,2.31,10.26,8.39,2.28,4.39],"loop_seam_mae":6.28,"max_step":10.26},"frames":[{"index":1,"id":"idle_gaze","label":"待机注视","duration_ms":200,"png":"frames/waiting/01_idle_gaze.png","alpha":"frames_alpha/waiting/01_idle_gaze.png"},{"index":2,"id":"soft_blink","label":"轻眨眨眼","duration_ms":120,"png":"frames/waiting/02_soft_blink.png","alpha":"frames_alpha/waiting/02_soft_blink.png"},{"index":3,"id":"glance_left","label":"视线左移","duration_ms":180,"png":"frames/waiting/03_glance_left.png","alpha":"frames_alpha/waiting/03_glance_left.png"},{"index":4,"id":"glance_right","label":"视线右移","duration_ms":180,"png":"frames/waiting/04_glance_right.png","alpha":"frames_alpha/waiting/04_glance_right.png"},{"index":5,"id":"hand_rising","label":"抬手近颊","duration_ms":220,"png":"frames/waiting/05_hand_rising.png","alpha":"frames_alpha/waiting/05_hand_rising.png"},{"index":6,"id":"chin_rest","label":"托腮静候","duration_ms":320,"png":"frames/waiting/06_chin_rest.png","alpha":"frames_alpha/waiting/06_chin_rest.png"},{"index":7,"id":"soft_exhale","label":"轻舒一口气","duration_ms":220,"png":"frames/waiting/07_soft_exhale.png","alpha":"frames_alpha/waiting/07_soft_exhale.png"},{"index":8,"id":"return_idle","label":"回到待机","duration_ms":200,"png":"frames/waiting/08_return_idle.png","alpha":"frames_alpha/waiting/08_return_idle.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/waiting_loop.gif","loop_webp_alpha":"gif/waiting_loop_alpha.webp","loop_total_ms":2880},{"id":"working","label":"工作中","en":"Working","frame_count":8,"fps":6,"loop":true,"total_ms":1340,"sheet_opaque":"sheets/working_opaque.png","sheet_alpha":"sheets/working_alpha.png","gif":"gif/working.gif","webp_alpha":"gif/working_alpha.webp","continuity":{"adjacent_mae":[10.95,6.51,4.29,11.43,5.61,7.85,5.24],"loop_seam_mae":15.67,"max_step":11.43},"frames":[{"index":1,"id":"gaze_down","label":"视线落屏","duration_ms":160,"png":"frames/working/01_gaze_down.png","alpha":"frames_alpha/working/01_gaze_down.png"},{"index":2,"id":"focus_set","label":"专注聚焦","duration_ms":160,"png":"frames/working/02_focus_set.png","alpha":"frames_alpha/working/02_focus_set.png"},{"index":3,"id":"hand_prepare","label":"抬手预备","duration_ms":160,"png":"frames/working/03_hand_prepare.png","alpha":"frames_alpha/working/03_hand_prepare.png"},{"index":4,"id":"typing_start","label":"开始输入","duration_ms":140,"png":"frames/working/04_typing_start.png","alpha":"frames_alpha/working/04_typing_start.png"},{"index":5,"id":"typing_continue","label":"双手输入","duration_ms":140,"png":"frames/working/05_typing_continue.png","alpha":"frames_alpha/working/05_typing_continue.png"},{"index":6,"id":"brief_pause","label":"短暂停顿","duration_ms":240,"png":"frames/working/06_brief_pause.png","alpha":"frames_alpha/working/06_brief_pause.png"},{"index":7,"id":"small_nod","label":"微颔首","duration_ms":180,"png":"frames/working/07_small_nod.png","alpha":"frames_alpha/working/07_small_nod.png"},{"index":8,"id":"refocus","label":"回到专注","duration_ms":160,"png":"frames/working/08_refocus.png","alpha":"frames_alpha/working/08_refocus.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/working_loop.gif","loop_webp_alpha":"gif/working_loop_alpha.webp","loop_total_ms":2360},{"id":"answering","label":"问答中","en":"Answering","frame_count":8,"fps":6,"loop":true,"total_ms":1420,"sheet_opaque":"sheets/answering_opaque.png","sheet_alpha":"sheets/answering_alpha.png","gif":"gif/answering.gif","webp_alpha":"gif/answering_alpha.webp","continuity":{"adjacent_mae":[6.17,8.72,6.61,13.14,2.36,4.29,7.94],"loop_seam_mae":15.01,"max_step":13.14},"frames":[{"index":1,"id":"attentive_gaze","label":"正视倾听","duration_ms":180,"png":"frames/answering/01_attentive_gaze.png","alpha":"frames_alpha/answering/01_attentive_gaze.png"},{"index":2,"id":"brow_lift","label":"眉眼微扬","duration_ms":140,"png":"frames/answering/02_brow_lift.png","alpha":"frames_alpha/answering/02_brow_lift.png"},{"index":3,"id":"mouth_open","label":"开口应答","duration_ms":160,"png":"frames/answering/03_mouth_open.png","alpha":"frames_alpha/answering/03_mouth_open.png"},{"index":4,"id":"gesture_start","label":"抬手示意","duration_ms":180,"png":"frames/answering/04_gesture_start.png","alpha":"frames_alpha/answering/04_gesture_start.png"},{"index":5,"id":"gesture_explain","label":"倾身解说","duration_ms":180,"png":"frames/answering/05_gesture_explain.png","alpha":"frames_alpha/answering/05_gesture_explain.png"},{"index":6,"id":"gesture_expand","label":"手势展开","duration_ms":180,"png":"frames/answering/06_gesture_expand.png","alpha":"frames_alpha/answering/06_gesture_expand.png"},{"index":7,"id":"conclude_smile","label":"收尾微笑","duration_ms":200,"png":"frames/answering/07_conclude_smile.png","alpha":"frames_alpha/answering/07_conclude_smile.png"},{"index":8,"id":"return_listen","label":"回到倾听","duration_ms":200,"png":"frames/answering/08_return_listen.png","alpha":"frames_alpha/answering/08_return_listen.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/answering_loop.gif","loop_webp_alpha":"gif/answering_loop_alpha.webp","loop_total_ms":2460},{"id":"confused","label":"疑惑中","en":"Confused","frame_count":8,"fps":5,"loop":true,"total_ms":1640,"sheet_opaque":"sheets/confused_opaque.png","sheet_alpha":"sheets/confused_alpha.png","gif":"gif/confused.gif","webp_alpha":"gif/confused_alpha.webp","continuity":{"adjacent_mae":[7.77,9.67,19.7,14.86,6.25,9.19,13.35],"loop_seam_mae":17.62,"max_step":19.7},"frames":[{"index":1,"id":"neutral_gaze","label":"平静正视","duration_ms":180,"png":"frames/confused/01_neutral_gaze.png","alpha":"frames_alpha/confused/01_neutral_gaze.png"},{"index":2,"id":"brow_knit","label":"眉心微蹙","duration_ms":180,"png":"frames/confused/02_brow_knit.png","alpha":"frames_alpha/confused/02_brow_knit.png"},{"index":3,"id":"head_tilt","label":"歪头思索","duration_ms":200,"png":"frames/confused/03_head_tilt.png","alpha":"frames_alpha/confused/03_head_tilt.png"},{"index":4,"id":"lip_press","label":"抿嘴迟疑","duration_ms":200,"png":"frames/confused/04_lip_press.png","alpha":"frames_alpha/confused/04_lip_press.png"},{"index":5,"id":"hand_to_chin","label":"手抵下颌","duration_ms":220,"png":"frames/confused/05_hand_to_chin.png","alpha":"frames_alpha/confused/05_hand_to_chin.png"},{"index":6,"id":"glance_up","label":"目光上扬","duration_ms":260,"png":"frames/confused/06_glance_up.png","alpha":"frames_alpha/confused/06_glance_up.png"},{"index":7,"id":"deeper_puzzle","label":"更显不解","duration_ms":220,"png":"frames/confused/07_deeper_puzzle.png","alpha":"frames_alpha/confused/07_deeper_puzzle.png"},{"index":8,"id":"blink_reset","label":"轻眨回神","duration_ms":180,"png":"frames/confused/08_blink_reset.png","alpha":"frames_alpha/confused/08_blink_reset.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/confused_loop.gif","loop_webp_alpha":"gif/confused_loop_alpha.webp","loop_total_ms":2920},{"id":"apologizing","label":"抱歉ing","en":"Apologizing","frame_count":8,"fps":5,"loop":true,"total_ms":1780,"sheet_opaque":"sheets/apologizing_opaque.png","sheet_alpha":"sheets/apologizing_alpha.png","gif":"gif/apologizing.gif","webp_alpha":"gif/apologizing_alpha.webp","continuity":{"adjacent_mae":[4.66,4.83,8.21,13.3,10.69,12.71,9.85],"loop_seam_mae":13.46,"max_step":13.3},"frames":[{"index":1,"id":"polite_smile","label":"礼貌浅笑","duration_ms":180,"png":"frames/apologizing/01_polite_smile.png","alpha":"frames_alpha/apologizing/01_polite_smile.png"},{"index":2,"id":"smile_fade","label":"笑意收起","duration_ms":180,"png":"frames/apologizing/02_smile_fade.png","alpha":"frames_alpha/apologizing/02_smile_fade.png"},{"index":3,"id":"gaze_drop","label":"垂眸","duration_ms":220,"png":"frames/apologizing/03_gaze_drop.png","alpha":"frames_alpha/apologizing/03_gaze_drop.png"},{"index":4,"id":"head_dip","label":"微低头","duration_ms":220,"png":"frames/apologizing/04_head_dip.png","alpha":"frames_alpha/apologizing/04_head_dip.png"},{"index":5,"id":"hand_on_chest","label":"手抚胸前","duration_ms":260,"png":"frames/apologizing/05_hand_on_chest.png","alpha":"frames_alpha/apologizing/05_hand_on_chest.png"},{"index":6,"id":"slight_bow","label":"轻躬致歉","duration_ms":300,"png":"frames/apologizing/06_slight_bow.png","alpha":"frames_alpha/apologizing/06_slight_bow.png"},{"index":7,"id":"glance_up","label":"抬眼试探","duration_ms":220,"png":"frames/apologizing/07_glance_up.png","alpha":"frames_alpha/apologizing/07_glance_up.png"},{"index":8,"id":"soft_return","label":"歉意浅笑","duration_ms":200,"png":"frames/apologizing/08_soft_return.png","alpha":"frames_alpha/apologizing/08_soft_return.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/apologizing_loop.gif","loop_webp_alpha":"gif/apologizing_loop_alpha.webp","loop_total_ms":3180},{"id":"overwhelmed","label":"崩溃中","en":"Overwhelmed","frame_count":8,"fps":5,"loop":true,"total_ms":1780,"sheet_opaque":"sheets/overwhelmed_opaque.png","sheet_alpha":"sheets/overwhelmed_alpha.png","gif":"gif/overwhelmed.gif","webp_alpha":"gif/overwhelmed_alpha.webp","continuity":{"adjacent_mae":[3.75,2.3,5.36,12.76,9.57,8.79,12.35],"loop_seam_mae":16.12,"max_step":12.76},"frames":[{"index":1,"id":"forced_smile","label":"强撑微笑","duration_ms":180,"png":"frames/overwhelmed/01_forced_smile.png","alpha":"frames_alpha/overwhelmed/01_forced_smile.png"},{"index":2,"id":"smile_stiffen","label":"笑意僵住","duration_ms":180,"png":"frames/overwhelmed/02_smile_stiffen.png","alpha":"frames_alpha/overwhelmed/02_smile_stiffen.png"},{"index":3,"id":"brow_droop","label":"眉眼低垂","duration_ms":200,"png":"frames/overwhelmed/03_brow_droop.png","alpha":"frames_alpha/overwhelmed/03_brow_droop.png"},{"index":4,"id":"eyes_close","label":"闭眼轻叹","duration_ms":220,"png":"frames/overwhelmed/04_eyes_close.png","alpha":"frames_alpha/overwhelmed/04_eyes_close.png"},{"index":5,"id":"hand_on_forehead","label":"手扶额头","duration_ms":260,"png":"frames/overwhelmed/05_hand_on_forehead.png","alpha":"frames_alpha/overwhelmed/05_hand_on_forehead.png"},{"index":6,"id":"head_low","label":"低头疲惫","duration_ms":280,"png":"frames/overwhelmed/06_head_low.png","alpha":"frames_alpha/overwhelmed/06_head_low.png"},{"index":7,"id":"tired_sigh","label":"无声叹气","duration_ms":240,"png":"frames/overwhelmed/07_tired_sigh.png","alpha":"frames_alpha/overwhelmed/07_tired_sigh.png"},{"index":8,"id":"face_cover","label":"掩面回神","duration_ms":220,"png":"frames/overwhelmed/08_face_cover.png","alpha":"frames_alpha/overwhelmed/08_face_cover.png"}],"pingpong_order":[0,1,2,3,4,5,6,7,6,5,4,3,2,1],"recommended_playback":"pingpong","loop_gif":"gif/overwhelmed_loop.gif","loop_webp_alpha":"gif/overwhelmed_loop_alpha.webp","loop_total_ms":3160},{"id":"answering_16","base_id":"answering","label":"问答中 · 16帧稳定版","en":"Answering (16f stabilized)","frame_count":16,"fps":7.5,"loop":true,"recommended_playback":"loop","total_ms":2130,"sheet_opaque":"sheets/answering_16_stable_opaque.png","sheet_alpha":"sheets/answering_16_stable_alpha.png","gif":"gif/answering_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":247,"target_head_center_x":195.5,"max_head_center_jump":8.25,"face_scale_range":[0.95,1.0556],"bottom_scale_range":[0.9246,1.0627],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.084},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[248,248,248,245,249,249,249,246,248,244,247,247,248,246,248,247],"adjacent_mae":[7.28,8.05,14.92,17.02,2.4,4.31,11.4,9.5,14.98,14.17,2.59,5.23,8.88,9.9,11.54],"report":"interp-experiment/answering_16_stable_v4_report.json"},"source_8f":{"id":"answering","sheet_opaque":"sheets/answering_opaque.png","sheet_alpha":"sheets/answering_alpha.png","gif":"gif/answering.gif","total_ms":1420},"frames":[{"index":1,"id":"k1","label":"正视倾听","duration_ms":180,"png":"frames16/answering/01_k1.png","alpha":"frames16_alpha/answering/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":80,"png":"frames16/answering/02_h1.png","alpha":"frames16_alpha/answering/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"眉眼微扬","duration_ms":140,"png":"frames16/answering/03_k2.png","alpha":"frames16_alpha/answering/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":75,"png":"frames16/answering/04_h2.png","alpha":"frames16_alpha/answering/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"开口应答","duration_ms":160,"png":"frames16/answering/05_k3.png","alpha":"frames16_alpha/answering/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":85,"png":"frames16/answering/06_h3.png","alpha":"frames16_alpha/answering/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"抬手示意","duration_ms":180,"png":"frames16/answering/07_k4.png","alpha":"frames16_alpha/answering/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":90,"png":"frames16/answering/08_h4.png","alpha":"frames16_alpha/answering/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"倾身解说","duration_ms":180,"png":"frames16/answering/09_k5.png","alpha":"frames16_alpha/answering/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":90,"png":"frames16/answering/10_h5.png","alpha":"frames16_alpha/answering/10_h5.png","kind":"interpolated"},{"index":11,"id":"k6","label":"手势展开","duration_ms":180,"png":"frames16/answering/11_k6.png","alpha":"frames16_alpha/answering/11_k6.png","kind":"keyframe"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":95,"png":"frames16/answering/12_h6.png","alpha":"frames16_alpha/answering/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"收尾微笑","duration_ms":200,"png":"frames16/answering/13_k7.png","alpha":"frames16_alpha/answering/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":100,"png":"frames16/answering/14_h7.png","alpha":"frames16_alpha/answering/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"回到倾听","duration_ms":200,"png":"frames16/answering/15_k8.png","alpha":"frames16_alpha/answering/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":95,"png":"frames16/answering/16_h8.png","alpha":"frames16_alpha/answering/16_h8.png","kind":"interpolated"}]},{"id":"overwhelmed_16","base_id":"overwhelmed","label":"崩溃中 · 16帧稳定版","en":"Overwhelmed (16f stabilized)","frame_count":16,"fps":6,"loop":true,"recommended_playback":"loop","total_ms":2670,"sheet_opaque":"sheets/overwhelmed_16_stable_opaque.png","sheet_alpha":"sheets/overwhelmed_16_stable_alpha.png","gif":"gif/overwhelmed_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":247,"target_head_center_x":195.5,"max_head_center_jump":12.8,"face_scale_range":[0.9611,1.0165],"bottom_scale_range":[0.9752,1.0785],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.084},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[247,246,248,247,248,248,248,247,248,247,249,249,249,248,250,248],"adjacent_mae":[8.63,9.93,6.83,7.23,8.46,9.58,7,7.56,7.93,8.45,9.21,11.95,10.82,15.22,18.31],"report":"interp-experiment/overwhelmed_16_stable_v4_report.json"},"source_8f":{"id":"overwhelmed","sheet_opaque":"sheets/overwhelmed_opaque.png","sheet_alpha":"sheets/overwhelmed_alpha.png","gif":"gif/overwhelmed.gif","total_ms":1780},"frames":[{"index":1,"id":"k1","label":"强撑微笑","duration_ms":180,"png":"frames16/overwhelmed/01_k1.png","alpha":"frames16_alpha/overwhelmed/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":90,"png":"frames16/overwhelmed/02_h1.png","alpha":"frames16_alpha/overwhelmed/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"笑意僵住","duration_ms":180,"png":"frames16/overwhelmed/03_k2.png","alpha":"frames16_alpha/overwhelmed/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":95,"png":"frames16/overwhelmed/04_h2.png","alpha":"frames16_alpha/overwhelmed/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"眉眼低垂","duration_ms":200,"png":"frames16/overwhelmed/05_k3.png","alpha":"frames16_alpha/overwhelmed/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":105,"png":"frames16/overwhelmed/06_h3.png","alpha":"frames16_alpha/overwhelmed/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"闭眼轻叹","duration_ms":220,"png":"frames16/overwhelmed/07_k4.png","alpha":"frames16_alpha/overwhelmed/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":120,"png":"frames16/overwhelmed/08_h4.png","alpha":"frames16_alpha/overwhelmed/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"手扶额头","duration_ms":260,"png":"frames16/overwhelmed/09_k5.png","alpha":"frames16_alpha/overwhelmed/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":135,"png":"frames16/overwhelmed/10_h5.png","alpha":"frames16_alpha/overwhelmed/10_h5.png","kind":"interpolated"},{"index":11,"id":"k6","label":"低头疲惫","duration_ms":280,"png":"frames16/overwhelmed/11_k6.png","alpha":"frames16_alpha/overwhelmed/11_k6.png","kind":"keyframe"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":130,"png":"frames16/overwhelmed/12_h6.png","alpha":"frames16_alpha/overwhelmed/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"无声叹气","duration_ms":240,"png":"frames16/overwhelmed/13_k7.png","alpha":"frames16_alpha/overwhelmed/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":115,"png":"frames16/overwhelmed/14_h7.png","alpha":"frames16_alpha/overwhelmed/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"掩面回神","duration_ms":220,"png":"frames16/overwhelmed/15_k8.png","alpha":"frames16_alpha/overwhelmed/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":100,"png":"frames16/overwhelmed/16_h8.png","alpha":"frames16_alpha/overwhelmed/16_h8.png","kind":"interpolated"}]},{"id":"waiting_16","base_id":"waiting","label":"等待中 · 16帧稳定版","en":"Waiting (16f stabilized)","frame_count":16,"fps":6.5,"loop":true,"recommended_playback":"loop","total_ms":2460,"sheet_opaque":"sheets/waiting_16_stable_opaque.png","sheet_alpha":"sheets/waiting_16_stable_alpha.png","gif":"gif/waiting_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":248,"target_head_center_x":195,"max_head_center_jump":6.95,"face_scale_range":[0.9688,1.0333],"bottom_scale_range":[0.9307,1.0102],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.106},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[248,246,248,248,248,247,247,247,247,247,248,248,248,248,248,247],"adjacent_mae":[15.82,14.84,3.05,4.25,7.44,7.32,12.51,15.95,1.45,8.57,12.89,13.7,7.38,8.37,8],"report":"interp-experiment/waiting_16_stable_v4_report.json"},"source_8f":{"id":"waiting","sheet_opaque":"sheets/waiting_opaque.png","sheet_alpha":"sheets/waiting_alpha.png","gif":"gif/waiting.gif","total_ms":1640},"frames":[{"index":1,"id":"k1","label":"待机注视","duration_ms":200,"png":"frames16/waiting/01_k1.png","alpha":"frames16_alpha/waiting/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":80,"png":"frames16/waiting/02_h1.png","alpha":"frames16_alpha/waiting/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"轻眨眨眼","duration_ms":120,"png":"frames16/waiting/03_k2.png","alpha":"frames16_alpha/waiting/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":75,"png":"frames16/waiting/04_h2.png","alpha":"frames16_alpha/waiting/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"视线左移","duration_ms":180,"png":"frames16/waiting/05_k3.png","alpha":"frames16_alpha/waiting/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":90,"png":"frames16/waiting/06_h3.png","alpha":"frames16_alpha/waiting/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"视线右移","duration_ms":180,"png":"frames16/waiting/07_k4.png","alpha":"frames16_alpha/waiting/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":100,"png":"frames16/waiting/08_h4.png","alpha":"frames16_alpha/waiting/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"抬手近颊","duration_ms":220,"png":"frames16/waiting/09_k5.png","alpha":"frames16_alpha/waiting/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":135,"png":"frames16/waiting/10_h5.png","alpha":"frames16_alpha/waiting/10_h5.png","kind":"interpolated"},{"index":11,"id":"k6","label":"托腮静候","duration_ms":320,"png":"frames16/waiting/11_k6.png","alpha":"frames16_alpha/waiting/11_k6.png","kind":"keyframe"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":135,"png":"frames16/waiting/12_h6.png","alpha":"frames16_alpha/waiting/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"轻舒一口气","duration_ms":220,"png":"frames16/waiting/13_k7.png","alpha":"frames16_alpha/waiting/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":105,"png":"frames16/waiting/14_h7.png","alpha":"frames16_alpha/waiting/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"回到待机","duration_ms":200,"png":"frames16/waiting/15_k8.png","alpha":"frames16_alpha/waiting/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":100,"png":"frames16/waiting/16_h8.png","alpha":"frames16_alpha/waiting/16_h8.png","kind":"interpolated"}]},{"id":"working_16","base_id":"working","label":"工作中 · 16帧稳定版","en":"Working (16f stabilized)","frame_count":16,"fps":8,"loop":true,"recommended_playback":"loop","total_ms":2010,"sheet_opaque":"sheets/working_16_stable_opaque.png","sheet_alpha":"sheets/working_16_stable_alpha.png","gif":"gif/working_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":248.5,"target_head_center_x":194.8,"max_head_center_jump":5.94,"face_scale_range":[0.9861,1.0441],"bottom_scale_range":[0.9009,1.0275],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.097},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[247,247,249,248,249,248,248,245,248,245,248,248,249,249,250,243],"adjacent_mae":[6.13,9.51,2.14,4.31,7.11,7.45,16.3,18.57,10.06,11.34,15.68,14.32,5.11,4.72,12.47],"report":"interp-experiment/working_16_stable_v4_report.json"},"source_8f":{"id":"working","sheet_opaque":"sheets/working_opaque.png","sheet_alpha":"sheets/working_alpha.png","gif":"gif/working.gif","total_ms":1340},"frames":[{"index":1,"id":"k1","label":"视线落屏","duration_ms":160,"png":"frames16/working/01_k1.png","alpha":"frames16_alpha/working/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":80,"png":"frames16/working/02_h1.png","alpha":"frames16_alpha/working/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"专注聚焦","duration_ms":160,"png":"frames16/working/03_k2.png","alpha":"frames16_alpha/working/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":80,"png":"frames16/working/04_h2.png","alpha":"frames16_alpha/working/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"抬手预备","duration_ms":160,"png":"frames16/working/05_k3.png","alpha":"frames16_alpha/working/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":75,"png":"frames16/working/06_h3.png","alpha":"frames16_alpha/working/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"开始输入","duration_ms":140,"png":"frames16/working/07_k4.png","alpha":"frames16_alpha/working/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":70,"png":"frames16/working/08_h4.png","alpha":"frames16_alpha/working/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"双手输入","duration_ms":140,"png":"frames16/working/09_k5.png","alpha":"frames16_alpha/working/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":95,"png":"frames16/working/10_h5.png","alpha":"frames16_alpha/working/10_h5.png","kind":"interpolated"},{"index":11,"id":"k6","label":"短暂停顿","duration_ms":240,"png":"frames16/working/11_k6.png","alpha":"frames16_alpha/working/11_k6.png","kind":"keyframe"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":105,"png":"frames16/working/12_h6.png","alpha":"frames16_alpha/working/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"微颔首","duration_ms":180,"png":"frames16/working/13_k7.png","alpha":"frames16_alpha/working/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":85,"png":"frames16/working/14_h7.png","alpha":"frames16_alpha/working/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"回到专注","duration_ms":160,"png":"frames16/working/15_k8.png","alpha":"frames16_alpha/working/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":80,"png":"frames16/working/16_h8.png","alpha":"frames16_alpha/working/16_h8.png","kind":"interpolated"}]},{"id":"confused_16","base_id":"confused","label":"疑惑中 · 16帧稳定版","en":"Confused (16f stabilized)","frame_count":16,"fps":6.5,"loop":true,"recommended_playback":"loop","total_ms":2460,"sheet_opaque":"sheets/confused_16_stable_opaque.png","sheet_alpha":"sheets/confused_16_stable_alpha.png","gif":"gif/confused_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":238,"target_head_center_x":200,"max_head_center_jump":7.07,"face_scale_range":[0.952,1.0128],"bottom_scale_range":[0.9203,1.0248],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.099},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[237,235,238,237,239,238,238,238,238,238,238,237,238,238,239,238],"adjacent_mae":[12.93,14.21,14.73,11.46,5.08,12.7,12.16,5.13,4.76,5.24,4.38,7.38,5.43,3.23,10.2],"report":"interp-experiment/confused_16_stable_v4_report.json"},"source_8f":{"id":"confused","sheet_opaque":"sheets/confused_opaque.png","sheet_alpha":"sheets/confused_alpha.png","gif":"gif/confused.gif","total_ms":1640},"frames":[{"index":1,"id":"k1","label":"平静正视","duration_ms":180,"png":"frames16/confused/01_k1.png","alpha":"frames16_alpha/confused/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":90,"png":"frames16/confused/02_h1.png","alpha":"frames16_alpha/confused/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"眉心微蹙","duration_ms":180,"png":"frames16/confused/03_k2.png","alpha":"frames16_alpha/confused/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":95,"png":"frames16/confused/04_h2.png","alpha":"frames16_alpha/confused/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"歪头思索","duration_ms":200,"png":"frames16/confused/05_k3.png","alpha":"frames16_alpha/confused/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":100,"png":"frames16/confused/06_h3.png","alpha":"frames16_alpha/confused/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"抿嘴迟疑","duration_ms":200,"png":"frames16/confused/07_k4.png","alpha":"frames16_alpha/confused/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":105,"png":"frames16/confused/08_h4.png","alpha":"frames16_alpha/confused/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"手抵下颌","duration_ms":220,"png":"frames16/confused/09_k5.png","alpha":"frames16_alpha/confused/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":120,"png":"frames16/confused/10_h5.png","alpha":"frames16_alpha/confused/10_h5.png","kind":"interpolated"},{"index":11,"id":"k6","label":"目光上扬","duration_ms":260,"png":"frames16/confused/11_k6.png","alpha":"frames16_alpha/confused/11_k6.png","kind":"keyframe"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":120,"png":"frames16/confused/12_h6.png","alpha":"frames16_alpha/confused/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"更显不解","duration_ms":220,"png":"frames16/confused/13_k7.png","alpha":"frames16_alpha/confused/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":100,"png":"frames16/confused/14_h7.png","alpha":"frames16_alpha/confused/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"轻眨回神","duration_ms":180,"png":"frames16/confused/15_k8.png","alpha":"frames16_alpha/confused/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":90,"png":"frames16/confused/16_h8.png","alpha":"frames16_alpha/confused/16_h8.png","kind":"interpolated"}]},{"id":"apologizing_16","base_id":"apologizing","label":"抱歉ing · 16帧稳定版","en":"Apologizing (16f stabilized)","frame_count":16,"fps":6.4,"loop":true,"recommended_playback":"loop","total_ms":2500,"sheet_opaque":"sheets/apologizing_16_stable_opaque.png","sheet_alpha":"sheets/apologizing_16_stable_alpha.png","gif":"gif/apologizing_16_stable.gif","stabilization":{"required":true,"method":"piecewise-uniform(head) + bottom-affine + foreground color match","method_version":"v4-piecewise-uniform","target_head_width":240,"target_head_center_x":199,"max_head_center_jump":6.22,"face_scale_range":[0.9717,1.0169],"bottom_scale_range":[0.9515,1.0507],"lighting_match":{"reference_frame":1,"max_gain_deviation":0.065},"target_top":62,"target_bottom":363,"body_bottoms":[363,363,363,363,363,363,363,363,363,363,363,363,363,363,363,363],"head_widths":[240,240,241,241,241,241,241,238,240,240,239,241,240,240,241,240],"adjacent_mae":[1.68,4.28,4.59,6.36,2.98,5.9,11.04,7.5,10.75,10.58,12.13,13.58,9.41,12.29,10.56],"report":"interp-experiment/apologizing_16_stable_v4_report.json"},"source_8f":{"id":"apologizing","sheet_opaque":"sheets/apologizing_opaque.png","sheet_alpha":"sheets/apologizing_alpha.png","gif":"gif/apologizing.gif","total_ms":1780},"frames":[{"index":1,"id":"k1","label":"礼貌浅笑","duration_ms":180,"png":"frames16/apologizing/01_k1.png","alpha":"frames16_alpha/apologizing/01_k1.png","kind":"keyframe"},{"index":2,"id":"h1","label":"过渡 1→2","duration_ms":90,"png":"frames16/apologizing/02_h1.png","alpha":"frames16_alpha/apologizing/02_h1.png","kind":"interpolated"},{"index":3,"id":"k2","label":"笑意收起","duration_ms":180,"png":"frames16/apologizing/03_k2.png","alpha":"frames16_alpha/apologizing/03_k2.png","kind":"keyframe"},{"index":4,"id":"h2","label":"过渡 2→3","duration_ms":100,"png":"frames16/apologizing/04_h2.png","alpha":"frames16_alpha/apologizing/04_h2.png","kind":"interpolated"},{"index":5,"id":"k3","label":"垂眸","duration_ms":220,"png":"frames16/apologizing/05_k3.png","alpha":"frames16_alpha/apologizing/05_k3.png","kind":"keyframe"},{"index":6,"id":"h3","label":"过渡 3→4","duration_ms":110,"png":"frames16/apologizing/06_h3.png","alpha":"frames16_alpha/apologizing/06_h3.png","kind":"interpolated"},{"index":7,"id":"k4","label":"微低头","duration_ms":220,"png":"frames16/apologizing/07_k4.png","alpha":"frames16_alpha/apologizing/07_k4.png","kind":"keyframe"},{"index":8,"id":"h4","label":"过渡 4→5","duration_ms":120,"png":"frames16/apologizing/08_h4.png","alpha":"frames16_alpha/apologizing/08_h4.png","kind":"interpolated"},{"index":9,"id":"k5","label":"手抚胸前","duration_ms":260,"png":"frames16/apologizing/09_k5.png","alpha":"frames16_alpha/apologizing/09_k5.png","kind":"keyframe"},{"index":10,"id":"h5","label":"过渡 5→6","duration_ms":140,"png":"frames16/apologizing/10_h5.png","alpha":"frames16_alpha/apologizing/10_h5.png","kind":"interpolated"},{"index":11,"id":"r11","label":"R11 重插值 5→6（手抚胸）","duration_ms":130,"png":"frames16/apologizing/11_r11.png","alpha":"frames16_alpha/apologizing/11_r11.png","kind":"reinterpolated"},{"index":12,"id":"h6","label":"过渡 6→7","duration_ms":130,"png":"frames16/apologizing/12_h6.png","alpha":"frames16_alpha/apologizing/12_h6.png","kind":"interpolated"},{"index":13,"id":"k7","label":"抬眼试探","duration_ms":220,"png":"frames16/apologizing/13_k7.png","alpha":"frames16_alpha/apologizing/13_k7.png","kind":"keyframe"},{"index":14,"id":"h7","label":"过渡 7→8","duration_ms":105,"png":"frames16/apologizing/14_h7.png","alpha":"frames16_alpha/apologizing/14_h7.png","kind":"interpolated"},{"index":15,"id":"k8","label":"歉意浅笑","duration_ms":200,"png":"frames16/apologizing/15_k8.png","alpha":"frames16_alpha/apologizing/15_k8.png","kind":"keyframe"},{"index":16,"id":"h8","label":"过渡 8→1","duration_ms":95,"png":"frames16/apologizing/16_h8.png","alpha":"frames16_alpha/apologizing/16_h8.png","kind":"interpolated"}]}],"interpolation":{"required_method":"stabilized","note":"所有 8→16 / 8→32 插值必须先做 v4 稳定化：颈部以上等比变换避免人脸拉伸，颈部以下独立纵向缩放保证底部填满，前景逐通道光影匹配到主题首帧。未稳定化的插值帧不得进入主包。","reference_script":"interp-experiment/build16_stable_v4.py","approved_sets":["answering_16","overwhelmed_16","waiting_16","working_16","confused_16","apologizing_16"]}};

  /* ================= 2/3 XiaodaiAgent（src/xiaodai-agent.js） ================= */
/* magic-xiaodai 情绪 sprite 前端组件
 * 依赖：同目录 manifest.js（提供 window.XIAODAI_MANIFEST）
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
      throw new Error('XiaodaiAgent: 缺少 manifest，请先引入 manifest.js 或传入 options.manifest');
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

  /* ================= 3/3 XiaodaiReactionBot（src/xiaodai-reaction-bot.js） ================= */
/* magic-xiaodai 个性化 reaction bot
 * 零依赖。依赖同目录 manifest.js 与 xiaodai-agent.js。
 *
 * 目标：在 16 帧稳定版素材内，不再固定 1→16 顺序循环，而是用「动作短语 + 随机停留 + 安全边界切换」
 * 组合出流畅、不重复、有活人感的随机反应；再用「顿挫感」语义标注给微表情提速、给确认状态留白。
 *
 * 用法：
 *   <script src="manifest.js"></script>
 *   <script src="xiaodai-agent.js"></script>
 *   <script src="xiaodai-reaction-bot.js"></script>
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

  var FRAME_COUNT = 16;
  var BASE_THEMES = ['waiting', 'working', 'answering', 'confused', 'apologizing', 'overwhelmed'];

  /*
   * 动作短语用「逻辑关键帧编号 0..7」描述，对应 16 帧 sheet 的 0,2,4,...,14 帧。
   * 奇数帧是相邻关键帧之间的插值帧。expandKeys() 会把任意关键帧序列展开成逐帧连续路径，
   * 因此任何两条短语的连接都不会跳帧。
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

  function baseOf(id) {
    return String(id || '').replace(/_16$/, '');
  }

  function themeIdOf(baseId) {
    return baseOf(baseId) + '_16';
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
    return Number(index) % 2 === 0;
  }

  /* 偶数帧取自身关键帧；插值帧取「正在走向」的目标关键帧，便于顿挫感提前进入/退出。 */
  function keyOfFrame(index) {
    return (((Math.floor(Number(index) / 2)) % 8) + 8) % 8;
  }

  function beatOfFrame(index) {
    return (((Math.ceil(Number(index) / 2)) % 8) + 8) % 8;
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
   * 把 [0,2,3] 这类关键帧短语展开成 16 帧 sheet 的连续索引：
   * [0,1,2,3,4,5,6]。相邻帧永远只差 ±1，不产生跳帧。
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
    push(Number(keys[0]) * 2);
    for (var i = 0; i < keys.length - 1; i++) {
      var from = ((Number(keys[i]) % 8) + 8) % 8;
      var to = ((Number(keys[i + 1]) % 8) + 8) % 8;
      var keySteps = shortestKeySteps(from, to, direction, rng);
      var dir = keySteps < 0 ? -1 : 1;
      var halfSteps = Math.abs(keySteps) * 2;
      for (var s = 1; s <= halfSteps; s++) push(from * 2 + dir * s);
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
      throw new Error('XiaodaiReactionBot: 缺少 manifest，请先引入 manifest.js 或传入 options.manifest');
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
      throw new Error('XiaodaiReactionBot: 主题需要 16 帧稳定版，未找到 ' + id);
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
    throw new Error('XiaodaiReactionBot 固定使用 16 帧稳定版；如需 8 帧请直接使用 XiaodaiAgent');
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
    version: '2.0.1',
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
