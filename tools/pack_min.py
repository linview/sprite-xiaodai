# -*- coding: utf-8 -*-
"""生成「最精简运行时包」：xiaodai.js + WebP 透明 sheet。

背景：完整交付包 153 MB、运行时包 38 MB，其中绝大部分是 PNG sprite sheet
（PNG 对 photographic 内容几乎压不动）与文档配图。前端实际只需要
`xiaodai.js` + 6~12 张透明 sheet，本脚本把它们压成 WebP 并裁掉运行时用不到的字段。

实测（6 张 16 帧透明 sheet）：PNG 10.98 MB → WebP q88 1.61 MB，
合成 PSNR 42.6 dB（肉眼无差），alpha 通道误差 0.00（完全保留）。

用法：
    python3 tools/pack_min.py                       # 默认：16 帧 + 8 帧，全兼容
    python3 tools/pack_min.py --bot-only            # 只要 16 帧（Reaction Bot 唯一用到的）
    python3 tools/pack_min.py --quality 92          # 更高画质
    python3 tools/pack_min.py --with-demo           # 顺带带上 index.html / preview 页
    python3 tools/pack_min.py --out dist-min        # 输出目录（默认 dist-min）

产物结构：
    dist-min/
      xiaodai.js            内联裁剪后的 manifest（sheet 路径已指向 .webp）
      sheets/*.webp         透明 sprite sheet
      manifest.json         裁剪后的清单（便于排查；运行时不需要，xiaodai.js 已内联）
      index.html / preview-reaction-bot.html   （仅 --with-demo）
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 运行时真正读到的字段（其余如 gif / webp_alpha / 单帧 png 路径都只是给工具与预览用的）
THEME_KEEP = ('id', 'label', 'en', 'frame_count', 'fps', 'loop', 'total_ms',
              'sheet_alpha', 'continuity', 'frames', 'pingpong_order',
              'recommended_playback', 'loop_total_ms')
FRAME_KEEP = ('index', 'id', 'label', 'duration_ms', 'kind')
TOP_KEEP = ('name', 'version', 'source', 'character_lock', 'frame', 'usage',
            'themes', 'interpolation')


def convert(src, dst, quality):
    im = Image.open(src).convert('RGBA')
    im.save(dst, 'WEBP', quality=quality, method=6, alpha_quality=100, exact=True)
    return os.path.getsize(dst)


def copy_docs(out):
    """把文档正文与矢量配图带进包内（过程截图 PNG 约 5.8 MB，不随轻量档发布）。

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
        if os.path.exists(os.path.join(img, path)):
            return m.group(0)
        return f'*（配图「{alt}」{path} 未随轻量档发布，见工程仓 docs/images/）*'

    for f in sorted(os.listdir(src)):
        if not f.endswith('.md'):
            continue
        text = open(os.path.join(src, f), encoding='utf-8').read()
        text = re.sub(r'!\[([^\]]*)\]\((images/[^)\s]+)\)', swap, text)
        with open(os.path.join(dst, f), 'w', encoding='utf-8') as fh:
            fh.write(text)
        n += 1
    return n


def write_readme(out, themes, quality):
    ids = [t['id'] for t in themes]
    t8 = [i for i in ids if not i.endswith('_16')]
    t16 = [i for i in ids if i.endswith('_16')]
    rows = '\n'.join(f'| `{t["id"]}` | {t["frame_count"]} | {t["fps"]} | '
                     f'`{t["sheet_alpha"]}` |' for t in themes)
    text = f"""# magic-xiaodai 轻量运行时包

情绪 sprite + Reaction Bot，零依赖，解压即用。当前包 **{len(themes)} 个主题**。

## 里面有什么

| 文件 | 说明 |
|---|---|
| `xiaodai.js` | 单文件程序（清单已内联），浏览器全局 `Xiaodai` / CommonJS 两用 |
| `sheets/*.webp` | 透明 sprite sheet，WebP q{quality}，alpha 无损 |
| `manifest.json` | 同内容清单，仅供排查；运行时读的是 `xiaodai.js` 内联的那份 |
| `index.html` | 演示首页（`#/` 总览、`#/bot` Reaction Bot） |
| `preview-reaction-bot.html` | 独立的 Reaction Bot 演示页 |
| `docs/*.md` | 使用文档、开发文档、研发过程纪实 |

## 主题

| 主题 | 帧数 | fps | sheet |
|---|---|---|---|
{rows}

- 8 帧主题：{'、'.join(f'`{i}`' for i in t8) if t8 else '（本档未包含）'}
- 16 帧主题：{'、'.join(f'`{i}`' for i in t16) if t16 else '（本档未包含）'}

## 接入

```html
<script src="xiaodai.js"></script>
<div id="xiaodai"></div>
<script>
  const agent = new Xiaodai.XiaodaiAgent('#xiaodai', {{
    theme: '{ids[0]}',
    layer: 'alpha',
  }});
  agent.play();
</script>
```

页面必须用 HTTP 打开（`python3 -m http.server`），`file://` 下截图画布与 sheet 会被同源策略挡住。

## 这一档缺什么

- **不含 opaque 图层**：`setLayer('opaque')` 会回退到透明 sheet，视觉上等价，只是失去不透明底。
- **不含单帧图**：需要逐帧 PNG 请用 `release-full` 档。
- **不含过程截图**：`docs/images/` 里的 PNG 约 5.8 MB，未随轻量档发布，见工程仓。

## 提示

- 主题名区分档位：8 帧是 `waiting`，16 帧是 `waiting_16`。用错会报未知主题。
- 极轻量的 bot 包（`release-min-bot`）只有 16 帧主题，本包两者都有。
"""
    with open(os.path.join(out, 'README.md'), 'w', encoding='utf-8') as fh:
        fh.write(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='dist-min')
    ap.add_argument('--quality', type=int, default=88)
    ap.add_argument('--bot-only', action='store_true', help='只保留 16 帧主题')
    ap.add_argument('--with-demo', action='store_true', help='带上两个演示页面')
    args = ap.parse_args()

    out = os.path.join(ROOT, args.out) if not os.path.isabs(args.out) else args.out
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(os.path.join(out, 'sheets'), exist_ok=True)

    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    themes = [t for t in manifest['themes']
              if (t['frame_count'] == 16 or not args.bot_only)]

    png_bytes = webp_bytes = 0
    new_themes = []
    for t in themes:
        src = os.path.join(ROOT, t['sheet_alpha'])
        name = os.path.splitext(os.path.basename(t['sheet_alpha']))[0] + '.webp'
        dst = os.path.join(out, 'sheets', name)
        png_bytes += os.path.getsize(src)
        webp_bytes += convert(src, dst, args.quality)

        nt = {k: t[k] for k in THEME_KEEP if k in t}
        nt['sheet_alpha'] = 'sheets/' + name
        nt['frames'] = [{k: f[k] for k in FRAME_KEEP if k in f} for f in t['frames']]
        new_themes.append(nt)

    trimmed = {k: manifest[k] for k in TOP_KEEP if k in manifest}
    trimmed['themes'] = new_themes
    trimmed['pack'] = {
        'kind': 'runtime-min',
        'sheet_format': 'webp',
        'quality': args.quality,
        'bot_only': args.bot_only,
        'note': '仅含透明 sheet；opaque 图层与单帧图未打包，setLayer("opaque") 会回退到透明 sheet',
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
        # 演示页里的胶片条会读单帧图；精简包没有单帧图，bot.js 已改为从 sheet 切帧。
        # 页面里有指向 docs/*.md 的链接，这里把文档集一起带上，否则点了是 404。
        copy_docs(out)
    write_readme(out, new_themes, args.quality)

    total = sum(os.path.getsize(os.path.join(r, f))
                for r, _, fs in os.walk(out) for f in fs)
    print(f'主题 {len(new_themes)} 个 | sheet: PNG {png_bytes / 1024 / 1024:.2f} MB '
          f'→ WebP {webp_bytes / 1024 / 1024:.2f} MB (q={args.quality})')
    print(f'输出目录 {out}  合计 {total / 1024 / 1024:.2f} MB')
    for r, _, fs in os.walk(out):
        for f in sorted(fs):
            p = os.path.join(r, f)
            print(f'  {os.path.relpath(p, out):<44} {os.path.getsize(p) / 1024:8.1f} KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
