# -*- coding: utf-8 -*-
"""素材校验（v3 守成 GIF 档）：python3 tests/verify_assets.py

覆盖：交付 GIF 存在性与命名约定、尺寸 320×364、帧数（标准档 32 / idle-blank 例外 16，
按主题声明）、逐帧时长总和 ≈ 声明 total_ms、透明索引、sha256 对照冻结指纹、
WebP 留档在库且尺寸自洽（仅存量 6 主题声明）、manifest 元数据自洽。
运行时逻辑校验见 tests/verify.mjs；任一失败即 exit 1（发布预检门禁）。

v2 帧驱动素材校验（16 帧 PNG sheet / 单帧图 / v4 稳定化指标）随 v3 守成档退役：
v2 素材（sheets/、frames*/）已随 2026-12-21 仓库精简移除（v2 定版交付物见 GitHub Release
v2.0.0 / v2.0.1 附件）；本脚本自身沿革见 git 历史（2.0.2 版本时点）。

POC 字节基线沿革：STORY-1-01 落包时以 docs/analysis/poc_32frame_adoption/demo/assets/gif/
冗余副本作对照；STORY-1-02 POC 清理（2026-12-20 裁决）删该副本，基线升级为内联指纹常量
（指纹取自 POC 验证期冻结字节，落包一致性门禁不降级）。
v3.1.0（STORY-2-01，2026-12-21）：素材包 v3.0.0-v5 增补 4 个 idle 待机主题，指纹基线
随之增补至 10 条；帧数/时长/命名校验从全局常量改为按主题声明（idle-blank 16 帧/2s/8fps 例外）。
"""
import hashlib
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FW, FH = 320, 364
DURATION_TOLERANCE_MS = 200   # GIF 逐帧 duration 取整误差容差（约 ±1 帧）
# 帧数档期望表：标准档 32 帧 / 5s / 6.4fps；idle-blank 例外 16 帧 / 2s / 8fps（125ms·帧⁻¹）
EXPECTED_VARIANTS = {
    32: {'fps': 6.4, 'total_ms': 5000},
    16: {'fps': 8, 'total_ms': 2000},
}
# 冻结指纹基线：存量 6 主题 = POC 验证期（2026-12-20）冻结；
# idle 4 主题 = 素材包 v3.0.0-v5 落包（STORY-2-01，2026-12-21 实测冻结）
POC_BASELINE_SHA256 = {
    'answering': '74165688c25e80d01a3ca61cfcf319a9f6a07891c2fef8f01468b79d4d93df60',
    'apologizing': 'a7fa708ed7dadfeaf229bb3df69cbcc1a0819f7c01cc789219034852bded1ab0',
    'confused': 'afb48121ca3a5dc4fa8758cb69261f8dce273cfd16a3aee50dd9d82a9b053b10',
    'overwhelmed': '668bd7c1b3feb0853938192a29d4d728e76c7a35c29e52930708fa3a6fe76170',
    'waiting': 'fd4112247e675edf31bd7acffbf26e2e5df99a9d63599fec016924e846b18aed',
    'working': '19e76bb8a0c40f56c477aa202d5ac172eadbd4ec64870466398fec47463d8fa5',
    'idle': '91a457df7b67752ac777fd0e4145afbebcd16a192f769e361fc091679d0e52ad',
    'idle-sleepy': '636b3286b76d359dc5b8eba3a1bc9e17cd982e791fee19f9b23d61090d90744f',
    'idle-curious': '0ef1f10984e524cc5a383253f1fe3d47e44014215ffef1d5ecf950c5ad4eb5a3',
    'idle-blank': '5cdb221b5c963c105e9d66ce6b4c4dcfeba681bd73431074ac68f11afa260530',
}

passed, failed = 0, 0


def check(name, ok, detail=''):
    global passed, failed
    if ok:
        passed += 1
        print(f'  ✓ {name}')
    else:
        failed += 1
        print(f'  ✗ {name}' + (f'  → {detail}' if detail else ''))


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    themes = manifest['themes']
    frame_meta = manifest['frame']

    print('\n1. 交付 GIF 存在性与命名约定')
    missing, naming = [], []
    for t in themes:
        p = os.path.join(ROOT, t['gif'])
        if not os.path.exists(p):
            missing.append(t['gif'])
        elif t['gif'] != f"gif/{t['id']}_{t['frame_count']}.gif":
            naming.append(f"{t['id']}:{t['gif']}")
    check(f'{len(themes)} 主题 GIF 全部在库且符合 {{theme}}_{{frame_count}}.gif 约定'
          f'（标准档 _32、idle-blank _16）',
          not missing and not naming, ', '.join((missing + naming)[:3]))

    print('\n2. GIF 尺寸 / 帧数 / 逐帧时长 / 透明索引')
    bad_size, bad_frames, bad_dur, bad_alpha = [], [], [], []
    for t in themes:
        p = os.path.join(ROOT, t['gif'])
        if not os.path.exists(p):
            continue
        im = Image.open(p)
        if im.size != (FW, FH):
            bad_size.append(f"{t['id']}={im.size[0]}x{im.size[1]}")
        n = getattr(im, 'n_frames', 1)
        if n != t['frame_count']:
            bad_frames.append(f"{t['id']}={n}(声明{t['frame_count']})")
        total = 0
        for i in range(n):
            im.seek(i)
            total += im.info.get('duration', 0)
        if abs(total - t['total_ms']) > DURATION_TOLERANCE_MS:
            bad_dur.append(f"{t['id']}={total}ms(期望{t['total_ms']}ms)")
        im.seek(0)
        if 'transparency' not in im.info:
            bad_alpha.append(t['id'])
    check(f'全部 GIF 尺寸 = {FW}×{FH}', not bad_size, ', '.join(bad_size[:3]))
    check('全部 GIF 帧数 = 主题声明值（标准档 32 / idle-blank 16）',
          not bad_frames, ', '.join(bad_frames[:3]))
    check(f'逐帧时长总和 ≈ 主题声明 total_ms（±{DURATION_TOLERANCE_MS}ms 容差）',
          not bad_dur, ', '.join(bad_dur[:3]))
    check('全部 GIF 带透明索引（直挂任意背景无白底）', not bad_alpha, ', '.join(bad_alpha[:3]))

    print('\n3. sha256 对照 POC 冻结指纹（落包一致性门禁）')
    bad_hash, no_base = [], []
    for t in themes:
        src = os.path.join(ROOT, t['gif'])
        base = POC_BASELINE_SHA256.get(t['id'])
        if not base:
            no_base.append(t['id'])
            continue
        if sha256(src) != base:
            bad_hash.append(t['id'])
    check(f'{len(POC_BASELINE_SHA256)} 主题 sha256 与冻结基线指纹一致（存量 POC + idle v5 落包）',
          not bad_hash and not no_base,
          ', '.join((bad_hash + [f'{i}:基线缺失' for i in no_base])[:3]))

    print('\n4. WebP 留档在库且尺寸自洽（仅校验声明 webp_archive 的存量 6 主题；idle 无留档）')
    bad_webp = []
    for t in themes:
        if not t.get('webp_archive'):
            continue
        p = os.path.join(ROOT, t['webp_archive'])
        if not os.path.exists(p):
            bad_webp.append(f"{t['id']}:缺失")
            continue
        im = Image.open(p)
        w, h = frame_meta.get('archive_sheet_width'), frame_meta.get('archive_sheet_height')
        if im.size != (w, h):
            bad_webp.append(f"{t['id']}={im.size[0]}x{im.size[1]}")
    check(f"声明的 WebP 留档在库且尺寸 = {frame_meta.get('archive_sheet_width')}×"
          f"{frame_meta.get('archive_sheet_height')}（2 行 × 16 列留档 sheet）",
          not bad_webp, ', '.join(bad_webp[:3]))

    print('\n5. manifest 元数据自洽')
    bad_meta = []
    for t in themes:
        variant = EXPECTED_VARIANTS.get(t['frame_count'])
        if variant is None or t['fps'] != variant['fps'] \
                or t['total_ms'] != variant['total_ms'] or t.get('loop') is not True:
            bad_meta.append(f"{t['id']}:theme_meta")
    if frame_meta.get('width') != FW or frame_meta.get('height') != FH \
            or frame_meta.get('count') != 32:
        bad_meta.append('frame:global')
    if manifest.get('version') != '3.1.0':
        bad_meta.append(f"version={manifest.get('version')}")
    check('主题与全局 frame 段元数据自洽（档表 32→6.4fps/5s、16→8fps/2s / loop / v3.1.0）',
          not bad_meta, ', '.join(bad_meta[:4]))

    print(f"\n{'ALL PASS' if failed == 0 else 'FAILED'}  passed={passed} failed={failed}")
    return 0 if failed == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
