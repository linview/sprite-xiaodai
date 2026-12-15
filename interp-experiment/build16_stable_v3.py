# -*- coding: utf-8 -*-
"""16 帧稳定版 v3：双锚点(头顶+底部)仿射，彻底消除缩放露底造成的背景色带。
v2 只锁头顶+x，人物偏高帧(H2 top=50/H5 top=54)缩放后底部露出 BG 条带。
v3 同时锁定头顶 target_top 与底部 target_bottom，纵向独立缩放，保证每帧人物填满同一竖直范围。
输出 *_16_stable_v3_* 新文件，不覆盖 v2。"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build16 import (ROOT, PARENT, FW, FH, BG, load_theme,
                     alpha_of, composite_bg, hand_center)
from build16_stable import measure, clamp

# 目标锚点：与 v2 相同的头宽/头中心；纵向锁定一个统一的人像窗口
TARGET_TOP = 62.0          # 头顶统一 y（取关键帧中位）
TARGET_BOTTOM = 363.0      # 底部始终触底（画面高 364）
TARGET_HW = None           # 运行时取关键帧头宽中位
TARGET_HX = None


def body_bottom(im):
    """人物主体底部 y：中央区(x=60..260)前景>=20列的最低行。"""
    a = alpha_of(im)
    seg = a[:, 60:260]
    rows = (seg > 0.4).sum(axis=1)
    rr = np.where(rows >= 20)[0]
    return float(rr.max()) if len(rr) else float(FH - 1)


def warp(im, sx, sy, src_hx, src_top, tgt_hx, tgt_top):
    """非等比仿射：x 按 sx、y 按 sy；把 (src_hx,src_top) 映射到 (tgt_hx,tgt_top)。
    整图变换 + fillcolor=BG，画布外统一背景色，杜绝黑/灰边。"""
    M = (1/sx, 0, src_hx - tgt_hx/sx,
         0, 1/sy, src_top - tgt_top/sy)
    return im.transform((FW, FH), Image.AFFINE, M, Image.BICUBIC,
                        fillcolor=tuple(int(x) for x in BG))


def normalize2(im, hw, hx, top, bottom, tgt_hw, tgt_hx, tgt_top, tgt_bottom):
    sx = clamp(tgt_hw / hw, 0.88, 1.12)
    # 纵向按“人物可见高度”缩放，使 bottom 落在 tgt_bottom
    src_h = max(20.0, bottom - top)
    tgt_h = float(tgt_bottom - tgt_top)
    sy = clamp(tgt_h / src_h, 0.88, 1.12)
    out = warp(im, sx, sy, hx, top, tgt_hx, tgt_top)
    return out, round(sx, 4), round(sy, 4)


def build(tid):
    global TARGET_HW, TARGET_HX
    keys, mids, t = load_theme(tid)

    kbgs = [composite_bg(np.asarray(k).astype(np.float32), alpha_of(k)) for k in keys]
    mbgs = [composite_bg(np.asarray(m).astype(np.float32), alpha_of(m)) for m in mids]

    km = [measure(x) for x in kbgs]            # (hw,hx,top)
    kb = [body_bottom(x) for x in kbgs]
    mm = [measure(x) for x in mbgs]
    mb = [body_bottom(x) for x in mbgs]

    TARGET_HW = float(np.median([x[0] for x in km]))
    TARGET_HX = float(np.median([x[1] for x in km]))

    nk, ksx, ksy = [], [], []
    for i, im in enumerate(kbgs):
        hw, hx, top = km[i]
        # 关键帧顶部保留真实低头/抬头差异：相对中位顶部偏移，限幅 ±4px
        tt = TARGET_TOP + clamp(top - TARGET_TOP, -4, 4)
        out, sx, sy = normalize2(im, hw, hx, top, kb[i], TARGET_HW, TARGET_HX, tt, TARGET_BOTTOM)
        nk.append(out); ksx.append(sx); ksy.append(sy)

    nm, msx, msy, yadj = [], [], [], []
    for i, im in enumerate(mbgs):
        hw, hx, top = mm[i]
        key_top = km[i][2]
        new_top = top + clamp(key_top - top, -6, 6)   # 与 v2 同：中间帧头顶锚到对应关键帧
        out, sx, sy = normalize2(im, hw, hx, top, mb[i], TARGET_HW, TARGET_HX, new_top, TARGET_BOTTOM)
        nm.append(out); msx.append(sx); msy.append(sy)
        yadj.append(round(new_top - top, 1))

    seq = []
    for i in range(8):
        seq.append(nk[i]); seq.append(nm[i])

    # 透明版：从最终 RGB 重新去背，alpha 与画面一致
    from build import cutout
    aseq = [_cut := cutout(x.convert('RGB')) for x in seq]

    # 指标
    def hc(im):
        a = alpha_of(im); w = np.zeros_like(a); w[:int(FH*0.62)] = 1; a *= w
        ys, xs = np.mgrid[0:FH, 0:FW]; s = a.sum()
        return (float((xs*a).sum()/s), float((ys*a).sum()/s))

    gray = [np.asarray(x.convert('L').resize((80, 91)), float) for x in seq]
    mae = [round(float(np.abs(gray[i+1]-gray[i]).mean()), 2) for i in range(15)]
    c = [hc(x) for x in seq]
    jump = [round(float(np.hypot(c[i+1][0]-c[i][0], c[i+1][1]-c[i][1])), 2) for i in range(15)]
    heads = [measure(x)[0] for x in seq]
    tops = [measure(x)[2] for x in seq]
    bots = [body_bottom(x) for x in seq]

    # 输出
    sh = Image.new('RGB', (FW*16, FH), BG)
    sha = Image.new('RGBA', (FW*16, FH), (0, 0, 0, 0))
    for i in range(16):
        sh.paste(seq[i], (i*FW, 0)); sha.paste(aseq[i], (i*FW, 0), aseq[i])
    sh.save(os.path.join(ROOT, f'{tid}_16_stable_v3_opaque.png'))
    sha.save(os.path.join(ROOT, f'{tid}_16_stable_v3_alpha.png'))

    cb = Image.new('RGB', (160*8, (109+22)*2), 'white'); d = ImageDraw.Draw(cb)
    labs = []
    for i in range(8):
        labs.append(f'K{i+1} {t["frames"][i]["label"]}')
        labs.append(f'H{i+1} 过渡{i+1}->{i+2}')
    for j, (lab, im) in enumerate(zip(labs, seq)):
        x = (j % 8)*160; y = (j//8)*131
        d.text((x+2, y+2), lab[:14], fill='black')
        cb.paste(im.resize((160, 109)), (x, y+18))
    cb.save(os.path.join(ROOT, f'{tid}_16_stable_v3_check.png'))

    rep = dict(theme=tid, method='dual-anchor(top+bottom) non-uniform affine',
               target_hw=round(TARGET_HW,1), target_hx=round(TARGET_HX,1),
               target_top=TARGET_TOP, target_bottom=TARGET_BOTTOM,
               key_sx=ksx, key_sy=ksy, mid_sx=msx, mid_sy=msy, mid_y_adjust=yadj,
               head_widths=[round(x,1) for x in heads],
               head_tops=[round(x,1) for x in tops],
               body_bottoms=[round(x,1) for x in bots],
               adjacent_mae=mae, head_center_jump=jump,
               max_head_center_jump=max(jump),
               hand_centers=[hand_center(alpha_of(x)) for x in seq],
               labels=labs)
    json.dump(rep, open(os.path.join(ROOT, f'{tid}_16_stable_v3_report.json'), 'w'),
              ensure_ascii=False, indent=2)
    print(f'[{tid}] target hw={TARGET_HW:.1f} hx={TARGET_HX:.1f} top={TARGET_TOP} bottom={TARGET_BOTTOM}')
    print(f'  key sx={ksx} sy={ksy}')
    print(f'  mid sx={msx} sy={msy}')
    print(f'  head tops={[round(x,1) for x in tops]}')
    print(f'  bottoms ={bots}')
    print(f'  head spread={max(heads)-min(heads):.1f} jump max={max(jump):.2f}')


if __name__ == '__main__':
    for tid in ['answering', 'overwhelmed', 'waiting', 'working', 'confused', 'apologizing']:
        build(tid)
