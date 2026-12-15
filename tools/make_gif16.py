# -*- coding: utf-8 -*-
"""由 v4 稳定版 sheet 生成 16 帧预览 GIF（promote16.py 的前置步骤）。

历史产物的帧间隔是统一的 110 ms（约 9 fps），本脚本保持一致，保证重新生成后
`gif/<id>_16_stable.gif` 与既有产物等价。bot 运行时不使用 GIF，它只是预览。

用法：python3 tools/make_gif16.py        # 需要先跑过 interp-experiment/build16_stable_v4.py
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from build import FW, FH, make_gif  # noqa: E402

EXP = os.path.join(ROOT, 'interp-experiment')
TARGETS = ['answering', 'overwhelmed', 'waiting', 'working', 'confused', 'apologizing']
DURATION = 110          # ms，与历史产物一致
FRAMES = 16


def main():
    out_dir = os.path.join(EXP, 'gif')
    os.makedirs(out_dir, exist_ok=True)
    for tid in TARGETS:
        src = os.path.join(EXP, f'{tid}_16_stable_v4_opaque.png')
        if not os.path.exists(src):
            print(f'[{tid}] 跳过：缺少 {os.path.relpath(src, ROOT)}（先跑 build16_stable_v4.py）')
            continue
        sheet = Image.open(src).convert('RGB')
        assert sheet.size == (FW * FRAMES, FH), (tid, sheet.size)
        frames = [sheet.crop((i * FW, 0, (i + 1) * FW, FH)) for i in range(FRAMES)]
        out = os.path.join(out_dir, f'{tid}_16_stable_v4.gif')
        make_gif(frames, [DURATION] * FRAMES, out)
        print(f'[{tid}] {FRAMES} 帧 × {DURATION}ms → {os.path.relpath(out, ROOT)}')


if __name__ == '__main__':
    main()
