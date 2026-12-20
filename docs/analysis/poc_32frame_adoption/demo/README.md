# v0.3.0 demo 使用说明（定案版）

设计文档：[design/system_architecture_v2.0.md](../../design/system_architecture_v2.0.md)（交互原理 §2 / 主题映射 §3 / 行为层 §4 / 降级链 §6）
POC 裁决记录：[../README.md](../README.md)（B1 窄跳变档 + 守成组合定案，C 出局）

## 两页定位

| 页面 | 定位 | 素材 |
|---|---|---|
| `arm-b1/` | **主演示**：v0.3.0 定案行为层——顺序环播 + 窄跳变（幅度 ±2~3，`jumpMax` 默认 3）+ top-8 凝视停顿 + ±8% 速率 | WebP sheet（2 行 × 16 帧，alpha 全保留） |
| `arm-fallback/` | **兜底演示**：降级链底座——GIF 自循环 + 完整响应层（预载零闪白 / 排队语义 / 事件协议 / 可插拔识别器） | 透明 GIF（1-bit alpha，浅底最佳） |
| `arm-c/` | **归档**：POC 已出局臂（短语拼接路线被盲评否定），文件保留仅供裁决追溯，不再维护 | — |

## 本地打开

```bash
git fetch && git checkout poc-32frame-adoption
cd docs/analysis/poc_32frame_adoption && python3 -m http.server 8032
#   http://localhost:8032/demo/arm-b1/index.html        ← 主演示
#   http://localhost:8032/demo/arm-fallback/index.html   ← 兜底演示
```

## 交互演示动线（建议 5 分钟）

1. 消息输入回车发送，观察识别 → 主题切换（边界等待零闪白）：
   - 「这是什么意思？」→ confused ；「帮我部署一下」→ working ；「疲惫/无语/唉，服了」→ overwhelmed
   - 「稍等」→ waiting（显式待机词）；「弄错了，不好意思」→ apologizing；「说说这个方案」→ answering
2. 空闲观看 2~3 个完整循环（15s+）：窄跳变 + 停顿打散循环可预测性
3. 深色背景切换：B1 看 WebP 边缘融合（alpha 全保留）；兜底页看 GIF 硬边（深底可接受性）

## 参数（B1 页）

- URL `?seed=&jump=&jumpMax=&pause=&speed=`；页内 jump/pause/幅度滑杆实时生效
- `jumpMax`：跳变幅度上限——**默认 3（定案档）**；0~1 关闭跳变（纯环播+停顿+速率）；10 为 POC 期宽档（盲评有跳帧感的配置，保留对照用）

## 词表 v0.3.0 增强速览（design §3.2 定稿）

6 主题全增强（两页运行时同步，本地实测 41 场景 83% 漏报驱动第二轮扩充）：apologizing +我错了/我的错/打扰了…；overwhelmed 扩至 60+ 词条（扛不住/忙死/困死/要疯/头大/内卷/加班/996/想辞职/burnout…）；confused +没听懂/咋回事/如何/怎么用…；working +文档/数据/bug/上线/联调/统计/commit/部署…；answering +请问/咨询/问一下/讲解…；waiting +等等/稍等/先这样/下班…（显式待机）。高危单字（错/累/烦/难/忙/困）刻意不收，防「不错/累加/麻烦/好难/帮忙/困难」误报——实测「今天天气不错」「累加一下数据」「帮个忙呗」均不误抢。
