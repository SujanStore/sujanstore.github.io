#!/usr/bin/env python3
"""Sync New Sujan Store products and Drive photos into WebCatalog_SujanStore.

Revision History:
- Build 1.0 (2026-12-31): Initial automated sync using public Google Sheet CSV
  and Google Drive embeddedfolderview (no OAuth tokens or API quota required).

Usage:
  python scripts/sync_drive_catalog.py                  # Incremental sync (new folders + Sheet changes)
  python scripts/sync_drive_catalog.py --scan-all       # Also scan all available products' Drive folders for new photos
  python scripts/sync_drive_catalog.py --code SS25-291  # Force-refresh a single product code
  python scripts/sync_drive_catalog.py --dry-run        # Preview changes without modifying files
  python scripts/sync_drive_catalog.py --build --push   # Sync, run npm run build, commit, and push to main
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import html
import io
import json
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from PIL import Image, ImageOps

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "public" / "data"
IMAGES_DIR = REPO_ROOT / "public" / "images"

CATALOG_PATH = DATA_DIR / "sujan_catalog.json"
INV_IMAGES_PATH = DATA_DIR / "inv_images.json"
INV_FOLDERS_PATH = DATA_DIR / "inv_drive_folders.json"
SHEET_CSV_PATH = DATA_DIR / "Sujan_Store_Sheet.csv"

DRIVE_ROOT_FOLDER_ID = "1-4hk_FmRbfv6MCCA2LWbcdBhT7dkduq8"
SHEET_ID = "1Oghzph9BTPKGlJ-YbD9wvcZWHJtdoj4fU5Rlc9QTsio"
SHEET_CSV_URL = (
    f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid=0"
)

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_CATALOG_IMAGES = 4
MAX_IMAGE_DIM = 1000
JPEG_QUALITY = 86

CATEGORY_ORDER = [
    ("Mala", "Ceremonial Mala & Garlands"),
    ("Pote", "Ceremonial Mala & Garlands"),
    ("Bag", "Bags & Makhmal Clutches"),
    ("Nariwol set", "Nariwol & Bridal Sets"),
    ("Set", "Nariwol & Bridal Sets"),
    ("Ghumto", "Nariwol & Bridal Sets"),
    ("Crown", "Nariwol & Bridal Sets"),
    ("Dhago", "Traditional Dhago"),
    ("Bangle", "Bangles & Traditional Jewelry"),
    ("Natthi", "Bangles & Traditional Jewelry"),
    ("Saree Pin", "Bangles & Traditional Jewelry"),
    ("Hair Pin", "Bangles & Traditional Jewelry"),
    ("Tika", "Ceremonial Essentials"),
    ("Saptarangi Tika", "Ceremonial Essentials"),
    ("Sindur", "Ceremonial Essentials"),
    ("Sindur Chopne", "Ceremonial Essentials"),
    ("Ala", "Ceremonial Essentials"),
    ("Goda dhune stand", "Ceremonial Essentials"),
    ("Goda Dhune Stand", "Ceremonial Essentials"),
    ("Shoes", "Footwear"),
    ("Kajal", "Beauty & Cosmetics"),
    ("Blush", "Beauty & Cosmetics"),
    ("Mascara", "Beauty & Cosmetics"),
    ("Nail Polish", "Beauty & Cosmetics"),
]
GROUP_TO_SECTION = dict(CATEGORY_ORDER)
GROUP_TO_SECTION_LOWER = {k.lower(): v for k, v in CATEGORY_ORDER}
SECTION_ORDER = list(dict.fromkeys(sec for _, sec in CATEGORY_ORDER))

NEPALI_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")
NEPALI_NAME_MAP = {
    "annaprasan jari malla": "अन्नप्राशन जरी माला",
    "jari malla with stone": "पत्थर जडित जरी माला",
    "makhmal shoes with heel": "मखमली हिल जुत्ता",
    "makhmal shoes with medium heel": "मखमली मध्यम हिल जुत्ता",
    "makhmal shoes with low heel": "मखमली कम हिल जुत्ता",
    "makhmal shoes for children": "बच्चाको मखमली जुत्ता",
    "goda dhune stand": "गोडा धुने स्ट्यान्ड",
    "ganesh ghumto": "गणेश घुम्टो",
    "saptarangi tika": "सप्तरङ्गी टीका",
    "sindur chopne": "सिन्दूर चोप्ने",
    "nariwol set": "नरिवल सेट",
    "saree pin": "साडी पिन",
    "hair pin": "कपालको पिन (हेयर पिन)",
    "nail polish": "नेल पोलिस",
    "makhmal bag": "मखमली ब्याग",
    "makhmali bag": "मखमली ब्याग",
    "makeup bag": "मेकअप ब्याग",
    "simple dhago": "साधारण धागो",
    "ghumto": "घुम्टो",
    "bangle": "चुरा",
    "blush": "ब्लस",
    "kajal": "गाजल",
    "mascara": "मस्कारा",
    "natthi": "नत्थी",
    "sindur": "सिन्दूर",
    "shoes": "जुत्ता",
    "mala": "माला",
    "pote": "पोते",
    "tika": "टीका",
    "bag": "ब्याग",
    "ala": "आला",
    "set": "सेट",
}

USER_AGENT = "Mozilla/5.0 (compatible; SujanStoreCatalogSync/1.0)"


def to_nepali_name(name: str, group: str = "") -> str:
    raw = (name or "").strip()
    if not raw:
        return ""
    m = re.match(r"^(.*?)(?:\s+(\d+))?$", raw)
    base = (m.group(1) or "").strip() if m else raw
    num = m.group(2) if m else None

    if group.strip() == "Crown" and base.lower().startswith("simple dhago"):
        np_base = "दुलही मुकुट (क्राउन)"
    elif base.lower() in NEPALI_NAME_MAP:
        np_base = NEPALI_NAME_MAP[base.lower()]
    else:
        np_base = base
        for eng, nep in sorted(NEPALI_NAME_MAP.items(), key=lambda x: -len(x[0])):
            np_base = re.sub(
                rf"\b{re.escape(eng)}\b", nep, np_base, flags=re.IGNORECASE
            )
    if num:
        return f"{np_base} {num.translate(NEPALI_DIGITS)}"
    return np_base


def resolve_section(group: str, fallback: str = "Ceremonial Essentials") -> str:
    g = (group or "").strip()
    return GROUP_TO_SECTION.get(g) or GROUP_TO_SECTION_LOWER.get(g.lower()) or fallback


def section_rank(section: str) -> int:
    try:
        return SECTION_ORDER.index(section)
    except ValueError:
        return 999


def is_available(status: str) -> bool:
    s = (status or "").strip().lower()
    return not any(k in s for k in ("not av", "unavailable", "out of stock"))


def extract_drive_file_id(url: str) -> Optional[str]:
    u = (url or "").strip()
    if not u:
        return None
    m = re.search(r"[?&]id=([a-zA-Z0-9_-]{15,})", u)
    if m:
        return m.group(1)
    m = re.search(r"/file/d/([a-zA-Z0-9_-]{15,})", u)
    if m:
        return m.group(1)
    m = re.search(r"lh3\.googleusercontent\.com/d/([a-zA-Z0-9_-]{15,})", u)
    if m:
        return m.group(1)
    return None


def http_get_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def list_public_drive_folder(folder_id: str) -> List[Tuple[str, str]]:
    url = f"https://drive.google.com/embeddedfolderview?id={folder_id}#list"
    page = http_get_bytes(url, timeout=25).decode("utf-8", errors="ignore")
    entries = re.findall(
        r'id="entry-([^"]+)".*?<div class="flip-entry-title">([^<]+)</div>',
        page,
        re.S,
    )
    return [
        (eid.strip(), html.unescape(title).strip())
        for eid, title in entries
        if eid.strip() and title.strip()
    ]


def filter_and_order_drive_images(
    entries: List[Tuple[str, str]], sheet_image_id: Optional[str] = None
) -> List[Tuple[str, str]]:
    """Keep image files only and order hero/processed images before raw photos."""
    imgs = [
        (eid, name)
        for eid, name in entries
        if Path(name).suffix.lower() in IMAGE_EXTS
    ]

    def sort_key(item: Tuple[str, str]) -> Tuple[int, str]:
        eid, name = item
        low = name.lower()
        if sheet_image_id and eid == sheet_image_id:
            return (0, low)
        if "_display_whitebg" in low:
            return (1, low)
        if "_processed" in low:
            return (2, low)
        return (3, low)

    imgs.sort(key=sort_key)
    return imgs


def download_drive_image(file_id: str) -> bytes:
    urls = [
        f"https://drive.google.com/thumbnail?id={urllib.parse.quote(file_id)}&sz=w1200",
        f"https://lh3.googleusercontent.com/d/{urllib.parse.quote(file_id)}=w1200",
    ]
    last_err: Optional[Exception] = None
    for url in urls:
        try:
            data = http_get_bytes(url, timeout=30)
            if len(data) > 512:
                return data
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Failed to download Drive image {file_id}: {last_err}")


def save_optimized_jpeg(raw_bytes: bytes, dest: Path) -> None:
    with Image.open(io.BytesIO(raw_bytes)) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((MAX_IMAGE_DIM, MAX_IMAGE_DIM), Image.Resampling.LANCZOS)
        im.save(
            dest,
            "JPEG",
            quality=JPEG_QUALITY,
            subsampling=0,
            optimize=True,
            progressive=True,
        )


def sync_product_images(
    code: str,
    ordered_imgs: List[Tuple[str, str]],
    dry_run: bool,
) -> Tuple[List[str], List[str]]:
    """Download up to MAX_CATALOG_IMAGES unique images for code.

    Returns (catalog_rel_paths, all_unique_drive_ids).
    """
    unique_ids: List[str] = []
    seen_ids = set()
    for eid, _ in ordered_imgs:
        if eid not in seen_ids:
            seen_ids.add(eid)
            unique_ids.append(eid)

    if dry_run:
        planned = [f"images/{code}_{i}.jpg" for i in range(1, min(len(unique_ids), MAX_CATALOG_IMAGES) + 1)]
        return planned, unique_ids

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    rel_paths: List[str] = []
    seen_hashes = set()

    for eid, name in ordered_imgs:
        if len(rel_paths) >= MAX_CATALOG_IMAGES:
            break
        try:
            raw = download_drive_image(eid)
        except Exception as exc:
            print(f"  [WARN] {code}: skipped {name} ({eid}): {exc}")
            continue
        digest = hashlib.sha256(raw).hexdigest()
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)
        idx = len(rel_paths) + 1
        dest = IMAGES_DIR / f"{code}_{idx}.jpg"
        try:
            save_optimized_jpeg(raw, dest)
            rel_paths.append(f"images/{code}_{idx}.jpg")
        except Exception as exc:
            print(f"  [WARN] {code}: failed to process {name} ({eid}): {exc}")

    # Remove stale higher-numbered images only if we successfully wrote at least 1
    if rel_paths:
        for stale in IMAGES_DIR.glob(f"{code}_*.jpg"):
            m = re.fullmatch(rf"{re.escape(code)}_(\d+)\.jpg", stale.name)
            if m and int(m.group(1)) > len(rel_paths):
                stale.unlink(missing_ok=True)

    return rel_paths, unique_ids


def load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def write_json_if_changed(path: Path, data, dry_run: bool) -> bool:
    new_text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    old_text = path.read_text(encoding="utf-8") if path.exists() else None
    if old_text == new_text:
        return False
    if not dry_run:
        path.write_text(new_text, encoding="utf-8", newline="\n")
    return True


def fetch_sheet_csv() -> Tuple[str, List[Dict[str, str]]]:
    raw_csv = http_get_bytes(SHEET_CSV_URL, timeout=25).decode("utf-8", errors="replace")
    rows = list(csv.DictReader(io.StringIO(raw_csv)))
    return raw_csv, rows


def parse_price(raw: str) -> int:
    s = (raw or "").replace(",", "").strip()
    if not s:
        return 0
    try:
        return int(float(s))
    except ValueError:
        return 0


def run_cmd(cmd: List[str], cwd: Path) -> None:
    print(f"\n>>> {' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=str(cwd))
    if res.returncode != 0:
        sys.exit(res.returncode)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Sync Sujan Store Drive photos and Google Sheet into WebCatalog_SujanStore."
    )
    parser.add_argument("--scan-all", action="store_true", help="Scan all available products' Drive folders for newly added photos.")
    parser.add_argument("--code", help="Force-refresh a specific product code (e.g. SS25-291).")
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without writing files.")
    parser.add_argument("--build", action="store_true", help="Run npm run build after syncing.")
    parser.add_argument("--push", action="store_true", help="Commit and push synced changes to origin main (implies --build).")
    args = parser.parse_args()

    if args.push:
        args.build = True
    target_code = args.code.strip().upper() if args.code else None

    print("1. Fetching live Google Sheet CSV...")
    raw_csv, sheet_rows = fetch_sheet_csv()
    sheet_by_code: Dict[str, Dict[str, str]] = {}
    for row in sheet_rows:
        code = (row.get("Pdt Code") or "").strip()
        if code:
            sheet_by_code[code.upper()] = row
    print(f"   Loaded {len(sheet_by_code)} products from Google Sheet.")

    print("2. Listing Google Drive root product folders...")
    root_entries = list_public_drive_folder(DRIVE_ROOT_FOLDER_ID)
    drive_folders_live: Dict[str, str] = {}
    for eid, name in root_entries:
        if re.match(r"^SS\d{2}-\d+", name.strip(), re.IGNORECASE):
            drive_folders_live[name.strip()] = eid
    print(f"   Found {len(drive_folders_live)} product folders in Drive.")

    catalog: List[Dict] = load_json(CATALOG_PATH, [])
    inv_images: Dict[str, List[str]] = load_json(INV_IMAGES_PATH, {})
    inv_folders: Dict[str, str] = load_json(INV_FOLDERS_PATH, {})

    catalog_by_code: Dict[str, Dict] = {item["code"].upper(): item for item in catalog if item.get("code")}

    # Merge folder IDs (preserve existing entries, add/update live ones)
    updated_folders = dict(inv_folders)
    new_folder_codes = []
    for code, fid in sorted(drive_folders_live.items()):
        if updated_folders.get(code) != fid:
            if code not in updated_folders:
                new_folder_codes.append(code)
            updated_folders[code] = fid
    if new_folder_codes:
        print(f"   New Drive folders: {', '.join(new_folder_codes)}")

    updated_inv_images = dict(inv_images)
    changed_images_products: List[str] = []
    added_catalog_codes: List[str] = []
    removed_catalog_codes: List[str] = []
    updated_catalog_codes: List[str] = []

    print("3. Checking Drive folders and syncing catalog entries...")
    new_catalog_map: Dict[str, Dict] = {}

    for code_upper, row in sheet_by_code.items():
        code = (row.get("Pdt Code") or "").strip()
        if not is_available(row.get("Status", "")):
            if code_upper in catalog_by_code:
                removed_catalog_codes.append(code)
            continue

        prev = catalog_by_code.get(code_upper)
        name = (row.get("Product Name") or "").strip() or code
        daraz_name = (row.get("Daraz Name") or "").strip()
        group = (row.get("Product Group") or "").strip() or "Other"
        section = resolve_section(group, "Other Products")
        price = parse_price(row.get("Daraz SP", ""))
        hl_raw = (row.get("Highlight") or "").strip().lower()
        sheet_img_id = extract_drive_file_id(row.get("Image", ""))
        selected_ids = []
        seen_sel = set()
        for raw_sel in (row.get("Catalog Images") or "").split(","):
            sid = raw_sel.strip()
            if sid and sid not in seen_sel and len(selected_ids) < MAX_CATALOG_IMAGES:
                seen_sel.add(sid)
                selected_ids.append(sid)
        prev_selected_ids = list(prev.get("selected_drive_ids") or []) if prev else []
        selection_changed = selected_ids != prev_selected_ids

        prev_imgs = list(prev.get("images") or []) if prev else []
        local_files_exist = bool(prev_imgs) and all(
            (REPO_ROOT / "public" / p.lstrip("/")).exists() for p in prev_imgs
        )
        folder_id = updated_folders.get(code) or next(
            (fid for k, fid in updated_folders.items() if k.upper() == code_upper),
            None,
        )

        # Decide whether to inspect this product's Drive folder
        is_target = target_code == code_upper
        needs_folder_check = (bool(folder_id) or bool(selected_ids)) and (
            is_target
            or args.scan_all
            or selection_changed
            or (code not in updated_inv_images)
            or (prev is None)
            or (not local_files_exist)
        )

        final_imgs = prev_imgs
        if needs_folder_check:
            ordered_imgs: List[Tuple[str, str]] = []
            if folder_id:
                try:
                    entries = list_public_drive_folder(folder_id)
                    ordered_imgs = filter_and_order_drive_images(entries, sheet_img_id)
                except Exception as exc:
                    print(f"  [WARN] Failed to list Drive folder for {code}: {exc}")
                    ordered_imgs = []

            live_ids = [eid for eid, _ in ordered_imgs]
            prev_ids = updated_inv_images.get(code, [])
            non_thumb_prev_ids = [i for i in prev_ids if i and not i.startswith("thumbs/")]
            ids_changed = bool(live_ids) and (set(live_ids) != set(non_thumb_prev_ids))

            if selected_ids:
                # Honor exact user-chosen Drive image IDs and order from Sheet Col Q
                name_by_id = dict(ordered_imgs)
                chosen_pairs = [(sid, name_by_id.get(sid, f"{sid}.jpg")) for sid in selected_ids]
                if selection_changed or is_target or prev is None or not local_files_exist:
                    print(
                        f"   -> Syncing {code} using {len(chosen_pairs)} selected image(s) from Sheet Col Q"
                    )
                    synced_rel, _ = sync_product_images(code, chosen_pairs, args.dry_run)
                    if synced_rel:
                        final_imgs = synced_rel
                        changed_images_products.append(code)
                if live_ids and ids_changed:
                    updated_inv_images[code] = live_ids
            elif live_ids and (ids_changed or is_target or prev is None or not local_files_exist or selection_changed):
                has_more_in_drive = len(prev_imgs) < min(len(live_ids), MAX_CATALOG_IMAGES)
                should_download = (
                    is_target
                    or prev is None
                    or not local_files_exist
                    or has_more_in_drive
                    or selection_changed
                )
                if should_download:
                    print(
                        f"   -> Syncing {code} ({len(live_ids)} Drive image(s); "
                        f"prev local: {len(prev_imgs)})"
                    )
                    synced_rel, unique_ids = sync_product_images(code, ordered_imgs, args.dry_run)
                    if synced_rel:
                        final_imgs = synced_rel
                        changed_images_products.append(code)
                    updated_inv_images[code] = unique_ids or live_ids
                elif ids_changed:
                    updated_inv_images[code] = live_ids
            elif not prev_ids and live_ids:
                updated_inv_images[code] = live_ids

        if prev:
            highlight = (
                True
                if hl_raw in ("true", "yes", "1")
                else False
                if hl_raw in ("false", "no", "0")
                else bool(prev.get("highlight"))
            )
            updated_entry = {
                "code": prev["code"],
                "name": name,
                "nepali_name": (prev.get("nepali_name") or "").strip() or to_nepali_name(name, group),
                "daraz_name": daraz_name or (prev.get("daraz_name") or ""),
                "group": group,
                "section": section,
                "price": price if price > 0 else prev.get("price", 0),
                "highlight": highlight,
                "images": final_imgs,
                "is_new": bool(prev.get("is_new")),
            }
            if selected_ids:
                updated_entry["selected_drive_ids"] = selected_ids
            if updated_entry != prev:
                updated_catalog_codes.append(code)
            new_catalog_map[code_upper] = updated_entry
        else:
            if not final_imgs:
                print(f"  [SKIP] {code} ({name}): Available in Sheet, but no Drive images found.")
                continue
            new_entry = {
                "code": code,
                "name": name,
                "nepali_name": to_nepali_name(name, group),
                "daraz_name": daraz_name,
                "group": group,
                "section": section,
                "price": price,
                "highlight": hl_raw in ("true", "yes", "1"),
                "images": final_imgs,
                "is_new": True,
            }
            if selected_ids:
                new_entry["selected_drive_ids"] = selected_ids
            new_catalog_map[code_upper] = new_entry
            added_catalog_codes.append(code)

    # Also index any new Drive folders that aren't in Sheet yet (for Inventory)
    for code in new_folder_codes:
        if code not in updated_inv_images and code.upper() not in sheet_by_code:
            try:
                entries = list_public_drive_folder(updated_folders[code])
                ordered_imgs = filter_and_order_drive_images(entries)
                if ordered_imgs:
                    updated_inv_images[code] = [eid for eid, _ in ordered_imgs]
                    print(f"   -> Indexed Drive folder {code} ({len(ordered_imgs)} images; not yet in Sheet)")
            except Exception as exc:
                print(f"  [WARN] Failed to index {code}: {exc}")

    # Sort catalog strictly by SECTION_ORDER then code
    new_catalog = sorted(
        new_catalog_map.values(),
        key=lambda item: (section_rank(item.get("section", "")), item.get("code", "")),
    )

    folders_changed = write_json_if_changed(INV_FOLDERS_PATH, dict(sorted(updated_folders.items())), args.dry_run)
    inv_changed = write_json_if_changed(INV_IMAGES_PATH, dict(sorted(updated_inv_images.items())), args.dry_run)
    cat_changed = write_json_if_changed(CATALOG_PATH, new_catalog, args.dry_run)

    # Only update CSV if product catalog/rows materially changed
    csv_changed = False
    if raw_csv.strip() and (
        folders_changed or inv_changed or cat_changed or added_catalog_codes or removed_catalog_codes
    ):
        old_csv = SHEET_CSV_PATH.read_text(encoding="utf-8") if SHEET_CSV_PATH.exists() else ""
        if old_csv.replace("\r\n", "\n") != raw_csv.replace("\r\n", "\n"):
            if not args.dry_run:
                SHEET_CSV_PATH.write_text(raw_csv, encoding="utf-8", newline="\n")
            csv_changed = True

    any_change = bool(
        folders_changed or inv_changed or cat_changed or csv_changed or changed_images_products
    )

    print("\n=== Sync Summary ===")
    print(f"Catalog products: {len(catalog)} -> {len(new_catalog)}")
    print(f"Added:            {added_catalog_codes or 'none'}")
    print(f"Removed:          {removed_catalog_codes or 'none'}")
    print(f"Updated metadata: {updated_catalog_codes or 'none'}")
    print(f"Images refreshed: {changed_images_products or 'none'}")
    print(
        f"Files changed:    folders={folders_changed}, inv_images={inv_changed}, "
        f"catalog={cat_changed}, csv={csv_changed}"
    )
    if args.dry_run:
        print("(Dry run — no files written.)")
        return 0

    if args.build and any_change:
        npm_bin = shutil.which("npm") or "npm"
        run_cmd([npm_bin, "run", "build"], REPO_ROOT)
    elif args.build:
        print("\nNo changes detected; skipping build.")

    if args.push and any_change:
        run_cmd(
            [
                "git",
                "add",
                "index.html",
                "public/data",
                "public/images",
                "public/llms.txt",
                "public/llms-full.txt",
                "public/sitemap.xml",
            ],
            REPO_ROOT,
        )
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=str(REPO_ROOT))
        if diff.returncode != 0:
            codes_label = ", ".join(added_catalog_codes + changed_images_products) or "sheet metadata"
            run_cmd(
                ["git", "commit", "-m", f"chore(catalog): auto-sync Drive & Sheet ({codes_label[:60]})"],
                REPO_ROOT,
            )
            run_cmd(["git", "push", "origin", "main"], REPO_ROOT)
        else:
            print("Nothing staged to commit.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
