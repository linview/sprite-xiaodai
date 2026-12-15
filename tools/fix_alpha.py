# -*- coding: utf-8 -*-
"""重建透明（alpha）资产，修复三类历史缺陷。

背景：早期 alpha sheet 用 `sha.paste(aseq[i], box, aseq[i])`（以自身为蒙版）合成，
PIL 会把 alpha 与黑色透明底混合，导致：
  1. alpha 被平方（半透明边缘被压得极细，mean soft alpha 66 → 19）；
  2. 透明/半透明区域的 RGB 变成黑色 —— 浏览器缩放 sprite 时会带出暗边；
  3. cutout 的背景判定在画面最外圈失效，每帧右侧 1px、底部 2px 残留不透明背景条，
     放到任何非 #d8dfec 背景上都会看到一条竖线/横线。

本脚本从「干净的 opaque sheet」重新去背，输出：
  - 正确的 alpha（cutout 原始结果，不再平方）
  - 边缘颜色外扩（edge color bleed）：半透明与透明像素取最近不透明像素的颜色，
    任意背景、任意缩放下都不出现黑边或浅色光晕
  - 最外圈 2px：背景色像素强制透明；左右上三边无条件清零（人物不会触及）

用法：python3 tools/fix_alpha.py            # 就地重建，可重复执行（幂等）
产物：sheets/*_alpha.png、frames_alpha/、frames16_alpha/、gif/*_alpha.webp
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from build import cutout, make_webp  # noqa: E402

FW, FH = 320, 364
BG = np.array([216, 223, 236], np.float32)
RING = 2            # 边缘环宽度
BG_TOL = 22.0       # 与背景色的距离阈值，小于它视为背景
SOLID = 250         # alpha >= SOLID 视为「不透明」，作为颜色外扩的来源


def clean_border(alpha, rgb):
    """最外圈 RING 像素：背景色 → 透明；左右上三边无条件清零。"""
    h, w = alpha.shape
    dist = np.linalg.norm(rgb - BG, axis=2)
    ring = np.zeros((h, w), bool)
    ring[:RING, :] = ring[-RING:, :] = True
    ring[:, :RING] = ring[:, -RING:] = True

    out = alpha.copy()
    out[ring & (dist < BG_TOL)] = 0

    hard = np.zeros((h, w), bool)
    hard[:RING, :] = True          # 上
    hard[:, :RING] = True          # 左
    hard[:, -RING:] = True         # 右
    out[hard] = 0                  # 底部两行只按颜色判定，保留人物身体

    # 底部两行再要求「上方有支撑」：原图最底两行常常整行不透明（一条浅色残留带），
    # 它在人物身体左右两侧之外，颜色与背景色差距略大于 BG_TOL 因而逃过颜色判定，
    # 放到深色背景上会显示为一条淡淡的横线。人物身体在上一行有实心像素，不会被误删。
    # 自上而下处理：先清 362 行，363 行再以清理后的 362 行为准。
    SUPPORT = 8         # 上一行 alpha 需大于该值才算「有支撑」，与校验脚本口径一致
    for r in range(h - RING, h):
        orphan = (out[r] > 0) & ~(out[r - 1] > SUPPORT)
        out[r][orphan] = 0
    return out


def decontaminate_rim(alpha, rgb):
    """轮廓最外 2px 的背景色污染（浅色残留边）去除。

    去背后，头发轮廓外沿常留 1~2px 混了背景色的像素：它们被判成不透明，
    在深色背景上就是一圈淡淡的浅色描边。这里只处理同时满足三个条件的像素：
      1. 紧贴透明区（到最近透明像素 ≤ 2.5px）；
      2. 自身颜色接近背景色（距离 < 45）；
      3. 往里 7×7 邻域是深色主体（平均亮度 < 120 且亮像素占比 < 35%），
         且自身比内侧亮 45 以上 —— 白色衣服的边缘内侧也是亮的，不会被误伤。
    命中像素按「与背景色的接近程度」降低 alpha（越接近背景越透明），
    随后由 bleed() 把内侧颜色外扩过来，轮廓自然收窄 1px 且不出浅边。
    """
    trans = alpha <= 8
    if not trans.any() or trans.all():
        return alpha
    dist = ndimage.distance_transform_edt(~trans)
    band = (alpha > 0) & (dist <= 2.5)
    interior = (alpha >= SOLID) & (dist > 3)
    if not band.any() or not interior.any():
        return alpha

    luma = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    win = 7
    cnt = ndimage.uniform_filter(interior.astype(np.float32), win, mode='nearest')
    sum_l = ndimage.uniform_filter((luma * interior).astype(np.float32), win, mode='nearest')
    light = interior & (luma > 170)
    frac_l = ndimage.uniform_filter(light.astype(np.float32), win, mode='nearest')
    safe = np.maximum(cnt, 1e-6)
    mean_l = np.where(cnt > 0.05, sum_l / safe, 255.0)
    frac_l = np.where(cnt > 0.05, frac_l / safe, 1.0)

    dist_bg = np.linalg.norm(rgb - BG, axis=2)
    hit = band & (dist_bg < 45) & (mean_l < 120) & (frac_l < 0.35) & ((luma - mean_l) > 45)
    if not hit.any():
        return alpha

    out = alpha.copy()
    factor = np.clip((dist_bg - 18.0) / 30.0, 0.0, 1.0)
    out[hit] = out[hit] * factor[hit]
    return out


def bleed(rgb, alpha):
    """把不透明像素的颜色外扩到半透明/透明像素，避免缩放时带出背景色或黑色。"""
    solid = alpha >= SOLID
    if not solid.any():
        return rgb
    idx = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]


def rebuild_theme(theme):
    n = theme['frame_count']
    opaque = Image.open(os.path.join(ROOT, theme['sheet_opaque'])).convert('RGB')
    assert opaque.size == (FW * n, FH), (theme['id'], opaque.size)

    sheet = np.zeros((FH, FW * n, 4), np.uint8)
    stats = []
    for i in range(n):
        cell = opaque.crop((i * FW, 0, (i + 1) * FW, FH))
        rgba = np.asarray(cutout(cell)).astype(np.float32)
        alpha = clean_border(rgba[..., 3], rgba[..., :3])
        alpha = decontaminate_rim(alpha, rgba[..., :3])
        rgb = bleed(rgba[..., :3], alpha)
        sheet[:, i * FW:(i + 1) * FW, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
        sheet[:, i * FW:(i + 1) * FW, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
        stats.append(int((alpha[:RING, :] > 0).sum() + (alpha[-RING:, :] > 0).sum()
                         + (alpha[:, :RING] > 0).sum() + (alpha[:, -RING:] > 0).sum()))

    Image.fromarray(sheet, 'RGBA').save(os.path.join(ROOT, theme['sheet_alpha']))

    # 单帧与 sheet 保持像素一致（瘦身后的包可能没有这些目录，写出前自建）
    for i, fr in enumerate(theme['frames']):
        dst = os.path.join(ROOT, fr['alpha'])
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        cell = sheet[:, i * FW:(i + 1) * FW]
        Image.fromarray(cell, 'RGBA').save(dst)

    return stats


def rebuild_webp(theme):
    """8 帧主题的透明 WebP 预览（顺序 + ping-pong）由新 alpha 单帧重建。"""
    if not theme.get('webp_alpha'):
        return []
    out = []
    frames = [Image.open(os.path.join(ROOT, f['alpha'])).convert('RGBA') for f in theme['frames']]
    durs = [f['duration_ms'] for f in theme['frames']]
    os.makedirs(os.path.dirname(os.path.join(ROOT, theme['webp_alpha'])), exist_ok=True)
    make_webp(frames, durs, os.path.join(ROOT, theme['webp_alpha']))
    out.append(theme['webp_alpha'])
    if theme.get('loop_webp_alpha') and theme.get('pingpong_order'):
        order = theme['pingpong_order']
        make_webp([frames[i] for i in order], [durs[i] for i in order],
                  os.path.join(ROOT, theme['loop_webp_alpha']))
        out.append(theme['loop_webp_alpha'])
    return out


def main():
    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    total_ring = 0
    for theme in manifest['themes']:
        stats = rebuild_theme(theme)
        total_ring += sum(stats)
        webp = rebuild_webp(theme)
        print(f"[{theme['id']}] {theme['frame_count']}f alpha 重建完成 | "
              f"环内残留不透明像素/帧 max={max(stats)} | webp={len(webp)}")
    print(f'DONE，环内残留合计 {total_ring} 像素（应为 0 或极小）')


if __name__ == '__main__':
    main()
