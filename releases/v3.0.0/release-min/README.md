# magic-xiaodai 轻量运行时包（v3 守成 GIF 档）

情绪 Sprite + Reaction Bot，零依赖，解压即用。当前包 **6 个主题**。

## 里面有什么

| 文件 | 说明 |
|---|---|
| `xiaodai.js` | 单文件程序（清单已内联），浏览器全局直挂 / CommonJS 两用 |
| `gif/*.gif` | 6 主题守成 GIF（320×364，5 秒循环直挂，透明背景） |
| `manifest.json` | 同内容清单，仅供排查；运行时读的是 `xiaodai.js` 内联的那份 |
| `README.md` | 本说明 |

## 主题

| 主题 | 标签 | 素材 | 规格 |
|---|---|---|---|
| `waiting` | 等待中 | `gif/waiting_32.gif` | 32 帧 · 5s 循环 |
| `working` | 工作中 | `gif/working_32.gif` | 32 帧 · 5s 循环 |
| `answering` | 问答中 | `gif/answering_32.gif` | 32 帧 · 5s 循环 |
| `confused` | 疑惑中 | `gif/confused_32.gif` | 32 帧 · 5s 循环 |
| `apologizing` | 抱歉ing | `gif/apologizing_32.gif` | 32 帧 · 5s 循环 |
| `overwhelmed` | 崩溃中 | `gif/overwhelmed_32.gif` | 32 帧 · 5s 循环 |

## 接入（v3 守成档）

```html
<script src="xiaodai.js"></script>
<div id="avatar"></div>
<script>
  const bot = new XiaodaiReactionBot(document.getElementById('avatar'), {
    basePath: 'gif/',          // 素材目录（{basePath}{theme}_32.gif 约定寻址）
    theme: 'answering'         // 初始情绪
  });
  bot.preloader.warmup();                        // 可选暖机：切换零闪白
  bot.reactToMessage('这是什么意思？');           // 消息驱动 → 识别情绪切主题
  bot.request({ emotion: 'working' });           // 业务事件直接切主题
</script>
```

页面必须用 HTTP 打开（`python3 -m http.server`），`file://` 下素材加载受同源策略限制。

## 提示

- 素材寻址是约定式的：`{basePath}{theme}_32.gif`，无需逐主题配置路径。
- v2 帧驱动 API（Planner / playPhrase / cadence / liveliness / seed）在 v3 不存在。
- 完整文档（使用文档 / 开发文档）在工程仓 `docs/`，演示档（`--with-demo`）随包附带。
