"""
build_cloud_sprites.py
Batch-processes all 5 characters' outfits from:
  E:\Doc\Python_daye\CCbuddy\raw_images\时装图\生成成品\{ANI,大肥鱼,小C,猫猫,龙娘}\
into 5-frame 384x384 transparent WebP sprites under:
  E:\Doc\Python_daye\CCbuddy\cloud_sprites\<roleId>\
and generates cloud_sprites/manifest.json.
"""

import json
import os
import re
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

BASE_DIR = r"E:\Doc\Python_daye\CCbuddy"
SRC_ROOT = os.path.join(BASE_DIR, "raw_images", "时装图", "生成成品")
OUT_ROOT = os.path.join(BASE_DIR, "cloud_sprites")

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


def matte_white_bg(rgb: np.ndarray) -> np.ndarray:
    """
    Flood-fill white background removal from image borders with edge defringing
    and smooth anti-aliased alpha, tuned for pure-white (#FFFFFF) studio sprites.
    """
    sat = rgb.max(axis=2).astype(np.int16) - rgb.min(axis=2).astype(np.int16)
    mn = rgb.min(axis=2).astype(np.int16)

    # Candidate background pixels: bright & low-saturation
    bg_cand = (mn >= 236) & (sat <= 12)

    lab, _ = ndi.label(bg_cand)
    border_ids = set()
    border_ids.update(lab[0, :].tolist())
    border_ids.update(lab[-1, :].tolist())
    border_ids.update(lab[:, 0].tolist())
    border_ids.update(lab[:, -1].tolist())
    border_ids.discard(0)

    is_bg = np.isin(lab, list(border_ids))
    fg = ~is_bg

    # Remove tiny isolated dust specks in the background
    fg_lab, num_fg = ndi.label(fg)
    if num_fg > 1:
        sizes = ndi.sum(fg, fg_lab, range(1, num_fg + 1))
        # Keep components with at least 60 pixels (at 1024x1024)
        keep = np.where(np.asarray(sizes) >= 60)[0] + 1
        fg = np.isin(fg_lab, keep)

    # Peel 2px of bright neutral halo on outer edge
    S8 = np.ones((3, 3), dtype=bool)
    for _ in range(2):
        edge = fg & ~ndi.binary_erosion(fg, structure=S8)
        fg &= ~(edge & (mn > 215) & (sat < 22))

    # Defringe: replace 1px outer ring RGB with nearest interior core color
    core = ndi.binary_erosion(fg, structure=S8)
    clean_rgb = rgb.copy()
    if core.any():
        idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
        ring = fg & ~core
        clean_rgb[ring] = rgb[idx[0], idx[1]][ring]

    # Smooth 1.5px anti-aliased alpha edge
    dist = ndi.distance_transform_edt(fg)
    alpha = np.clip(dist / 1.5, 0.0, 1.0)
    alpha_u8 = (alpha * 255).astype(np.uint8)
    alpha_u8[alpha_u8 < 10] = 0
    alpha_u8[alpha_u8 > 248] = 255

    return np.dstack([clean_rgb, alpha_u8])


def process_image(src_path: str, dst_path: str) -> int:
    img = Image.open(src_path).convert("RGB")
    rgba = matte_white_bg(np.array(img))
    out_img = Image.fromarray(rgba, mode="RGBA")
    if out_img.size != (TARGET_SIZE, TARGET_SIZE):
        out_img = out_img.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)
    out_img.save(dst_path, "WEBP", quality=WEBP_QUALITY, alpha_quality=95, method=6)
    return os.path.getsize(dst_path)


def clean_display_name(folder_name: str) -> str:
    return re.sub(r"^\d+_", "", folder_name).strip()


def main():
    os.makedirs(OUT_ROOT, exist_ok=True)
    manifest = []
    total_files = 0
    total_bytes = 0
    max_kb = 0.0
    placeholders = []

    for cn_role, id_prefix, start_idx in ROLE_CONFIG:
        role_src_dir = os.path.join(SRC_ROOT, cn_role)
        if not os.path.isdir(role_src_dir):
            print(f"SKIP missing role dir: {role_src_dir}")
            continue

        outfits = sorted(
            d for d in os.listdir(role_src_dir)
            if os.path.isdir(os.path.join(role_src_dir, d))
        )

        print(f"\n=== {cn_role} ({len(outfits)} outfits -> {id_prefix}{start_idx}..{id_prefix}{start_idx + len(outfits) - 1}) ===")
        for i, outfit_folder in enumerate(outfits):
            role_id = f"{id_prefix}{start_idx + i}"
            src_outfit_dir = os.path.join(role_src_dir, outfit_folder)
            dst_outfit_dir = os.path.join(OUT_ROOT, role_id)
            os.makedirs(dst_outfit_dir, exist_ok=True)

            used_placeholder = False
            frame_sizes = {}
            for src_name, dst_name in FRAME_MAP:
                src_p = os.path.join(src_outfit_dir, src_name)
                dst_p = os.path.join(dst_outfit_dir, dst_name)
                if not os.path.exists(src_p):
                    if src_name == "working_closed.jpeg":
                        # Fallback to working.jpeg until closed-eye frame is generated
                        src_p = os.path.join(src_outfit_dir, "working.jpeg")
                        used_placeholder = True
                        placeholders.append(f"{role_id} ({cn_role}/{outfit_folder})")
                    else:
                        raise FileNotFoundError(f"Missing required frame: {src_p}")

                sz = process_image(src_p, dst_p)
                total_files += 1
                total_bytes += sz
                kb = sz / 1024.0
                if kb > max_kb:
                    max_kb = kb
                frame_sizes[dst_name] = round(kb, 1)

            manifest.append({
                "roleId": role_id,
                "character": cn_role,
                "sourceFolder": outfit_folder,
                "name": clean_display_name(outfit_folder),
                "frames": [dst for _, dst in FRAME_MAP],
                "working_closed_placeholder": used_placeholder,
            })

        print(f"  Done {cn_role}: {len(outfits)} outfits processed.")

    manifest_path = os.path.join(OUT_ROOT, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    avg_kb = (total_bytes / 1024.0) / max(1, total_files)
    print(f"\nALL DONE!")
    print(f"  Outfits: {len(manifest)}")
    print(f"  Total WebP files: {total_files}")
    print(f"  Total size: {total_bytes / (1024*1024):.2f} MB (avg {avg_kb:.1f} KB, max {max_kb:.1f} KB)")
    print(f"  working_closed placeholders: {len(placeholders)}")
    print(f"  Manifest: {manifest_path}")


if __name__ == "__main__":
    main()
