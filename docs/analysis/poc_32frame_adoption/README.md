# POC 结论报告：32 帧素材接入（v3.0.0 换代）

proposal：[research_32frame_adoption_v2.md](../research_32frame_adoption_v2.md)（假设表 H1~H12 与三出口裁决规则）

**状态**：POC 已收口——机器判据全部通过；盲评与终裁（2026-12-20）：C 臂出局；B1 行为层幅度收窄复验后抽帧/跳帧现象仍严重且当前无解，**终裁本期交付回到守成 GIF 形态**（32 帧 WebP/PNG 素材保留），对外接口协议与交付方案见 [../../design/system_architecture_v3.0.md](../../design/system_architecture_v3.0.md)。盲评过程记录见 §六，终裁记录见 §七，入口：[demo/README.md](demo/README.md)。

---

## 一、假设表回填（对照 proposal §假设表）

| # | 假设 | 状态 | 证据 |
|---|---|---|---|
| H1 | 6 主题 × 32 帧规格一致 | ✅ 已过 | 导入工具逐帧校验 192 帧全部 320×364 RGBA |
| H2 | 相邻帧与环接形状连续 | ✅ 已过 | 相邻 min 0.9584（working）、环接 min 0.9502（working）——低于调研口径的 0.9503，仍过 0.94 阈值，余量 ≈0.01 贴地飞行 |
| H3 | 帧 1 可作跨主题切换锚点 | ✅ 指标过，人工待验 | 跨主题帧 1 成对 IoU 0.874~0.961；两臂切换语义均实现帧 1 起播 |
| H4 | 稳定帧间跳变无可见断裂 | ✅ 指标过，人工待验 | **修正**：0.95 稳定阈值下 6 主题 32/32 帧全稳定（表退化为全集），跳变约束收窄为近相位 ±(2..10) 帧随机落点（内容差兜底）；机器断言跳变落点/幅度/无过渡帧全过 |
| H5 | WebP q88 ≤3 MB | ✅ 已过 | 实测 6 张共 2.31 MB（383~422 KB/主题） |
| H6 | JitterLoop 扰动参数成立 | 📋 初判：跳变有突兀感（幅度上限已参数化 `jumpMax`，收窄/关闭复验中）；停顿与速率未单独收到负反馈 | 跳变率实测 0.249≈p_jump 0.25、停顿率 0.136≈p_pause 0.15（仅 top-8 高稳定帧）、速率因子区间轮间有变化 |
| H7 | 切换延迟自然度 | ⏳ 待盲评 | B1 边界等待窗口实现；C 臂实测 request→落地平均 232ms / 最大 621ms |
| H8 | GIF 硬边可接受性 | ⏳ 待盲评 | demo 深浅背景切换按钮就绪 |
| H9 | 2 行 sheet 渲染正确（含移动端） | ⏳ 部分过 | 桌面 HTTP 路径全部 200 + 帧几何断言过；iOS/Android 实机未测 |
| H10 | 保留回归项全绿 | ✅ **已过** | C 臂 `node tools/build.mjs && node tests/verify.mjs` 29/29 全绿（RNG 复现、§9 排队语义、主题切换零跳帧、46 短语零删除平移）；B1 等价断言（同 seed 复现 / 双写取后 / 稳定帧边界切换）17/17 |
| H11 | 扰动后循环穿帮周期显著延长 | ⏳ 待盲评 | 机器不可验，连续观看 10 轮判据预置在 demo/README.md |
| H12 | 双臂观感可判定优劣 | 🏁 **终裁（2026-12-20）**：初裁 B1 勉强可接受（跳帧感）·守成可接受（连贯最好）·C 不好；幅度收窄（jumpMax=3）复验后验收者终裁——**自行编排执行序列的抽帧/跳帧现象太严重、当前可能不太好解决，本期交付回到按主题播放 .gif 的守成方案**，32 帧 WebP/PNG 素材保留待后续迭代。裁决详情见 §六/§七 | 三臂 demo 就绪，裁决规则（含守成触发判据）预置在 demo/README.md §裁决规则 |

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

## 六、盲评初步反馈与后续动作（2026-12-20）

**验收者原话摘要**：B1「勉强可以接受，有跳帧现象，需要调优连贯性」；守成「可以接受，连贯性最好，只是缺少变化，长时间看会有机械感」；C「不好，46 个短语机械拼接关键帧效果不好」。

**裁决读法**（对照预注册规则）：

- 单验收者无明确多数 → **守成出口为当前主基调**；C 臂出局，不再投入。
- 两臂短板互补指向 v3.0.0 候选形态：**守成式连贯循环 + 轻扰动**——守成缺的「变化」正是 B1 扰动层的用途，B1 的「跳帧感」定位为跳变幅度问题而非架构问题（jump cut 在 ±(2..10) 幅度下内容差可辨）。幅度上限已参数化复验。
- 机制澄清（验收者曾把跳变记到守成臂上）：守成臂**无任何程序行为**——GIF 素材自带 5s 精确循环直挂；「随机近相位跳变」是 B1 臂行为。守成的机械感正是无扰动精确循环的穿帮表现（H11 反面印证）。

**已落地的响应层优化（识别机制）**：

- overwhelmed 词表扩充（两臂规则同步）：新增 崩溃/崩了/好累/心累/累死/累趴/疲惫/乏力/无语/服了/麻了/裂开/破防/无奈/唉/叹气/难搞/搞不定/没辙/没办法了/摆烂/躺平/不想干/干不动/烦死/好烦/太烦/烦躁/心塞/心态崩 等。盲评列举的 疲惫/无语/心好累/无奈 在原规则下全部漏回 waiting，扩充后全命中。
- 高危单字（累/烦/难）刻意不收，防「累加数据」「麻烦你帮我」「这题好难」误报——实测三个反例均不命中 overwhelmed。
- 回归：verify-b1 17/17 全过；B1/守成两臂规则一致。

**B1 跳变调优入口（demo 参数）**：

- 新增 `jumpMax`（URL `?jumpMax=` / 页内滑杆，实时生效）：跳变幅度上限，0~1 = 关闭跳变（退回纯顺序环播 + 停顿 + 速率），2~4 = 收窄复验连贯性，10 = 原默认。
- 行为验证：jumpMax=3 → 幅度全 ∈ [2,3]；jumpMax=0 → 零跳变；jumpMax=10 → 与原行为一致。

## 七、终裁记录：本期回到守成 GIF 交付（2026-12-20）

**验收者终裁原话**：「自行编排执行序列的问题是抽帧/跳帧现象太严重，目前可能不太好解决。还是回到按主题播放 .gif 的兜底方案。」

**裁决内容**：

- **B1 行为层路线本期出局**：jumpMax 收窄至 ±(2..3) 复验后，程序抽帧/跳帧现象仍严重——归因是素材与机制的矛盾（视频采样相邻帧内容连续，程序跳变落点无论收窄到多窄都是内容不连续点），参数调优只能缓解不能消除，当前无解。
- **守成 GIF 形态升为本期主交付**：GIF 按主题直挂 + 响应层工程化（预载零闪白 / 排队语义 / 事件协议 / 可插拔识别器），即本目录 arm-fallback 臂的形态。
- **素材保留**：32 帧 WebP sheet 与 PNG 帧留档库内，行为层路线（连同 v2.0 §4 JitterLoop 定案参数）挂起为后续迭代方向，重启时素材就绪、从存档续研。

**承接**：交付方案与对外接口协议升版至 [../../design/system_architecture_v3.0.md](../../design/system_architecture_v3.0.md)（§4 对外接口协议为 S2 运行时正式化的契约）；v2.0 归档于 [../../design/archive/system_architecture_v2.0_20261220.md](../../design/archive/system_architecture_v2.0_20261220.md)。

**词表 round-2（终裁后随即完成的响应层增强）**：本地实测 41 真实场景 83% 漏报 → 6 主题词表全增强（两臂同步）→ 45/45 样本全命中 + 高危守界不破 + verify-b1 17/17。词表定稿收录 design v3.0 §3.2。

## 八、目录处置约定（2026-12-20 裁决）

**裁决**：本目录全部内容**暂时保留入库**，作为 design v3.0 与 EPIC-1（STORY-1-01 / STORY-1-02）实施期的证据基线（运行时蓝本 / sha256 对照 / 终裁归因对照）；**正式实现（运行时正式化）合入后，POC 临时产物必须清理**——清理义务已落档 [STORY-1-02 Epic 收口任务](../../scrum/story/story-1-02-release-demo.md)：

- **清理候选**（被正式交付取代后冗余）：`demo/arm-fallback/`（蓝本已移植 src/）、`demo/assets/gif/`（素材已落包）、`demo/arm-c/`（出局臂）、`manifest_v3_fragment.json`（POC 草稿）、`stable_frames.json`（POC 帧稳定度中间数据）；`tools/import_v3_assets.py` 同批评估（POC 导入工具，正式落包不再经它）
- **保留基线**：本 README 与 `demo/README.md`（结论报告与盲评裁决记录）、`demo/arm-b1/`（终裁归因实物对照，后续重启研究起点）、`assets/sheets/` WebP（终裁明确「素材保留」）

清理边界以实施时验收者最终拍板为准；执行后本节同步收口记录。

**执行收口（2026-12-20，STORY-1-02 任务 5）**：STORY-1-01 运行时正式化合入后，按裁决清单执行 `git rm`——

- **已清理**：`demo/arm-fallback/`（蓝本已移植 src/ 并经 verify 42 项 + E2E 18 项验证）、`demo/assets/gif/`（6 张冗余副本；字节基线升级为 `tests/verify_assets.py` `POC_BASELINE_SHA256` 内联指纹常量，门禁不降级）、`demo/arm-c/`、`manifest_v3_fragment.json`、`stable_frames.json`、`tools/import_v3_assets.py`（全部 git 历史可溯）
- **保留在库**：本 README 与 `demo/README.md`（已同步收口处置状态）、`demo/arm-b1/`（注：其 `verify-b1.mjs` 依赖的 `stable_frames.json` 已随清理删除，证据脚本不可复跑，git 历史可溯）、`assets/sheets/` WebP（`manifest.json` `webp_archive` 引用闭环依赖它）
- 清理后回归：`verify.mjs` 42/42 + `verify_assets.py` 8/8 + `release.py --zip` 三档自检全过
