# v0.3.0 demo 使用说明（终裁版：GIF 守成交付）

设计文档：[design/system_architecture_v3.0.md](../../design/system_architecture_v3.0.md)（交互原理 §2 / 主题映射 §3 / **对外接口协议 §4** / 素材 §5）
POC 裁决记录：[../README.md](../README.md)（终裁：行为层抽帧/跳帧无解，本期 GIF 守成交付；素材保留待后续）

## 页面处置状态（2026-12-20 POC 清理收口）

| 页面 | 状态 | 说明 |
|---|---|---|
| `arm-fallback/` | **已清理**（STORY-1-02 POC 清理，git 历史可溯） | 守成运行蓝本已正式化为主包 `src/xiaodai-reaction-bot.js`（STORY-1-01），同框架演示由主仓 `index.html` / `preview-reaction-bot.html` 承接 |
| `arm-b1/` | **保留** | 行为层路线存档演示：JitterLoop 定案参数（`jumpMax` 等），供后续重启研究对照，**不进本期交付**（WebP sheet，2 行 × 16 帧）。⚠️ 其证据脚本 `verify-b1.mjs` 依赖的 `stable_frames.json` 已随清理删除，脚本不可复跑（git 历史可溯），重启研究时按历史版本恢复该数据 |
| `arm-c/` | **已清理**（同上，git 历史可溯） | POC 出局臂（短语拼接路线被盲评否定） |
| `assets/gif/` | **已清理**（同上） | 冗余素材副本；字节基线升级为 `tests/verify_assets.py` `POC_BASELINE_SHA256` 指纹常量 |

## 本地打开（仅存档页）

```bash
cd docs/analysis/poc_32frame_adoption && python3 -m http.server 8032
#   http://localhost:8032/demo/arm-b1/index.html   ← 行为层存档（对照用）
#   本期交付形态演示已迁主仓：仓库根 index.html / preview-reaction-bot.html
```

## 交互演示动线（原 arm-fallback 页结论存档，动线在主仓演示页继续可用）

1. 消息输入回车发送，观察识别 → 主题切换（预载完成零闪白）：
   - 「这是什么意思？」→ confused ；「帮我部署一下」→ working ；「疲惫/无语/唉，服了」→ overwhelmed
   - 「稍等」→ waiting（显式待机词）；「弄错了，不好意思」→ apologizing；「说说这个方案」→ answering
   - 词表实测：41 真实场景盲评后增强，45/45 样本全命中（忙死了/扛不住了/写个文档/如何使用/咋回事/我错了…）
2. 点「预载全部 6 主题」暖机后再切主题：零等待落地（首次未暖机切换有加载等待，为预载语义）
3. 深色背景切换：GIF 硬边可见性（浅底最佳、深底可接受的盲评结论）
4. 页面 log 面板可看 `reaction`（识别结果 + 命中词）与 `emotion`（切换落地）两类事件——即 design §4.4 事件协议

## 参数（arm-b1 存档页）

URL `?seed=&jump=&jumpMax=&pause=&speed=`；`jumpMax` 0~1 关闭跳变，10 为 POC 宽档——该页仅为行为层路线的参数存档，与本期交付无关。

## 词表 v0.3.0 增强速览（design §3.2 定稿）

6 主题全增强（两页运行时同步，本地实测 41 场景 83% 漏报驱动第二轮扩充）：apologizing +我错了/我的错/打扰了…；overwhelmed 扩至 60+ 词条（扛不住/忙死/困死/要疯/头大/内卷/加班/996/想辞职/burnout…）；confused +没听懂/咋回事/如何/怎么用…；working +文档/数据/bug/上线/联调/统计/commit…；answering +请问/咨询/问一下/讲解…；waiting +等等/稍等/先这样/下班…（显式待机）。高危单字（错/累/烦/难/忙/困）刻意不收，防「不错/累加/麻烦/好难/帮忙/困难」误报——实测「今天天气不错」「累加一下数据」「帮个忙呗」均不误抢。
