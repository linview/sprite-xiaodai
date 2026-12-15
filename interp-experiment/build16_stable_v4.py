# -*- coding: utf-8 -*-
"""16 帧稳定版 v4：分区等比缩放 + 前景光影统一。

v3 用全图非等比 AFFINE 同时锁头顶/底部，虽然填满画面，但会把人脸横向或纵向压扁。
v4 改成分区变换：
  - 颈部以上用等比 scale，只按头宽归一，绝不压扁脸；
  - 颈部以下单独做纵向 scale，保证底部仍到 y=363，不露背景色带；
  - x 方向上下区用同一 scale 和同一头中心，接缝处连续。
再做前景逐通道均值/方差光照匹配，以各主题首帧为光影基准，消除生成帧之间亮度/冷暖不一致。
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build16 import ROOT, FW, FH, BG, load_theme, fit_square, alpha_of, composite_bg, hand_center
from build16_stable import measure, clamp
from build16_stable_v3 import body_bottom
from build import cutout

TARGET_TOP = 62.0
TARGET_BOTTOM = 363.0
NECK_RATIO = 0.62          # 颈部源 y ≈ top + 0.62*head_width
REPLACEMENT = {
    'apologizing': {
        10: 'raw/APOLOGIZING_REPL_F11.png'   # 0-based frame index 10 -> 第11帧
    }
}

REPL_LABEL = '重插值 5→6（手抚胸）'


def piecewise_warp(im, hw, hx, top, tgt_hw, tgt_hx):
    """头部等比，颈部以下独立纵向缩放；头不变形，底部仍填满。"""
    s = clamp(tgt_hw / hw, 0.90, 1.10)
    seam = top + NECK_RATIO * hw
    seam = float(min(max(seam, top + 105.0), FH - 35.0))
    tgt_seam = TARGET_TOP + (seam - top) * s
    # 给颈部以下留足够变换空间
    if tgt_seam > TARGET_BOTTOM - 45.0:
        tgt_seam = TARGET_BOTTOM - 45.0
    sy_bottom = (TARGET_BOTTOM - tgt_seam) / max(1.0, (FH - seam))
    sy_bottom = clamp(sy_bottom, 0.88, 1.16)

    M_top = (1/s, 0, hx - tgt_hx/s,
             0, 1/s, top - TARGET_TOP/s)
    M_bot = (1/s, 0, hx - tgt_hx/s,
             0, 1/sy_bottom, seam - tgt_seam/sy_bottom)

    top_im = im.transform((FW, FH), Image.AFFINE, M_top, Image.BICUBIC,
                          fillcolor=tuple(int(x) for x in BG))
    bot_im = im.transform((FW, FH), Image.AFFINE, M_bot, Image.BICUBIC,
                          fillcolor=tuple(int(x) for x in BG))

    out = Image.new('RGB', (FW, FH), BG)
    k = int(round(tgt_seam))
    out.paste(top_im.crop((0, 0, FW, k)), (0, 0))
    out.paste(bot_im.crop((0, k, FW, FH)), (0, k))
    return out, round(s, 4), round(sy_bottom, 4), round(seam, 1), round(tgt_seam, 1)


def color_match(seq):
    """以第 1 帧为光影基准，逐通道匹配前景均值/方差；背景保持 BG。"""
    ref = np.asarray(seq[0]).astype(np.float32)
    ref_a = alpha_of(seq[0])
    ref_m = ref_a > 0.55
    ref_stats = []
    for c in range(3):
        v = ref[..., c][ref_m]
        ref_stats.append((float(v.mean()), float(max(v.std(), 1.0))))

    out, gains = [], []
    for im in seq:
        arr = np.asarray(im).astype(np.float32)
        a = alpha_of(im)
        m = a > 0.55
        w = np.clip((a - 0.12) / 0.76, 0, 1)[..., None]
        adj = arr.copy()
        gs = []
        for c in range(3):
            if m.sum() < 100:
                gs.append(1.0)
                continue
            v = arr[..., c][m]
            ms, ss = float(v.mean()), float(max(v.std(), 1.0))
            mt, st = ref_stats[c]
            gain = float(np.clip(st / ss, 0.86, 1.16))
            off = mt - gain * ms
            adj[..., c] = arr[..., c] * gain + off
            gs.append(round(gain, 3))
        arr2 = np.clip(arr * (1 - w) + adj * w, 0, 255).astype(np.uint8)
        out.append(Image.fromarray(arr2, 'RGB'))
        gains.append(gs)
    return out, gains


def build(tid):
    keys, mids, t = load_theme(tid)

    replacement = REPLACEMENT.get(tid, {})
    repl_flags = {}
    for idx, rel in replacement.items():
        p = os.path.join(os.path.dirname(os.path.abspath(__file__)), rel)
        assert os.path.exists(p), p
        raw = Image.open(p).convert('RGB')
        keys[idx // 2] = fit_square(raw)
        repl_flags[idx] = rel

    kbgs = [composite_bg(np.asarray(k).astype(np.float32), alpha_of(k)) for k in keys]
    mbgs = [composite_bg(np.asarray(m).astype(np.float32), alpha_of(m)) for m in mids]

    km = [measure(x) for x in kbgs]
    mm = [measure(x) for x in mbgs]
    tgt_hw = float(np.median([x[0] for x in km]))
    tgt_hx = float(np.median([x[1] for x in km]))

    seq, scales, sybs, seams, tgseams = [], [], [], [], []
    for i, im in enumerate(kbgs):
        hw, hx, top = km[i]
        out, s, syb, seam, tseam = piecewise_warp(im, hw, hx, top, tgt_hw, tgt_hx)
        seq.append(out); scales.append(s); sybs.append(syb); seams.append(seam); tgseams.append(tseam)
    for i, im in enumerate(mbgs):
        hw, hx, top = mm[i]
        out, s, syb, seam, tseam = piecewise_warp(im, hw, hx, top, tgt_hw, tgt_hx)
        seq.append(out); scales.append(s); sybs.append(syb); seams.append(seam); tgseams.append(tseam)

    ordered, ordered_scales, ordered_sybs, ordered_seams, ordered_tgseams = [], [], [], [], []
    for i in range(8):
        ordered.append(seq[i]); ordered.append(seq[8+i])
        ordered_scales.append(scales[i]); ordered_scales.append(scales[8+i])
        ordered_sybs.append(sybs[i]); ordered_sybs.append(sybs[8+i])
        ordered_seams.append(seams[i]); ordered_seams.append(seams[8+i])
        ordered_tgseams.append(tgseams[i]); ordered_tgseams.append(tgseams[8+i])

    ordered, color_gains = color_match(ordered)

    # 透明层从最终 RGB 重新去背，保证与光影调整后的画面一致
    aseq = [cutout(x.convert('RGB')) for x in ordered]

    def hc(im):
        a = alpha_of(im); w = np.zeros_like(a); w[:int(FH*0.62)] = 1; a *= w
        ys, xs = np.mgrid[0:FH, 0:FW]; s = a.sum()
        return (float((xs*a).sum()/s), float((ys*a).sum()/s))

    gray = [np.asarray(x.convert('L').resize((80, 91)), float) for x in ordered]
    mae = [round(float(np.abs(gray[i+1]-gray[i]).mean()), 2) for i in range(15)]
    c = [hc(x) for x in ordered]
    jump = [round(float(np.hypot(c[i+1][0]-c[i][0], c[i+1][1]-c[i][1])), 2) for i in range(15)]
    heads = [measure(x)[0] for x in ordered]
    tops = [measure(x)[2] for x in ordered]
    bots = [body_bottom(x) for x in ordered]

    sh = Image.new('RGB', (FW*16, FH), BG)
    sha = Image.new('RGBA', (FW*16, FH), (0, 0, 0, 0))
    for i in range(16):
        sh.paste(ordered[i], (i*FW, 0))
        sha.paste(aseq[i], (i*FW, 0), aseq[i])
    sh.save(os.path.join(ROOT, f'{tid}_16_stable_v4_opaque.png'))
    sha.save(os.path.join(ROOT, f'{tid}_16_stable_v4_alpha.png'))

    cb = Image.new('RGB', (160*8, (109+22)*2), 'white'); d = ImageDraw.Draw(cb)
    labs = []
    for i in range(8):
        labs.append(f'K{i+1} {t["frames"][i]["label"]}')
        labs.append(f'H{i+1} 过渡{i+1}->{(i+1)%8+1}')
    for idx in repl_flags:
        labs[idx] = f'R{idx+1} {REPL_LABEL}'
    for j, (lab, im) in enumerate(zip(labs, ordered)):
        x = (j % 8)*160; y = (j//8)*131
        d.text((x+2, y+2), lab[:14], fill='black')
        cb.paste(im.resize((160, 109)), (x, y+18))
    cb.save(os.path.join(ROOT, f'{tid}_16_stable_v4_check.png'))

    rep = dict(
        theme=tid,
        method='piecewise-uniform(head) + bottom-affine + foreground color match',
        method_version='v4-piecewise-uniform',
        target_hw=round(tgt_hw, 1), target_hx=round(tgt_hx, 1),
        target_top=TARGET_TOP, target_bottom=TARGET_BOTTOM,
        neck_ratio=NECK_RATIO,
        scales=ordered_scales, bottom_sy=ordered_sybs,
        source_seams=ordered_seams, target_seams=ordered_tgseams,
        color_gain_range=[
            [min(g[c] for g in color_gains), max(g[c] for g in color_gains)]
            for c in range(3)
        ],
        head_widths=[round(x, 1) for x in heads],
        head_tops=[round(x, 1) for x in tops],
        body_bottoms=[round(x, 1) for x in bots],
        adjacent_mae=mae, head_center_jump=jump,
        max_head_center_jump=max(jump),
        hand_centers=[hand_center(alpha_of(x)) for x in ordered],
        labels=labs,
        replacements={str(k): v for k, v in repl_flags.items()},
    )
    json.dump(rep, open(os.path.join(ROOT, f'{tid}_16_stable_v4_report.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=2)
    print(f'[{tid}] hw={tgt_hw:.1f} hx={tgt_hx:.1f} face-scale min/max={min(ordered_scales)}/{max(ordered_scales)} '
          f'bottom-sy min/max={min(ordered_sybs)}/{max(ordered_sybs)} jump max={max(jump):.2f} '
          f'bottom={set(bots)}')
    if repl_flags:
        print('  replacements', repl_flags)


if __name__ == '__main__':
    for tid in ['answering', 'overwhelmed', 'waiting', 'working', 'confused', 'apologizing']:
        build(tid)
