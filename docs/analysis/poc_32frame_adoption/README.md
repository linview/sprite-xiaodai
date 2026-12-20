# POC 结论报告：32 帧素材接入（v3.0.0 换代）

proposal：[research_32frame_adoption_v2.md](../research_32frame_adoption_v2.md)（假设表 H1~H12 与三出口裁决规则）

**状态**：机器可验判据全部收口（本报告）；观感判据待盲评（入口：[demo/README.md](demo/README.md)，裁决规则已预置）。

---

## 一、假设表回填（对照 proposal §假设表）

| # | 假设 | 状态 | 证据 |
|---|---|---|---|
| H1 | 6 主题 × 32 帧规格一致 | ✅ 已过 | 导入工具逐帧校验 192 帧全部 320×364 RGBA |
| H2 | 相邻帧与环接形状连续 | ✅ 已过 | 相邻 min 0.9584（working）、环接 min 0.9502（working）——低于调研口径的 0.9503，仍过 0.94 阈值，余量 ≈0.01 贴地飞行 |
| H3 | 帧 1 可作跨主题切换锚点 | ✅ 指标过，人工待验 | 跨主题帧 1 成对 IoU 0.874~0.961；两臂切换语义均实现帧 1 起播 |
| H4 | 稳定帧间跳变无可见断裂 | ✅ 指标过，人工待验 | **修正**：0.95 稳定阈值下 6 主题 32/32 帧全稳定（表退化为全集），跳变约束收窄为近相位 ±(2..10) 帧随机落点（内容差兜底）；机器断言跳变落点/幅度/无过渡帧全过 |
| H5 | WebP q88 ≤3 MB | ✅ 已过 | 实测 6 张共 2.31 MB（383~422 KB/主题） |
| H6 | JitterLoop 扰动参数成立 | ⏳ 机器过，观感待盲评 | 跳变率实测 0.249≈p_jump 0.25、停顿率 0.136≈p_pause 0.15（仅 top-8 高稳定帧）、速率因子区间轮间有变化 |
| H7 | 切换延迟自然度 | ⏳ 待盲评 | B1 边界等待窗口实现；C 臂实测 request→落地平均 232ms / 最大 621ms |
| H8 | GIF 硬边可接受性 | ⏳ 待盲评 | demo 深浅背景切换按钮就绪 |
| H9 | 2 行 sheet 渲染正确（含移动端） | ⏳ 部分过 | 桌面 HTTP 路径全部 200 + 帧几何断言过；iOS/Android 实机未测 |
| H10 | 保留回归项全绿 | ✅ **已过** | C 臂 `node tools/build.mjs && node tests/verify.mjs` 29/29 全绿（RNG 复现、§9 排队语义、主题切换零跳帧、46 短语零删除平移）；B1 等价断言（同 seed 复现 / 双写取后 / 稳定帧边界切换）17/17 |
| H11 | 扰动后循环穿帮周期显著延长 | ⏳ 待盲评 | 机器不可验，连续观看 10 轮判据预置在 demo/README.md |
| H12 | 双臂观感可判定优劣 | ⏳ 待盲评 | 三臂 demo 就绪，裁决规则（含守成触发判据）预置在 demo/README.md §裁决规则 |

机器判据小计：**H1/H2/H5/H10 硬判据全过，H3/H4/H6/H9 机器可验部分全过**；观感判据（H6 尾项/H7/H8/H11/H12）待盲评，裁决规则已预注册，不事后放宽。

## 二、证据索引

| 产物 | 路径 | 判据入口 |
|---|---|---|
| 导入工具（幂等，sha256 重跑一致） | `tools/import_v3_assets.py` | `python3 tools/import_v3_assets.py --src <素材包> --out docs/analysis/poc_32frame_adoption` |
| WebP sheet ×6（2 行 × 16 帧，5120×728） | `assets/sheets/<theme>_32_stable.webp` | 工具内置写后自检（掩码 IoU=1.0000）+ 帧序外部验证（192 格 MAE 最优匹配全对） |
| 逐帧稳定度数据 | `stable_frames.json` | 0.95 阈值下稳定帧=全集；top-8 高稳定帧名单见其 `stability_by_frame` 降序 |
| manifest 草稿 | `manifest_v3_fragment.json` | — |
| B1 臂（JitterLoop） | `demo/arm-b1/` | `node docs/analysis/poc_32frame_adoption/demo/arm-b1/verify-b1.mjs` → 17/17 |
| C 臂（随机框架平移） | `demo/arm-c/` | `node tools/build.mjs && node tests/verify.mjs` → 29/29（src/tests 改动在 worktree，不进本 MR，见 §四） |
| 守成臂（GIF 循环 + 响应层） | `demo/arm-fallback/` | Node 双分支验证（命名空间 / 浏览器构造器直挂）+ classifyMessage 6/6 |
| 兜底 GIF ×6 | `demo/assets/gif/` | 守成臂素材 |
| 盲评操作指引 | `demo/README.md` | 三臂同框架、同消息集、裁决规则预注册 |

## 三、盲评前已知的先验观察（不影响裁决，供验收者对照）

- **C 臂最大风险是迟滞而非碎剪**：46 条短语平移后帧数纯 ×2，中位短语 33 帧 × 156ms ≈ 5.1s（v2 约 0.9~2.2s）；29/46 条单次播放即横跨整圈。若观感「反应慢」，候选调节：speed 1.5~2 / 帧时长减半 / 重编短语缩短跳距。
- **C 臂碎剪候选点**：17/46 条含 A→B→A 关键位往返振荡（如 working/type_burst 4→3→4），密度高时可能读作机械摆动；CADENCE 的 8 拍语义按 v2 姿势编写，在 v3 关键位上可能压在错误的情绪瞬间。
- **B1 跳变设计修正**：全帧皆稳定（形状维度）意味着「稳定帧」不再构成跳变约束，B1 以近相位幅度兜底内容差；跳变特性可经 URL 参数 `?jump=0` 关闭对比裸循环。
- **守成臂 GIF 硬边**：1-bit alpha 无半透明过渡，深色背景预期可见硬边（README「羽化 GIF」物理上不成立，见 proposal 素材实测节）。

## 四、MR 边界与复现说明

- 本 MR 只含**证据文件**（素材 sheet、稳定帧数据、三臂 demo、判据脚本、本结论）。
- C 臂为侵入式验证：src/tests/manifest/tools 的平移改动**按 POC 铁律留在 worktree、不进主干**。其判据结果（29/29 全绿）已在 worktree 实测并记录于 PR 描述；若 C 臂在盲评中胜出，平移改动将在后续实现 Story 中正式重做并 review，而非直接合并本 worktree。
- B1 / 守成臂的 demo 运行时为自包含新文件（不依赖 src 改动），检出本分支即可跑：`cd docs/analysis/poc_32frame_adoption && python3 -m http.server 8032`。

## 五、过程意外与修复（均已闭环）

1. `apologizing_32_stable.webp` 曾落盘 0 字节损坏——幂等重跑导入工具修复，6 张 sheet 掩码 IoU 自检 1.0000 全过。
2. 守成臂 UMD 浏览器分支曾误挂命名空间对象导致 `new XiaodaiFallback(...)` 抛 TypeError——改为构造器直挂 + 辅助 API 挂静态属性（与主包 UMD 形态一致），Node / 模拟浏览器双分支验证通过。
3. working 主题环接 IoU 0.9502 低于此前调研口径 0.9503（掩码阈值差异，非素材变化），已如实回填 H2。
