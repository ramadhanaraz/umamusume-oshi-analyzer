# Uma Oshi Analyzer — Final Release Specification (Oshi Identity & Social Edition)

## 1. Product Direction & Scope Cleanup
- **Core Identity:** Retire all competitive PvP / Champions Meeting strategy guides. Reposition the app from *"Top 50 Oshi Strategy Analyzer"* to *"Umawife Analyzer"*.
- **Remove WIP Strategy Center:**
  - Delete `ArchetypeView.tsx` (the WIP Strategy Center tab) and remove its navigation entry from `Header.tsx` and `ViewContainer.tsx`.
  - **Keep** the Dashboard's **Trainer Archetype Badge** and **Style / Distance / Surface Affinity** gauges as fun personality/taste diagnostics.
- **Lightweight Architecture:** Keep core sorting, sharing (`lz-string`), and PNG exports (`html-to-image`) 100% client-side, using only **Upstash Redis** (via Vercel Marketplace/Storage) for the Global Community Leaderboard, Fandom Census, and Quiz Hall of Fame.

---

## 2. Expanded Roster, Dual Looks (Race & Casual), 3-Sizes & Automated Sync
- **Expanded Trainee Dataset (`src/data/trainees.json`):**
  - Source from GameTora's dynamic manifest (`https://gametora.com/data/manifests/umamusume.json` -> `characters`, `character-cards`, `char_profiles`, and `static/character_profile_translations`).
  - Include **all playable JP trainees** (135+) **plus announced / unreleased NPC fan-favorite Umas** (e.g., Forever Young, Marche Lorraine, etc.) flagged with `isPlayable: false`.
  - **Aptitude Math Rule:** Trainees with `isPlayable: false` can be picked in the Sorter and ranked in the Top 50, but are excluded from Dashboard Style/Distance/Surface aptitude math so placeholder grades do not skew percentages.
- **Dual Portrait Looks (Original Race Outfit + Casual Outfit):**
  - `raceImage`: Existing local `/public/trainees/*.png` for V1 trainees, or `https://media.gametora.com/umamusume/characters/portrait/trainee/512/{cardId}.png` for newly added playable Umas. For `isPlayable: false` NPCs, use `https://media.gametora.com/umamusume/characters/portrait/profile/{charaId}_000001.png`.
  - `casualImage`: `https://media.gametora.com/umamusume/characters/portrait/profile/{charaId}_000001.png` for all playable Umas (`null` for `isPlayable: false` NPCs since they only have one portrait).
  - Include an `onError` image fallback that gracefully renders a two-color gradient (`colors.primary` -> `colors.secondary`) with the trainee's `emoji` if a CDN image is unavailable.
- **Backward-Compatible Slug Migration:**
  - Automatically rewrite legacy V1 IDs in `localStorage` and incoming `?roster=` / `?share=` URLs so existing users never lose saved picks:
    - `'matikane-tannhauser'` -> `'matikanetannhauser'`
    - `'matikane-fukukitaru'` -> `'matikanefukukitaru'`
- **Extended Trainee Metadata Schema:**
  ```ts
  export interface TraineeV2Fields {
    charaId: number;
    isPlayable: boolean;         // false for announced/NPC Umas
    isReleasedGlobal: boolean;   // true if available on Global server
    raceImage: string;           // Original race outfit 512x512 portrait
    casualImage: string | null;  // Casual/school 512x512 portrait (null for NPCs)
    colors: {
      primary: string;           // e.g. "#EE6DCB"
      secondary: string;         // e.g. "#FFDEF9"
    };
    bio: {
      tagline: string;
      introQuote: string;
      voiceActor: { en: string; jp: string };
      birthday: string;
      heightCm: number;
      measurements?: string;     // e.g. "B79 · W57 · H81"
      threeSizes?: { bust: number; waist: number; hip: number };
      dormitory: string;         // e.g. "Ritto Dormitory" | "Miho Dormitory"
      schoolDivision: string;    // e.g. "Junior Division" | "Senior Division"
      earsFact?: string;
      tailFact?: string;
      secrets: string[];         // "Did you know?" Tracen trivia
      realHorse?: {
        active?: string;         // e.g. "1997-1999" (used for Era classification)
        record?: string;
      };
    };
  }
  ```
- **Automated Monthly Sync (`.github/workflows/sync-roster.yml`):**
  - Lightweight Python script (`scripts/sync_roster.py`) that resolves current hashes from `umamusume.json`, merges new characters/bios/3-sizes/secrets while preserving existing V1 `id`s, `emoji`s, and local `/public/trainees/` paths, and opens an auto-PR via `peter-evans/create-pull-request`.

---

## 3. Core UX Polish & Lightweight "Oshi Bio & Secrets" Modal
- **Server & Pool Filter Pills (Database & Sorter):**
  - Add filter pills: `All Umas (JP + Upcoming)` | `JP Playable` | `Global Server Only`.
- **Global Portrait Look Toggle (`Race Outfit` | `Casual Look`):**
  - Add a compact toggle pill in the Database & Roster headers allowing users to switch cards between Original Racewear and Casual Outfits (falling back to `raceImage` for NPCs where `casualImage` is `null`).
- **Dashboard Analysis Scope Toggle:**
  - Add a segmented pill toggle (`Top 10` | `Top 25` | `Top 50`) on the Dashboard so users can inspect how their core Top 10 favorites compare against their full Top 50.
- **Lightweight Oshi Bio & Secrets Modal (`src/components/modals/OshiBioModal.tsx`):**
  - Clicking the info/lore button on any trainee card opens a compact modal styled with a two-color gradient header (`linear-gradient(90deg, colors.primary 50%, colors.secondary 50%)`).
  - Features an in-modal **`Race Outfit` | `Casual`** portrait switcher (when `casualImage` is non-null), alongside her VA, Birthday, Height, **3-Sizes (`B · W · H`)**, Dormitory, Intro Quote, Ears/Tail quirk, and `"Did You Know?"` secrets.

---

## 4. The 4 Signature "Oshi Identity & Social" Features

### Feature A: Oshi Compatibility Sync ("Compare With My Roster")
- **Trigger:** When a user opens a friend's shared `?roster=` / `?share=` URL, `useRosterHydration` already holds both `localSavedSlots` (viewer's saved roster) and `slots` (friend's shared roster).
- **UI Entry Point:** Add a prominent **"💞 Compare With My Roster"** button inside the Shared Preview Banner (enabled whenever the viewer has ≥ 5 saved Oshis locally).
- **Compatibility Modal (`src/components/modals/CompatibilityModal.tsx`):**
  1. **Weighted Compatibility Score (0–100%):** Weighs Top 10 overlaps higher than Ranks 31–50, paired with a relationship tier title:
     - `85–100%`: *"Soulbound Co-Trainers 💍"*
     - `60–84%`: *"Ritto Dormitory Roommates 🏠"*
     - `35–59%`: *"Friendly Turf Rivals 🏇"*
     - `0–34%`: *"Zero Banner Competition (Safe to Share a Discord) 💎"*
  2. **Mutual Crowns:** Portrait row of trainees appearing in **both** players' Top 10.
  3. **Courtroom Hot Takes (Biggest Rank Disagreements):** Top 3 trainees present in both rosters with the largest `|rankA - rankB|` delta.
  4. **Archetype Clash:** Side-by-side comparison of both trainers' computed Archetype titles and dominant Running Styles.

### Feature B: "Oshi Wrapped" (Fandom DNA Bento Card)
- **Trigger:** **"✨ My Oshi Wrapped"** button on the Dashboard (unlocked when ≥ 10 Oshis are ranked).
- **Client-Side Fandom DNA Metrics (`src/utils/wrappedAnalyzer.ts`):**
  1. **Signature Aura Palette:** Extracts the `colors.primary` and `colors.secondary` hex values from the user's Top 5 Oshis to render a custom multi-stop ambient aura card and palette title.
  2. **Racing Era Affinity:** Reads `realHorse.active` years across the Top 15 to classify their taste (e.g., *"90s Golden Generation Romantic"*, *"2000s Heisei Classicist"*, *"2010s+ Reiwa Legend Hunter"*).
  3. **Tracen Dormitory & Height Extremes:** Ritto vs. Miho Dormitory percentage bar + shortest vs. tallest Oshi (`heightCm`).
  4. **Fandom Archetype & Mainstream vs. Underground Score:** Compares the user's Top 10 against `baseRarity`, `isPlayable`, and (when loaded from `/api/leaderboard`) the live Global Top 50 to award badges like *"Underground Gem Connoisseur"*, *"Future Scout"*, or *"Flagship Royalty Collector"*.
- **Export:** Includes a one-click **"Download Wrapped PNG"** button using `html-to-image`.

### Feature C: "Do You Actually Know Your Oshis?" (Timed Quiz + Speedrun Hall of Fame)
- **Trigger:** **"🎯 Oshi Knowledge Quiz"** button on the Dashboard / Sorter intro screen (requires ≥ 10 Oshis in roster to qualify for ranked speedruns).
- **Dynamic Question Generator (`src/utils/quizGenerator.ts`):**
  - Generates **5 randomized multiple-choice questions** drawn *exclusively* from the user's own Top 20 ranked Oshis (with 3 decoys also pulled from their roster), tagging each question with its `category`:
    - `secret`: Displays one string from `bio.secrets` -> *"Which of your Oshis does this describe?"*
    - `colors`: Displays two circular swatches (`colors.primary` & `colors.secondary`) -> *"Whose signature palette is this?"*
    - `quirk`: Displays `earsFact` or `tailFact`.
    - `quote`: Displays a snippet of `introQuote`.
    - `profile`: Tests `dormitory`, `birthday`, `heightCm`, or `measurements` (3-sizes).
- **Live Precision Timer & Results Screen (`src/components/modals/OshiQuizModal.tsx`):**
  - Tracks elapsed time in milliseconds (`elapsedMs`, displayed live as `00.0s`) from Question 1 render until Question 5 answer selection.
  - Results screen displays:
    - Final Score (`X / 5`) + Completion Time (`e.g. 9.42s`) + Personal Best comparison.
    - Agnes Digital reaction (`/chibis/AgnesDigitalChibi1-2.png`) & shareable verdict badge (*5/5 "Certified Oshi Connoisseur 🌸"*, *3–4/5 "Dedicated Trainer"*, *0–2/5 "Fake Fan Exposed 💀"*).
    - Inline **"Post to Global Quiz Hall of Fame"** input (optional Trainer Name, defaulting to `Trainer #XXXX`, paired with their #1 Oshi portrait badge) + *"Play Again"* button.

### Feature D: Global Community Hub — Oshi Poll, Fandom Census & Quiz Hall of Fame (Upstash Redis)
- **Backend Storage:** Upstash Redis (`@upstash/redis` via `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`).
- **Data Model (Zero Media, < 1 MB total):**
  - **1. Community Oshi Poll & Fandom Census Keys:**
    - `global_oshi_points` (`ZSET`): Weighted rank points across all submissions (Rank #1 = `50 pts`, Rank #2 = `49 pts`, ..., Rank #50 = `1 pt`).
    - `global_oshi_crowns` (`ZSET`): Total `#1 Oshi` crowns per trainee.
    - `global_oshi_picks` (`ZSET`): Total number of Top 50 rosters each trainee appears in (paired with `global_oshi_points` to compute **Average Rank when picked**).
    - `global_census_styles` (`HASH`): Counts dominant Running Style (`front`, `pace`, `late`, `end`) across all submitted rosters.
    - `global_census_dorms` (`HASH`): Accumulates weighted dormitory points (`Ritto`, `Miho`, `Other`).
    - `vote:{voterId}` (`STRING`/JSON): Stores each anonymous browser UUID's previous roster vote so re-submitting updates their vote idempotently without duplicate ballot stuffing.
    - `total_voters` (`COUNTER`): Tracks total participating trainers.
  - **2. Global Quiz Speedrun Hall of Fame Keys:**
    - `global_quiz_leaderboard` (`ZSET`): Ranked by composite score `(correctCount * 1_000_000) - Math.min(elapsedMs, 999_999)` so higher accuracy always ranks first and fastest completion time breaks ties.
    - `quiz_pb:{voterId}` (`STRING`/JSON): Stores `{ trainerName, topOshiId, correctCount, elapsedMs, compositeScore, updatedAt }` so a user's leaderboard entry only updates when they beat their Personal Best (or change their Trainer Name).
    - `global_quiz_stats` (`HASH`): Tracks `total_runs`, `perfect_runs`, and per-category accuracy (`secret`, `colors`, `quirk`, `quote`, `profile`) to compute the community's **Pass Rate** and **Hardest Question Category**.
- **API Endpoints (`src/app/api/leaderboard/route.ts`):**
  - `GET /api/leaderboard`: Returns:
    1. **Global Top 50 Oshis** (by weighted points) + **Top 10 Most Crowned #1 Oshis**.
    2. **Cult Classics vs. Crowd-Pleasers:** Top 5 *"Cult Classics"* (high average rank among voters who picked them, despite lower overall pick rate) vs. Top 5 *"Universal Crowd-Pleasers"* (highest % appearance across all rosters).
    3. **Most Wanted Unplayable / NPC Oshi:** Top `isPlayable: false` trainees ranked by community points.
    4. **Live Fandom Census:** Community Running Style breakdown (%) and **Ritto vs. Miho Dormitory Tug-of-War** (%).
    5. **Quiz Hall of Fame & Trivia Pulse:** Top 25 Quiz Speedrunners (`trainerName`, `topOshiId`, `correctCount`, `elapsedMs`), Global Perfect-Score Rate (%), and Hardest Quiz Category.
  - `POST /api/leaderboard`: Supports two action payloads:
    - `{ action: "vote_roster", voterId, rankedIds }`: Validates IDs against `trainees.json`, updates roster/census sorted sets idempotently.
    - `{ action: "submit_quiz", voterId, trainerName, topOshiId, correctCount, elapsedMs, categoryResults }`: Validates `correctCount` (`0..5`) and anti-cheat time floor (`elapsedMs >= 1500`), updates global quiz stats, and updates `global_quiz_leaderboard` if `compositeScore` beats the user's existing PB.
- **UI Integration (`CommunityLeaderboardModal.tsx` or Tab):**
  - Accessible from the header/Dashboard via **"🏆 Community Hub"**, featuring two clean sub-tabs:
    1. **Oshi Poll & Census:** Global Top 50, #1 Crowns, Cult Classics vs. Crowd-Pleasers, Most Wanted NPC Oshi, Dormitory Tug-of-War, Style Census, **"Your Mainstream vs. Underground Hipster Score"**, and **"Submit My Top 50 to Global Poll"** CTA.
    2. **Quiz Speedrun Hall of Fame:** Top 25 Fastest Oshi Connoisseurs (with their #1 Oshi avatar badge, score `5/5`, and time `08.42s`), Global Perfect-Score Rate, Hardest Question Category card, and a **"Take Quiz to Compete"** CTA.
