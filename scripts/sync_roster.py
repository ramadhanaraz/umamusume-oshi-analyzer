#!/usr/bin/env python3
"""Unified local .webp media pipeline & GameTora roster sync for Umawife Analyzer.

Fetches playable JP Umas, upcoming announced Umas (1000 <= charaId < 2000),
story NPC Umas (2000+, casino-drive, and 9000+ Uma NPCs), and Staff / Human
characters from GameTora's dynamic umamusume.json manifest into src/data/trainees.json.

All portraits are stored locally as optimized 512x512 .webp files under:
  - public/trainees/race/{id}.webp
  - public/trainees/casual/{id}.webp  (Casual Street Clothes / 私服 alpha-bbox bust crop)

Zero external media.gametora.com URLs are written into src/data/trainees.json.
"""

from __future__ import annotations

import argparse
import calendar
import io
import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

from PIL import Image

MANIFEST_URL = "https://gametora.com/data/manifests/umamusume.json"
DATA_BASE_URL = "https://gametora.com/data/umamusume"
MEDIA_BASE_URL = "https://media.gametora.com/umamusume/characters"
USER_AGENT = (
    "umamusume-oshi-analyzer-sync/2.2 "
    "(+https://github.com/ramadhanaraz/umamusume-oshi-analyzer)"
)

WEBP_MAX_SIZE = (512, 512)
WEBP_QUALITY = 85
WEBP_METHOD = 6

LEGACY_ID_ALIASES: dict[str, str] = {
    "matikane-tannhauser": "matikanetannhauser",
    "matikane-fukukitaru": "matikanefukukitaru",
}

CATEGORY_FALLBACK_EMOJIS: dict[str, str] = {
    "playable": "🐴",
    "upcoming": "🌟",
    "npc": "🎭",
    "human": "🧑‍🏫",
}

CATEGORY_SORT_RANK: dict[str, int] = {
    "playable": 0,
    "upcoming": 1,
    "npc": 2,
    "human": 3,
}

# Known non-playable Story NPC Umas where GameTora omits race == 'uma' (e.g. race=False/None)
STORY_NPC_UMA_SLUGS: set[str] = {
    "casino-drive",
    "happy-meek",
    "bitter-glasse",
    "little-cocon",
    "montjeu",
    "venus-paques",
    "rigantona",
    "sonon-elfie",
    "st-2",
    "light-hello",
    "darley-arabian",
    "godolphin-barb",
    "byerley-turk",
    "sugar-lights",
    "st-lite",
    "speed-symboli",
    "haiseiko",
    "yunohana-bloom",
    "azuma",
}

JP_DORM_MAP: dict[str, str] = {
    "栗東寮": "Ritto Dormitory",
    "美浦寮": "Miho Dormitory",
    "一人暮らし": "Lives Alone (Off-Campus)",
    "なし": "Off-Campus / None",
    "-": "Off-Campus / None",
}

JP_DIVISION_MAP: dict[str, str] = {
    "中等部": "Junior Division",
    "高等部": "Senior Division",
}

VALID_GRADES = {"S", "A", "B", "C", "D", "E", "F", "G"}


def fetch_json(url: str) -> Any:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_bytes(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            if resp.status == 200:
                return resp.read()
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError):
        return None
    return None


def convert_to_webp(source: Path | bytes, dest_path: Path) -> bool:
    """Convert an image file or raw image bytes into an optimized max-512x512 .webp."""
    try:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        img_input: Any = io.BytesIO(source) if isinstance(source, bytes) else source
        with Image.open(img_input) as img:
            if img.mode not in ("RGBA", "RGB"):
                img = img.convert("RGBA")
            img.thumbnail(WEBP_MAX_SIZE, Image.Resampling.LANCZOS)
            img.save(
                dest_path,
                format="WEBP",
                quality=WEBP_QUALITY,
                method=WEBP_METHOD,
            )
        return True
    except Exception as exc:
        print(f"Warning: failed to convert image to {dest_path}: {exc}", file=sys.stderr)
        return False


def bust_crop_to_webp(source: bytes, dest_path: Path) -> dict[str, Any] | None:
    """Crop a full-body transparent render to a 512x512 bust portrait using its alpha bbox.

    Keeps the vertical head_band slice (top = min_y down ~38% of body height) and computes
    center_x via the alpha-weighted centroid of opaque pixels (alpha > 128) inside head_band
    so asymmetric poses like Daring Tact center squarely on the character's face.
    """
    try:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(io.BytesIO(source)) as img:
            rgba = img.convert("RGBA")
            orig_size = rgba.size
            alpha = rgba.getchannel("A")
            bbox = alpha.getbbox()
            if not bbox:
                return None

            _min_x, min_y, _max_x, max_y = bbox
            body_height = max_y - min_y
            if body_height <= 0:
                return None

            crop_size = max(1, round(body_height * 0.38))
            top = min_y
            bottom = min(rgba.height, top + crop_size)

            # Alpha-weighted centroid inside the vertical head_band slice (alpha > 128)
            head_band = rgba.crop((0, top, rgba.width, bottom))
            hb_alpha = head_band.getchannel("A")
            hb_w, _hb_h = hb_alpha.size
            hb_bytes = hb_alpha.tobytes()
            sum_xa = 0
            sum_a = 0
            for idx, a in enumerate(hb_bytes):
                if a > 128:
                    sum_xa += (idx % hb_w) * a
                    sum_a += a
            center_x = round(sum_xa / sum_a) if sum_a > 0 else rgba.width // 2

            left = center_x - crop_size // 2
            crop_box = (left, top, left + crop_size, top + crop_size)

            cropped = rgba.crop(crop_box)
            resized = cropped.resize(WEBP_MAX_SIZE, Image.Resampling.LANCZOS)
            resized.save(
                dest_path,
                format="WEBP",
                quality=WEBP_QUALITY,
                method=WEBP_METHOD,
            )
            return {
                "orig_size": orig_size,
                "bbox": bbox,
                "body_height": body_height,
                "centroid_x": center_x,
                "crop_box": crop_box,
                "output_size": WEBP_MAX_SIZE,
            }
    except Exception as exc:
        print(f"Warning: failed to bust-crop image to {dest_path}: {exc}", file=sys.stderr)
        return None


MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

COUNTRY_MAP: dict[str, str] = {
    "jp": "Japan",
    "us": "United States",
    "ie": "Ireland",
    "gb": "United Kingdom",
    "uk": "United Kingdom",
    "fr": "France",
    "nz": "New Zealand",
    "au": "Australia",
    "ca": "Canada",
    "de": "Germany",
    "it": "Italy",
    "hk": "Hong Kong",
}

RACE_GRADE_MAP: dict[int, str] = {
    100: "G1",
    200: "G2",
    300: "G3",
    400: "OP",
    700: "Pre-OP",
    800: "Pre-OP",
    900: "Debut",
}

TERRAIN_MAP: dict[int, str] = {
    1: "Turf",
    2: "Dirt",
}


def turn_to_calendar(turn: int) -> tuple[str, str]:
    """Convert GameTora career turn (1..72) into (year, halfMonth)."""
    clamped = max(1, min(72, int(turn)))
    if clamped <= 24:
        year = "Junior"
    elif clamped <= 48:
        year = "Classic"
    else:
        year = "Senior"
    idx = (clamped - 1) % 24
    month = MONTHS_SHORT[idx // 2]
    half = "Early" if idx % 2 == 0 else "Late"
    return year, f"{half} {month}"


def format_iso_date(date_str: Any) -> str:
    if not isinstance(date_str, str) or not date_str.strip():
        return ""
    parts = date_str.strip().split("-")
    if len(parts) == 3:
        try:
            y, m, d = int(parts[0]), int(parts[1]), int(parts[2])
            if 1 <= m <= 12 and 1 <= d <= 31:
                return f"{MONTHS_SHORT[m - 1]} {d}, {y}"
        except ValueError:
            pass
    return date_str.strip()


def format_full_dob(year: Any, month: Any, day: Any) -> str:
    try:
        y = int(year)
        m = int(month)
        d = int(day)
        if 1800 <= y <= 2100 and 1 <= m <= 12 and 1 <= d <= 31:
            return f"{MONTHS_SHORT[m - 1]} {d}, {y}"
    except (TypeError, ValueError):
        pass
    return ""


def format_earnings(earnings: Any, earnings_other: Any = None) -> str:
    parts: list[str] = []
    if isinstance(earnings, (int, float)) and earnings > 0:
        parts.append(f"¥{int(earnings):,}")
    elif isinstance(earnings, str) and earnings.strip():
        parts.append(earnings.strip())
    if isinstance(earnings_other, dict):
        for cur, amt in earnings_other.items():
            if isinstance(amt, (int, float)) and amt > 0:
                parts.append(f"{cur.upper()} {int(amt):,}")
    return " + ".join(parts)


def extract_pedigree_node(
    node: Any,
    char_id_to_slug: dict[int, str],
    name_en_to_slug: dict[str, str] | None = None,
) -> dict[str, str] | None:
    if not isinstance(node, dict):
        return None
    name = str(node.get("name") or node.get("name_ja") or "").strip()
    if not name:
        return None
    out: dict[str, str] = {"name": name}
    cid = node.get("char_id")
    if isinstance(cid, int) and cid in char_id_to_slug:
        out["traineeId"] = char_id_to_slug[cid]
    elif name_en_to_slug and name.lower() in name_en_to_slug:
        out["traineeId"] = name_en_to_slug[name.lower()]
    return out


def build_objectives(obj_entry: dict[str, Any] | None) -> list[dict[str, Any]]:
    if not isinstance(obj_entry, dict):
        return []
    raw_list = obj_entry.get("objectives")
    if not isinstance(raw_list, list):
        return []

    objectives: list[dict[str, Any]] = []
    for idx, o in enumerate(raw_list, start=1):
        if not isinstance(o, dict):
            continue
        turn = o.get("turn")
        if not isinstance(turn, int) or turn < 1 or turn > 72:
            continue

        year, half_month = turn_to_calendar(turn)
        cond_type = o.get("cond_type")
        cond_value = int(o.get("cond_value") or 0)
        cond_value_2 = int(o.get("cond_value_2") or 0)
        cond_id = int(o.get("cond_id") or 0)
        step = int(o.get("order") or idx)
        races = o.get("races") if isinstance(o.get("races"), list) else []

        race_name = ""
        grade = "OP"
        surface: str | None = None
        distance: str | None = None

        if races:
            first_race = races[0] if isinstance(races[0], dict) else {}
            names = [
                str(r.get("name_en") or r.get("name_ja") or "").strip()
                for r in races
                if isinstance(r, dict) and (r.get("name_en") or r.get("name_ja"))
            ]
            race_name = " / ".join(dict.fromkeys(names[:2]))
            grade = RACE_GRADE_MAP.get(int(first_race.get("grade") or 400), "OP")
            terrain = first_race.get("terrain")
            if isinstance(terrain, int) and terrain in TERRAIN_MAP:
                surface = TERRAIN_MAP[terrain]
            dist = first_race.get("distance")
            if isinstance(dist, (int, float)) and dist > 0:
                distance = f"{int(dist)}m"

        if cond_type == 1:
            if not race_name:
                race_name = "Career Race"
            if cond_value <= 0:
                condition = f"Participate in {race_name}"
            elif cond_value == 1:
                condition = f"Place 1st in the {race_name}"
            else:
                condition = f"Place Top {cond_value} in the {race_name}"
        elif cond_type == 2:
            min_grade = RACE_GRADE_MAP.get(cond_id, "G3")
            grade = min_grade
            count_str = f"{cond_value_2} {min_grade}+" if cond_value_2 > 1 else f"a {min_grade}+"
            race_name = f"{min_grade}+ Race Goal"
            if cond_value <= 1:
                condition = f"Win {count_str} race{'s' if cond_value_2 > 1 else ''}"
            else:
                condition = f"Place Top {cond_value} in {count_str} race{'s' if cond_value_2 > 1 else ''}"
        elif cond_type == 3:
            race_name = f"{cond_value:,} Fans Goal"
            grade = "Pre-OP"
            condition = f"Reach {cond_value:,} Fans"
        else:
            race_name = race_name or "Special Objective"
            condition = f"Complete {race_name}"

        item: dict[str, Any] = {
            "step": step,
            "raceName": race_name,
            "condition": condition,
            "year": year,
            "turn": turn,
            "halfMonth": half_month,
            "grade": grade,
        }
        if surface:
            item["surface"] = surface
        if distance:
            item["distance"] = distance
        objectives.append(item)

    objectives.sort(key=lambda x: (x["turn"], x["step"]))
    return objectives


def build_career_rivals(
    char_id: int,
    rival_entry: dict[str, Any] | None,
    legacy_rival_entry: dict[str, Any] | None,
    objectives: list[dict[str, Any]],
    races_by_id: dict[int, dict[str, Any]],
    char_id_to_slug: dict[int, str],
) -> list[dict[str, Any]]:
    raw_races = (
        rival_entry.get("races")
        if isinstance(rival_entry, dict) and isinstance(rival_entry.get("races"), list)
        else []
    )
    if not raw_races:
        return []

    legacy_names_by_instance: dict[int, str] = {}
    if isinstance(legacy_rival_entry, dict) and isinstance(legacy_rival_entry.get("races"), list):
        for lr in legacy_rival_entry["races"]:
            if isinstance(lr, dict) and isinstance(lr.get("race_instance_id"), int):
                nm = (lr.get("names") or {}).get("name_en") or (lr.get("names") or {}).get("name_ja")
                if isinstance(nm, str) and nm.strip():
                    legacy_names_by_instance[lr["race_instance_id"]] = nm.strip()

    obj_turns_and_names: set[tuple[int, str]] = set()
    obj_turns_only: set[int] = set()
    for obj in objectives:
        t = obj["turn"]
        obj_turns_only.add(t)
        for part in obj["raceName"].split("/"):
            obj_turns_and_names.add((t, part.strip().lower()))

    merged: dict[tuple[int, str], dict[str, Any]] = {}
    for rr in raw_races:
        if not isinstance(rr, dict):
            continue
        turn = rr.get("turn")
        if not isinstance(turn, int) or turn < 1 or turn > 72:
            continue
        rid = rr.get("race_instance_id")
        race_info = races_by_id.get(rid) if isinstance(rid, int) else None

        race_name = ""
        if isinstance(race_info, dict):
            race_name = str(race_info.get("name_en") or race_info.get("name_ja") or "").strip()
        if not race_name and isinstance(rid, int):
            race_name = legacy_names_by_instance.get(rid, "")
        if not race_name:
            continue

        raw_chars = rr.get("characters") if isinstance(rr.get("characters"), list) else []
        rival_slugs: list[str] = []
        for rcid in raw_chars:
            if isinstance(rcid, int) and rcid != char_id and rcid in char_id_to_slug:
                slug = char_id_to_slug[rcid]
                if slug not in rival_slugs:
                    rival_slugs.append(slug)
        if not rival_slugs:
            continue

        year, half_month = turn_to_calendar(turn)
        grade = RACE_GRADE_MAP.get(int((race_info or {}).get("grade") or 400), "OP")
        terrain = (race_info or {}).get("terrain")
        surface = TERRAIN_MAP.get(terrain) if isinstance(terrain, int) else None
        dist = (race_info or {}).get("distance")
        distance = f"{int(dist)}m" if isinstance(dist, (int, float)) and dist > 0 else None

        is_obj = (turn, race_name.lower()) in obj_turns_and_names or (
            turn in obj_turns_only
            and any(race_name.lower() in o["raceName"].lower() for o in objectives if o["turn"] == turn)
        )

        key = (turn, race_name.lower())
        if key in merged:
            for slug in rival_slugs:
                if slug not in merged[key]["rivals"]:
                    merged[key]["rivals"].append(slug)
            merged[key]["isObjectiveRace"] = merged[key]["isObjectiveRace"] or is_obj
        else:
            item: dict[str, Any] = {
                "raceName": race_name,
                "grade": grade,
                "year": year,
                "turn": turn,
                "halfMonth": half_month,
                "isObjectiveRace": is_obj,
                "rivals": rival_slugs,
            }
            if surface:
                item["surface"] = surface
            if distance:
                item["distance"] = distance
            merged[key] = item

    result = list(merged.values())
    result.sort(key=lambda x: (x["turn"], 0 if x["isObjectiveRace"] else 1, x["raceName"]))
    return result


def normalize_id(raw_id: str) -> str:
    cleaned = raw_id.strip()
    return LEGACY_ID_ALIASES.get(cleaned, cleaned)


def normalize_hex(value: Any, fallback: str) -> str:
    if isinstance(value, str):
        stripped = value.strip().lstrip("#").upper()
        if re.fullmatch(r"[0-9A-F]{6}", stripped):
            return f"#{stripped}"
    return fallback


def normalize_dormitory(raw_val: Any) -> str:
    """Normalize dormitory values across JP/EN sources including off-campus Umas."""
    if not isinstance(raw_val, str):
        return "Off-Campus / None"
    val = raw_val.strip()
    if not val or val in ("-", "—", "なし", "None", "none"):
        return "Off-Campus / None"
    lower = val.lower()
    if val == "栗東寮" or lower == "ritto dormitory":
        return "Ritto Dormitory"
    if val == "美浦寮" or lower == "miho dormitory":
        return "Miho Dormitory"
    if val == "一人暮らし" or lower in ("lives alone", "lives alone (off-campus)"):
        return "Lives Alone (Off-Campus)"
    if lower in ("off-campus / none", "off-campus"):
        return "Off-Campus / None"
    return val


def safe_grade(val: Any) -> str:
    if isinstance(val, str) and val.upper() in VALID_GRADES:
        return val.upper()
    return "G"


def classify_category(
    char_id: int,
    tid: str,
    is_playable: bool,
    race: Any = None,
) -> str:
    if is_playable:
        return "playable"
    if tid == "casino-drive" or "tucker" in tid.lower():
        return "npc"
    if 1000 <= char_id < 2000:
        return "upcoming"
    if race == "uma" or 2000 <= char_id < 3000 or tid in STORY_NPC_UMA_SLUGS:
        return "npc"
    return "human"


def load_preserved_metadata(repo_root: Path) -> dict[str, dict[str, Any]]:
    """Load preserved emojis, costumes, and legacy PNG paths from existing trainees.json
    (plus traineePortraits.ts if still present during first-time PNG->WebP migration).
    """
    preserved: dict[str, dict[str, Any]] = {}
    public_dir = repo_root / "public"

    # 1. Existing trainees.json (canonical source for committed emojis & costumes)
    trainees_json = repo_root / "src" / "data" / "trainees.json"
    if trainees_json.exists():
        try:
            existing = json.loads(trainees_json.read_text(encoding="utf-8"))
            if isinstance(existing, list):
                for item in existing:
                    if not isinstance(item, dict) or not item.get("id"):
                        continue
                    nid = normalize_id(str(item["id"]))
                    entry = preserved.setdefault(nid, {})
                    if item.get("emoji"):
                        entry["emoji"] = str(item["emoji"])
                    if isinstance(item.get("costumes"), list) and item["costumes"]:
                        entry["costumes"] = [str(c) for c in item["costumes"]]
                    race_img = item.get("raceImage") or item.get("image") or ""
                    if isinstance(race_img, str) and race_img.startswith("/trainees/") and race_img.endswith(".png"):
                        disk = public_dir / race_img.lstrip("/")
                        if disk.exists():
                            entry["legacy_png"] = disk
        except (json.JSONDecodeError, OSError) as exc:
            print(f"Warning: could not read existing trainees.json: {exc}", file=sys.stderr)

    # 2. Legacy traineePortraits.ts (only used if still present during migration)
    portraits_ts = repo_root / "src" / "data" / "traineePortraits.ts"
    if portraits_ts.exists():
        content = portraits_ts.read_text(encoding="utf-8")
        for match in re.finditer(r"'([^']+)'\s*:\s*'([^']+)'", content):
            nid = normalize_id(match.group(1))
            rel_path = match.group(2)
            if rel_path.startswith("/trainees/") and rel_path.endswith(".png"):
                disk = public_dir / rel_path.lstrip("/")
                if disk.exists():
                    preserved.setdefault(nid, {})["legacy_png"] = disk

    return preserved


def migrate_legacy_pngs(
    repo_root: Path,
    preserved: dict[str, dict[str, Any]],
    cleanup_pngs: bool = True,
) -> int:
    """Convert any legacy /public/trainees/*.png files to /public/trainees/race/{id}.webp."""
    race_dir = repo_root / "public" / "trainees" / "race"
    race_dir.mkdir(parents=True, exist_ok=True)
    converted = 0

    for tid, meta in preserved.items():
        legacy_png: Path | None = meta.get("legacy_png")
        if not legacy_png or not legacy_png.exists():
            continue
        dest = race_dir / f"{tid}.webp"
        if not dest.exists():
            if convert_to_webp(legacy_png, dest):
                converted += 1
        if cleanup_pngs and dest.exists() and legacy_png.exists():
            legacy_png.unlink()

    return converted


def extract_secrets(raw_secrets: Any) -> list[str]:
    if not isinstance(raw_secrets, list):
        return []
    result: list[str] = []
    seen: set[str] = set()
    for item in raw_secrets:
        text = ""
        if isinstance(item, str):
            text = item.strip()
        elif isinstance(item, dict) and isinstance(item.get("text"), str):
            text = item["text"].strip()
        if text and text not in seen:
            seen.add(text)
            result.append(text)
    return result


def pick_profile_field(
    prof_en: dict[str, Any],
    trans_en: dict[str, Any],
    prof_ja: dict[str, Any],
    key: str,
    jp_map: dict[str, str] | None = None,
) -> str:
    for source in (prof_en, trans_en):
        val = source.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    ja_val = prof_ja.get(key)
    if isinstance(ja_val, str) and ja_val.strip():
        stripped = ja_val.strip()
        if jp_map and stripped in jp_map:
            return jp_map[stripped]
        return stripped
    return ""


def format_birthday(month: Any, day: Any) -> str:
    try:
        m = int(month)
        d = int(day)
        if 1 <= m <= 12 and 1 <= d <= 31:
            return f"{calendar.month_name[m]} {d}"
    except (TypeError, ValueError):
        pass
    return ""


def build_bio(
    char: dict[str, Any],
    prof_entry: dict[str, Any],
    trans_entry: dict[str, Any],
    category: str = "playable",
    rl_detail: dict[str, Any] | None = None,
    obj_entry: dict[str, Any] | None = None,
    rival_entry: dict[str, Any] | None = None,
    legacy_rival_entry: dict[str, Any] | None = None,
    races_by_id: dict[int, dict[str, Any]] | None = None,
    char_id_to_slug: dict[int, str] | None = None,
    name_en_to_slug: dict[str, str] | None = None,
) -> dict[str, Any]:
    prof_en = prof_entry.get("en") if isinstance(prof_entry.get("en"), dict) else {}
    prof_ja = prof_entry.get("ja") if isinstance(prof_entry.get("ja"), dict) else {}
    trans_en = trans_entry.get("en") if isinstance(trans_entry.get("en"), dict) else {}

    secrets = extract_secrets(prof_en.get("secrets"))
    if not secrets:
        secrets = extract_secrets(trans_en.get("secrets"))
    if not secrets:
        secrets = extract_secrets(prof_ja.get("secrets"))

    weight_note = pick_profile_field(prof_en, trans_en, prof_ja, "weight")
    raw_dorm = pick_profile_field(prof_en, trans_en, prof_ja, "dorm", JP_DORM_MAP)

    bio: dict[str, Any] = {
        "tagline": pick_profile_field(prof_en, trans_en, prof_ja, "tagline"),
        "introQuote": pick_profile_field(prof_en, trans_en, prof_ja, "self_intro"),
        "voiceActor": {
            "en": str(char.get("va_en") or "").strip(),
            "jp": str(char.get("va_ja") or "").strip(),
        },
        "birthday": format_birthday(char.get("birth_month"), char.get("birth_day")),
        "heightCm": int(char["height"]) if isinstance(char.get("height"), (int, float)) else 0,
        "weightNote": weight_note,
        "dormitory": normalize_dormitory(raw_dorm),
        "schoolDivision": pick_profile_field(prof_en, trans_en, prof_ja, "class", JP_DIVISION_MAP),
        "secrets": secrets,
    }

    strong_points = pick_profile_field(prof_en, trans_en, prof_ja, "strong")
    if strong_points:
        bio["strongPoints"] = strong_points

    weak_points = pick_profile_field(prof_en, trans_en, prof_ja, "weak")
    if weak_points:
        bio["weakPoints"] = weak_points

    family = pick_profile_field(prof_en, trans_en, prof_ja, "family")
    if family:
        bio["family"] = family

    shoes = pick_profile_field(prof_en, trans_en, prof_ja, "shoes")
    if shoes:
        bio["shoes"] = shoes

    if category != "human":
        three_sizes = char.get("three_sizes")
        if isinstance(three_sizes, dict):
            b, w, h = three_sizes.get("b"), three_sizes.get("w"), three_sizes.get("h")
            if all(isinstance(v, (int, float)) and v > 0 for v in (b, w, h)):
                bi, wi, hi = int(b), int(w), int(h)
                bio["measurements"] = f"B{bi} · W{wi} · H{hi}"
                bio["threeSizes"] = {"bust": bi, "waist": wi, "hip": hi}

        ears = pick_profile_field(prof_en, trans_en, prof_ja, "ears")
        if ears:
            bio["earsFact"] = ears

        tail = pick_profile_field(prof_en, trans_en, prof_ja, "tail")
        if tail:
            bio["tailFact"] = tail

        # Career Objectives & Career Rivals
        objectives = build_objectives(obj_entry)
        if objectives:
            bio["objectives"] = objectives

        career_rivals = build_career_rivals(
            char_id=int(char.get("char_id") or 0),
            rival_entry=rival_entry,
            legacy_rival_entry=legacy_rival_entry,
            objectives=objectives,
            races_by_id=races_by_id or {},
            char_id_to_slug=char_id_to_slug or {},
        )
        if career_rivals:
            bio["careerRivals"] = career_rivals

        # Expanded Real-Life Thoroughbred Heritage & Pedigree
        rl = char.get("rl") if isinstance(char.get("rl"), dict) else None
        is_fictional = bool(char.get("fictional"))
        if not is_fictional and (rl or isinstance(rl_detail, dict)):
            real_horse: dict[str, Any] = {}
            if rl:
                if isinstance(rl.get("active"), str) and rl["active"].strip():
                    real_horse["active"] = rl["active"].strip()
                if isinstance(rl.get("record"), str) and rl["record"].strip():
                    real_horse["record"] = rl["record"].strip()
                raw_country = str(rl.get("country") or "").strip().lower()
                if raw_country:
                    real_horse["country"] = COUNTRY_MAP.get(raw_country, raw_country.upper())
                if isinstance(rl.get("races"), (int, float)):
                    real_horse["races"] = int(rl["races"])
                if isinstance(rl.get("wins"), (int, float)):
                    real_horse["wins"] = int(rl["wins"])
                earnings_str = format_earnings(rl.get("earnings"), rl.get("earnings_other"))
                if earnings_str:
                    real_horse["earnings"] = earnings_str
                death_val = rl.get("death")
                if isinstance(death_val, str) and death_val.strip():
                    real_horse["dod"] = format_iso_date(death_val)
                elif any(k in real_horse for k in ("active", "record", "races", "country")):
                    real_horse["dod"] = "Alive"

            dob_str = format_full_dob(
                char.get("birth_year"), char.get("birth_month"), char.get("birth_day")
            )
            if dob_str and (rl or isinstance(rl_detail, dict)):
                real_horse["dob"] = dob_str

            if isinstance(rl_detail, dict):
                if isinstance(rl_detail.get("siblings"), (int, float)):
                    real_horse["siblings"] = int(rl_detail["siblings"])
                if isinstance(rl_detail.get("offspring"), (int, float)):
                    real_horse["offspring"] = int(rl_detail["offspring"])
                ped_raw = rl_detail.get("pedigree")
                if isinstance(ped_raw, dict):
                    sire_raw = ped_raw.get("sire") if isinstance(ped_raw.get("sire"), dict) else None
                    dam_raw = ped_raw.get("dam") if isinstance(ped_raw.get("dam"), dict) else None
                    pedigree: dict[str, Any] = {}
                    slug_map = char_id_to_slug or {}
                    sire_node = extract_pedigree_node(sire_raw, slug_map, name_en_to_slug)
                    if sire_node:
                        pedigree["sire"] = sire_node
                    dam_node = extract_pedigree_node(dam_raw, slug_map, name_en_to_slug)
                    if dam_node:
                        pedigree["dam"] = dam_node
                    if sire_raw:
                        ss_node = extract_pedigree_node(sire_raw.get("sire"), slug_map, name_en_to_slug)
                        if ss_node:
                            pedigree["sireSire"] = ss_node
                        sd_node = extract_pedigree_node(sire_raw.get("dam"), slug_map, name_en_to_slug)
                        if sd_node:
                            pedigree["sireDam"] = sd_node
                    if dam_raw:
                        ds_node = extract_pedigree_node(dam_raw.get("sire"), slug_map, name_en_to_slug)
                        if ds_node:
                            pedigree["damSire"] = ds_node
                        dd_node = extract_pedigree_node(dam_raw.get("dam"), slug_map, name_en_to_slug)
                        if dd_node:
                            pedigree["damDam"] = dd_node
                    if pedigree:
                        real_horse["pedigree"] = pedigree

            if real_horse:
                bio["realHorse"] = real_horse

    return bio


def build_costumes(
    char_cards: list[dict[str, Any]],
    preserved_costumes: list[str] | None,
    category: str,
) -> list[str]:
    placeholder_sets = (["Upcoming / NPC"], ["Upcoming"], ["Story NPC"], ["Staff / Human"])
    if preserved_costumes and not (char_cards and preserved_costumes in placeholder_sets):
        if not char_cards and preserved_costumes in placeholder_sets:
            pass
        elif len(char_cards) <= len(preserved_costumes):
            return list(preserved_costumes)
        else:
            extras = [
                str(card.get("title") or f"Alt #{idx + 1}").strip()
                for idx, card in enumerate(
                    char_cards[len(preserved_costumes) :], start=len(preserved_costumes)
                )
            ]
            return list(preserved_costumes) + extras

    if not char_cards:
        if category == "upcoming":
            return ["Upcoming"]
        if category == "human":
            return ["Staff / Human"]
        return ["Story NPC"]

    costumes = ["Original"]
    for idx, card in enumerate(char_cards[1:], start=2):
        title = str(card.get("title") or "").strip()
        costumes.append(title if title else f"Alt #{idx}")
    return costumes


def should_include_character(char: dict[str, Any]) -> bool:
    char_id = char.get("char_id")
    if not isinstance(char_id, int) or char_id < 1000:
        return False
    name_en = str(char.get("name_en") or "").strip()
    name_ja = str(char.get("name_ja") or "").strip()
    return bool(name_en or name_ja)


def ensure_local_race_webp(
    repo_root: Path,
    tid: str,
    char_id: int,
    base_card: dict[str, Any] | None,
    is_playable: bool,
    media_entry: dict[str, Any] | None,
    download_missing: bool,
) -> str:
    """Ensure public/trainees/race/{tid}.webp exists locally; returns local public path or ''."""
    dest = repo_root / "public" / "trainees" / "race" / f"{tid}.webp"
    if dest.exists():
        return f"/trainees/race/{tid}.webp"

    if not download_missing:
        return ""

    if is_playable and base_card is not None:
        source_url = f"{MEDIA_BASE_URL}/portrait/trainee/512/{base_card['card_id']}.png"
        raw = fetch_bytes(source_url)
        if raw and convert_to_webp(raw, dest):
            return f"/trainees/race/{tid}.webp"
        return ""

    # Non-playable (upcoming, npc, human):
    # 1. Try canonical _000001 profile bust portrait
    # 2. Try {char_id}_{char_id}01 and any portraits listed in character_media
    candidate_urls: list[str] = [
        f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_000001.png",
        f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_{char_id}01.png",
    ]
    if isinstance(media_entry, dict) and isinstance(media_entry.get("portraits"), list):
        for p in media_entry["portraits"]:
            if isinstance(p, int):
                url = f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_{p:06d}.png"
                if url not in candidate_urls:
                    candidate_urls.append(url)

    for url in candidate_urls:
        raw = fetch_bytes(url)
        if raw and convert_to_webp(raw, dest):
            return f"/trainees/race/{tid}.webp"

    # 3. Fallback for NPCs/Staff without profile bust sheets: bust-crop idle full-body render
    idle_url = f"{MEDIA_BASE_URL}/render/profile/idle/{char_id}.png"
    idle_raw = fetch_bytes(idle_url)
    if idle_raw and bust_crop_to_webp(idle_raw, dest):
        return f"/trainees/race/{tid}.webp"

    return ""


def ensure_local_casual_webp(
    repo_root: Path,
    tid: str,
    char_id: int,
    is_playable: bool,
    download_missing: bool,
    force_refresh: bool = False,
) -> tuple[str | None, dict[str, Any] | None]:
    """Ensure public/trainees/casual/{tid}.webp exists for playable Umas with Casual Street Clothes.

    Fetches the full-body casual render from:
      https://media.gametora.com/umamusume/characters/render/profile/idle/{char_id}.png
    and applies a Pillow alpha-bounding-box bust crop resized to 512x512 .webp.
    """
    if not is_playable:
        return None, None

    dest = repo_root / "public" / "trainees" / "casual" / f"{tid}.webp"
    source_url = f"{MEDIA_BASE_URL}/render/profile/idle/{char_id}.png"

    if dest.exists() and not force_refresh:
        return f"/trainees/casual/{tid}.webp", None

    if not download_missing:
        return (f"/trainees/casual/{tid}.webp" if dest.exists() else None), None

    raw = fetch_bytes(source_url)
    if not raw:
        return None, None

    meta = bust_crop_to_webp(raw, dest)
    if meta:
        meta["id"] = tid
        meta["charaId"] = char_id
        meta["source_url"] = source_url
        meta["dest_path"] = f"/trainees/casual/{tid}.webp"
        return f"/trainees/casual/{tid}.webp", meta

    return None, None


def migrate_local_only(repo_root: Path, dry_run: bool = False) -> list[dict[str, Any]]:
    """Offline migration pass: converts legacy /public/trainees/*.png to local .webp,
    removes redundant PNGs, strips external media.gametora.com URLs from trainees.json,
    and upgrades every entry to the latest schema.
    """
    preserved = load_preserved_metadata(repo_root)
    converted = 0 if dry_run else migrate_legacy_pngs(repo_root, preserved, cleanup_pngs=True)

    trainees_json = repo_root / "src" / "data" / "trainees.json"
    if not trainees_json.exists():
        raise RuntimeError("src/data/trainees.json not found for local migration.")

    existing = json.loads(trainees_json.read_text(encoding="utf-8"))
    upgraded: list[dict[str, Any]] = []

    for item in existing:
        tid = normalize_id(str(item["id"]))
        char_id = int(item["charaId"])
        is_playable = bool(item.get("isPlayable", True))
        prev_cat = item.get("category")
        if prev_cat in ("playable", "upcoming", "npc", "human"):
            category = "npc" if tid == "casino-drive" else prev_cat
        else:
            category = classify_category(char_id, tid, is_playable)

        race_disk = repo_root / "public" / "trainees" / "race" / f"{tid}.webp"
        casual_disk = repo_root / "public" / "trainees" / "casual" / f"{tid}.webp"

        race_image = f"/trainees/race/{tid}.webp" if race_disk.exists() else ""
        casual_image = (
            f"/trainees/casual/{tid}.webp" if (is_playable and casual_disk.exists()) else None
        )

        bio = dict(item.get("bio") or {})
        bio.setdefault("weightNote", "")
        bio["dormitory"] = normalize_dormitory(bio.get("dormitory"))

        raw_release = item.get("release")
        if isinstance(raw_release, dict):
            release = {
                "jpDate": str(raw_release.get("jpDate") or ""),
                "globalDate": raw_release.get("globalDate") or None,
                "globalEstimatedDate": raw_release.get("globalEstimatedDate") or None,
            }
        else:
            release = {
                "jpDate": "",
                "globalDate": None,
                "globalEstimatedDate": None,
            }

        costumes = item.get("costumes") or build_costumes([], None, category)
        if not is_playable and costumes == ["Upcoming / NPC"]:
            costumes = build_costumes([], None, category)

        record = {
            "id": tid,
            "charaId": char_id,
            "category": category,
            "nameEn": item["nameEn"],
            "nameJp": item["nameJp"],
            "emoji": item.get("emoji") or CATEGORY_FALLBACK_EMOJIS[category],
            "baseRarity": item.get("baseRarity", 3),
            "isPlayable": category == "playable",
            "isReleasedGlobal": bool(item.get("isReleasedGlobal")) and category == "playable",
            "raceImage": race_image,
            "casualImage": casual_image,
            "costumes": costumes,
            "release": release,
            "colors": item["colors"],
            "surface": item["surface"],
            "distance": item["distance"],
            "style": item["style"],
            "bio": bio,
        }
        upgraded.append(record)

    upgraded.sort(
        key=lambda r: (
            CATEGORY_SORT_RANK.get(r["category"], 99),
            r["charaId"],
        )
    )

    if not dry_run:
        trainees_json.write_text(
            json.dumps(upgraded, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )

    race_local = sum(1 for r in upgraded if r["raceImage"])
    casual_local = sum(1 for r in upgraded if r["casualImage"])
    print(
        f"Local migration complete: converted {converted} legacy PNGs -> WebP; "
        f"{len(upgraded)} characters ({race_local} local race .webp, {casual_local} local casual .webp)."
    )
    return upgraded


def sync_roster(
    repo_root: Path,
    dry_run: bool = False,
    force_casual: bool = False,
) -> list[dict[str, Any]]:
    preserved_meta = load_preserved_metadata(repo_root)
    if not dry_run:
        converted_legacy = migrate_legacy_pngs(repo_root, preserved_meta, cleanup_pngs=True)
        if converted_legacy:
            print(f"Migrated {converted_legacy} legacy PNG portraits to local .webp.")

    print(f"Fetching GameTora manifest from {MANIFEST_URL}...")
    manifest = fetch_json(MANIFEST_URL)

    required_keys = [
        "characters",
        "character-cards",
        "char_profiles",
        "static/character_profile_translations",
    ]
    for key in required_keys:
        if key not in manifest:
            raise RuntimeError(f"Manifest missing required key: {key}")

    print("Fetching GameTora datasets...")
    characters = fetch_json(f"{DATA_BASE_URL}/characters.{manifest['characters']}.json")
    cards = fetch_json(f"{DATA_BASE_URL}/character-cards.{manifest['character-cards']}.json")
    char_profiles = fetch_json(f"{DATA_BASE_URL}/char_profiles.{manifest['char_profiles']}.json")
    profile_translations = fetch_json(
        f"{DATA_BASE_URL}/static/character_profile_translations.{manifest['static/character_profile_translations']}.json"
    )

    predicted_char_cards: dict[str, str] = {}
    pred_key = "en/foresight/predicted_releases"
    if pred_key in manifest:
        try:
            raw_pred = fetch_json(f"{DATA_BASE_URL}/{pred_key}.{manifest[pred_key]}.json")
            char_card_preds = raw_pred.get("char_cards") if isinstance(raw_pred, dict) else None
            if isinstance(char_card_preds, dict):
                for card_id_str, info in char_card_preds.items():
                    if isinstance(info, dict):
                        rdate = str(info.get("release_date") or "").strip()
                        if rdate:
                            predicted_char_cards[str(card_id_str)] = rdate
            print(f"Loaded {len(predicted_char_cards)} predicted Global card release dates.")
        except Exception as exc:
            print(f"Warning: could not fetch {pred_key}: {exc}", file=sys.stderr)

    def fetch_indexed_by_char_id(manifest_key: str) -> dict[int, dict[str, Any]]:
        result: dict[int, dict[str, Any]] = {}
        if manifest_key not in manifest:
            return result
        try:
            raw = fetch_json(f"{DATA_BASE_URL}/{manifest_key}.{manifest[manifest_key]}.json")
            if isinstance(raw, list):
                for entry in raw:
                    if isinstance(entry, dict) and isinstance(entry.get("char_id"), int):
                        result[entry["char_id"]] = entry
            elif isinstance(raw, dict):
                for k, v in raw.items():
                    if str(k).isdigit() and isinstance(v, dict):
                        result[int(k)] = v
        except Exception as exc:
            print(f"Warning: could not fetch {manifest_key}: {exc}", file=sys.stderr)
        return result

    media_by_char = fetch_indexed_by_char_id("character_media")
    rl_details_by_char = fetch_indexed_by_char_id("static/character_rl_details")
    objectives_by_char = fetch_indexed_by_char_id("ura-objectives")
    rivals_by_char = fetch_indexed_by_char_id("career_rivals")
    legacy_rivals_by_char = fetch_indexed_by_char_id("career-rivals")

    races_by_id: dict[int, dict[str, Any]] = {}
    if "races" in manifest:
        try:
            raw_races = fetch_json(f"{DATA_BASE_URL}/races.{manifest['races']}.json")
            if isinstance(raw_races, list):
                for r in raw_races:
                    if isinstance(r, dict) and isinstance(r.get("id"), int):
                        races_by_id[r["id"]] = r
        except Exception as exc:
            print(f"Warning: could not fetch races: {exc}", file=sys.stderr)

    print(
        f"Loaded extended bio datasets: {len(rl_details_by_char)} RL details, "
        f"{len(objectives_by_char)} career objectives, {len(rivals_by_char)} career rivals, "
        f"{len(races_by_id)} races."
    )

    cards_by_char: dict[int, list[dict[str, Any]]] = {}
    for card in cards:
        cid = card.get("char_id")
        if isinstance(cid, int):
            cards_by_char.setdefault(cid, []).append(card)
    for card_list in cards_by_char.values():
        card_list.sort(key=lambda c: int(c.get("card_id", 0)))

    profiles_by_char = {
        int(p["char_id"]): p
        for p in char_profiles
        if isinstance(p, dict) and isinstance(p.get("char_id"), int)
    }
    translations_by_char = {
        int(t["char_id"]): t
        for t in profile_translations
        if isinstance(t, dict) and isinstance(t.get("char_id"), int)
    }

    included_chars = [c for c in characters if should_include_character(c)]

    char_id_to_slug: dict[int, str] = {}
    name_en_to_slug: dict[str, str] = {}
    for c in included_chars:
        cid = int(c["char_id"])
        raw_slug = str(c.get("url_name") or "").strip()
        if not raw_slug:
            raw_slug = re.sub(
                r"[^a-z0-9]+", "-", str(c.get("name_en") or f"uma-{cid}").lower()
            ).strip("-")
        slug = normalize_id(raw_slug)
        char_id_to_slug[cid] = slug
        nm = str(c.get("name_en") or "").strip()
        if nm:
            name_en_to_slug[nm.lower()] = slug

    def process_character(char: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any] | None]:
        char_id = int(char["char_id"])
        tid = char_id_to_slug[char_id]

        char_cards = cards_by_char.get(char_id, [])
        is_playable = bool(char.get("playable")) and len(char_cards) > 0
        category = classify_category(char_id, tid, is_playable, race=char.get("race"))
        is_released_global = bool(char.get("playable_en")) and is_playable

        base_card: dict[str, Any] | None = None
        if is_playable:
            expected_base_id = char_id * 100 + 1
            base_card = next(
                (c for c in char_cards if c.get("card_id") == expected_base_id),
                next((c for c in char_cards if str(c.get("card_id", "")).endswith("01")), char_cards[0]),
            )

        # Unified local .webp portrait resolution
        race_image = ensure_local_race_webp(
            repo_root=repo_root,
            tid=tid,
            char_id=char_id,
            base_card=base_card,
            is_playable=is_playable,
            media_entry=media_by_char.get(char_id),
            download_missing=not dry_run,
        )
        casual_image, casual_meta = ensure_local_casual_webp(
            repo_root=repo_root,
            tid=tid,
            char_id=char_id,
            is_playable=is_playable,
            download_missing=not dry_run,
            force_refresh=force_casual,
        )

        # Release dates from base card + GameTora predicted_releases fallback
        jp_date = ""
        global_date: str | None = None
        global_estimated_date: str | None = None
        if base_card is not None:
            raw_jp = base_card.get("release")
            if isinstance(raw_jp, str) and raw_jp.strip():
                jp_date = raw_jp.strip()
            raw_en = base_card.get("release_en")
            if isinstance(raw_en, str) and raw_en.strip():
                global_date = raw_en.strip()
            if global_date is None:
                pred_date = predicted_char_cards.get(str(base_card.get("card_id", "")))
                if pred_date:
                    global_estimated_date = pred_date

        # Aptitudes & rarity
        if is_playable and base_card is not None:
            apt = base_card.get("aptitude") or []
            apt_padded = [safe_grade(apt[i]) if i < len(apt) else "G" for i in range(10)]
            raw_rarity = int(base_card.get("rarity") or 3)
            base_rarity = raw_rarity if raw_rarity in (1, 2, 3) else 3
        else:
            apt_padded = ["G"] * 10
            base_rarity = 3

        # Deterministic zero-AI emoji preservation + category fallback
        prev = preserved_meta.get(tid, {})
        prev_emoji = prev.get("emoji")
        # If character transitioned to npc/human and only held a generic fallback emoji, refresh it
        if category in ("npc", "human") and prev_emoji in ("🌟", "🐴", "🎭", "🧑‍🏫", None):
            emoji = CATEGORY_FALLBACK_EMOJIS[category]
        else:
            emoji = prev_emoji or CATEGORY_FALLBACK_EMOJIS[category]
        costumes = build_costumes(char_cards, prev.get("costumes"), category)

        colors = {
            "primary": normalize_hex(char.get("color_main"), "#EC4899"),
            "secondary": normalize_hex(char.get("color_sub"), "#6366F1"),
        }

        bio = build_bio(
            char,
            profiles_by_char.get(char_id, {}),
            translations_by_char.get(char_id, {}),
            category=category,
            rl_detail=rl_details_by_char.get(char_id),
            obj_entry=objectives_by_char.get(char_id),
            rival_entry=rivals_by_char.get(char_id),
            legacy_rival_entry=legacy_rivals_by_char.get(char_id),
            races_by_id=races_by_id,
            char_id_to_slug=char_id_to_slug,
            name_en_to_slug=name_en_to_slug,
        )

        record = {
            "id": tid,
            "charaId": char_id,
            "category": category,
            "nameEn": str(char.get("name_en") or tid).strip(),
            "nameJp": str(char.get("name_ja") or "").strip(),
            "emoji": emoji,
            "baseRarity": base_rarity,
            "isPlayable": category == "playable",
            "isReleasedGlobal": is_released_global,
            "raceImage": race_image,
            "casualImage": casual_image,
            "costumes": costumes,
            "release": {
                "jpDate": jp_date,
                "globalDate": global_date,
                "globalEstimatedDate": global_estimated_date,
            },
            "colors": colors,
            "surface": {
                "turf": apt_padded[0],
                "dirt": apt_padded[1],
            },
            "distance": {
                "short": apt_padded[2],
                "mile": apt_padded[3],
                "medium": apt_padded[4],
                "long": apt_padded[5],
            },
            "style": {
                "front": apt_padded[6],
                "pace": apt_padded[7],
                "late": apt_padded[8],
                "end": apt_padded[9],
            },
            "bio": bio,
        }
        return record, casual_meta

    synced: list[dict[str, Any]] = []
    casual_crop_logs: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        for record, casual_meta in pool.map(process_character, included_chars):
            synced.append(record)
            if casual_meta:
                casual_crop_logs.append(casual_meta)

    # Deterministic ordering: playable -> upcoming -> npc -> human, sorted by charaId
    synced.sort(
        key=lambda r: (
            CATEGORY_SORT_RANK.get(r["category"], 99),
            r["charaId"],
        )
    )

    if casual_crop_logs:
        print("\nSample Casual Street Clothes (私服) alpha-bbox bust crops:")
        for sample in casual_crop_logs[:8]:
            print(
                f"  - {sample['id']} (charaId={sample['charaId']}): "
                f"src={sample['source_url']} | orig={sample['orig_size']} | "
                f"alpha_bbox={sample['bbox']} | crop_box={sample['crop_box']} -> {sample['dest_path']}"
            )
        if len(casual_crop_logs) > 8:
            print(f"  ... ({len(casual_crop_logs)} total casual portraits freshly cropped)")

    playable_count = sum(1 for r in synced if r["category"] == "playable")
    global_count = sum(1 for r in synced if r["isReleasedGlobal"])
    estimated_count = sum(1 for r in synced if (r["release"] or {}).get("globalEstimatedDate"))
    upcoming_count = sum(1 for r in synced if r["category"] == "upcoming")
    npc_count = sum(1 for r in synced if r["category"] == "npc")
    human_count = sum(1 for r in synced if r["category"] == "human")
    race_local = sum(1 for r in synced if r["raceImage"].startswith("/trainees/race/"))
    casual_local = sum(1 for r in synced if (r["casualImage"] or "").startswith("/trainees/casual/"))

    print(
        f"\nSynced {len(synced)} characters: {playable_count} playable "
        f"({global_count} Global, {estimated_count} Global est.), "
        f"{upcoming_count} upcoming, {npc_count} story NPC, {human_count} staff/human "
        f"({race_local} local race .webp, {casual_local} local casual .webp)."
    )

    if not dry_run:
        out_path = repo_root / "src" / "data" / "trainees.json"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(synced, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote {out_path}")

    return synced


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Sync Umamusume roster & local .webp portraits from GameTora manifest."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Process roster without downloading images or writing src/data/trainees.json",
    )
    parser.add_argument(
        "--migrate-local",
        action="store_true",
        help="Offline migration: convert legacy PNGs to local .webp and upgrade trainees.json schema",
    )
    parser.add_argument(
        "--force-casual",
        action="store_true",
        help="Re-download and re-crop all casual .webp portraits even if they already exist",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    if args.migrate_local:
        migrate_local_only(repo_root, dry_run=args.dry_run)
    else:
        sync_roster(repo_root, dry_run=args.dry_run, force_casual=args.force_casual)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
