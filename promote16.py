# -*- coding: utf-8 -*-
"""把 interp-experiment 的稳定版 16 帧资产正式纳入主包，并更新 manifest.json / manifest.js"""
import os, json, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
EXP = os.path.join(ROOT, 'interp-experiment')
FW, FH = 320, 364
TARGETS = ['answering', 'overwhelmed', 'waiting', 'working', 'confused', 'apologizing']

m = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))

# 顶层约定：稳定版为后续插值必要条件
m['interpolation'] = {
    'required_method': 'stabilized',
    'note': '所有 8→16 / 8→32 插值必须先做 v4 稳定化：颈部以上等比变换避免人脸拉伸，'
            '颈部以下独立纵向缩放保证底部填满，前景逐通道光影匹配到主题首帧。'
            '未稳定化的插值帧不得进入主包。',
    'reference_script': 'interp-experiment/build16_stable_v4.py',
    'approved_sets': [f'{t}_16' for t in TARGETS]
}
m['usage']['variants'] = (
    '原 8 帧主题 id 保持 <id>；稳定版 16 帧主题 id 为 <id>_16。'
    'XiaodaiAgent.setEmotion(id) 与 setVariant(baseId, 8|16) 均可切换。'
)
m['usage']['compare'] = 'preview-16.html：8 帧与 16 帧并排同步播放，共享速度滑块'

for tid in TARGETS:
    src_op = os.path.join(EXP, f'{tid}_16_stable_v4_opaque.png')
    src_al = os.path.join(EXP, f'{tid}_16_stable_v4_alpha.png')
    src_gif = os.path.join(EXP, 'gif', f'{tid}_16_stable_v4.gif')
    assert all(os.path.exists(p) for p in [src_op, src_al, src_gif]), tid

    op = f'sheets/{tid}_16_stable_opaque.png'
    al = f'sheets/{tid}_16_stable_alpha.png'
    gf = f'gif/{tid}_16_stable.gif'
    for src, rel in [(src_op, op), (src_al, al), (src_gif, gf)]:
        shutil.copy2(src, os.path.join(ROOT, rel))

    d_op = os.path.join(ROOT, 'frames16', tid)
    d_al = os.path.join(ROOT, 'frames16_alpha', tid)
    os.makedirs(d_op, exist_ok=True); os.makedirs(d_al, exist_ok=True)
    imo = Image.open(src_op).convert('RGB')
    ima = Image.open(src_al).convert('RGBA')
    assert imo.size == (FW * 16, FH) and ima.size == (FW * 16, FH), (imo.size, ima.size)

    base = [t for t in m['themes'] if t['id'] == tid][0]
    rep = json.load(open(os.path.join(EXP, f'{tid}_16_stable_v4_report.json'), encoding='utf-8'))
    replacements = {int(k): v for k, v in rep.get('replacements', {}).items()}

    entries = []
    for i in range(16):
        k = i // 2
        nxt = (k + 1) % 8
        if i in replacements:
            fid = f'r{i+1}'
            label = rep['labels'][i]
            dur = int(round((base['frames'][k]['duration_ms'] +
                             base['frames'][nxt]['duration_ms']) / 4))
            kind = 'reinterpolated'
        elif i % 2 == 0:
            bid = base['frames'][k]
            fid = 'k' + str(k + 1)
            label = bid['label']
            dur = bid['duration_ms']
            kind = 'keyframe'
        else:
            fid = f'h{k+1}'
            label = f'过渡 {k+1}→{nxt+1}'
            dur = int(round((base['frames'][k]['duration_ms'] +
                             base['frames'][nxt]['duration_ms']) / 4))
            kind = 'interpolated'

        name = f'{i+1:02d}_{fid}.png'
        imo.crop((i * FW, 0, (i + 1) * FW, FH)).save(os.path.join(d_op, name))
        ima.crop((i * FW, 0, (i + 1) * FW, FH)).save(os.path.join(d_al, name))
        entries.append(dict(index=i + 1, id=fid, label=label, duration_ms=max(60, dur),
                            png=f'frames16/{tid}/{name}', alpha=f'frames16_alpha/{tid}/{name}',
                            kind=kind))

    report_rel = f'interp-experiment/{tid}_16_stable_v4_report.json'
    gains = rep.get('color_gain_range', [[1, 1], [1, 1], [1, 1]])
    max_gain_dev = round(max(max(abs(a - 1), abs(b - 1)) for a, b in gains), 3)
    v = dict(
        id=f'{tid}_16', base_id=tid, label=base['label'] + ' · 16帧稳定版', en=base['en'] + ' (16f stabilized)',
        frame_count=16, fps=round(1000 / (sum(e['duration_ms'] for e in entries) / 16), 1),
        loop=True, recommended_playback='loop',
        total_ms=sum(e['duration_ms'] for e in entries),
        sheet_opaque=op, sheet_alpha=al, gif=gf,
        stabilization=dict(
            required=True,
            method=rep['method'],
            method_version='v4-piecewise-uniform',
            target_head_width=rep['target_hw'],
            target_head_center_x=rep['target_hx'],
            max_head_center_jump=rep['max_head_center_jump'],
            face_scale_range=[min(rep['scales']), max(rep['scales'])],
            bottom_scale_range=[min(rep['bottom_sy']), max(rep['bottom_sy'])],
            lighting_match=dict(reference_frame=1, max_gain_deviation=max_gain_dev),
            target_top=rep['target_top'], target_bottom=rep['target_bottom'],
            body_bottoms=rep['body_bottoms'],
            head_widths=rep['head_widths'],
            adjacent_mae=rep['adjacent_mae'],
            report=report_rel),
        source_8f=dict(id=tid, sheet_opaque=base['sheet_opaque'], sheet_alpha=base['sheet_alpha'],
                       gif=base['gif'], total_ms=base['total_ms']),
        frames=entries)
    # 去重：重复运行不叠加
    m['themes'] = [t for t in m['themes'] if t['id'] != v['id']]
    m['themes'].append(v)
    print(f'[{tid}] 16f promoted: {len(entries)} frames, {v["total_ms"]} ms, '
          f'maxjump {v["stabilization"]["max_head_center_jump"]}, '
          f'replacements={sorted(replacements)}')

m['frame']['variants'] = {'8': 2560, '16': 5120}
with open(os.path.join(ROOT, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(m, f, ensure_ascii=False, indent=2)
with open(os.path.join(ROOT, 'manifest.js'), 'w', encoding='utf-8') as f:
    f.write('/* auto-generated from manifest.json */\nwindow.XIAODAI_MANIFEST = ')
    json.dump(m, f, ensure_ascii=False, indent=2)
    f.write(';\n')
print('manifest updated, themes =', len(m['themes']))
