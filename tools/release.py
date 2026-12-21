# -*- coding: utf-8 -*-
"""发布流水线：从「完整工程仓」生成「瘦身交付包」。

工程仓（仓库根）保持完整：原始素材、插值管线、单帧图、源码、校验脚本一个都不删。
交付瘦身只发生在本脚本产出的 dist/ 里，dist/ 可以随时删掉重新生成。

v3.1.0 守成 GIF 档：运行时素材 = gif/{theme}_{frames}.gif 直挂（10 张：6 情绪 + 4 idle 待机，idle-blank 16 帧例外档），
WebP/PNG 留档与插值管线均为工程资产不随交付。

用法：
    python3 tools/release.py                 # 预检 → 构建 → 组装三档 → 自检 → 写 RELEASE.json
    python3 tools/release.py --zip           # 同上，并额外打出三个 zip
    python3 tools/release.py --skip-verify   # 跳过预检（只在你确认素材没动过时用）

三档产物：
    dist/release-full/      标准交付：GIF 素材 + 页面 + 全部文档（含 POC 留档 WebP 引用）
    dist/release-min/       轻量交付：xiaodai.js + gif/ + 裁剪清单 + 轻量 README（纯运行时接入）
    dist/release-min-bot/   演示交付：min + 两个演示页 + 文档正文（开箱即看 Reaction Bot）

交付边界（不进任何一档）：
    raw/  interp-experiment/   上游原图与插值管线 —— 工程资产，不随产品交付
    sheets/  frames*/          v2 帧驱动留档素材 —— 已被 GIF 档取代，可由管线重新生成
    src/  tools/  *.py         源码与工具 —— 研发资产
    docs/analysis/             仅 full 档随 docs 带入（WebP 留档引用有效）；min/bot 档裁掉引用
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')

# 标准交付档要拷的东西（相对仓库根）
FULL_INCLUDE = ['xiaodai.js', 'manifest.json', 'index.html',
                'preview-reaction-bot.html', 'README.md', 'gif', 'docs']
# 明确不进交付包的东西（用于自检：万一被拷进去就报错）
FORBIDDEN = ['raw', 'interp-experiment', 'frames', 'frames_alpha', 'frames16',
             'frames16_alpha', 'sheets', 'src', 'tools', 'build.py', 'enhance.py',
             'promote16.py']


def run(cmd, **kw):
    print('  $ ' + ' '.join(cmd))
    return subprocess.run(cmd, cwd=ROOT, **kw)


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def dir_stats(path):
    n = size = 0
    for r, _, fs in os.walk(path):
        for f in fs:
            n += 1
            size += os.path.getsize(os.path.join(r, f))
    return n, size


def preflight(skip):
    """阶段 1：素材与运行时逻辑必须全绿，否则不允许发布。"""
    print('\n[1/5] 预检')
    if skip:
        print('  已按 --skip-verify 跳过')
        return True
    ok = True
    for cmd, label in ((['node', 'tests/verify.mjs'], '运行时逻辑'),
                       (['python3', 'tests/verify_assets.py'], '素材像素')):
        p = run(cmd, capture_output=True, text=True)
        tail = [l for l in p.stdout.strip().splitlines() if l.strip()][-1:]
        print(f'  {label}: {tail[0] if tail else "无输出"}')
        if p.returncode != 0:
            ok = False
            print(p.stdout[-2000:])
    if not ok:
        print('  ✗ 预检未通过，终止发布')
    return ok


def build():
    """阶段 2：由 src/ 重新生成 xiaodai.js 与两个演示页。"""
    print('\n[2/5] 构建')
    p = run(['node', 'tools/build.mjs'], capture_output=True, text=True)
    if p.returncode != 0:
        print(p.stdout, p.stderr)
        raise SystemExit('构建失败')
    print('  ✓ xiaodai.js / index.html / preview-reaction-bot.html')


# min/bot 档不带 docs/（POC 留档目录），webp_archive 引用必须裁掉，否则清单悬空
TRIM_THEME_KEYS = ('webp_archive',)


def trim_manifest(manifest, keep_archive=True):
    """裁剪清单：min/bot 档去掉指向未打包目录的留档引用（webp_archive → POC docs）。"""
    out = json.loads(json.dumps(manifest))
    if keep_archive:
        return out
    for t in out['themes']:
        for k in TRIM_THEME_KEYS:
            t.pop(k, None)
    return out


def assemble_full(out):
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    for item in FULL_INCLUDE:
        if item == 'manifest.json':
            continue
        src = os.path.join(ROOT, item)
        dst = os.path.join(out, item)
        if os.path.isdir(src):
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)

    # 写入清单并用它在档内重新生成 xiaodai.js（页面已随包拷贝，无需重建）
    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    trimmed = trim_manifest(manifest, keep_archive=True)
    with open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8') as fh:
        json.dump(trimmed, fh, ensure_ascii=False, indent=2)
    p = run(['node', 'tools/build.mjs', '--manifest=' + os.path.join(out, 'manifest.json'),
             '--out=' + out, '--skip-demo'], capture_output=True, text=True)
    if p.returncode != 0:
        print(p.stdout, p.stderr)
        raise SystemExit('标准交付档构建失败')


def assemble_min(out, with_demo):
    cmd = ['python3', 'tools/pack_min.py', '--out', out]
    if with_demo:
        cmd.append('--with-demo')
    p = run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        print(p.stdout, p.stderr)
        raise SystemExit('精简包生成失败')


def self_check(name, path, need_demo):
    """阶段 4：每个交付档自检 —— 边界、清单路径、GIF 字节一致、Node 冒烟。"""
    problems = []
    for f in FORBIDDEN:
        if os.path.exists(os.path.join(path, f)):
            problems.append(f'交付包内出现工程资产 {f}')
    if not os.path.exists(os.path.join(path, 'xiaodai.js')):
        problems.append('缺少 xiaodai.js')

    # 清单里出现的每个路径都必须在本档内存在（交付档不允许有悬空引用）
    manifest = json.load(open(os.path.join(path, 'manifest.json'), encoding='utf-8'))
    for t in manifest['themes']:
        refs = [t.get('gif'), t.get('webp_archive')]
        for ref in filter(None, refs):
            if not os.path.exists(os.path.join(path, ref)):
                problems.append(f"清单引用了未打包的文件 {t['id']}:{ref}")
        # GIF 逐主题字节校验：交付档素材必须与仓库源逐字节一致
        src = t.get('gif')
        if src:
            if not os.path.exists(os.path.join(ROOT, src)):
                problems.append(f"仓库源缺失 {src}")
            elif sha256(os.path.join(path, src)) != sha256(os.path.join(ROOT, src)):
                problems.append(f"GIF 字节与仓库源不一致 {t['id']}:{src}")
    if need_demo:
        for page in ('index.html', 'preview-reaction-bot.html'):
            if not os.path.exists(os.path.join(path, page)):
                problems.append(f'缺少 {page}')

    # Node 冒烟：能 require、版本与主题数正确、词表识别可用、v2 帧驱动命名空间不存在
    js = (
        "const api=require('./xiaodai.js');const m=api.manifest;"
        "const cls=api.classifyMessage('这是什么意思？');"
        "console.log(JSON.stringify({version:api.version,"
        "botVersion:api.XiaodaiReactionBot.VERSION,"
        "themes:m.themes.length,planner:typeof api.Planner,"
        "emotion:cls.emotion}));"
    )
    p = subprocess.run(['node', '-e', js], cwd=path, capture_output=True, text=True)
    if p.returncode != 0:
        problems.append('Node 冒烟失败: ' + p.stderr.strip()[:200])
    else:
        info = json.loads(p.stdout.strip())
        if info['version'] != '3.1.0' or info['botVersion'] != '3.1.0':
            problems.append('版本异常: ' + str(info['version']) + '/' + str(info['botVersion']))
        if info['themes'] != 10:
            problems.append('主题数异常: ' + str(info['themes']))
        if info['planner'] != 'undefined':
            problems.append('v2 帧驱动 Planner 应不存在: ' + str(info['planner']))
        if info['emotion'] != 'confused':
            problems.append('情绪识别异常: ' + str(info['emotion']))
    return problems, manifest


def make_zip(src_dir, zip_path):
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for r, _, fs in os.walk(src_dir):
            for f in sorted(fs):
                full = os.path.join(r, f)
                z.write(full, os.path.join(os.path.basename(src_dir),
                                           os.path.relpath(full, src_dir)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skip-verify', action='store_true')
    ap.add_argument('--zip', action='store_true')
    args = ap.parse_args()

    if not preflight(args.skip_verify):
        return 1
    build()

    print('\n[3/5] 组装交付档')
    tiers = [
        ('release-full', '标准交付（GIF 素材 + 页面 + 全部文档）', True,
         lambda out: assemble_full(out)),
        ('release-min', '轻量交付（xiaodai.js + gif/，纯运行时接入）', False,
         lambda out: assemble_min(out, False)),
        ('release-min-bot', '演示交付（min + 演示页 + 文档正文）', True,
         lambda out: assemble_min(out, True)),
    ]
    os.makedirs(DIST, exist_ok=True)
    report = {'generated_at': datetime.datetime.now().isoformat(timespec='seconds'),
              'source': os.path.basename(ROOT),
              'tiers': []}

    for name, desc, need_demo, fn in tiers:
        out = os.path.join(DIST, name)
        fn(out)
        n, size = dir_stats(out)
        print(f'  ✓ {name:<18} {n:>3} 文件 {size / 1024 / 1024:>6.2f} MB  {desc}')
        report['tiers'].append({'name': name, 'desc': desc, 'files': n,
                                'bytes': size, 'path': os.path.relpath(out, ROOT)})

    print('\n[4/5] 交付档自检')
    ok = True
    for tier in report['tiers']:
        path = os.path.join(ROOT, tier['path'])
        need_demo = tier['name'] != 'release-min'
        problems, manifest = self_check(tier['name'], path, need_demo)
        tier['themes'] = [t['id'] for t in manifest['themes']]
        tier['asset_format'] = 'gif'
        tier['xiaodai_js_sha256'] = sha256(os.path.join(path, 'xiaodai.js'))
        if problems:
            ok = False
            tier['problems'] = problems
            print(f"  ✗ {tier['name']}: " + '; '.join(problems))
        else:
            print(f"  ✓ {tier['name']}: 边界干净 / {len(tier['themes'])} 主题 / "
                  f"GIF 字节一致 / Node 冒烟通过")

    print('\n[5/5] 发布清单')
    with open(os.path.join(DIST, 'RELEASE.json'), 'w', encoding='utf-8') as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
    print('  ✓ dist/RELEASE.json')

    if args.zip:
        for tier in report['tiers']:
            zp = os.path.join(DIST, f"xiaodai-sprite-{tier['name'].replace('release-', '')}.zip")
            make_zip(os.path.join(ROOT, tier['path']), zp)
            tier['zip'] = os.path.relpath(zp, ROOT)
            tier['zip_bytes'] = os.path.getsize(zp)
            print(f"  ✓ {os.path.relpath(zp, ROOT)}  {tier['zip_bytes'] / 1024 / 1024:.2f} MB")
        with open(os.path.join(DIST, 'RELEASE.json'), 'w', encoding='utf-8') as fh:
            json.dump(report, fh, ensure_ascii=False, indent=2)

    print('\n' + ('发布完成：全部自检通过' if ok else '发布完成，但存在自检问题（见上）'))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
