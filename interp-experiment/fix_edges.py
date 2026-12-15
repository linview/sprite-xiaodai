# -*- coding: utf-8 -*-
"""修复 16 帧稳定版的边缘白边/灰边：
仿射变换把前景推到画布边缘时，超出部分公式合成露出底稿污染色。
做法：用 alpha 判定真实前景，把 alpha≈0 的边缘像素强制为统一背景色，alpha 版清零。
不改动人物内部像素，保持几何归一化结果。"""
import os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
FW, FH = 320, 364
BG = np.array([216, 223, 236], np.float32)


def clean_sheet(tid):
    op = os.path.join(ROOT, f'{tid}_16_stable_opaque.png')
    al = os.path.join(ROOT, f'{tid}_16_stable_alpha.png')
    im_o = Image.open(op).convert('RGB')
    im_a = Image.open(al).convert('RGBA')
    assert im_o.size == im_a.size == (FW * 16, FH)

    out_o = Image.new('RGB', im_o.size)
    out_a = Image.new('RGBA', im_a.size, (0, 0, 0, 0))
    changed = []
    for i in range(16):
        o = np.asarray(im_o.crop((i * FW, 0, (i + 1) * FW, FH))).astype(np.float32)
        a = np.asarray(im_a.crop((i * FW, 0, (i + 1) * FW, FH))).astype(np.float32)
        alpha = a[..., 3] / 255.0

        # 前景可信区：alpha > 0.5；边缘羽化带保留。alpha 很低说明该处是变换露底
        solid = alpha > 0.5
        # 只把"低 alpha 且靠近画面外缘"的污染清掉（20px 边框内）
        edge = np.zeros((FH, FW), bool)
        edge[:20, :] = edge[-20:, :] = True
        edge[:, :20] = edge[:, -20:] = True
        clean = edge & (~solid)

        before = o.copy()
        o[clean] = BG
        a[clean] = 0

        diff = np.abs(before[clean] - BG).max() if clean.any() else 0
        cnt = int(clean.sum())
        if cnt:
            changed.append((i, cnt, round(float(diff), 1)))

        out_o.paste(Image.fromarray(o.clip(0, 255).astype('uint8'), 'RGB'), (i * FW, 0))
        out_a.paste(Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA'), (i * FW, 0))

    out_o.save(op)
    out_a.save(al)
    print(f'[{tid}] cleaned frames:', [(('K' if i % 2 == 0 else 'H') + str(i // 2 + 1), c, d) for i, c, d in changed])


if __name__ == '__main__':
    for tid in ['answering', 'overwhelmed']:
        clean_sheet(tid)
