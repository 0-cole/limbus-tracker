import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Loader, ScrollText, Stamp } from 'lucide-react';
import pkg from '../../package.json';

function isNewerVersion(a, b) {
  const av = a.replace(/^v/, '').split('.').map(n => parseInt(n) || 0);
  const bv = b.replace(/^v/, '').split('.').map(n => parseInt(n) || 0);
  for (let i = 0; i < Math.max(av.length, bv.length); i++) {
    if ((av[i] || 0) > (bv[i] || 0)) return true;
    if ((av[i] || 0) < (bv[i] || 0)) return false;
  }
  return false;
}

function formatNotes(body) {
  if (!body) return [];
  return body
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
}

// Kenneth (Records Oversight) version log entries
// Keyed specifically to notable updates, bugs fixed, or features added
const KENNETH_SPECIFIC_MEMOS = {
  'v1.0.116': "Utility suite deployed. Added Tools hub with Shard Advisor (76 meta decks), Thread and EXP Luxcavation Planner, standalone Markov-chain Clash Calculator (fixed undefined paralysis variable), Enemy Weakness Counter Finder, Mirror Dungeon Tier IV and V E.G.O Gift Fusion reference, Season Rollover half-shard simulator, and local monochrome PNG Roster Card export. Added global Ctrl+K Command Palette and Drills daily deduction/skill quiz. Cleaned markdown backslashes in revision logs and tightened onboarding copy.",
  'v1.0.113': "Typography and visual architecture revised. Replaced condensed Brutall and Reflow Sans fonts with IBM Plex Sans and IBM Plex Mono to eliminate character crowding and missing glyphs. Replaced yellow accents, glowing alerts, and offset drop shadows with flat raw concrete slabs, 1px expansion-joint borders, and monochrome dark/light concrete palettes. Tightened interface copy across core views. Standardized all Records Oversight communications to direct administrative language.",
  'v1.0.112': "Brutalist visual pass applied. Solid 2px-3px borders enforced across cards, sidebar, inputs, and buttons. Main workspace set to a 32px blueprint grid with hard 5px zero-blur offset shadows and mechanical press snap. Pill corners removed outside avatars and status indicators. 16px curved frames restricted to modals.",
  'v1.0.111': "Interface typography standardized. Brutall assigned to display headings and Reflow Sans to body copy. Loud section headers replaced with understated lowercase labels across all views: main, decks, grinder, schedule, inventory, wishlist, identities, e.g.o, changelog, and settings.",
  'v1.0.110': "Resolved legacy Electron to Tauri v2 migration defect where taskbar pins reopened the retired Electron build. Added NSIS post-install hook (src-tauri/nsis/hooks.nsh) to clear LocalAppData/Programs/limbus-tracker, retarget desktop and taskbar shortcuts to limbus-tracker.exe, and auto-launch after silent updates. Added native Rust download_update streaming with live progress reporting.",
  'v1.0.109': "Removed generic template styling across the interface. Replaced Inter in Tailwind configuration with ExcelsiorSans and Limbus display fonts. Replaced border-l-4 accents with .dispatch-frame and .memo-frame containers. Audited titles, headers, and modals to remove excess em dashes. Prepared build pipeline for Tauri v2 Rust migration.",
  'v1.0.108': "Synced 192 identities and 116 E.G.O from LimbusDeck build data. Added Season 8 / Canto 10 identities: Haute Couture::Le Noir 3F Public Address Room Hong Lu and Haute Couture::Le Rouge King of Needleworks Heathcliff, with complete skill cards, coin counts, conditional variants, defense skills, and client status effects. Updated recordsIndex.json to 192 entries. Deployed Walpurgisnacht Advisory System across launch modal, dashboard countdown banner, native desktop notifications, and wishlist alerts. Updated active extraction banner.",
  'v1.0.107': "Full LimbusDeck dossier architecture integrated. Enriched 190 identities and 116 E.G.O with complete skill datasets and 1,444 game client status effects. Implemented LimbusDeck skill card UI with pre-roll badges, numbered gold coin chips, 7-tier bracket tag parsing, conditional variant cards, and interactive status tooltips. Rebuilt IdDetailsModal and EgoDetailsModal into 10-section dossiers featuring quick-jump navigation, EN/KO toggle, Lv 1-60 stat scalers, Hall of Records ranks, pool diagnostics, pre/post-uptie comparison lightbox, status glossaries, recommended teams, and a Markov-chain Clash Simulator. Added scoped Skill and Passive effect search with live match highlighting.",
  'v1.0.106': "Modified the Walpth Charge Grinder broadcast for rapid dismissal. Added top-bar Skip Ad control across all scenes, bound Escape, Spacebar, and Enter to jump to the finale, and added a close button. Default playback increased to 1.3x, compressing total runtime from 54 seconds to approximately 14.6 seconds with 0.35s transitions. Added 1.0x, 1.3x, and 2.0x speed toggles.",
  'v1.0.105': "Fixed updater asset selection defect affecting v1.0.84 and earlier builds. Removed redundant portable .exe target from GitHub Releases so older clients no longer download the portable binary instead of the NSIS Setup installer. Updated UpdateNotification to match /setup.*\\.exe$/i first. Configured download-update to spawn the silent installer detached and release the single-instance lock cleanly before exit.",
  'v1.0.104': "Corrected light-theme contrast regression on dark HUD containers. Insulated Mephistopheles dialogue bubbles (.mephi-bubble, .mephi-comms-text, .mephi-comms-tag) with explicit dark-surface and light-text rules across all seven themes. Applied matching contrast protection to Dante's Chrono Response toast (.dante-chrono-toast) and modal overlays (.angela-modal-card, .artful-modal-card).",
  'v1.0.103': "Resolved theme button selector bleed distorting rectangular mission cards into pill shapes and clipping text. Excluded .card-btn and button.glass-card containers from pill overrides and defined per-theme card geometries. Protected inline controls (.btn-inline) such as Mark Done and Reset Calendar. Replaced hardcoded text colors in DashboardPage and DailyCycleTracker with theme-adaptive typography. Increased contrast on the Active Cycle badge.",
  'v1.0.102': "Resolved dark-on-dark surface contrast failure in light themes by converting DailyCycleTracker cards to semantic surface tokens and mapping hardcoded dark utility classes in globals.css across DORFic, Frutiger Aero, Neo-Brutalism, and Vintage Editorial. Expanded architectural styling across all seven themes: DORFic topographic wireframes and amber fluid accents, Frutiger Aero sky-domes and glass docks, Dark Aero obsidian aurora meshes, Y2K perspective wireframe floors, Neo-Brutalism blueprint grids with 3.5px ink borders, Vintage Editorial broadsheet framing, and Dark Corporate Zen raked stone textures.",
  'v1.0.101': "Extracted all twelve official 333x503 Sinner Theater portraits from StoryTheater_EmployeeCard SpriteAtlas in resources.assets and bundled them locally under src/assets/sinners/ for ManagerAvatar with no external dependencies. Added local verified changelog fallback up to v1.0.101 and a raw.githubusercontent.com update route to bypass FortiGuard firewall interception of api.github.com.",
  'v1.0.100': "Expanded theme architecture beyond button styling across all seven palettes. Added sidebar architectural pillars and structural treatments: animated amber bubble column and glass block grids for DORFic, hydro-tube pillar and sky-dome backdrops for Frutiger Aero, cyan aurora beam for Dark Aero, holographic wireframe scanner for Y2K Futurism, 45-degree hazard stripe pillar and blueprint borders for Neo-Brutalism, fluted brass column and broadsheet grain for Vintage Editorial, and raked basalt monolith column for Dark Corporate Zen.",
  'v1.0.99': "Disabled electron-builder differential package blockmapping (differentialPackage: false). Purged .blockmap artifacts from release outputs so GitHub Releases ship direct standalone Windows .exe and NSIS installer binaries.",
  'v1.0.98': "Upgraded all seven aesthetic themes to full structural UI systems with dedicated typography (Space Grotesk, Orbitron, Playfair Display, Plus Jakarta Sans), button geometries, borders, and shadow rules across Frutiger Aero, DORFic, Dark Aero, Y2K Futurism, Neo-Brutalism, Vintage Editorial, and Dark Corporate Zen.",
  'v1.0.97': "Added seven visual themes to the console: Frutiger Aero, DORFic, Dark Aero (Mata Nero), Y2K Futurism / Cybercore, Neo-Brutalism, Vintage Editorial, and Dark Corporate Zen.",
  'v1.0.96': "Revised the Charge Grinder page and broadcast. Removed technical feature slides from the commercial. Replaced clipped sprite-sheet GIFs with clean 59-frame 256x256 dance and walk cycles running at 20-30 FPS. Replaced heavy VHS distortion with a restrained CRT pass. Set broadcast to auto-play on page entry. Replaced the post-broadcast landing view with an LCCB Department of Records terminal layout.",
  'v1.0.95': "Extended the Charge Grinder broadcast to 10 scenes paced at 10 to 12 seconds per beat. Extracted 8 animation cycles from the Tenna sprite sheet with uniform floor baselines and normalized canvas dimensions (82x160 to 132x160) to eliminate jitter. Expanded copy covering spline cursor motion, event sniping, clash struggle handling, Fluid Sac sanity recovery, team ordering, and 1920x1080/1280x720 support.",
  'v1.0.94': "Removed built-in Charge Grinder bot controls from Limbus Tracker. Repurposed the Charge Grinder page into a promotional CRT broadcast directing users to Walpth's official Charge-Grinder repository on GitHub, featuring Tenna audio, animated sprites, and direct repository links.",
  'v1.0.93': "Replaced placeholder numbered grey boxes (sel1.png through sel12.png) with all 12 full-color LCB Sinner portraits bundled under dist/assets/sinners/ with CDN fallback, sin color accents, and deployment badges.",
  'v1.0.92': "Removed the 1-sinner minimum selection requirement in ChargeGrinder; default selection is now zero with per-keyword team persistence in localStorage. Added numbered turn-order badges (#1-#12), sequence preview, Clear, Preset (1-6), and Save Team Order controls. Added WinDriver mouse-wheel scrolling (0x0800) for selectTeam, implemented selectSinnersOrder reset and sequence clicking, ported Abnormality check probability scanning (VeryHigh > High > Normal > Low), and added 1.5s E.G.O radial wheel long-press handling.",
  'v1.0.91': "Switched NSIS installer to silent one-click mode (oneClick: true, allowToChangeInstallationDirectory: false). Added custom installer.nsh with isUpdated guard to preserve Windows taskbar pins during updates. Changed asset paths from root /assets to relative ./assets so Sinner portraits, guide icon, and 24 keywordless E.G.O gifts load in packaged builds.",
  'v1.0.90': "Reconstructed the Charge-Grinder v3.5.3 visual layout. Added the 24-item Keywordless E.G.O Gifts Customization grid (6x4) with Roman numeral tiers and 3-stage Keep/Buy/Uptie cycling. Replaced text roster cells with Sinner portrait cards. Added the parchment Guide modal, side-by-side Prioritize and Avoid pack columns, Starlight Grace icons, 4-bar speed meter, 1920x1080 and 1280x720 scaling, and creator attribution for Walpth.",
  'v1.0.89': "Implemented full Charge-Grinder v3.5.3 feature parity. Built cubic spline mouse trajectories with Fitts velocity easing, Gaussian micro-jitter, 90ms/100ms hold timings, and active-window focus failsafe in WinDriver. Added Mirror Dungeon Hard Mode and Luxcavation (EXP/Thread) state machines, Enkephalin module auto-crafting, 0-second event routing, reward card priority (1-5), Tier 3/4 E.G.O gift fusion, 12-Sinner roster with E.G.O badges, Pack Priority/Avoid tags, Starlight Grace, Discord Webhook testing, and a live telemetry log view.",
  'v1.0.88': "Fixed SyntaxError at line 547 in the temporary installer cleanup routine. Restored missing Windows executable icon via rcedit and ensured NSIS preserves desktop and Start Menu shortcuts across updates. Replaced heavy catalog card CSS with lightweight matte surfaces to reduce GPU overhead. Added four palettes: Creamy Keycap, Spotifast Velvet Obsidian, Mocha & Roasted Coffee, and Nord Frost Slate.",
  'v1.0.87': "Built local extraction pipeline reading Limbus Company game client files (EN_Personalities, EN_Skills, EN_Egos, EN_Passives) to index 191 identities with official IDs, skill text, and Uptie IV coin data. Added the /mirror-grinder Charge Grinder Hub with Gaussian input timing (90ms +/- 25ms) and automatic pause on focus loss.",
  'v1.0.86': "Replaced loose substring matching in the identity search bar with strict tokenized matching. Suppressed single-character noise against backend metadata tags and eliminated cross-index query collisions.",
  'v1.0.85': "Removed the 10-second background auto-sync daemon that overwrote newer local saves with stale cloud snapshots. Local changes now autosave immediately to disk, while cloud sync operates manually via Upload to Cloud and Load from Cloud. App startup still resolves the newest save between local and cloud. Fixed Reset All Data by invoking wipeCloudSave() prior to reload. Updated active extraction banner to Haute Couture Don Quixote and Rodion (through October 15).",
  'v1.0.84': "Rebuilt Deck Builder in a two-column LimbusDeck layout with a 380px tactical sidebar, seven Keyword Deck pills, My Pool Only filter, squad export, and 12 canonical Sinner slots. Removed the Auto-Fill button. Added Affiliation tagging and filtering across 30+ syndicates, Wings, and fixer associations (Fingers, Zwei, Blade Lineage, Kurokumo, Shi, Cinq, Seven, Liu, Dieci, Devyat', Öufi, W/R/K/T/N Corp, La Manchaland, Heishou, Dawn, Full-Stop, Molar, MultiCrack, Pequod, Edgar Family). Added SVG Synergy Constellation Map, Keyword Coverage bars, Faction Synergies, Sin/Damage balance, and Resonance meters with A-Reson (4+) indicators.",
  'v1.0.83': "Expanded Tactical Intelligence across all 187 identities. Hand-curated 25 high-complexity identity dossiers with exact trigger formulas and combat warnings (including N Sinclair negative SP, N Faust Whistles, R Ishmael 10-Charge Mind Whip, R Heathcliff ammo economy, W Don 10-Charge Rip Space, K Hong Lu 5-Ampule lethal threshold, Spicebush Yi Sang Sinking Deluge, Magic Bullet Outis 7th bullet friendly fire, Dieci Rodion discard shields, T Corp Don Time Moratorium, and La Manchaland Don Bloodfeast). Added automated detection for minus-coin kits, limited ammo, discard loops, self-damage, Tails Max clash values, and Critical Combat Warning banners.",
  'v1.0.82': "Deployed Universal Tactical Intelligence Engine for all 187 identities, adding archetype badges, core combat metrics (HP, Speed, Defense, Max Clash), 3-step rotations, and mechanic definitions (Pulsation, Changing Room, Full Makeover, Grace of the Prescript, Furioso-Replica, Dullahan, Coffin, Swordplay of the Homeland, To Claim Their Bones, Time Moratorium, Pointillism). Launched the /deckbuilder page supporting 12-Sinner Frontline/Support squads, 7 keyword filters, Auto-Fill with My Pool Only toggle, real-time Sin Resonance gauges, Slash/Pierce/Blunt balance, faction synergies, and persistent presets.",
  'v1.0.81': "Added inline arithmetic input to Sinner Egoshard inventory fields (e.g., 18+4, 50-10) with live preview and a 1,500-shard safety clamp. Removed artificial crate counter caps from Inventory and Quick Log. Added a Random (Non-Nominable) Crates tab to Quick Log. Anchored Weekly Calendar Overview strictly to local calendar date with a manual Reset Calendar control. Added startup cleanup in the main process to remove leftover temporary installer files.",
  'v1.0.80': "Added Battle Pass Level 1-120 milestone awareness to the grind roadmap, clamping projected daily choice crate income to zero until Level 121+ (EX levels) and displaying Pass Lv. X/120 progress indicators. Overhauled multi-device cloud sync to block silent background overwrites and launch a real-time Conflict Resolution console comparing device names, timestamps, pace modes, and daily progress across WebSocket channels.",
  'v1.0.79': "Locked Mephistopheles perimeter velocity to 75 pixels per second across all page lengths. Removed mount-scale animations and layout-thrashing triggers from the 185-card identity grid. Recalibrated Season 8: Punctum duration to ~260 days (37 weeks). Decoupled Quick Log Mirror Dungeon and Daily Mission entries from automatic crate injection and ensured logs clear at the daily reset boundary. Added Battle Pass Level and EXP controls to the dashboard alongside a one-time Season 8 Level 1 reset notice.",
  'v1.0.78': "Optimized catalog rendering to eliminate scroll stutter. Added idle background Image Preloader, asynchronous image decoding, CSS content-visibility: auto, and memoized skill/keyword lookups across 185 cards. Removed nested scroll conflicts and Framer Motion layout thrashing. Added grip-handle drag-and-drop and direct numeric rank editing to the Wishlist. Fixed delayed border track resizing on search.",
  'v1.0.77': "Added strict priority ordering to the Wishlist with Move Up/Down controls, numbered rank badges, and cascading shard allocation so shards are no longer double-counted across multiple targets for the same Sinner. Fixed extraction banner parser to display Season 8 Haute Couture Ishmael and Ryōshū rather than the Season 7 table header. Added a one-time Season 8 50% shard/crate rollover notice.",
  'v1.0.76': "Calibrated roadmap calculator for Season 8: Punctum with ~120-day fallback pacing after Season 7 expiry. Added Season badges to identity records and stamped Walpurgisnacht and Season 7 Dispenser locks on the Wishlist. Indexed Haute Couture Ryōshū and Ishmael identities alongside Hollow Faust and Meursault E.G.O. Replaced per-frame border track polling with a ResizeObserver.",
  'v1.0.75': "Clamped roadmap scheduling against the season maintenance cutoff so remaining pre-maintenance hours no longer generate a phantom extra calendar day. Marked the final day with a Season Finale indicator and displayed exact shard shortfalls for targets unreachable before cutoff.",
  'v1.0.74': "Removed double-counting of already-logged daily runs and crates in Day 1 roadmap simulations. Projections now compute strictly from remaining inventory and uncompleted daily allowance.",
  'v1.0.73': "Added Dieci Association Indigo and Cinq Association Rose Gold facility themes. Expunged a corrupted unindexed dossier entry from the archive under Protocol 0x564F4944.",
  'v1.0.72': "Restored missing isAfterResetToday reference that halted dashboard rendering and triggered onboarding fallback. Recovered local and cloud inventory records without data loss.",
  'v1.0.71': "Separated daily reset tracking into explicit Pre-Reset (12:00 AM - 5:00 PM) and Post-Reset (5:00 PM - midnight) windows and flushed expired logs during cloud sync so prior-day Mirror Dungeon entries do not reappear. Added HUD indicator when existing inventory crates suffice to craft a target on Day 1.",
  'v1.0.70': "Changed GitHub API release polling from 20-second intervals to 10-minute intervals to prevent HTTP 403 rate limiting. Added offline local changelog fallback cache and a direct browser link to GitHub Releases.",
  'v1.0.69': "Connected daily and weekly Battle Pass crate earnings to the automatic target-shard converter alongside Mirror Dungeon runs. Added an inventory crate counter to the milestone HUD and cleared stale uncounted crate balances.",
  'v1.0.68': "Enforced single-instance application lock in the Electron main process. Launching a second instance now triggers an advisory dialog with options to focus the existing window or restart cleanly.",
  'v1.0.67': "Removed rigid 1152px max-width constraints for 1440p displays. Placed Math Settings and Target Calculations side-by-side, expanded Daily Cycle Tracker to full width, and adapted mission grids and the Burnout Meter for vertical portrait monitors.",
  'v1.0.66': "Added six faction themes: T Corp Bronze, K Corp Emerald, Liu Blaze, Zwei Shield, Seven Olive, and Black Silence Onyx. Bound the LT emblem, Settings icon, and Mephistopheles dashed perimeter track to active theme accent variables.",
  'v1.0.65': "Restored missing weekly progress reference in the grind roadmap calculator that caused dashboard calculation errors.",
  'v1.0.64': "Wired facility theme variables and Compact Density mode into active layout styles. Fixed executive portrait framing to prevent top-edge head clipping. Enabled cloud synchronization for custom Manager call-signs and profile settings.",
  'v1.0.63': "Split Weekly Missions into five individual task cards with per-milestone Battle Pass EXP tracking. Linked module assembly to automatic Enkephalin balance deduction.",
  'v1.0.62': "Built System Calibration Console featuring custom Manager call-signs, avatar cropping, audio comms volume controls, and six initial Project Moon facility themes.",
  'v1.0.61': "Updated Luxcavation module accounting. Thread Luxcavation fixed at 2 modules; EXP Luxcavation now toggles between 2 and 3 modules based on stage tier.",
  'v1.0.60': "Implemented retrospective offline Enkephalin regeneration across all 300 manager level caps on login. Fixed cloud synchronization logic to prevent duplicate Mirror Dungeon run entries across devices.",
  'v1.0.59': "Attached local high-resolution portraits across catalog records and indexed archived legacy dossiers from external Wings, Library floors, and discontinued facilities into secondary lookup tables.",
  'v1.0.58': "Trimmed trailing silence from intercom audio loops to eliminate restart hitching. Removed visible seam lines and smoothed transition damping on sliding interface panels.",
  'v1.0.57': "Balanced display frequency scaling, removed CRT static artifacts, and stabilized terminal border alignment.",
  'v1.0.56': "Recalibrated Mephistopheles intercom audio receiver and stabilized the visual frame buffer against display flicker.",
  'v1.0.55': "Locked viewport bounds to prevent detached window rendering anomalies and stabilized text synthesizer audio pacing.",
  'v1.0.54': "Quarantined and purged a corrupted archive record that triggered display rendering failures during search.",
  'v1.0.53': "Patched server reset cycle and synchronization timing. Additional cross-referenced anomaly records remain indexed in the directory.",
  'v1.0.52': "Updated server cycle boundary handling and cloud synchronization logic. Archived supplemental field dossiers in the index.",
  'v1.0.51': "Tightened search index filters so standard personnel queries such as 'wild hunt' resolve cleanly to canonical identities without anomaly collisions.",
  'v1.0.50': "Defined missing missed-days variable in the contingency ledger to resolve dashboard crash.",
  'v1.0.49': "Added clock-winding interaction, Konami code Second Trumpet alarm trigger, and legacy L Corp ALEPH catalog search hooks.",
  'v1.0.48': "Standardized Sinner shard keys across the database. Added direct Crate Cracking controls with custom shard roll overrides and automatic Mirror Dungeon crate-to-shard conversion.",
  'v1.0.47': "Fixed Sinner dialogue bubbles flashing at top-left coordinates on spawn. Clamped off-screen dialogue bubbles to the bottom viewport edge during scroll.",
  'v1.0.46': "Anchored Mephistopheles perimeter track to visible client width so the bus stays inside viewport bounds across display resolutions and Windows DPI scaling.",
  'v1.0.45': "Reduced Mephistopheles perimeter track margin to 18 pixels and added curved corner banking to the bus steering animation.",
  'v1.0.44': "Fixed roadmap ledger calculation so Battle Pass crates earned from completed daily and weekly missions reduce remaining Mirror Dungeon requirements instead of inflating them.",
  'v1.0.43': "Extended Mephistopheles border track across full scrollable document height. Added horn input throttle to prevent audio stream lockups and expanded Sinner intercom dialogue lines.",
  'v1.0.42': "Doubled Mephistopheles chassis scale on the perimeter track and dynamically anchored Sinner speech bubbles to avoid top-edge clipping.",
  'v1.0.41': "Deployed Mephistopheles animated perimeter track around the terminal viewport with interactive horn and periodic Sinner intercom dialogue.",
  'v1.0.40': "Added supplemental easter egg dossiers and interactive Sinner maintenance triggers.",
  'v1.0.39': "Updated daily schedule logic so Mirror Dungeon runs logged before the 5:00 PM reset satisfy that day's quota without scheduling a duplicate run.",
  'v1.0.38': "Set automatic GitHub release polling to a 20-second interval.",
  'v1.0.37': "Added red visual alert banner when cloud synchronization packets fail.",
  'v1.0.36': "Clarified cloud sync status messaging when local and remote saves are already identical.",
  'v1.0.35': "Added 15-second periodic synchronization for Mirror Dungeon logs.",
  'v1.0.34': "Deployed centralized user account database with authentication and password reset support.",
  'v1.0.33': "Added Enkephalin overflow logging prompt and formatted bonus run counters on the roadmap.",
  'v1.0.32': "Added restricted Vergilius lookup response in the Sinner manifest search.",
  'v1.0.31': "Fixed Quick Log checkbox auto-checking prematurely prior to dungeon completion.",
  'v1.0.30': "Added ASAP Mode to schedule active Mirror Dungeon grinding ahead of passive weekly income.",
  'v1.0.29': "Imported initial personal preset dataset and indexed 400 identity records.",
};

const DEFAULT_KENNETH_MEMOS = [
  "Revision logged. Review updated parameters and resume scheduled operations.",
  "Record certified. Discrepancies will be flagged during routine audit.",
  "Patch verified and committed to local archive. No further action required.",
  "Transmission indexed. Cross-referenced against Mephistopheles telemetry.",
  "Entry filed under Records Oversight. Maintain standard daily quotas.",
  "Update registered. Retain current operating procedures until next directive.",
];

function getKennethMemo(tag, body, idx) {
  const memoMatch = body?.match(/<!--KENNETH_MEMO:([\s\S]*?)-->/);
  if (memoMatch && memoMatch[1]?.trim()) {
    return memoMatch[1].trim();
  }
  const cleanTag = (tag || '').trim();
  if (KENNETH_SPECIFIC_MEMOS[cleanTag]) {
    return KENNETH_SPECIFIC_MEMOS[cleanTag];
  }
  const lowerBody = (body || '').toLowerCase();
  if (lowerBody.includes('sync') || lowerBody.includes('cloud')) {
    return "Cloud state reconciled. Verify connection status if local counts diverge.";
  }
  if (lowerBody.includes('mirror dungeon') || lowerBody.includes('hard mode')) {
    return "Mirror Dungeon revision logged. Quota calculations updated accordingly.";
  }
  if (lowerBody.includes('crate') || lowerBody.includes('shard')) {
    return "Shard and crate accounting adjusted. All balances verified against ledger.";
  }
  return DEFAULT_KENNETH_MEMOS[idx % DEFAULT_KENNETH_MEMOS.length];
}

export default function ChangelogPage() {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentVer, setCurrentVer] = useState(pkg.version || '1.0.0');

  useEffect(() => {
    if (window.electronAPI?.getAppVersion) {
      window.electronAPI.getAppVersion().then(ver => { if (ver) setCurrentVer(ver); });
    }
  }, []);

  useEffect(() => {
    const fetchReleases = async () => {
      try {
        const res = await fetch('https://api.github.com/repos/0-cole/limbus-tracker/releases?per_page=20', {
          headers: { 'Accept': 'application/vnd.github.v3+json' }
        });
        if (res.ok) {
          const data = await res.json();
          setReleases(data);
          try {
            localStorage.setItem('limbus_cached_changelog', JSON.stringify(data));
          } catch (e) {}
          setError(null);
          return;
        }
        throw new Error(`GitHub API error: ${res.status}`);
      } catch (e) {
        // Fallback: build release cards from verified Kenneth logs + cached releases
        const fallbackReleases = Object.keys(KENNETH_SPECIFIC_MEMOS).map((tag, idx) => ({
          id: `memo_${tag}`,
          tag_name: tag,
          name: `${tag} - Operational Log`,
          body: KENNETH_SPECIFIC_MEMOS[tag],
          published_at: null,
          isOfflineFallback: true,
          html_url: `https://github.com/0-cole/limbus-tracker/releases/tag/${tag}`
        }));

        try {
          const cached = localStorage.getItem('limbus_cached_changelog');
          if (cached) {
            const cachedList = JSON.parse(cached);
            if (Array.isArray(cachedList) && cachedList.length > 0) {
              const knownTags = new Set(fallbackReleases.map(m => m.tag_name));
              for (const rel of cachedList) {
                if (rel?.tag_name && !knownTags.has(rel.tag_name)) {
                  fallbackReleases.push(rel);
                }
              }
            }
          }
        } catch (err) {}

        // Sort descending by semantic version number
        fallbackReleases.sort((a, b) => {
          const parseV = (v) => (v || '').replace(/^v/, '').split('.').map(n => parseInt(n) || 0);
          const va = parseV(a.tag_name);
          const vb = parseV(b.tag_name);
          for (let i = 0; i < Math.max(va.length, vb.length); i++) {
            if ((va[i] || 0) > (vb[i] || 0)) return -1;
            if ((va[i] || 0) < (vb[i] || 0)) return 1;
          }
          return 0;
        });

        setReleases(fallbackReleases);
        setError('Network Restricted — Local Archive Active');
      } finally {
        setLoading(false);
      }
    };
    fetchReleases();
  }, []);

  return (
    <div className="p-8 pb-32 max-w-3xl mx-auto">

      {/* Records Oversight Header */}
      <div className="mb-8 border-b-2 border-[#c9a84c]/40 pb-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-lg bg-[#c9a84c]/10 border border-[#c9a84c]/30 flex items-center justify-center flex-shrink-0 mt-1">
            <ScrollText size={28} className="text-[#c9a84c]" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-black uppercase tracking-[0.3em] text-[#c9a84c]/60 mb-0.5">
              LIMBUS COMPANY | RECORDS OVERSIGHT
            </div>
            <h1 className="text-4xl font-bold font-limbus lowercase text-[#c9a84c]">
              changelog
            </h1>
            <div className="mt-2 text-xs text-gray-500 font-mono leading-relaxed memo-frame">
              <span className="text-[#c9a84c]/70 font-bold">From:</span> Kenneth, Records Oversight<br />
              <span className="text-[#c9a84c]/70 font-bold">To:</span> Manager Dante, Mephistopheles Terminal<br />
              <span className="text-[#c9a84c]/70 font-bold">Subject:</span> Revision Logs and System Directives<br />
              <span className="text-gray-400 italic mt-1 block font-serif">
                "All revisions recorded. Review changes and resume operations."
              </span>
            </div>
          </div>
          <div className="text-right text-[10px] text-gray-600 font-mono flex-shrink-0">
            <div className="text-gray-500">Active Build</div>
            <div className="text-[#c9a84c] font-black text-sm">v{currentVer}</div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-24 text-gray-500 gap-3">
          <Loader size={20} className="animate-spin" />
          <span className="font-mono text-sm">Retrieving records.</span>
        </div>
      )}

      {error && !loading && (
        <div className="mb-6 p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div>
            <div className="text-amber-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <span>GitHub API Unavailable ({error})</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Showing verified local revision logs.
            </p>
          </div>
          <button
            onClick={() => {
              const url = 'https://github.com/0-cole/limbus-tracker/releases';
              window.electronAPI?.openExternalUrl(url) || window.open(url, '_blank');
            }}
            className="px-3 py-1.5 bg-[#c9a84c] hover:bg-[#d8b85c] text-black font-bold text-xs rounded transition-colors whitespace-nowrap shadow-sm"
          >
            Open GitHub Releases
          </button>
        </div>
      )}

      {!loading && releases.length > 0 && (
        <div className="space-y-5">
          {releases.map((release, idx) => {
            const tag = release.tag_name || '';
            const isCurrentVersion = tag.replace(/^v/, '') === currentVer.replace(/^v/, '');
            const isNewer = isNewerVersion(tag, currentVer);
            const lines = formatNotes(release.body);
            const date = release.published_at ? new Date(release.published_at).toLocaleDateString('en-US', {
              year: 'numeric', month: 'long', day: 'numeric'
            }) : 'Unknown date';
            const transmissionNote = getKennethMemo(tag, release.body, idx);

            return (
              <motion.div
                key={release.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`bg-[#0d0d0d] border rounded-xl overflow-hidden ${
                  isCurrentVersion
                    ? 'border-[#c9a84c]/60 shadow-[0_0_20px_rgba(201,168,76,0.08)]'
                    : isNewer
                    ? 'border-[#22c55e]/40'
                    : 'border-[#222]'
                }`}
              >
                {/* Memo Header */}
                <div className={`px-5 py-4 border-b flex items-start justify-between gap-4 ${
                  isCurrentVersion ? 'border-[#c9a84c]/20 bg-[#c9a84c]/4' : 'border-[#1a1a1a]'
                }`}>
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-black uppercase tracking-[0.25em] text-gray-600 mb-1">
                      RECORDS OVERSIGHT — LOG
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-black text-lg ${isCurrentVersion ? 'text-[#c9a84c]' : isNewer ? 'text-[#22c55e]' : 'text-white'}`}>
                        {release.name || tag}
                      </span>
                      {isCurrentVersion && (
                        <span className="flex items-center gap-1 text-[10px] bg-[#c9a84c] text-black font-bold px-2 py-0.5 rounded">
                          <CheckCircle size={10} /> Active Installation
                        </span>
                      )}
                      {isNewer && (
                        <span className="text-[10px] bg-[#22c55e]/15 text-[#22c55e] font-bold px-2 py-0.5 rounded border border-[#22c55e]/30">
                          Update Available
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-600 mt-0.5 font-mono">
                      Transmission ID: <span className="text-gray-500">{tag}</span>
                      <span className="mx-2 text-gray-700">·</span>
                      Filed: <span className="text-gray-500">{date}</span>
                    </div>
                  </div>

                  {isCurrentVersion && (
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 rounded-lg bg-[#c9a84c]/10 border border-[#c9a84c]/30 flex items-center justify-center">
                        <Stamp size={18} className="text-[#c9a84c]/70" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Kenneth Oversight Note */}
                <div className="mx-5 mt-4 p-3 rounded-lg bg-[#14120c] border border-[#c9a84c]/30 shadow-inner flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#c9a84c]/15 text-[#c9a84c] flex items-center justify-center text-xs font-mono font-bold flex-shrink-0 mt-0.5">
                    K
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#c9a84c] font-mono flex items-center gap-1.5">
                      <span>Overseer Kenneth — Note</span>
                    </div>
                    <p className="text-xs text-amber-100/90 italic font-mono mt-0.5 leading-relaxed">
                      "{transmissionNote}"
                    </p>
                  </div>
                </div>

                {/* Release body */}
                <div className="px-5 py-4">
                  {lines.length === 0 ? (
                    <p className="text-gray-600 text-sm italic font-mono">[ No notes recorded. ]</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {lines.map((line, i) => {
                        const isBullet = line.startsWith('-') || line.startsWith('*');
                        const isHeading = line.startsWith('#');
                        const text = isBullet ? line.slice(1).trim() : line.replace(/^#+\s*/, '');

                        if (isHeading) {
                          return (
                            <li key={i} className="text-[#c9a84c]/80 font-bold text-[10px] uppercase tracking-widest mt-4 mb-1 first:mt-0 font-mono flex items-center gap-2">
                              <span className="h-px flex-1 bg-[#c9a84c]/15" />
                              {text}
                              <span className="h-px flex-1 bg-[#c9a84c]/15" />
                            </li>
                          );
                        }
                        return (
                          <li key={i} className={`text-sm flex gap-2 ${isBullet ? 'text-gray-300' : 'text-gray-500'}`}>
                            {isBullet && <span className="text-[#c9a84c]/60 flex-shrink-0 mt-0.5 font-mono">›</span>}
                            <span dangerouslySetInnerHTML={{
                              __html: text
                                .replace(/\\+`/g, '`')
                                .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 bg-[var(--bg-recess)] border border-limbus-border font-mono text-xs text-limbus-text">$1</code>')
                                .replace(/\\([_*[\]()~>#+-=|{}.!])/g, '$1')
                                .replace(/\*\*(.+?)\*\*/g, '<strong class="text-limbus-text">$1</strong>')
                            }} />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
