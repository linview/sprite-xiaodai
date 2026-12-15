# -*- coding: utf-8 -*-
"""magic-xiaodai 情绪 sprite 构建：网格切帧 -> 去背 -> sprite sheet / GIF / WebP / manifest"""
import json, os, glob, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW  = os.path.join(ROOT, 'raw')
FW, FH = 320, 364
NFRAMES = 8

THEMES = [
    dict(id='waiting', label='等待中', en='Waiting', fps=5.0, durations=[200,120,180,180,220,320,220,200], labels=[
        ('idle_gaze','待机注视'),('soft_blink','轻眨眨眼'),('glance_left','视线左移'),('glance_right','视线右移'),
        ('hand_rising','抬手近颊'),('chin_rest','托腮静候'),('soft_exhale','轻舒一口气'),('return_idle','回到待机')]),
    dict(id='working', label='工作中', en='Working', fps=6.0, durations=[160,160,160,140,140,240,180,160], labels=[
        ('gaze_down','视线落屏'),('focus_set','专注聚焦'),('hand_prepare','抬手预备'),('typing_start','开始输入'),
        ('typing_continue','双手输入'),('brief_pause','短暂停顿'),('small_nod','微颔首'),('refocus','回到专注')]),
    dict(id='answering', label='问答中', en='Answering', fps=6.0, durations=[180,140,160,180,180,180,200,200], labels=[
        ('attentive_gaze','正视倾听'),('brow_lift','眉眼微扬'),('mouth_open','开口应答'),('gesture_start','抬手示意'),
        ('gesture_explain','倾身解说'),('gesture_expand','手势展开'),('conclude_smile','收尾微笑'),('return_listen','回到倾听')]),
    dict(id='confused', label='疑惑中', en='Confused', fps=5.0, durations=[180,180,200,200,220,260,220,180], labels=[
        ('neutral_gaze','平静正视'),('brow_knit','眉心微蹙'),('head_tilt','歪头思索'),('lip_press','抿嘴迟疑'),
        ('hand_to_chin','手抵下颌'),('glance_up','目光上扬'),('deeper_puzzle','更显不解'),('blink_reset','轻眨回神')]),
    dict(id='apologizing', label='抱歉ing', en='Apologizing', fps=5.0, durations=[180,180,220,220,260,300,220,200], labels=[
        ('polite_smile','礼貌浅笑'),('smile_fade','笑意收起'),('gaze_drop','垂眸'),('head_dip','微低头'),
        ('hand_on_chest','手抚胸前'),('slight_bow','轻躬致歉'),('glance_up','抬眼试探'),('soft_return','歉意浅笑')]),
    dict(id='overwhelmed', label='崩溃中', en='Overwhelmed', fps=5.0, durations=[180,180,200,220,260,280,240,220], labels=[
        ('forced_smile','强撑微笑'),('smile_stiffen','笑意僵住'),('brow_droop','眉眼低垂'),('eyes_close','闭眼轻叹'),
        ('hand_on_forehead','手扶额头'),('head_low','低头疲惫'),('tired_sigh','无声叹气'),('face_cover','掩面回神')]),
]

def cutout(pil):
    """逐行背景色插值 + 连通域分割 + 填洞，输出 RGBA"""
    a = np.asarray(pil).astype(np.float32); H, W = a.shape[:2]
    r, g, b = a[...,0], a[...,1], a[...,2]
    luma = 0.299*r + 0.587*g + 0.114*b
    k = max(6, int(W*0.05))
    # 只用上部 35% 的左右边缘估计背景色：抬手时下部边缘会被袖子污染，
    # 一旦模型被染白，白色袖子就会被误判成背景。
    top = a[:int(H*0.35)]
    bgL = np.median(top[:, :k, :].reshape(-1, 3), axis=0)
    bgR = np.median(top[:, -k:, :].reshape(-1, 3), axis=0)
    x = np.linspace(0, 1, W)[None, :, None]
    model = bgL*(1-x) + bgR*x
    dist = np.linalg.norm(a - model, axis=2)
    cold = b - r
    bg_cold = float(np.median(np.concatenate([cold[:15,:15].ravel(), cold[:15,-15:].ravel()])))
    bg = (dist < 22) | ((cold > bg_cold-6) & (luma > 170))
    bg = ndimage.binary_closing(bg, np.ones((3,3)), iterations=1)
    lab, n = ndimage.label(bg)
    ring = np.zeros_like(bg, bool)
    ring[:8,:]=ring[-8:,:]=True; ring[:,:8]=ring[:,-8:]=True
    border = set(np.unique(lab[ring]).tolist()) - {0}
    mask = np.isin(lab, list(border))
    mask = ndimage.binary_dilation(mask, np.ones((2,2)), iterations=1)
    alpha = 1.0 - mask.astype(np.float32)
    alpha = ndimage.gaussian_filter(alpha, 0.7)
    alpha = np.where(luma < 175, 1.0, alpha)
    solid = ndimage.binary_fill_holes(alpha > 0.5)
    alpha = np.maximum(alpha, solid.astype(np.float32))
    alpha = ndimage.gaussian_filter(alpha, 0.4)
    alpha = np.clip(alpha, 0, 1)
    soft = (alpha > 0.02) & (alpha < 0.98)
    b = np.where(soft, np.minimum(b, r+6.0), b)   # 抑制边缘蓝溢色
    rgb = np.dstack([r,g,b]).clip(0,255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, (alpha*255).astype(np.uint8)]), 'RGBA')

def find_raw(key):
    hits = [p for p in glob.glob(os.path.join(RAW,'*.png')) if os.path.basename(p).startswith(key.upper())]
    assert len(hits)==1, (key, hits)
    return hits[0]

def continuity(frames):
    """相邻帧平均绝对差（0-255 灰度，80x91），用于验证动作递进是否平滑"""
    gs = [np.asarray(f.convert('L').resize((80,91)), dtype=np.float32) for f in frames]
    diffs = [float(np.abs(gs[i+1]-gs[i]).mean()) for i in range(7)]
    loop = float(np.abs(gs[0]-gs[-1]).mean())
    return dict(adjacent_mae=[round(v,2) for v in diffs], loop_seam_mae=round(loop,2),
                max_step=round(max(diffs),2))

def hstrip(frames, mode='RGB'):
    out = Image.new(mode, (FW*NFRAMES, FH), (0,0,0,0) if mode=='RGBA' else (255,255,255))
    for i,f in enumerate(frames):
        if mode=='RGBA': out.paste(f, (i*FW,0), f)
        else: out.paste(f, (i*FW,0))
    return out

def make_gif(frames, durations, path):
    pal = frames[0].quantize(colors=128, method=Image.MEDIANCUT)
    qs = [pal] + [f.quantize(palette=pal, dither=Image.NONE) for f in frames[1:]]
    qs[0].save(path, save_all=True, append_images=qs[1:], duration=durations, loop=0, optimize=True, disposal=2)

def make_webp(frames, durations, path):
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=durations,
                   loop=0, lossless=True, quality=100)

def main():
    for d in ['frames','frames_alpha','sheets','gif']:
        os.makedirs(os.path.join(ROOT,d), exist_ok=True)
    manifest = dict(name='magic-xiaodai emotion sprites', version='1.0',
        source='magic-xiaodai.png', character_lock='同一角色：深棕长直发 / 白色针织开衫 + 白衬衫领 / 写实柔光半身像',
        frame=dict(width=FW,height=FH,count=NFRAMES,layout='horizontal-1x8',unit='px',
                   sheet_width=FW*NFRAMES, sheet_height=FH, format='PNG'),
        usage=dict(opaque='sheets/<id>_opaque.png 用于浅色卡片', alpha='sheets/<id>_alpha.png 用于任意背景',
                   step='background-position: -N*320px 0', loop=True),
        themes=[])
    contact = Image.new('RGB', (160*8, (182+26)*6), 'white')
    cd = ImageDraw.Draw(contact)

    for ti, t in enumerate(THEMES):
        key = t['id']
        im = Image.open(find_raw(key)).convert('RGB')
        cw, ch = im.width//4, im.height//2
        fo = os.path.join(ROOT,'frames',key); fa = os.path.join(ROOT,'frames_alpha',key)
        os.makedirs(fo, exist_ok=True); os.makedirs(fa, exist_ok=True)
        opaques, alphas, entries = [], [], []
        for i in range(NFRAMES):
            col, row = i%4, i//4
            cell = im.crop((col*cw+4, row*ch+4, (col+1)*cw-4, (row+1)*ch-4))
            # 统一裁掉底部 15%：生成工具水印位于帧高 87% 以下
            cell = cell.crop((0,0,cell.width,int(cell.height*0.85)))
            f = cell.resize((FW,FH), Image.LANCZOS)
            a = cutout(f)
            sid, slabel = t['labels'][i]
            name = f'{i+1:02d}_{sid}.png'
            f.save(os.path.join(fo,name)); a.save(os.path.join(fa,name))
            opaques.append(f); alphas.append(a)
            entries.append(dict(index=i+1, id=sid, label=slabel, duration_ms=t['durations'][i],
                                png=f'frames/{key}/{name}', alpha=f'frames_alpha/{key}/{name}'))
            contact.paste(f.resize((160,182)), ((i)*160, ti*(182+26)+26))
        span = 160*8
        cd.text((6, ti*(182+26)+6), f"{t['label']}  /  {t['en']}  /  {key}", fill=(20,20,20))
        cd.line([(0,ti*(182+26)), (span,ti*(182+26))], fill=(210,210,210))

        hstrip(opaques,'RGB').save(os.path.join(ROOT,'sheets',f'{key}_opaque.png'))
        hstrip(alphas,'RGBA').save(os.path.join(ROOT,'sheets',f'{key}_alpha.png'))
        make_gif(opaques, t['durations'], os.path.join(ROOT,'gif',f'{key}.gif'))
        try:
            make_webp(alphas, t['durations'], os.path.join(ROOT,'gif',f'{key}_alpha.webp'))
            webp = f'gif/{key}_alpha.webp'
        except Exception as e:
            webp = None; print('webp skipped', key, e)
        cont = continuity(opaques)
        manifest['themes'].append(dict(
            id=key, label=t['label'], en=t['en'], frame_count=8, fps=t['fps'],
            loop=True, total_ms=sum(t['durations']),
            sheet_opaque=f'sheets/{key}_opaque.png', sheet_alpha=f'sheets/{key}_alpha.png',
            gif=f'gif/{key}.gif', webp_alpha=webp, continuity=cont, frames=entries))
        print(f"[{key}] 8 frames ok | steps {cont['adjacent_mae']} | loop seam {cont['loop_seam_mae']}")

    contact.save(os.path.join(ROOT,'contact_sheet.png'))
    with open(os.path.join(ROOT,'manifest.json'),'w',encoding='utf-8') as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)
    print('DONE')

if __name__ == '__main__':
    main()
