#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v3 素材导入：6 主题 × 32 帧视频采样素材 → 校验 / 稳定帧表 / WebP sheet / manifest 片段。

服务于 v3.0.0 素材换代 proposal（docs/analysis/research_32frame_adoption_v2.md）的
素材层切片。视频模型的连续表演素材与 v2.0.x 的「网格图→切帧→v4 稳定化」管线不兼容
（帧本身就是「演」出来的，不需要工程插值），本工具替代旧管线承担导入职责：

  1. 逐帧校验（任一失败 exit 1 并逐条报告，不产出任何文件）：
     - 每帧 320×364 RGBA；
     - 相邻帧前景形状 IoU ≥ 0.95（帧对 k→k+1，k=1..31）；
     - 帧 32→1 环接 IoU ≥ 0.94；
     - 前景掩码口径：alpha > 32。
  2. 稳定帧表提取：帧 i（1-based）稳定度 = min(IoU(i-1→i), IoU(i→i+1))（环形邻居，
     帧 1 的前帧是帧 32），稳定帧 = 稳定度 ≥ 0.95；稳定帧即微动作静止点，为 B1
     跳变/停顿与主题边界切换提供无跳帧保证（形状一致性 ≥0.95）。
  3. sheet 合成：2 行 × 16 帧画布 5120×728（规避移动端 GPU 纹理上限 8192px），
     帧 i（0-based）落位 x=(i%16)*320、y=floor(i/16)*364，输出 WebP（默认 q88），
     文件名 <theme>_32_stable.webp；写后重解码自检（画布尺寸 + 逐格前景掩码与源帧
     的一致性）。
  4. manifest 片段：6 主题条目（id / frame_count / fps / total_ms / sheet_alpha
     相对路径 / stable_frames），供行为层双臂 POC 与 v3 正式 manifest 采编。

用法：
  python3 tools/import_v3_assets.py --src <v3_assets_v4 目录> --out <输出目录> \
      [--quality 88] [--skip-sheet]

产物（均写入 --out）：
  assets/sheets/<theme>_32_stable.webp × 6   2 行 sheet（运行时主封装）
  stable_frames.json                          逐帧稳定度 + 稳定帧表 + IoU 指标（自描述）
  manifest_v3_fragment.json                   manifest 主题条目片段

幂等：输出目录按需创建、文件原地覆盖，可重复执行；--skip-sheet 跳过 WebP 合成，
只产出两个 JSON。新增情绪主题时扩展 THEMES 即可（新主题 = 素材方新增一段视频）。
依赖：Pillow、numpy（无需 scipy）。
"""
import argparse
import json
import os
import sys
import time

import numpy as np
from PIL import Image

# (theme_id, 中文标签)，顺序即 manifest 片条目顺序；标签取自素材包 manifest
THEMES = [
    ("waiting", "等待中"),
    ("working", "工作中"),
    ("answering", "问答中"),
    ("confused", "疑惑中"),
    ("apologizing", "抱歉中"),
    ("overwhelmed", "崩溃中"),
]

FW, FH = 320, 364            # 单帧尺寸
FRAME_COUNT = 32             # 每主题帧数
FG_ALPHA = 32                # 前景掩码口径：alpha > FG_ALPHA
IOU_ADJACENT_MIN = 0.95      # 相邻帧断言阈值（帧对 k→k+1，k=1..31）
IOU_LOOP_MIN = 0.94          # 帧 32→1 环接断言阈值
STABLE_MIN = 0.95            # 稳定帧判定阈值
SHEET_COLS, SHEET_ROWS = 16, 2
SHEET_W, SHEET_H = FW * SHEET_COLS, FH * SHEET_ROWS   # 5120×728
FPS = 6.4                    # 32 帧 / 5s
TOTAL_MS = 5000
SHEET_CELL_IOU_MIN = 0.98    # sheet 写后自检：逐格掩码与源帧 IoU 下限（防错位/损坏）


def mask_iou(a, b):
    """两个 bool 前景掩码的 IoU；两者皆空视为完全重合。"""
    inter = int(np.count_nonzero(a & b))
    union = int(np.count_nonzero(a | b))
    return 1.0 if union == 0 else inter / union


def load_theme_frames(src_root, theme):
    """读取并逐帧校验一个主题的 32 帧，返回 (frames, errors)。

    errors 非空即主题不通过（缺文件 / 损坏 / 规格（mode/size）不符），
    此时 frames 无效。逐帧全部检查，一次性报全所有问题。
    """
    frames, errors = [], []
    for i in range(1, FRAME_COUNT + 1):
        path = os.path.join(src_root, theme, "frames32", "%02d.png" % i)
        rel = os.path.relpath(path, src_root)
        try:
            with Image.open(path) as im:
                if im.mode != "RGBA" or im.size != (FW, FH):
                    errors.append("%s：帧 %d 规格 %dx%d %s 不符（要求 %dx%d RGBA）"
                                  % (theme, i, im.size[0], im.size[1], im.mode, FW, FH))
                    continue
                im.load()
                frames.append(im.copy())
        except FileNotFoundError:
            errors.append("%s：缺失帧文件 %s" % (theme, rel))
        except Exception as exc:
            errors.append("%s：帧文件无法读取 %s（%s）" % (theme, rel, exc))
    return frames, errors


def analyze_theme(masks):
    """前景掩码序列 → IoU 对 / 逐帧稳定度 / 指标。

    pairs[j] = IoU(帧 j+1 → 帧 j+2)（0-based j=0..30 为相邻对，j=31 为环接 32→1）。
    stability[i]（0-based，对应 1-based 帧 i+1）= min(前帧→本帧, 本帧→后帧) IoU。
    """
    pairs = [mask_iou(masks[j], masks[(j + 1) % FRAME_COUNT]) for j in range(FRAME_COUNT)]
    adjacent = pairs[:FRAME_COUNT - 1]
    loop_iou = pairs[FRAME_COUNT - 1]
    stability = [min(pairs[(i - 1) % FRAME_COUNT], pairs[i]) for i in range(FRAME_COUNT)]
    return {
        "pairs": pairs,
        "adjacent": adjacent,
        "iou_min": min(adjacent),
        "iou_avg": sum(adjacent) / len(adjacent),
        "iou_loop": loop_iou,
        "stability": stability,
        "stable": [i + 1 for i, s in enumerate(stability) if s >= STABLE_MIN],
    }


def compose_sheet(frames):
    """2 行 × 16 帧合成 5120×728 RGBA sheet，帧 i（0-based）→(x, y) 按固定布局落位。"""
    sheet = Image.new("RGBA", (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for i, im in enumerate(frames):
        sheet.paste(im, ((i % SHEET_COLS) * FW, (i // SHEET_COLS) * FH))
    return sheet


def verify_sheet(path, masks):
    """写后自检：重解码 WebP，核对画布尺寸与逐格前景掩码和源帧的一致性。

    返回 (errors, worst_iou)；错位 / 尺寸不符 / 编码损坏都会拉低 worst_iou。
    """
    try:
        with Image.open(path) as im:
            im.load()
            if im.size != (SHEET_W, SHEET_H):
                return ["sheet 自检：画布尺寸 %dx%d 应为 %dx%d（%s）"
                        % (im.size[0], im.size[1], SHEET_W, SHEET_H, os.path.basename(path))], 0.0
            arr = np.asarray(im)
    except Exception as exc:
        return ["sheet 自检：无法解码 %s（%s）" % (os.path.basename(path), exc)], 0.0
    worst = 1.0
    for i in range(FRAME_COUNT):
        x, y = (i % SHEET_COLS) * FW, (i // SHEET_COLS) * FH
        cell = arr[y:y + FH, x:x + FW, 3] > FG_ALPHA
        worst = min(worst, mask_iou(cell, masks[i]))
    if worst < SHEET_CELL_IOU_MIN:
        return ["sheet 自检：逐格掩码与源帧 IoU 最低 %.4f < %.2f（%s）"
                % (worst, SHEET_CELL_IOU_MIN, os.path.basename(path))], worst
    return [], worst


def read_source_meta(src_root):
    """尽力读取素材包自述（version / name），仅用于产物溯源，缺失不影响流程。"""
    path = os.path.join(src_root, "manifest.json")
    if not os.path.isfile(path):
        return {}
    try:
        with open(path, encoding="utf-8") as f:
            m = json.load(f)
        return {"name": m.get("name", ""), "version": m.get("version", "")}
    except Exception:
        return {}


def write_json(path, doc):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")


def r4(v):
    return round(v, 4)


def build_stable_frames_doc(src_root, results):
    return {
        "schema": "poc-32frame/stable_frames@1",
        "description": "v3 素材（32 帧视频采样）逐帧稳定度与稳定帧表，"
                       "由 tools/import_v3_assets.py 生成；口径与阈值见 definitions / thresholds。",
        "source": src_root,
        "source_pack": read_source_meta(src_root),
        "generated": time.strftime("%Y-%m-%d"),
        "frame": {"width": FW, "height": FH, "count": FRAME_COUNT,
                  "foreground_mask_alpha_gt": FG_ALPHA},
        "definitions": {
            "foreground_mask": "alpha > 32 的像素视为前景",
            "iou_pair_adjacent": "1-based 帧对 (k, k+1)，k=1..31；iou_pairs_adjacent[k-1] 即该对 IoU",
            "iou_loop": "帧对 (32, 1) 的环接 IoU",
            "iou_min": "31 个相邻对 IoU 的最小值（不含环接）",
            "iou_avg": "31 个相邻对 IoU 的算术平均（不含环接）",
            "stability_by_frame": "index k（0..31）对应 1-based 帧 k+1；"
                                   "稳定度 = min(IoU(前帧→本帧), IoU(本帧→后帧))，"
                                   "环形邻居（帧 1 的前帧是帧 32，帧 32 的后帧是帧 1）",
            "stable_frames": "稳定度 ≥ 0.95 的帧号（1-based 升序），即微动作静止点",
        },
        "thresholds": {
            "adjacent_iou_min": IOU_ADJACENT_MIN,
            "loop_iou_min": IOU_LOOP_MIN,
            "stable_iou_min": STABLE_MIN,
        },
        "themes": {
            theme: {
                "frame_count": FRAME_COUNT,
                "stability_by_frame": [r4(s) for s in res["stability"]],
                "iou_pairs_adjacent": [r4(v) for v in res["adjacent"]],
                "iou_min": r4(res["iou_min"]),
                "iou_avg": r4(res["iou_avg"]),
                "iou_loop": r4(res["iou_loop"]),
                "stable_frames": res["stable"],
                "stable_frame_count": len(res["stable"]),
            }
            for theme, res in results.items()
        },
    }


def build_manifest_fragment_doc(src_root, results):
    return {
        "schema": "poc-32frame/manifest_fragment@1",
        "description": "v3.0.0 manifest 主题条目片段（POC 草稿）：行为层双臂共用的素材寻址与"
                       "稳定帧输入；sheet_alpha 为相对本片段所在目录（--out 根）的路径。",
        "source": src_root,
        "source_pack": read_source_meta(src_root),
        "generated": time.strftime("%Y-%m-%d"),
        "frame": {
            "width": FW, "height": FH, "count": FRAME_COUNT,
            "sheet_layout": {
                "rows": SHEET_ROWS, "cols": SHEET_COLS,
                "width": SHEET_W, "height": SHEET_H,
                "cell_x": "x = (i % 16) * 320", "cell_y": "y = floor(i / 16) * 364",
                "i": "0-based 帧序（i=0 ↔ 帧 1）",
            },
        },
        "themes": [
            {
                "id": theme,
                "label": res["label"],
                "frame_count": FRAME_COUNT,
                "fps": FPS,
                "loop": True,
                "total_ms": TOTAL_MS,
                "sheet_alpha": "assets/sheets/%s_32_stable.webp" % theme,
                "stable_frames": res["stable"],
            }
            for theme, res in results.items()
        ],
        "notes": [
            "GIF 兜底素材直接使用素材包 <theme>/<theme>_32.gif（1-bit alpha 硬边，深底降级需在文档注明），本工具不处理。",
            "逐帧稳定度 / IoU 对 / 阈值口径详见同目录 stable_frames.json。",
        ],
    }


def main():
    parser = argparse.ArgumentParser(
        description="v3 素材导入：32 帧校验 + 稳定帧表 + 2 行 WebP sheet + manifest 片段")
    parser.add_argument("--src", required=True, help="素材包根目录（含 <theme>/frames32/01.png..32.png）")
    parser.add_argument("--out", required=True, help="输出目录（产物写在其下）")
    parser.add_argument("--quality", type=int, default=88, help="WebP 质量（默认 88）")
    parser.add_argument("--skip-sheet", action="store_true", help="跳过 sheet 合成，只产出 JSON")
    args = parser.parse_args()

    if not 1 <= args.quality <= 100:
        parser.error("--quality 取值应为 1..100")

    src_root = os.path.abspath(args.src)
    out_root = os.path.abspath(args.out)
    if not os.path.isdir(src_root):
        print("[FAIL] 素材源目录不存在：%s" % src_root)
        return 1

    print("v3 素材导入：src=%s" % src_root)
    print("            out=%s（quality=%d%s）" % (out_root, args.quality,
                                                 "，跳过 sheet 合成" if args.skip_sheet else ""))
    print("断言：320×364 RGBA ×32 | 相邻 IoU ≥ %.2f | 环接 IoU ≥ %.2f | 前景 = alpha > %d"
          % (IOU_ADJACENT_MIN, IOU_LOOP_MIN, FG_ALPHA))

    errors = []
    results = {}
    for idx, (theme, label) in enumerate(THEMES, 1):
        tag = "[%d/%d] %s" % (idx, len(THEMES), theme)
        frames, errs = load_theme_frames(src_root, theme)
        if errs:
            errors.extend(errs)
            for e in errs:
                print("[FAIL] " + e)
            continue

        print("%s：32 帧规格校验通过（320×364 RGBA）" % tag)
        masks = [np.asarray(f)[:, :, 3] > FG_ALPHA for f in frames]
        res = analyze_theme(masks)
        res["label"] = label
        res["frames"] = frames
        res["masks"] = masks

        for j, v in enumerate(res["adjacent"]):
            if v < IOU_ADJACENT_MIN:
                msg = ("%s：相邻帧 %d→%d IoU=%.4f 低于阈值 %.2f"
                       % (theme, j + 1, j + 2, v, IOU_ADJACENT_MIN))
                errors.append(msg)
                print("[FAIL] " + msg)
        if res["iou_loop"] < IOU_LOOP_MIN:
            msg = "%s：环接 32→1 IoU=%.4f 低于阈值 %.2f" % (theme, res["iou_loop"], IOU_LOOP_MIN)
            errors.append(msg)
            print("[FAIL] " + msg)

        print("      IoU 相邻 min=%.4f avg=%.4f 环接=%.4f"
              % (res["iou_min"], res["iou_avg"], res["iou_loop"]))
        print("      稳定帧 %d 个：%s" % (len(res["stable"]),
                                         " ".join(str(n) for n in res["stable"])))
        if not any(e.startswith(theme + "：") for e in errors):
            results[theme] = res

    if errors:
        print("\n[FAIL] 校验失败共 %d 条，未产出任何文件；请修素材后重跑。" % len(errors))
        return 1

    # ---- sheet 合成（可跳过） ----
    sheets_dir = os.path.join(out_root, "assets", "sheets")
    total_bytes = 0
    if args.skip_sheet:
        print("\n跳过 sheet 合成（--skip-sheet）")
    else:
        os.makedirs(sheets_dir, exist_ok=True)
        print("\n合成 sheet（%dx%d，2 行 × 16 帧，WebP q%d）" % (SHEET_W, SHEET_H, args.quality))
        for theme, res in results.items():
            path = os.path.join(sheets_dir, "%s_32_stable.webp" % theme)
            compose_sheet(res["frames"]).save(path, "WEBP", quality=args.quality, method=6)
            errs, worst = verify_sheet(path, res["masks"])
            size_kb = os.path.getsize(path) / 1024.0
            total_bytes += os.path.getsize(path)
            if errs:
                errors.extend(errs)
                for e in errs:
                    print("[FAIL] " + e)
                continue
            print("  %-12s → %s（%.1f KB，自检掩码 IoU min=%.4f）"
                  % (theme, os.path.relpath(path, out_root), size_kb, worst))

    if errors:
        print("\n[FAIL] sheet 自检未通过，未产出 JSON；请排查后重跑。")
        return 1

    # ---- JSON 产物 ----
    os.makedirs(out_root, exist_ok=True)
    sf_path = os.path.join(out_root, "stable_frames.json")
    mf_path = os.path.join(out_root, "manifest_v3_fragment.json")
    write_json(sf_path, build_stable_frames_doc(src_root, results))
    write_json(mf_path, build_manifest_fragment_doc(src_root, results))

    # ---- 汇总 ----
    print("\n== 汇总（6 主题 × %d 帧，全部断言通过）==" % FRAME_COUNT)
    print("%-14s %-8s %-8s %-9s %-8s %s" % ("theme", "iou_min", "iou_avg", "iou_loop", "稳定帧数", "稳定帧号"))
    for theme, res in results.items():
        print("%-14s %-8.4f %-8.4f %-9.4f %-8d %s"
              % (theme, res["iou_min"], res["iou_avg"], res["iou_loop"],
                 len(res["stable"]), " ".join(str(n) for n in res["stable"])))
    if not args.skip_sheet:
        print("WebP sheet：6 文件共 %.2f MB（q%d，每主题 %.0f KB 左右）"
              % (total_bytes / 1048576.0, args.quality, total_bytes / 6144.0))
    print("产物：")
    print("  " + sf_path)
    print("  " + mf_path)
    if not args.skip_sheet:
        print("  " + os.path.join(sheets_dir, "<theme>_32_stable.webp") + " ×%d" % len(results))
    return 0


if __name__ == "__main__":
    sys.exit(main())
