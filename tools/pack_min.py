# -*- coding: utf-8 -*-
"""生成「精简运行时包」（v3 守成 GIF 档）：xiaodai.js + gif/ 素材目录。

v3 运行时素材就是 6 张 {theme}_32.gif（GIF 直挂自播），无 sheet、无转码，
本脚本只做拷贝与清单裁剪（min 档不带 docs/，webp_archive 留档引用裁掉防悬空）。

用法：
    python3 tools/pack_min.py                # min 档：JS + gif/ + 裁剪清单 + 轻量 README
    python3 tools/pack_min.py --with-demo    # bot 档：min + 两个演示页 + 文档正文
    python3 tools/pack_min.py --out dist-min

产物结构：
    dist-min/
      xiaodai.js            内联裁剪后的 manifest（webp_archive 引用已去除）
      gif/*.gif             6 主题守成 GIF（与仓库源逐字节一致）
      manifest.json         裁剪后的清单（便于排查；运行时不需要，xiaodai.js 已内联）
      README.md             轻量包说明（v3 接入示例）
      index.html / preview-reaction-bot.html + docs/*.md   （仅 --with-demo）
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# min/bot 档不带 POC 留档目录，指向它的留档引用必须裁掉
TRIM_THEME_KEYS = ('webp_archive',)


def copy_docs(out):
    """把文档正文与矢量配图带进包内（过程截图 PNG 不随演示档发布）。

    正文里引用了未打包的 PNG 时，把图片语法换成一行说明，避免包内文档裂图。
    """
    src = os.path.join(ROOT, 'docs')
    dst = os.path.join(out, 'docs')
    os.makedirs(os.path.join(dst, 'images'), exist_ok=True)
    n = 0
    img = os.path.join(src, 'images')
    if os.path.isdir(img):
        for f in sorted(os.listdir(img)):
            if f.endswith('.svg'):
                shutil.copy2(os.path.join(img, f), os.path.join(dst, 'images', f))
                n += 1

    def swap(m):
        alt, path = m.group(1), m.group(2)
        if os.path.exists(os.path.join(dst, path)):
            return m.group(0)
        return f'*（配图「{alt}」{path} 未随本档发布，见工程仓对应目录）*'

    for f in sorted(os.listdir(src)):
        if not f.endswith('.md'):
            continue
        text = open(os.path.join(src, f), encoding='utf-8').read()
        text = re.sub(r'!\[([^\]]*)\]\((\.\./gif/[^)\s]+|images/[^)\s]+)\)', swap, text)
        with open(os.path.join(dst, f), 'w', encoding='utf-8') as fh:
            fh.write(text)
        n += 1
    return n


def write_readme(out, themes):
    rows = '\n'.join(f'| `{t["id"]}` | {t["label"]} | `{t["gif"]}` | 32 帧 · 5s 循环 |'
                     for t in themes)
    text = f"""# magic-xiaodai 轻量运行时包（v3 守成 GIF 档）

情绪 Sprite + Reaction Bot，零依赖，解压即用。当前包 **{len(themes)} 个主题**。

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
{rows}

## 接入（v3 守成档）

```html
<script src="xiaodai.js"></script>
<div id="avatar"></div>
<script>
  const bot = new XiaodaiReactionBot(document.getElementById('avatar'), {{
    basePath: 'gif/',          // 素材目录（{{basePath}}{{theme}}_32.gif 约定寻址）
    theme: 'answering'         // 初始情绪
  }});
  bot.preloader.warmup();                        // 可选暖机：切换零闪白
  bot.reactToMessage('这是什么意思？');           // 消息驱动 → 识别情绪切主题
  bot.request({{ emotion: 'working' }});           // 业务事件直接切主题
</script>
```

页面必须用 HTTP 打开（`python3 -m http.server`），`file://` 下素材加载受同源策略限制。

## 提示

- 素材寻址是约定式的：`{{basePath}}{{theme}}_32.gif`，无需逐主题配置路径。
- v2 帧驱动 API（Planner / playPhrase / cadence / liveliness / seed）在 v3 不存在。
- 完整文档（使用文档 / 开发文档）在工程仓 `docs/`，演示档（`--with-demo`）随包附带。
"""
    with open(os.path.join(out, 'README.md'), 'w', encoding='utf-8') as fh:
        fh.write(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='dist-min')
    ap.add_argument('--with-demo', action='store_true', help='带上两个演示页与文档正文')
    args = ap.parse_args()

    out = os.path.join(ROOT, args.out) if not os.path.isabs(args.out) else args.out
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(os.path.join(out, 'gif'), exist_ok=True)

    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    gif_bytes = 0
    new_themes = []
    for t in manifest['themes']:
        src = os.path.join(ROOT, t['gif'])
        dst = os.path.join(out, t['gif'])
        gif_bytes += os.path.getsize(src)
        shutil.copy2(src, dst)
        nt = {k: v for k, v in t.items() if k not in TRIM_THEME_KEYS}
        new_themes.append(nt)

    trimmed = dict(manifest)
    trimmed['themes'] = new_themes
    trimmed['pack'] = {
        'kind': 'runtime-min',
        'asset_format': 'gif',
        'note': '仅含守成 GIF 素材；WebP 留档（docs/analysis/）不随轻量档发布，见工程仓或 full 档',
    }
    with open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8') as fh:
        json.dump(trimmed, fh, ensure_ascii=False, indent=2)

    # 用裁剪后的 manifest 重新生成单文件 xiaodai.js
    cmd = ['node', os.path.join(ROOT, 'tools', 'build.mjs'),
           '--manifest=' + os.path.join(out, 'manifest.json'),
           '--out=' + out]
    if not args.with_demo:
        cmd.append('--skip-demo')
    subprocess.run(cmd, check=True, cwd=ROOT, stdout=subprocess.DEVNULL)

    if args.with_demo:
        # 演示页内有指向 docs/*.md 的链接，这里把文档正文一起带上，否则点了是 404。
        copy_docs(out)
    write_readme(out, new_themes)

    total = sum(os.path.getsize(os.path.join(r, f))
                for r, _, fs in os.walk(out) for f in fs)
    print(f'主题 {len(new_themes)} 个 | gif 素材 {gif_bytes / 1024 / 1024:.2f} MB（原样直拷，无转码）')
    print(f'输出目录 {out}  合计 {total / 1024 / 1024:.2f} MB')
    for r, _, fs in os.walk(out):
        for f in sorted(fs):
            p = os.path.join(r, f)
            print(f'  {os.path.relpath(p, out):<44} {os.path.getsize(p) / 1024:8.1f} KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
