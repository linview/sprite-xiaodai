# -*- coding: utf-8 -*-
"""补 ping-pong 无缝循环资源、更新 manifest、导出可直接 script 引入的 manifest.js"""
import json, os
from PIL import Image
from build import ROOT, make_gif, make_webp

ORDER = [0,1,2,3,4,5,6,7,6,5,4,3,2,1]   # 8 -> 1 -> 8，首尾相接无跳变
mp = os.path.join(ROOT,'manifest.json')
m = json.load(open(mp, encoding='utf-8'))

for t in m['themes']:
    k = t['id']
    durs = [t['frames'][i]['duration_ms'] for i in ORDER]
    opq = [Image.open(os.path.join(ROOT, t['frames'][i]['png'])).convert('RGB') for i in ORDER]
    alp = [Image.open(os.path.join(ROOT, t['frames'][i]['alpha'])).convert('RGBA') for i in ORDER]
    lg = os.path.join(ROOT,'gif',f'{k}_loop.gif'); lw = os.path.join(ROOT,'gif',f'{k}_loop_alpha.webp')
    make_gif(opq, durs, lg)
    try:
        make_webp(alp, durs, lw); webp = f'gif/{k}_loop_alpha.webp'
    except Exception as e:
        webp = None; print('webp fail', k, e)
    t['pingpong_order'] = ORDER
    t['recommended_playback'] = 'pingpong'
    t['loop_gif'] = f'gif/{k}_loop.gif'
    t['loop_webp_alpha'] = webp
    t['loop_total_ms'] = sum(durs)
    print(k, 'pingpong frames', len(ORDER), 'total', sum(durs), 'ms')

m['usage']['playback_note'] = ('默认用 pingpong_order 播放 1..8,7..2 循环；'
    '硬循环 1..8->1 存在可见接缝，数值见各主题 continuity.loop_seam_mae')
m['usage']['component'] = 'xiaodai-agent.js (XiaodaiAgent，依赖 window.XIAODAI_MANIFEST)'
with open(mp,'w',encoding='utf-8') as f: json.dump(m,f,ensure_ascii=False,indent=2)
with open(os.path.join(ROOT,'manifest.js'),'w',encoding='utf-8') as f:
    f.write('/* auto-generated from manifest.json */\nwindow.XIAODAI_MANIFEST = ')
    json.dump(m,f,ensure_ascii=False,indent=2)
    f.write(';\n')
print('manifest.js exported')
