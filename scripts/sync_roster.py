#!/usr/bin/env python3
"""Unified local .webp media pipeline & GameTora roster sync for Umawife Analyzer.

Fetches playable JP Umas, upcoming announced Umas (1000 <= charaId < 2000),
and story NPC rivals (charaId >= 2000) from GameTora's dynamic umamusume.json
manifest into src/data/trainees.json.

All portraits are stored locally as optimized 512x512 .webp files under:
  - public/trainees/race/{id}.webp
  - public/trainees/casual/{id}.webp  (Casual Street Clothes / 私服 only)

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
from pathlib import Path
from typing import Any

from PIL import Image

MANIFEST_URL = "https://gametora.com/data/manifests/umamusume.json"
DATA_BASE_URL = "https://gametora.com/data/umamusume"
MEDIA_BASE_URL = "https://media.gametora.com/umamusume/characters"
USER_AGENT = (
    "umamusume-oshi-analyzer-sync/2.1 "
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
}

JP_DORM_MAP: dict[str, str] = {
    "栗東寮": "Ritto Dormitory",
    "美浦寮": "Miho Dormitory",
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


def normalize_id(raw_id: str) -> str:
    cleaned = raw_id.strip()
    return LEGACY_ID_ALIASES.get(cleaned, cleaned)


def normalize_hex(value: Any, fallback: str) -> str:
    if isinstance(value, str):
        stripped = value.strip().lstrip("#").upper()
        if re.fullmatch(r"[0-9A-F]{6}", stripped):
            return f"#{stripped}"
    return fallback


def safe_grade(val: Any) -> str:
    if isinstance(val, str) and val.upper() in VALID_GRADES:
        return val.upper()
    return "G"


def classify_category(char_id: int, is_playable: bool) -> str:
    if is_playable:
        return "playable"
    if 1000 <= char_id < 2000:
        return "upcoming"
    return "npc"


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
        "dormitory": pick_profile_field(prof_en, trans_en, prof_ja, "dorm", JP_DORM_MAP),
        "schoolDivision": pick_profile_field(prof_en, trans_en, prof_ja, "class", JP_DIVISION_MAP),
        "secrets": secrets,
    }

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

    rl = char.get("rl")
    if isinstance(rl, dict):
        real_horse: dict[str, str] = {}
        if isinstance(rl.get("active"), str) and rl["active"].strip():
            real_horse["active"] = rl["active"].strip()
        if isinstance(rl.get("record"), str) and rl["record"].strip():
            real_horse["record"] = rl["record"].strip()
        if real_horse:
            bio["realHorse"] = real_horse

    return bio


def build_costumes(
    char_cards: list[dict[str, Any]],
    preserved_costumes: list[str] | None,
    category: str,
) -> list[str]:
    if preserved_costumes and not (
        char_cards and preserved_costumes in (["Upcoming / NPC"], ["Upcoming"], ["Story NPC"])
    ):
        if len(char_cards) <= len(preserved_costumes):
            return list(preserved_costumes)
        extras = [
            str(card.get("title") or f"Alt #{idx + 1}").strip()
            for idx, card in enumerate(
                char_cards[len(preserved_costumes) :], start=len(preserved_costumes)
            )
        ]
        return list(preserved_costumes) + extras

    if not char_cards:
        return ["Upcoming"] if category == "upcoming" else ["Story NPC"]

    costumes = ["Original"]
    for idx, card in enumerate(char_cards[1:], start=2):
        title = str(card.get("title") or "").strip()
        costumes.append(title if title else f"Alt #{idx}")
    return costumes


def should_include_character(char: dict[str, Any]) -> bool:
    char_id = char.get("char_id")
    if not isinstance(char_id, int):
        return False
    if 1000 <= char_id < 2000:
        return True
    if 2000 <= char_id < 3000 and char.get("race") == "uma":
        return True
    return False


def discover_casual_candidates(
    char_id: int,
    slug: str,
    media_entry: dict[str, Any] | None,
) -> list[str]:
    """Build candidate URLs for Casual Street Clothes (私服) portraits.

    Explicitly avoids _000001 (blue Tracen training bib) and _000002 / uniform assets.
    """
    candidates: list[str] = []

    # 1. Inspect character_media metadata if present for explicit casual / plain-clothes variants
    if isinstance(media_entry, dict):
        portraits = media_entry.get("portraits") or media_entry.get("profile") or []
        if isinstance(portraits, list):
            for entry in portraits:
                if isinstance(entry, str):
                    lower = entry.lower()
                    if any(bad in lower for bad in ("_000001", "_000002", "uniform", "racing", "training")):
                        continue
                    if "000003" in lower or "casual" in lower or "plain" in lower:
                        url = entry if entry.startswith("http") else f"{MEDIA_BASE_URL}/{entry.lstrip('/')}"
                        candidates.append(url)
                elif isinstance(entry, dict):
                    label = str(entry.get("label") or entry.get("name") or entry.get("type") or "").lower()
                    path = str(entry.get("url") or entry.get("path") or entry.get("id") or "")
                    if not path or any(bad in label for bad in ("uniform", "training", "racing", "bib")):
                        continue
                    if "casual" in label or "plain" in label or "私服" in label or "000003" in path:
                        url = (
                            path
                            if path.startswith("http")
                            else f"{MEDIA_BASE_URL}/portrait/profile/{path}.png"
                            if not path.endswith((".png", ".webp"))
                            else f"{MEDIA_BASE_URL}/{path.lstrip('/')}"
                        )
                        candidates.append(url)

    # 2. Standard GameTora casual street clothes endpoints (never _000001 or _000002!)
    candidates.extend(
        [
            f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_000003.png",
            f"{MEDIA_BASE_URL}/official-art/{slug}-casual.png",
            f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_000003.webp",
            f"{MEDIA_BASE_URL}/official-art/{slug}-casual.webp",
        ]
    )

    # Deduplicate preserving priority order
    seen: set[str] = set()
    unique: list[str] = []
    for u in candidates:
        if u not in seen:
            seen.add(u)
            unique.append(u)
    return unique


def ensure_local_race_webp(
    repo_root: Path,
    tid: str,
    char_id: int,
    base_card: dict[str, Any] | None,
    is_playable: bool,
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
    else:
        source_url = f"{MEDIA_BASE_URL}/portrait/profile/{char_id}_000001.png"

    raw = fetch_bytes(source_url)
    if raw and convert_to_webp(raw, dest):
        return f"/trainees/race/{tid}.webp"

    return ""


def ensure_local_casual_webp(
    repo_root: Path,
    tid: str,
    char_id: int,
    slug: str,
    is_playable: bool,
    media_entry: dict[str, Any] | None,
    download_missing: bool,
) -> str | None:
    """Ensure public/trainees/casual/{tid}.webp exists for playable Umas with Casual Street Clothes."""
    if not is_playable:
        return None

    dest = repo_root / "public" / "trainees" / "casual" / f"{tid}.webp"
    if dest.exists():
        return f"/trainees/casual/{tid}.webp"

    if not download_missing:
        return None

    for url in discover_casual_candidates(char_id, slug, media_entry):
        raw = fetch_bytes(url)
        if raw and convert_to_webp(raw, dest):
            return f"/trainees/casual/{tid}.webp"

    return None


def migrate_local_only(repo_root: Path, dry_run: bool = False) -> list[dict[str, Any]]:
    """Offline migration pass: converts legacy /public/trainees/*.png to local .webp,
    removes redundant PNGs, strips external media.gametora.com URLs from trainees.json,
    and upgrades every entry to the V2.1 schema (category, bio.weightNote, release).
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
        category = classify_category(char_id, is_playable)

        race_disk = repo_root / "public" / "trainees" / "race" / f"{tid}.webp"
        casual_disk = repo_root / "public" / "trainees" / "casual" / f"{tid}.webp"

        race_image = f"/trainees/race/{tid}.webp" if race_disk.exists() else ""
        casual_image = (
            f"/trainees/casual/{tid}.webp" if (is_playable and casual_disk.exists()) else None
        )

        bio = dict(item.get("bio") or {})
        bio.setdefault("weightNote", "")

        release = item.get("release")
        if not isinstance(release, dict):
            release = {
                "jpDate": "",
                "globalDate": None,
            }

        costumes = item.get("costumes") or (["Original"] if is_playable else [category.title()])
        if not is_playable and costumes == ["Upcoming / NPC"]:
            costumes = ["Upcoming"] if category == "upcoming" else ["Story NPC"]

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
            0 if r["category"] == "playable" else (1 if r["category"] == "upcoming" else 2),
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
        f"{len(upgraded)} Umas ({race_local} local race .webp, {casual_local} local casual .webp)."
    )
    return upgraded


def sync_roster(repo_root: Path, dry_run: bool = False) -> list[dict[str, Any]]:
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

    media_by_char: dict[int, dict[str, Any]] = {}
    if "character_media" in manifest:
        try:
            raw_media = fetch_json(f"{DATA_BASE_URL}/character_media.{manifest['character_media']}.json")
            if isinstance(raw_media, list):
                for entry in raw_media:
                    if isinstance(entry, dict) and isinstance(entry.get("char_id"), int):
                        media_by_char[entry["char_id"]] = entry
            elif isinstance(raw_media, dict):
                for k, v in raw_media.items():
                    if str(k).isdigit() and isinstance(v, dict):
                        media_by_char[int(k)] = v
        except Exception as exc:
            print(f"Warning: could not fetch character_media: {exc}", file=sys.stderr)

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

    synced: list[dict[str, Any]] = []
    for char in characters:
        if not should_include_character(char):
            continue

        char_id = int(char["char_id"])
        raw_slug = str(char.get("url_name") or "").strip()
        if not raw_slug:
            raw_slug = re.sub(
                r"[^a-z0-9]+", "-", str(char.get("name_en") or f"uma-{char_id}").lower()
            ).strip("-")
        tid = normalize_id(raw_slug)

        char_cards = cards_by_char.get(char_id, [])
        is_playable = bool(char.get("playable")) and len(char_cards) > 0
        category = classify_category(char_id, is_playable)
        is_released_global = bool(char.get("playable_en")) and is_playable

        base_card: dict[str, Any] | None = None
        if is_playable:
            expected_base_id = char_id * 100 + 1
            base_card = next(
                (c for c in char_cards if c.get("card_id") == expected_base_id), char_cards[0]
            )

        # Unified local .webp portrait resolution (delta downloads missing assets only)
        race_image = ensure_local_race_webp(
            repo_root=repo_root,
            tid=tid,
            char_id=char_id,
            base_card=base_card,
            is_playable=is_playable,
            download_missing=not dry_run,
        )
        casual_image = ensure_local_casual_webp(
            repo_root=repo_root,
            tid=tid,
            char_id=char_id,
            slug=raw_slug,
            is_playable=is_playable,
            media_entry=media_by_char.get(char_id),
            download_missing=not dry_run,
        )

        # Release dates from base card
        jp_date = ""
        global_date: str | None = None
        if base_card is not None:
            raw_jp = base_card.get("release")
            if isinstance(raw_jp, str) and raw_jp.strip():
                jp_date = raw_jp.strip()
            raw_en = base_card.get("release_en")
            if isinstance(raw_en, str) and raw_en.strip():
                global_date = raw_en.strip()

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
        emoji = prev.get("emoji") or CATEGORY_FALLBACK_EMOJIS[category]
        costumes = build_costumes(char_cards, prev.get("costumes"), category)

        colors = {
            "primary": normalize_hex(char.get("color_main"), "#EC4899"),
            "secondary": normalize_hex(char.get("color_sub"), "#6366F1"),
        }

        bio = build_bio(
            char,
            profiles_by_char.get(char_id, {}),
            translations_by_char.get(char_id, {}),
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
        synced.append(record)

    # Deterministic ordering: playable -> upcoming -> npc, sorted by charaId
    synced.sort(
        key=lambda r: (
            0 if r["category"] == "playable" else (1 if r["category"] == "upcoming" else 2),
            r["charaId"],
        )
    )

    playable_count = sum(1 for r in synced if r["category"] == "playable")
    global_count = sum(1 for r in synced if r["isReleasedGlobal"])
    upcoming_count = sum(1 for r in synced if r["category"] == "upcoming")
    npc_count = sum(1 for r in synced if r["category"] == "npc")
    race_local = sum(1 for r in synced if r["raceImage"].startswith("/trainees/race/"))
    casual_local = sum(1 for r in synced if (r["casualImage"] or "").startswith("/trainees/casual/"))

    print(
        f"Synced {len(synced)} Umas: {playable_count} playable ({global_count} Global), "
        f"{upcoming_count} upcoming, {npc_count} story NPC "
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
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    if args.migrate_local:
        migrate_local_only(repo_root, dry_run=args.dry_run)
    else:
        sync_roster(repo_root, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
