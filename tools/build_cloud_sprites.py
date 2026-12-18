r"""
build_cloud_sprites.py
Batch-processes all 5 characters' outfits from:
  E:\Doc\Python_daye\CCbuddy\raw_images\时装图\生成成品\{ANI,大肥鱼,小C,猫猫,龙娘}\
into 5-frame 384x384 transparent WebP sprites under:
  E:\Doc\Python_daye\CCbuddy\cloud_sprites\<roleId>\
using rembg's isnet-anime model + alpha matting + white-fringe defringing,
and syncs grok2, deepseek2, xiaoc1, maomao1, longniang1 back to extension/sprites/.
"""

import argparse
import json
import os
import re
import shutil
import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage as ndi

BASE_DIR = r"E:\Doc\Python_daye\CCbuddy"
SRC_ROOT = os.path.join(BASE_DIR, "raw_images", "时装图", "生成成品")
OUT_ROOT = os.path.join(BASE_DIR, "cloud_sprites")
EXT_SPRITES_ROOT = os.path.join(BASE_DIR, "extension", "sprites")

SYNC_TO_EXTENSION = {"grok2", "deepseek2", "xiaoc1", "maomao1", "longniang1"}

ROLE_CONFIG = [
    ("ANI", "grok", 2),
    ("大肥鱼", "deepseek", 2),
    ("小C", "xiaoc", 1),
    ("猫猫", "maomao", 1),
    ("龙娘", "longniang", 1),
]

FRAME_MAP = [
    ("working.jpeg", "working_normal.webp"),
    ("working_closed.jpeg", "working_closed.webp"),
    ("daydreaming.jpeg", "daydreaming.webp"),
    ("sleeping.jpeg", "sleeping.webp"),
    ("drinking.jpeg", "drinking.webp"),
]

TARGET_SIZE = 384
WEBP_QUALITY = 85

_SESSION = None


def get_session():
    global _SESSION
    if _SESSION is None:
        _SESSION = new_session("isnet-anime")
    return _SESSION


def defringe_rgba(rgba: np.ndarray) -> np.ndarray:
    """
    Secondary white-fringe removal on semi-transparent edge pixels:
    For pixels with 1 <= alpha <= 200 and R,G,B > 220, pull RGB toward nearest
    opaque interior pixel (alpha >= 220) and attenuate alpha to eliminate white halos.
    """
    out = rgba.copy()
    alpha = out[..., 3]
    rgb = out[..., :3]

    # Semi-transparent whitish edge pixels
    semi_white = (
        (alpha >= 1)
        & (alpha <= 200)
        & (rgb[..., 0] > 220)
        & (rgb[..., 1] > 220)
        & (rgb[..., 2] > 220)
    )

    if semi_white.any():
        opaque = alpha >= 220
        if opaque.any():
            idx = ndi.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
            nearest_rgb = rgb[idx[0], idx[1]]
            out[..., :3][semi_white] = nearest_rgb[semi_white]
        # Attenuate alpha on whitish fringe pixels so outer halo disappears cleanly
        out[..., 3][semi_white] = (alpha[semi_white].astype(np.float32) * 0.45).astype(np.uint8)

    # Clean negligible alpha noise
    a = out[..., 3]
    a[a < 8] = 0
    a[a > 248] = 255
    out[..., 3] = a
    return out


def process_image(src_path: str, dst_path: str, session=None) -> int:
    if session is None:
        session = get_session()
    img = Image.open(src_path).convert("RGB")
    cut = remove(
        img,
        session=session,
        alpha_matting=True,
        alpha_matting_foreground_threshold=240,
        alpha_matting_background_threshold=15,
        alpha_matting_erode_size=5,
    )
    rgba = defringe_rgba(np.array(cut.convert("RGBA")))
    out_img = Image.fromarray(rgba, mode="RGBA")
    if out_img.size != (TARGET_SIZE, TARGET_SIZE):
        out_img = out_img.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)
    out_img.save(dst_path, "WEBP", quality=WEBP_QUALITY, alpha_quality=95, method=6)
    return os.path.getsize(dst_path)


def clean_display_name(folder_name: str) -> str:
    return re.sub(r"^\d+_", "", folder_name).strip()


def run_test_one():
    session = get_session()
    ani_dir = os.path.join(SRC_ROOT, "ANI")
    first_outfit = sorted(d for d in os.listdir(ani_dir) if os.path.isdir(os.path.join(ani_dir, d)))[0]
    src_p = os.path.join(ani_dir, first_outfit, "working.jpeg")
    dst_dir = os.path.join(OUT_ROOT, "grok2")
    os.makedirs(dst_dir, exist_ok=True)
    dst_p = os.path.join(dst_dir, "working_normal.webp")
    sz = process_image(src_p, dst_p, session=session)
    print(f"TEST DONE: {src_p} -> {dst_p} ({sz/1024:.1f} KB)", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--test-one", action="store_true", help="Only test grok2/working_normal.webp")
    args = parser.parse_args()

    if args.test_one:
        run_test_one()
        return

    os.makedirs(OUT_ROOT, exist_ok=True)
    session = get_session()
    manifest = []
    total_files = 0
    total_bytes = 0
    max_kb = 0.0
    placeholders = []
    synced = []

    for cn_role, id_prefix, start_idx in ROLE_CONFIG:
        role_src_dir = os.path.join(SRC_ROOT, cn_role)
        if not os.path.isdir(role_src_dir):
            print(f"SKIP missing role dir: {role_src_dir}", flush=True)
            continue

        outfits = sorted(
            d for d in os.listdir(role_src_dir)
            if os.path.isdir(os.path.join(role_src_dir, d))
        )

        print(f"\n=== {cn_role} ({len(outfits)} outfits -> {id_prefix}{start_idx}..{id_prefix}{start_idx + len(outfits) - 1}) ===", flush=True)
        for i, outfit_folder in enumerate(outfits):
            role_id = f"{id_prefix}{start_idx + i}"
            src_outfit_dir = os.path.join(role_src_dir, outfit_folder)
            dst_outfit_dir = os.path.join(OUT_ROOT, role_id)
            os.makedirs(dst_outfit_dir, exist_ok=True)

            used_placeholder = False
            for src_name, dst_name in FRAME_MAP:
                src_p = os.path.join(src_outfit_dir, src_name)
                dst_p = os.path.join(dst_outfit_dir, dst_name)
                if not os.path.exists(src_p):
                    if src_name == "working_closed.jpeg":
                        src_p = os.path.join(src_outfit_dir, "working.jpeg")
                        used_placeholder = True
                        placeholders.append(f"{role_id} ({cn_role}/{outfit_folder})")
                    else:
                        raise FileNotFoundError(f"Missing required frame: {src_p}")

                sz = process_image(src_p, dst_p, session=session)
                total_files += 1
                total_bytes += sz
                kb = sz / 1024.0
                if kb > max_kb:
                    max_kb = kb

            if role_id in SYNC_TO_EXTENSION:
                ext_dir = os.path.join(EXT_SPRITES_ROOT, role_id)
                os.makedirs(ext_dir, exist_ok=True)
                for _, dst_name in FRAME_MAP:
                    shutil.copy2(os.path.join(dst_outfit_dir, dst_name), os.path.join(ext_dir, dst_name))
                synced.append(role_id)

            manifest.append({
                "roleId": role_id,
                "character": cn_role,
                "sourceFolder": outfit_folder,
                "name": clean_display_name(outfit_folder),
                "frames": [dst for _, dst in FRAME_MAP],
                "working_closed_placeholder": used_placeholder,
            })

            if (i + 1) % 5 == 0 or (i + 1) == len(outfits):
                print(f"  [{cn_role}] {i + 1}/{len(outfits)} outfits done ({total_files} files)", flush=True)

    manifest_path = os.path.join(OUT_ROOT, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    avg_kb = (total_bytes / 1024.0) / max(1, total_files)
    print(f"\nALL DONE!", flush=True)
    print(f"  Outfits: {len(manifest)}", flush=True)
    print(f"  Total WebP files: {total_files}", flush=True)
    print(f"  Total size: {total_bytes / (1024*1024):.2f} MB (avg {avg_kb:.1f} KB, max {max_kb:.1f} KB)", flush=True)
    print(f"  working_closed placeholders: {len(placeholders)}", flush=True)
    print(f"  Synced to extension/sprites/: {synced}", flush=True)
    print(f"  Manifest: {manifest_path}", flush=True)


if __name__ == "__main__":
    main()
