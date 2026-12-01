#!/usr/bin/env python3
"""Sync Umamusume trainee roster, dual portraits, colors, bios, 3-sizes, and
Tracen secrets from GameTora's dynamic umamusume.json manifest into
src/data/trainees.json.

Preserves all V1 IDs (with legacy slug aliasing for Matikanetannhauser and
Matikanefukukitaru), custom emojis, costumes, and local /public/trainees/ paths.
"""

from __future__ import annotations

import argparse
import calendar
import json
import re
import sys
import urllib.request
from pathlib import Path
from typing import Any

MANIFEST_URL = "https://gametora.com/data/manifests/umamusume.json"
DATA_BASE_URL = "https://gametora.com/data/umamusume"
MEDIA_BASE_URL = "https://media.gametora.com/umamusume/characters/portrait"
USER_AGENT = "umamusume-oshi-analyzer-sync/2.0 (+https://github.com/ramadhanaraz/umamusume-oshi-analyzer)"

LEGACY_ID_ALIASES: dict[str, str] = {
    "matikane-tannhauser": "matikanetannhauser",
    "matikane-fukukitaru": "matikanefukukitaru",
}

DEFAULT_NEW_EMOJIS: dict[str, str] = {
    # New playable JP Umas
    "daring-tact": "🌿",
    "rose-kingdom": "🌹",
    "phalaenopsis": "🦋",
    # Announced / unreleased 1xxx Umas
    "samson-big": "🍀",
    "sakura-chitose-o": "🌸",
    "blast-onepiece": "🌊",
    "forever-young": "⭐",
    "casino-drive": "🎰",
    "marche-lorraine": "🎭",
    "logotype": "✒️",
    "efforia": "🔥",
    "titleholder": "🏆",
    "win-marilyn": "💃",
    # Rival NPC 2xxx Umas
    "happy-meek": "🎀",
    "bitter-glasse": "🕶️",
    "little-cocon": "🩰",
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


def load_v1_preserved_data(repo_root: Path) -> tuple[dict[str, dict[str, Any]], dict[str, str]]:
    """Collect existing IDs, emojis, costumes, and local /trainees/*.png paths
    from existing trainees.json (if present), trainees.ts, and traineePortraits.ts.
    """
    preserved: dict[str, dict[str, Any]] = {}
    local_portraits: dict[str, str] = {}

    public_dir = repo_root / "public"

    def register_local_portrait(tid: str, path_str: str) -> None:
        if not path_str or not path_str.startswith("/trainees/"):
            return
        disk_path = public_dir / path_str.lstrip("/")
        if disk_path.exists():
            local_portraits[normalize_id(tid)] = path_str

    # 1. Load from traineePortraits.ts (V1 canonical local assets)
    portraits_ts = repo_root / "src" / "data" / "traineePortraits.ts"
    if portraits_ts.exists():
        content = portraits_ts.read_text(encoding="utf-8")
        for match in re.finditer(r"'([^']+)'\s*:\s*'([^']+)'", content):
            register_local_portrait(match.group(1), match.group(2))

    # 2. Load from trainees.ts (V1 bootstrap emojis & costumes)
    trainees_ts = repo_root / "src" / "data" / "trainees.ts"
    if trainees_ts.exists():
        content = trainees_ts.read_text(encoding="utf-8")
        line_re = re.compile(
            r"\{\s*id:\s*'([^']+)'[^}]*?emoji:\s*'([^']+)'[^}]*?costumes:\s*(\[[^\]]*\])"
        )
        for match in line_re.finditer(content):
            nid = normalize_id(match.group(1))
            emoji = match.group(2)
            try:
                costumes = json.loads(match.group(3))
            except json.JSONDecodeError:
                costumes = ["Original"]
            preserved[nid] = {
                "emoji": emoji,
                "costumes": costumes if isinstance(costumes, list) and costumes else ["Original"],
            }

    # 3. Overlay from existing trainees.json (idempotent subsequent syncs)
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
                        entry["emoji"] = item["emoji"]
                    if isinstance(item.get("costumes"), list) and item["costumes"]:
                        entry["costumes"] = item["costumes"]
                    race_img = item.get("raceImage") or item.get("image") or ""
                    if isinstance(race_img, str):
                        register_local_portrait(nid, race_img)
        except (json.JSONDecodeError, OSError) as exc:
            print(f"Warning: could not read existing trainees.json: {exc}", file=sys.stderr)

    return preserved, local_portraits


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

    bio: dict[str, Any] = {
        "tagline": pick_profile_field(prof_en, trans_en, prof_ja, "tagline"),
        "introQuote": pick_profile_field(prof_en, trans_en, prof_ja, "self_intro"),
        "voiceActor": {
            "en": str(char.get("va_en") or "").strip(),
            "jp": str(char.get("va_ja") or "").strip(),
        },
        "birthday": format_birthday(char.get("birth_month"), char.get("birth_day")),
        "heightCm": int(char["height"]) if isinstance(char.get("height"), (int, float)) else 0,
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
) -> list[str]:
    if preserved_costumes and not (char_cards and preserved_costumes == ["Upcoming / NPC"]):
        # Preserve V1 human-friendly costume tags and append any newly released alts
        if len(char_cards) <= len(preserved_costumes):
            return list(preserved_costumes)
        extras = [
            str(card.get("title") or f"Alt #{idx + 1}").strip()
            for idx, card in enumerate(char_cards[len(preserved_costumes) :], start=len(preserved_costumes))
        ]
        return list(preserved_costumes) + extras

    if not char_cards:
        return ["Upcoming / NPC"]

    costumes = ["Original"]
    for idx, card in enumerate(char_cards[1:], start=2):
        title = str(card.get("title") or "").strip()
        costumes.append(title if title else f"Alt #{idx}")
    return costumes


def should_include_character(char: dict[str, Any]) -> bool:
    char_id = char.get("char_id")
    if not isinstance(char_id, int):
        return False
    # All Tracen Academy Umamusume (playable + announced/unreleased)
    if 1000 <= char_id < 2000:
        return True
    # Iconic rival NPC Umamusume (Happy Meek, Bitter Glasse, Little Cocon, etc.)
    if 2000 <= char_id < 3000 and char.get("race") == "uma":
        return True
    return False


def sync_roster(repo_root: Path, dry_run: bool = False) -> list[dict[str, Any]]:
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

    cards_by_char: dict[int, list[dict[str, Any]]] = {}
    for card in cards:
        cid = card.get("char_id")
        if isinstance(cid, int):
            cards_by_char.setdefault(cid, []).append(card)
    for card_list in cards_by_char.values():
        card_list.sort(key=lambda c: int(c.get("card_id", 0)))

    profiles_by_char = {
        int(p["char_id"]): p for p in char_profiles if isinstance(p, dict) and isinstance(p.get("char_id"), int)
    }
    translations_by_char = {
        int(t["char_id"]): t for t in profile_translations if isinstance(t, dict) and isinstance(t.get("char_id"), int)
    }

    preserved_meta, local_portraits = load_v1_preserved_data(repo_root)

    synced: list[dict[str, Any]] = []
    for char in characters:
        if not should_include_character(char):
            continue

        char_id = int(char["char_id"])
        raw_slug = str(char.get("url_name") or "").strip()
        if not raw_slug:
            raw_slug = re.sub(r"[^a-z0-9]+", "-", str(char.get("name_en") or f"uma-{char_id}").lower()).strip("-")
        tid = normalize_id(raw_slug)

        char_cards = cards_by_char.get(char_id, [])
        is_playable = bool(char.get("playable")) and len(char_cards) > 0
        is_released_global = bool(char.get("playable_en")) and is_playable

        base_card: dict[str, Any] | None = None
        if is_playable:
            expected_base_id = char_id * 100 + 1
            base_card = next((c for c in char_cards if c.get("card_id") == expected_base_id), char_cards[0])

        # Dual portrait resolution
        profile_portrait_url = f"{MEDIA_BASE_URL}/profile/{char_id}_000001.png"
        if is_playable and base_card is not None:
            local_path = local_portraits.get(tid)
            race_image = local_path if local_path else f"{MEDIA_BASE_URL}/trainee/512/{base_card['card_id']}.png"
            casual_image: str | None = profile_portrait_url
        else:
            race_image = profile_portrait_url
            casual_image = None

        # Aptitudes & rarity
        if is_playable and base_card is not None:
            apt = base_card.get("aptitude") or []
            apt_padded = [safe_grade(apt[i]) if i < len(apt) else "G" for i in range(10)]
            raw_rarity = int(base_card.get("rarity") or 3)
            base_rarity = raw_rarity if raw_rarity in (1, 2, 3) else 3
        else:
            apt_padded = ["G"] * 10
            base_rarity = 3

        prev = preserved_meta.get(tid, {})
        emoji = prev.get("emoji") or DEFAULT_NEW_EMOJIS.get(tid) or "🐴"
        costumes = build_costumes(char_cards, prev.get("costumes"))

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
            "nameEn": str(char.get("name_en") or tid).strip(),
            "nameJp": str(char.get("name_ja") or "").strip(),
            "emoji": emoji,
            "baseRarity": base_rarity,
            "isPlayable": is_playable,
            "isReleasedGlobal": is_released_global,
            "raceImage": race_image,
            "casualImage": casual_image,
            "costumes": costumes,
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

    # Deterministic ordering: playable trainees first by charaId, then upcoming/NPC Umas by charaId
    synced.sort(key=lambda r: (0 if r["isPlayable"] else 1, r["charaId"]))

    playable_count = sum(1 for r in synced if r["isPlayable"])
    global_count = sum(1 for r in synced if r["isReleasedGlobal"])
    npc_count = sum(1 for r in synced if not r["isPlayable"])
    local_img_count = sum(1 for r in synced if r["raceImage"].startswith("/trainees/"))

    print(
        f"Synced {len(synced)} Umas: {playable_count} JP playable "
        f"({global_count} Global), {npc_count} Upcoming/NPC "
        f"({local_img_count} local /trainees/ portraits preserved)."
    )

    if not dry_run:
        out_path = repo_root / "src" / "data" / "trainees.json"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(synced, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote {out_path}")

    return synced


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Umamusume roster from GameTora manifest.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Fetch and process roster without writing src/data/trainees.json",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    sync_roster(repo_root, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
