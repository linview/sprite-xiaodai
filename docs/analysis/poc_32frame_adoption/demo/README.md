# POC demo 盲评操作指引（三臂对比）

proposal：[research_32frame_adoption_v2.md](../research_32frame_adoption_v2.md)（假设表 H12：双臂盲评 + 守成触发判据）

## 三臂是什么

| 臂 | 目录 | 行为层 | 素材 |
|---|---|---|---|
| B1 | `arm-b1/` | JitterLoop：顺序环播 + 稳定帧间跳变 + 速率扰动 + 凝视停顿 | WebP sheet（2 行 × 16 帧，alpha 全保留） |
| C | `arm-c/` | 现有随机编排框架平移：46 条短语在 32 帧上拼接（关键位 %4） | 同上 |
| 守成 | `arm-fallback/` | 无行为层：GIF 自循环（5s 精确循环） | 透明 GIF（1-bit alpha 硬边） |

三臂共用同一套情绪识别规则（v2.0.x `classifyMessage` 原样）、同一 demo 页框架（消息输入 + 6 情绪按钮 + 深浅背景切换 + 事件日志）。

## 本地打开（需 checkout 本分支）

```bash
git fetch && git checkout poc-32frame-adoption
# 服务根必须是 poc_32frame_adoption/（B1/C 两臂的 sheet 在 ../../assets/sheets/，
# 从 demo/ 起服务会向上越权 404；守成臂的 GIF 在 demo/assets/gif/ 同样可达）
cd docs/analysis/poc_32frame_adoption
python3 -m http.server 8032
# 浏览器依次打开（file:// 会被部分浏览器拦截 GIF/sheet 缓存语义，建议走 http）
#   http://localhost:8032/demo/arm-b1/index.html
#   http://localhost:8032/demo/arm-c/index.html
#   http://localhost:8032/demo/arm-fallback/index.html
```

## 盲评流程（建议 10~15 分钟）

1. **先别看代码与目录名对应的方案名**，按 B → C → Fallback 顺序（可自行打乱）各看 3~5 分钟。
2. 每臂做同一组操作：
   - 发送消息「这是什么意思？」、「实在不好意思，搞错了」、「太紧急了，快点！」观察主题切换；
   - 空闲观看至少 3 个完整循环（15s+），感受「这是不是活的」；
   - 深色背景下看边缘质量与整体融合度。
3. 按下表记录（验收者不知臂名时效果最佳，可请同事按随机顺序打开）：

| 观察点 | B1 | C | 守成 |
|---|---|---|---|
| 空闲真人感（循环不穿帮） | | | |
| 情绪切换自然度（响应节奏） | | | |
| 动作流畅度（无跳帧/无碎剪感） | | | |
| 深色背景边缘质量 | | | |
| 总体偏好（单选） | | | |

4. **裁决规则**（H12 预置判据）：多数验收者明确选择其中一臂 → 该臂胜出；无明确多数、或胜出臂被评「不可接受」→ 触发守成出口。

## 各臂可调参数（观感调优用）

- B1：URL 参数 `?seed=&speed=&jump=&jumpMax=&pause=`（跳变/停顿概率可调到 0 对比裸循环；`jumpMax` 为跳变幅度上限，0~1 关闭、2~4 收窄复验连贯性，默认 10）
- C：URL 参数 `?seed=&liveliness=`（现有 bot 的既有参数语义）
- 守成：预载全部主题按钮（验证切换零等待的工程化效果）
