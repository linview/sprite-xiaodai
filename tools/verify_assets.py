# -*- coding: utf-8 -*-
"""素材像素级校验：python3 tools/verify_assets.py

覆盖：尺寸、sheet 与单帧像素一致、alpha 边缘洁净度、透明区颜色（防缩放暗边）、
GIF 帧数、16 帧 v4 稳定化指标。逻辑与运行时校验见 tools/verify.mjs。
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FW, FH = 320, 364
BG = np.array([216, 223, 236], np.float32)

passed, failed = 0, 0


def check(name, ok, detail=''):
    global passed, failed
    if ok:
        passed += 1
        print(f'  ✓ {name}')
    else:
        failed += 1
        print(f'  ✗ {name}' + (f'  → {detail}' if detail else ''))


def main():
    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    themes = manifest['themes']

    print('\n1. 尺寸与路径')
    bad_size, missing = [], []
    for t in themes:
        for key in ('sheet_opaque', 'sheet_alpha'):
            p = os.path.join(ROOT, t[key])
            if not os.path.exists(p):
                missing.append(p)
                continue
            w, h = Image.open(p).size
            if (w, h) != (FW * t['frame_count'], FH):
                bad_size.append(f"{t['id']}:{key}={w}x{h}")
        for f in t['frames']:
            for key in ('png', 'alpha'):
                p = os.path.join(ROOT, f[key])
                if not os.path.exists(p):
                    missing.append(p)
                elif Image.open(p).size != (FW, FH):
                    bad_size.append(f"{t['id']}:{f[key]}")
    check('所有 sheet / 单帧路径存在', not missing, ', '.join(missing[:3]))
    check(f'sheet 尺寸 = 320×{t["frame_count"] if False else ""}帧宽，单帧 320×364', not bad_size, ', '.join(bad_size[:3]))

    print('\n2. sheet 与单帧像素一致')
    diff = []
    for t in themes:
        op = np.asarray(Image.open(os.path.join(ROOT, t['sheet_opaque'])).convert('RGB'))
        al = np.asarray(Image.open(os.path.join(ROOT, t['sheet_alpha'])).convert('RGBA'))
        for i, f in enumerate(t['frames']):
            cell_o = op[:, i * FW:(i + 1) * FW]
            cell_a = al[:, i * FW:(i + 1) * FW]
            one_o = np.asarray(Image.open(os.path.join(ROOT, f['png'])).convert('RGB'))
            one_a = np.asarray(Image.open(os.path.join(ROOT, f['alpha'])).convert('RGBA'))
            if not np.array_equal(cell_o, one_o) or not np.array_equal(cell_a, one_a):
                diff.append(f"{t['id']}#{i + 1}")
    check('12 个主题 × 全部帧：sheet 切片与单帧像素 diff = 0', not diff, ', '.join(diff[:5]))

    print('\n3. alpha 边缘洁净度')
    ring_bad, bottom_bg, orphan_bad = [], [], []
    for t in themes:
        al = np.asarray(Image.open(os.path.join(ROOT, t['sheet_alpha'])).convert('RGBA')).astype(np.float32)
        for i in range(t['frame_count']):
            c = al[:, i * FW:(i + 1) * FW]
            a = c[..., 3]
            edge = int((a[:2, :] > 8).sum() + (a[:, :2] > 8).sum() + (a[:, -2:] > 8).sum())
            if edge:
                ring_bad.append(f"{t['id']}#{i + 1}={edge}")
            bot = a[-2:, :]
            dist = np.linalg.norm(c[-2:, :, :3] - BG, axis=2)
            n = int(((bot > 8) & (dist < 22)).sum())
            if n:
                bottom_bg.append(f"{t['id']}#{i + 1}={n}")
            # 底部两行必须「上方有支撑」：否则是原图最底部的浅色残留线，
            # 在深色背景上会显示为一条淡淡的横线（人物身体本身不会悬空）
            orphan = 0
            for r in (FH - 2, FH - 1):
                orphan += int(((a[r] > 8) & ~(a[r - 1] > 8)).sum())
            if orphan:
                orphan_bad.append(f"{t['id']}#{i + 1}={orphan}")
    check('上 / 左 / 右 2px 环内无残留不透明像素', not ring_bad, ', '.join(ring_bad[:5]))
    check('底部 2 行无背景色残留（人物身体保留）', not bottom_bg, ', '.join(bottom_bg[:5]))
    check('底部 2 行无悬空残留（深色背景下不出横线）', not orphan_bad, ', '.join(orphan_bad[:5]))

    print('\n4. 透明区颜色（防缩放暗边）')
    dark = []
    for t in themes:
        al = np.asarray(Image.open(os.path.join(ROOT, t['sheet_alpha'])).convert('RGBA')).astype(np.float32)
        a = al[..., 3]
        trans = a == 0
        if trans.sum() == 0:
            continue
        mean_rgb = [float(al[..., c][trans].mean()) for c in range(3)]
        if max(mean_rgb) < 40:
            dark.append(f"{t['id']}:{[round(v) for v in mean_rgb]}")
    check('透明区 RGB 已做颜色外扩（非黑）', not dark, ', '.join(dark[:3]))

    print('\n5. GIF 帧数')
    gif_bad = []
    for t in themes:
        n = Image.open(os.path.join(ROOT, t['gif'])).n_frames
        if n != t['frame_count']:
            gif_bad.append(f"{t['id']}:{n}")
        if t.get('loop_gif'):
            ln = Image.open(os.path.join(ROOT, t['loop_gif'])).n_frames
            if ln != len(t.get('pingpong_order', [])):
                gif_bad.append(f"{t['id']}:loop={ln}")
    check('GIF 帧数与主题帧数一致（ping-pong 为 14 帧）', not gif_bad, ', '.join(gif_bad[:5]))

    print('\n6. 16 帧 v4 稳定化指标')
    st_bad = []
    for t in themes:
        if t['frame_count'] != 16:
            continue
        s = t.get('stabilization', {})
        if s.get('method_version') != 'v4-piecewise-uniform':
            st_bad.append(f"{t['id']}:method")
        if s.get('target_top') != 62 or s.get('target_bottom') != 363:
            st_bad.append(f"{t['id']}:anchor")
        if set(s.get('body_bottoms', [])) != {363.0}:
            st_bad.append(f"{t['id']}:bottoms={set(s.get('body_bottoms', []))}")
        lo, hi = s.get('face_scale_range', [0, 9])
        if not (0.90 <= lo and hi <= 1.10):
            st_bad.append(f"{t['id']}:face={lo}~{hi}")
        dev = s.get('lighting_match', {}).get('max_gain_deviation', 9)
        if dev > 0.15:
            st_bad.append(f"{t['id']}:gain={dev}")
        rep = os.path.join(ROOT, s.get('report', ''))
        if not os.path.exists(rep):
            st_bad.append(f"{t['id']}:report 缺失")
    check('锚点 / 底部触底 / 人脸等比范围 / 光影偏差 / 报告文件', not st_bad, ', '.join(st_bad[:5]))

    print(f"\n{'ALL PASS' if failed == 0 else 'FAILED'}  passed={passed} failed={failed}")
    return 0 if failed == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
