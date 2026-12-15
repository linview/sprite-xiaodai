# -*- coding: utf-8 -*-
"""情绪 sprite 8->16 帧插值实验：几何配准 + 动作单调性校验 + 16帧 sprite"""
import sys, os, glob, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.abspath(__file__))
PARENT = os.path.dirname(ROOT)
sys.path.insert(0, PARENT)
from build import cutout

FW, FH = 320, 364
BG = (216, 223, 236)   # 统一背景：采样原帧四角
man = json.load(open(os.path.join(PARENT,'manifest.json'),encoding='utf-8'))


def fit_square(im):
    """1024x1024 等比例裁到 320:364，不拉伸"""
    W,H = im.size
    tw = int(H*FW/FH)
    if tw < W:
        x0=(W-tw)//2; im=im.crop((x0,0,x0+tw,H))
    th = int(W*FH/FW)
    if th < H:
        y0=int((H-th)*0.40); im=im.crop((0,y0,W,y0+th))
    return im.resize((FW,FH),Image.LANCZOS)


def alpha_of(im):
    return np.asarray(cutout(im.convert('RGB')))[...,3].astype(np.float32)/255.0


def head_shoulder_center(alpha):
    w=np.zeros_like(alpha); w[:int(FH*0.62)]=1
    a=alpha*w; ys,xs=np.mgrid[0:FH,0:FW]; s=a.sum()
    return (float((xs*a).sum()/s), float((ys*a).sum()/s))


def hand_center(alpha):
    """右手区域质心：下半部偏右的前景"""
    w=np.zeros_like(alpha)
    w[int(FH*0.42):int(FH*0.92), int(FW*0.40):]=1
    a=alpha*w; ys,xs=np.mgrid[0:FH,0:FW]; s=a.sum()
    if s<40: return None
    return (round(float((xs*a).sum()/s),1), round(float((ys*a).sum()/s),1))


def composite_bg(arr, a):
    out=np.zeros((FH,FW,3),np.float32); out[:]=BG
    return Image.fromarray((arr*a[...,None]+out*(1-a[...,None])).clip(0,255).astype('uint8'),'RGB')


def register(im, src_alpha, dx, dy):
    """仅平移前景（用 Image.transform 的 AFFINE，背景保持干净），避免了 shift 黑边"""
    # 限制位移幅度，避免误配准把人推飞
    dx=max(-12,min(12,dx)); dy=max(-8,min(8,dy))
    arr=np.asarray(im).astype(np.float32)
    a=np.asarray(cutout(im.convert('RGB')))[...,3].astype(np.float32)/255.0
    # PIL AFFINE 输出像素 (x,y) 取自输入 (x-dx, y-dy)
    M=(1,0,-dx, 0,1,-dy)
    fg=Image.fromarray(np.clip(arr,0,255).astype('uint8')).transform((FW,FH),Image.AFFINE,M,Image.BICUBIC)
    ma=Image.fromarray((a*255).astype('uint8')).transform((FW,FH),Image.AFFINE,M,Image.BILINEAR)
    fg=np.asarray(fg).astype(np.float32); ma=np.asarray(ma).astype(np.float32)/255.0
    out=np.zeros((FH,FW,3),np.float32); out[:]=BG
    out=(fg*ma[...,None]+out*(1-ma[...,None])).clip(0,255).astype('uint8')
    return Image.fromarray(out,'RGB'), ma


def load_theme(tid):
    t=[x for x in man['themes'] if x['id']==tid][0]
    keys=[Image.open(os.path.join(PARENT,x['png'])).convert('RGB') for x in t['frames']]
    gens=sorted(glob.glob(os.path.join(ROOT,'raw',f'{tid.upper()}_HALF_*.png')))
    assert len(gens)==8,(tid,len(gens))
    mids=[fit_square(Image.open(f).convert('RGB')) for f in gens]
    return keys,mids,t


def build(tid):
    keys,mids,t=load_theme(tid)
    ka=[alpha_of(k) for k in keys]
    kc=[head_shoulder_center(a) for a in ka]
    kbg=[]
    for k,a in zip(keys,ka):
        out=np.zeros((FH,FW,3),np.float32); out[:]=BG
        arr=np.asarray(k).astype(np.float32)
        out=(arr*a[...,None]+out*(1-a[...,None])).clip(0,255).astype('uint8')
        kbg.append(Image.fromarray(out,'RGB'))
    reg=[]; shifts=[]
    for i,m in enumerate(mids):
        a=alpha_of(m); c=head_shoulder_center(a)
        dx=kc[i][0]-c[0]; dy=kc[i][1]-c[1]
        im2,a2=register(m,a,dx,dy)
        reg.append(im2); shifts.append((round(dx,1),round(dy,1)))
    seq=[]; labs=[]
    for i in range(8):
        seq.append(kbg[i]); labs.append(f'K{i+1} {t["frames"][i]["label"]}')
        seq.append(reg[i]); labs.append(f'H{i+1} 过渡{i+1}->{i+2}')
    gray=[np.asarray(x.convert('L').resize((80,91)),float) for x in seq]
    mae=[round(float(np.abs(gray[i+1]-gray[i]).mean()),2) for i in range(15)]
    hc=[head_shoulder_center(alpha_of(x)) for x in seq]
    hcmae=[round(float(np.hypot(hc[i+1][0]-hc[i][0],hc[i+1][1]-hc[i][1])),2) for i in range(15)]
    hand=[hand_center(alpha_of(x)) for x in seq]
    sheet=Image.new('RGB',(FW*16,FH),BG)
    for i,x in enumerate(seq): sheet.paste(x,(i*FW,0))
    sheet.save(os.path.join(ROOT,f'{tid}_16_opaque.png'))
    sh_a=Image.new('RGBA',(FW*16,FH),(0,0,0,0))
    for i,x in enumerate(seq):
        a=cutout(x); sh_a.paste(a,(i*FW,0),a)
    sh_a.save(os.path.join(ROOT,f'{tid}_16_alpha.png'))
    cb=Image.new('RGB',(160*8,(109+22)*2),'white'); d=ImageDraw.Draw(cb)
    for j,(lab,im) in enumerate(zip(labs,seq)):
        x=(j%8)*160; y=(j//8)*131
        d.text((x+2,y+2),lab[:14],fill='black')
        cb.paste(im.resize((160,109)),(x,y+18))
    cb.save(os.path.join(ROOT,f'{tid}_16_check.png'))
    rep=dict(theme=tid, registration_shift=shifts, adjacent_mae=mae,
             head_center_jump=hcmae, hand_centers=hand,
             key_frame_mae=mae[::2], half_frame_mae=mae[1::2], labels=labs)
    json.dump(rep,open(os.path.join(ROOT,f'{tid}_16_report.json'),'w'),ensure_ascii=False,indent=2)
    print(f'[{tid}] shifts={shifts}')
    print(f'  MAE key ={rep["key_frame_mae"]}')
    print(f'  MAE half={rep["half_frame_mae"]}')
    print(f'  head jump max={max(hcmae)}')


if __name__=='__main__':
    for tid in ['answering','overwhelmed']: build(tid)
