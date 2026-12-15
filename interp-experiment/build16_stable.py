# -*- coding: utf-8 -*-
"""16 帧插值稳定版：全局尺度归一化 + 水平中心对齐 + 中间帧纵向锚定。
保留原 build16.py 产物不动，输出 *_16_stable_* 新文件。"""
import sys, os, glob, json
import numpy as np
from PIL import Image, ImageDraw
from build16 import ROOT, PARENT, FW, FH, BG, man, fit_square, alpha_of, hand_center, composite_bg, load_theme


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def measure(im):
    """测头宽 / 头中心 x / 头顶 y——三者都不受手势影响，适合作几何锚点"""
    a = alpha_of(im)
    r = a[int(FH * 0.06):int(FH * 0.42)]
    cnt = (r > 0.5).sum(axis=0)
    cols = np.where(cnt >= 4)[0]
    if len(cols) < 10:
        return 250.0, FW / 2, 65.0
    rows = (a > 0.5).sum(axis=1)
    rr = np.where(rows >= 6)[0]
    return (float(cols.max() - cols.min()),
            float((cols.min() + cols.max()) / 2),
            float(rr.min()))


def affine(im, M, alpha_mode=False):
    if alpha_mode:
        return im.transform((FW, FH), Image.AFFINE, M, Image.BILINEAR)
    return im.transform((FW, FH), Image.AFFINE, M, Image.BICUBIC)


def normalize(im, src_hw, src_hx, src_top, target_hw, target_hx, target_top, scale_limit=0.10):
    """以 (hx, top) 为锚点等比缩放 + 平移。
    关键：im 已是「人物 + 统一 BG」的不透明画面，直接整图 AFFINE，
    并用 fillcolor=BG 填充画布外区域。之前用前景 alpha 蒙版合成，
    画布外采到黑色 + 半透明背景 → 混合出灰边（右下角 [183,182,179]）。"""
    s = clamp(target_hw / src_hw, 1 - scale_limit, 1 + scale_limit)
    M = (1 / s, 0, src_hx - target_hx / s,
         0, 1 / s, src_top - target_top / s)
    out = im.transform((FW, FH), Image.AFFINE, M, Image.BICUBIC,
                       fillcolor=tuple(int(x) for x in BG))
    return out, s


def build(tid):
    keys, mids, t = load_theme(tid)

    # 原关键帧先统一背景（不动几何）
    kbgs = []
    for k in keys:
        kbgs.append(composite_bg(np.asarray(k).astype(np.float32), alpha_of(k)))
    mbgs = []
    for m in mids:
        mbgs.append(composite_bg(np.asarray(m).astype(np.float32), alpha_of(m)))

    km = [measure(x) for x in kbgs]   # (hw, hx, top)
    mm = [measure(x) for x in mbgs]

    target_hw = float(np.median([x[0] for x in km]))
    target_hx = float(np.median([x[1] for x in km]))

    # 关键帧：统一 scale + x，纵向原样保留（低头/抬头是真实动作）
    nk = []
    ks = []
    for i, im in enumerate(kbgs):
        hw, hx, top = km[i]
        out, s = normalize(im, hw, hx, top, target_hw, target_hx, top)
        nk.append(out)
        ks.append(round(s, 4))

    # 中间帧：统一 scale + x，纵向锚定到对应关键帧（保留相对低头动作）
    nm = []
    ms = []
    yd = []
    for i, im in enumerate(mbgs):
        hw, hx, top = mm[i]
        key_top = km[i][2]
        # 只修正生成帧相对关键帧的飘移，限幅 ±6px，避免把动作抹平
        new_top = top + clamp(key_top - top, -6, 6)
        out, s = normalize(im, hw, hx, top, target_hw, target_hx, new_top)
        nm.append(out)
        ms.append(round(s, 4))
        yd.append(round(new_top - top, 1))

    seq, labs = [], []
    for i in range(8):
        seq.append(nk[i]); labs.append(f'K{i+1} {t["frames"][i]["label"]}')
        seq.append(nm[i]); labs.append(f'H{i+1} 过渡{i+1}->{i+2}')

    # 透明版：从修正后的 RGB 重新去背，保证 alpha 与画面边缘一致（无灰边残留）
    from build import cutout as _cutout
    aseq = []
    for im in nk + nm:
        aseq.append(_cutout(im.convert('RGB')))

    # 指标
    def hc(im):
        a = alpha_of(im)
        w = np.zeros_like(a); w[:int(FH * 0.62)] = 1
        a = a * w
        ys, xs = np.mgrid[0:FH, 0:FW]
        s = a.sum()
        return (float((xs * a).sum() / s), float((ys * a).sum() / s))

    gray = [np.asarray(x.convert('L').resize((80, 91)), float) for x in seq]
    mae = [round(float(np.abs(gray[i + 1] - gray[i]).mean()), 2) for i in range(15)]
    c = [hc(x) for x in seq]
    jump = [round(float(np.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1])), 2)
            for i in range(15)]
    heads = [measure(x)[0] for x in seq]
    tops = [measure(x)[2] for x in seq]

    # 输出
    sh = Image.new('RGB', (FW * 16, FH), BG)
    sha = Image.new('RGBA', (FW * 16, FH), (0, 0, 0, 0))
    for i in range(16):
        sh.paste(seq[i], (i * FW, 0))
        sha.paste(aseq[i], (i * FW, 0), aseq[i])
    sh.save(os.path.join(ROOT, f'{tid}_16_stable_opaque.png'))
    sha.save(os.path.join(ROOT, f'{tid}_16_stable_alpha.png'))

    cb = Image.new('RGB', (160 * 8, (109 + 22) * 2), 'white'); d = ImageDraw.Draw(cb)
    for j, (lab, im) in enumerate(zip(labs, seq)):
        x = (j % 8) * 160; y = (j // 8) * 131
        d.text((x + 2, y + 2), lab[:14], fill='black')
        cb.paste(im.resize((160, 109)), (x, y + 18))
    cb.save(os.path.join(ROOT, f'{tid}_16_stable_check.png'))

    rep = dict(theme=tid, method='global-scale + x-center + key-anchored-y',
               target_head_width=round(target_hw, 1), target_head_x=round(target_hx, 1),
               key_scales=ks, mid_scales=ms, mid_y_adjust=yd,
               head_widths=[round(x, 1) for x in heads], head_tops=[round(x, 1) for x in tops],
               adjacent_mae=mae, head_center_jump=jump,
               max_head_center_jump=max(jump), max_scale_dev=round(max(abs(s - 1) for s in ks + ms), 4),
               hand_centers=[hand_center(alpha_of(x)) for x in seq], labels=labs)
    json.dump(rep, open(os.path.join(ROOT, f'{tid}_16_stable_report.json'), 'w'),
              ensure_ascii=False, indent=2)

    print(f'[{tid}] target hw={target_hw:.1f} hx={target_hx:.1f}')
    print(f'  key scales={ks}')
    print(f'  mid scales={ms}')
    print(f'  mid y adjust={yd}')
    print(f'  head widths now {min(heads):.1f}-{max(heads):.1f} (spread {max(heads)-min(heads):.1f})')
    print(f'  head jump max {max(jump):.2f} | MAE key={mae[::2]} half={mae[1::2]}')


if __name__ == '__main__':
    for tid in ['answering', 'overwhelmed']:
        build(tid)
