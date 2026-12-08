import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Compass,
  Calculator,
  Swords,
  Crosshair,
  FlaskConical,
  RefreshCw,
  Download,
  Copy,
  Check,
  Plus,
  Search
} from 'lucide-react';
import { useStore } from '../stores/useStore.js';
import sinnersData from '../data/sinners.json';
import {
  recommendedParties,
  solveClash,
  SINS,
  ATTACK_TYPES
} from '../utils/limbusDeckEngine.js';
import { getOwnedShards } from '../utils/limbusCalculator.js';
import {
  MD_FUSION_RECIPES,
  calcExpRequired,
  calcUpgradeCost,
  EXP_LUX_STAGES,
  THREAD_LUX_MODES
} from '../data/mdFusionRecipes.js';

const TABS = [
  { id: 'advisor', label: 'Shard Advisor', icon: Compass },
  { id: 'planner', label: 'Thread & EXP', icon: Calculator },
  { id: 'clash', label: 'Clash Calc', icon: Swords },
  { id: 'counters', label: 'Counters', icon: Crosshair },
  { id: 'fusions', label: 'MD Fusions', icon: FlaskConical },
  { id: 'rollover', label: 'Rollover & Card', icon: RefreshCw }
];

export default function ToolsPage() {
  const {
    identitiesData = [],
    egosData = [],
    acquiredIds = new Set(),
    acquiredEgos = new Set(),
    wantList = new Set(),
    toggleWantList,
    inventory = {},
    bpState = {},
    managerProfile = {},
    decks = []
  } = useStore();

  const [activeTab, setActiveTab] = useState('advisor');

  const playableIds = useMemo(
    () => identitiesData.filter(id => !id.isDummy),
    [identitiesData]
  );

  // =========================================================================
  // TAB 1: SHARD ADVISOR ("WHO TO SHARD NEXT")
  // =========================================================================
  const advisorData = useMemo(() => {
    const byLdId = new Map();
    for (const id of playableIds) {
      if (id.ldId) byLdId.set(id.ldId, id);
    }

    const isOwned = (ldId) => {
      const id = byLdId.get(ldId);
      if (!id) return false;
      if (id.rarity === 1) return true;
      return acquiredIds.has(id.name);
    };

    const readyTeams = [];
    const oneShortTeams = [];
    const candidateMap = new Map();

    for (const party of recommendedParties || []) {
      const members = party.members || [];
      const total = members.length;
      if (total === 0) continue;

      const missing = [];
      for (const m of members) {
        if (!isOwned(m.identityId)) {
          const idObj = byLdId.get(m.identityId);
          if (idObj) missing.push(idObj);
        }
      }

      if (missing.length === 0) {
        readyTeams.push(party);
      } else if (missing.length === 1) {
        oneShortTeams.push({ party, missing: missing[0] });
      }

      for (const mId of missing) {
        const entry = candidateMap.get(mId.name) || {
          identity: mId,
          unlocksComplete: 0,
          unlocksOneShort: 0,
          totalDecks: 0
        };
        entry.totalDecks += 1;
        if (missing.length === 1) entry.unlocksComplete += 1;
        else if (missing.length === 2) entry.unlocksOneShort += 1;
        candidateMap.set(mId.name, entry);
      }
    }

    const recommendations = Array.from(candidateMap.values())
      .sort((a, b) =>
        (b.unlocksComplete - a.unlocksComplete) ||
        (b.unlocksOneShort - a.unlocksOneShort) ||
        (b.totalDecks - a.totalDecks)
      )
      .slice(0, 24);

    return { readyTeams, oneShortTeams, recommendations };
  }, [playableIds, acquiredIds]);

  // =========================================================================
  // TAB 2: THREAD & EXP LUXCAVATION PLANNER
  // =========================================================================
  const [plannerMode, setPlannerMode] = useState('single'); // 'single' | 'wishlist'
  const [plannerType, setPlannerType] = useState('id'); // 'id' | 'ego'
  const [plannerRarity, setPlannerRarity] = useState(3);
  const [plannerGrade, setPlannerGrade] = useState('HE');
  const [fromLevel, setFromLevel] = useState(1);
  const [toLevel, setToLevel] = useState(55);
  const [fromTier, setFromTier] = useState(1);
  const [toTier, setToTier] = useState(4);
  const [expStageId, setExpStageId] = useState('stage6');
  const [useSkipExp, setUseSkipExp] = useState(false);
  const [threadModeId, setThreadModeId] = useState('daily_bonus');

  const plannerSummary = useMemo(() => {
    let totalExp = 0;
    let totalThread = 0;
    let totalShards = 0;
    let itemCount = 1;

    if (plannerMode === 'wishlist') {
      const items = [...wantList]
        .map(name => playableIds.find(i => i.name === name) || egosData.find(e => e.name === name))
        .filter(Boolean);
      itemCount = items.length;
      for (const item of items) {
        const isEgo = Boolean(item.grade);
        if (!isEgo) {
          totalExp += calcExpRequired(fromLevel, toLevel);
        }
        const cost = calcUpgradeCost({
          type: isEgo ? 'ego' : 'id',
          rarity: item.rarity || 3,
          grade: item.grade || 'HE',
          fromTier,
          toTier
        });
        totalThread += cost.thread;
        totalShards += cost.shards;
      }
    } else {
      if (plannerType === 'id') {
        totalExp = calcExpRequired(fromLevel, toLevel);
      }
      const cost = calcUpgradeCost({
        type: plannerType,
        rarity: plannerRarity,
        grade: plannerGrade,
        fromTier,
        toTier
      });
      totalThread = cost.thread;
      totalShards = cost.shards;
    }

    const stage = EXP_LUX_STAGES.find(s => s.id === expStageId) || EXP_LUX_STAGES[2];
    const expPerClear = useSkipExp ? stage.skipExp : stage.manualExp;
    const expModPerClear = useSkipExp ? stage.skipMod : stage.manualMod;
    const expClears = totalExp > 0 ? Math.ceil(totalExp / expPerClear) : 0;
    const expModules = expClears * expModPerClear;

    const tMode = THREAD_LUX_MODES.find(m => m.id === threadModeId) || THREAD_LUX_MODES[0];
    const threadClears = totalThread > 0 ? Math.ceil(totalThread / tMode.threadPerRun) : 0;
    const threadModules = threadClears * tMode.modPerRun;

    return {
      itemCount,
      totalExp,
      ticketsIV: Math.ceil(totalExp / 3000),
      ticketsIII: Math.ceil(totalExp / 1000),
      totalThread,
      totalShards,
      expClears,
      expModules,
      threadClears,
      threadModules,
      totalModules: expModules + threadModules
    };
  }, [plannerMode, plannerType, plannerRarity, plannerGrade, fromLevel, toLevel, fromTier, toTier, expStageId, useSkipExp, threadModeId, wantList, playableIds, egosData]);

  // =========================================================================
  // TAB 3: STANDALONE CLASH CALCULATOR (EXACT MARKOV DP)
  // =========================================================================
  const [selectedClashId, setSelectedClashId] = useState('');
  const [sideA, setSideA] = useState({
    basePower: 4,
    coinPower: 4,
    coinCount: 3,
    sanity: 45,
    offenseLevel: 55,
    paralysis: 0,
    clashMod: 0
  });
  const [sideB, setSideB] = useState({
    basePower: 5,
    coinPower: 3,
    coinCount: 3,
    sanity: 0,
    offenseLevel: 55,
    paralysis: 0,
    clashMod: 0
  });

  const selectedClashIdentity = useMemo(
    () => playableIds.find(i => i.name === selectedClashId) || null,
    [playableIds, selectedClashId]
  );

  const loadSkillIntoSideA = (sk) => {
    if (!sk) return;
    setSideA(prev => ({
      ...prev,
      basePower: Number(sk.basePower ?? 4),
      coinPower: Number(sk.coinPower ?? 3),
      coinCount: Number(sk.coinCount ?? sk.coins ?? 2),
      offenseLevel: 55 + Number(sk.offenseLevel ?? 0)
    }));
  };

  const clashResult = useMemo(() => {
    try {
      return solveClash(
        {
          basePower: sideA.basePower,
          coinPower: sideA.coinPower,
          coinCount: sideA.coinCount,
          sanity: sideA.sanity,
          offenseLevel: sideA.offenseLevel,
          paralysis: sideA.paralysis,
          mods: { base: 0, coin: 0, final: 0, clash: sideA.clashMod }
        },
        {
          basePower: sideB.basePower,
          coinPower: sideB.coinPower,
          coinCount: sideB.coinCount,
          sanity: sideB.sanity,
          offenseLevel: sideB.offenseLevel,
          paralysis: sideB.paralysis,
          mods: { base: 0, coin: 0, final: 0, clash: sideB.clashMod }
        }
      );
    } catch {
      return null;
    }
  }, [sideA, sideB]);

  // =========================================================================
  // TAB 4: ENEMY WEAKNESS COUNTER FINDER
  // =========================================================================
  const [weakPhys, setWeakPhys] = useState('pierce');
  const [weakSin, setWeakSin] = useState('pride');
  const [countersOwnedOnly, setCountersOwnedOnly] = useState(false);

  const counterResults = useMemo(() => {
    const rows = [];
    for (const id of playableIds) {
      if (countersOwnedOnly && id.rarity > 1 && !acquiredIds.has(id.name)) continue;
      const skills = id.ldSkills || id.skills || [];
      let bestScore = 0;
      let bestMult = 1;
      let bestSkill = null;
      let matchingCount = 0;

      skills.forEach((sk, idx) => {
        const atk = (sk.attackType || sk.type || '').toLowerCase();
        const sin = (sk.sin || sk.affinity || '').toLowerCase();
        const pMult = atk === weakPhys ? 2.0 : 1.0;
        const sMult = sin === weakSin ? 2.0 : 1.0;
        const mult = pMult * sMult;
        if (mult > 1) matchingCount += [3, 2, 1][idx] || 1;

        const base = Number(sk.basePower ?? 4);
        const cp = Number(sk.coinPower ?? 2);
        const coins = Number(sk.coinCount ?? sk.coins ?? 1);
        const maxRoll = Math.max(1, base + Math.max(0, cp) * coins);
        const effective = maxRoll * coins * mult;
        if (effective > bestScore) {
          bestScore = effective;
          bestMult = mult;
          bestSkill = { ...sk, slot: `S${idx + 1}`, maxRoll };
        }
      });

      if (bestMult >= 2.0 && bestSkill) {
        rows.push({
          identity: id,
          owned: id.rarity === 1 || acquiredIds.has(id.name),
          bestMult,
          bestScore: Math.round(bestScore),
          bestSkill,
          matchingCount
        });
      }
    }

    return rows
      .sort((a, b) => (b.bestMult - a.bestMult) || (b.bestScore - a.bestScore))
      .slice(0, 30);
  }, [playableIds, weakPhys, weakSin, countersOwnedOnly, acquiredIds]);

  // =========================================================================
  // TAB 5: MIRROR DUNGEON GIFT FUSIONS
  // =========================================================================
  const [fusionSearch, setFusionSearch] = useState('');
  const [fusionKeyword, setFusionKeyword] = useState('All');

  const filteredFusions = useMemo(() => {
    const q = fusionSearch.trim().toLowerCase();
    return MD_FUSION_RECIPES.filter(r => {
      if (fusionKeyword !== 'All' && r.keyword !== fusionKeyword) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.keyword.toLowerCase().includes(q) ||
        r.effect.toLowerCase().includes(q) ||
        r.ingredients.some(i => i.name.toLowerCase().includes(q))
      );
    });
  }, [fusionSearch, fusionKeyword]);

  // =========================================================================
  // TAB 6: SEASON ROLLOVER SIMULATOR + SHAREABLE PNG ROSTER CARD
  // =========================================================================
  const rolloverData = useMemo(() => {
    const rows = sinnersData.map(s => {
      const current = getOwnedShards(inventory?.shards, s.id);
      const kept = Math.ceil(current / 2);
      const toThread = Math.floor(current / 2);
      return {
        id: s.id,
        name: s.name,
        current,
        kept,
        toThread,
        canDispenseNow: current >= 400
      };
    });

    const totalShards = rows.reduce((a, r) => a + r.current, 0);
    const totalKept = rows.reduce((a, r) => a + r.kept, 0);
    const totalThreadFromShards = rows.reduce((a, r) => a + r.toThread, 0);

    const nomCrates = Number(inventory?.nominableCrates || 0);
    const randCrates = Number(inventory?.randomCrates || 0);
    const keptNom = Math.ceil(nomCrates / 2);
    const nomToThreadCrates = Math.floor(nomCrates / 2);
    const keptRand = Math.ceil(randCrates / 2);
    const randToThreadCrates = Math.floor(randCrates / 2);

    return {
      rows,
      totalShards,
      totalKept,
      totalThreadFromShards,
      nomCrates,
      keptNom,
      nomToThreadCrates,
      randCrates,
      keptRand,
      randToThreadCrates,
      estCrateThread: (nomToThreadCrates + randToThreadCrates) * 2
    };
  }, [inventory]);

  // Shareable Brutalist Concrete PNG Card
  const canvasRef = useRef(null);
  const [copiedCard, setCopiedCard] = useState(false);

  useEffect(() => {
    if (activeTab !== 'rollover') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 500;
    canvas.width = W;
    canvas.height = H;

    // Background concrete slab
    ctx.fillStyle = '#121211';
    ctx.fillRect(0, 0, W, H);

    // Subtle 48px architectural grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer frame
    ctx.strokeStyle = '#55544e';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Header band
    ctx.fillStyle = '#1d1d1b';
    ctx.fillRect(21, 21, W - 42, 76);
    ctx.strokeStyle = '#363632';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(21, 97); ctx.lineTo(W - 21, 97); ctx.stroke();

    // LT Monolith badge
    ctx.fillStyle = '#dad7ce';
    ctx.fillRect(40, 38, 42, 42);
    ctx.fillStyle = '#121211';
    ctx.font = 'bold 16px Consolas, monospace';
    ctx.fillText('LT', 51, 65);

    // Title & Manager
    ctx.fillStyle = '#dfddd6';
    ctx.font = 'bold 22px Consolas, monospace';
    ctx.fillText(`MANAGER ${(managerProfile?.callSign || 'DANTE').toUpperCase()}`, 100, 58);
    ctx.fillStyle = '#8f8d85';
    ctx.font = '12px Consolas, monospace';
    ctx.fillText(`LIMBUS TRACKER // ROSTER RECORD // ${new Date().toISOString().slice(0, 10)}`, 100, 78);

    // KPI Slabs
    const idTotal = playableIds.length || 197;
    const egoTotal = egosData.length || 117;
    const ownedIdCount = acquiredIds.size;
    const ownedEgoCount = acquiredEgos.size;
    const kpis = [
      { label: 'IDENTITIES', val: `${ownedIdCount} / ${idTotal}`, sub: `${Math.round((ownedIdCount / idTotal) * 100)}% OWNED` },
      { label: 'E.G.O', val: `${ownedEgoCount} / ${egoTotal}`, sub: `${Math.round((ownedEgoCount / egoTotal) * 100)}% OWNED` },
      { label: 'BATTLE PASS', val: `LV. ${bpState?.level || 1}`, sub: bpState?.isPremium ? 'LIMBUS PASS' : 'STANDARD' },
      { label: 'READY META TEAMS', val: `${advisorData.readyTeams.length} / 76`, sub: `${advisorData.oneShortTeams.length} ONE SHORT` }
    ];

    kpis.forEach((k, idx) => {
      const bx = 40 + idx * 208;
      const by = 120;
      ctx.fillStyle = '#222220';
      ctx.fillRect(bx, by, 194, 96);
      ctx.strokeStyle = '#363632';
      ctx.strokeRect(bx, by, 194, 96);
      ctx.fillStyle = '#55544e';
      ctx.fillRect(bx, by, 194, 2);

      ctx.fillStyle = '#8f8d85';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(k.label, bx + 14, by + 26);

      ctx.fillStyle = '#dfddd6';
      ctx.font = 'bold 22px Consolas, monospace';
      ctx.fillText(k.val, bx + 14, by + 58);

      ctx.fillStyle = '#8f8d85';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(k.sub, bx + 14, by + 80);
    });

    // Wishlist & Inventory block
    ctx.fillStyle = '#1d1d1b';
    ctx.fillRect(40, 238, 404, 210);
    ctx.strokeStyle = '#363632';
    ctx.strokeRect(40, 238, 404, 210);

    ctx.fillStyle = '#dfddd6';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText('PRIORITY WISHLIST', 56, 266);

    const wishArr = [...wantList].slice(0, 6);
    ctx.font = '12px Consolas, monospace';
    if (wishArr.length === 0) {
      ctx.fillStyle = '#8f8d85';
      ctx.fillText('No targets queued.', 56, 296);
    } else {
      wishArr.forEach((name, idx) => {
        ctx.fillStyle = idx === 0 ? '#dfddd6' : '#a6a399';
        const trimmed = name.length > 42 ? `${name.slice(0, 41)}…` : name;
        ctx.fillText(`${idx + 1}. ${trimmed}`, 56, 296 + idx * 24);
      });
    }

    // Right block: Resources & Active Deck
    ctx.fillStyle = '#1d1d1b';
    ctx.fillRect(460, 238, 400, 210);
    ctx.strokeStyle = '#363632';
    ctx.strokeRect(460, 238, 400, 210);

    ctx.fillStyle = '#dfddd6';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText('RESOURCES & ROLLOVER', 476, 266);

    ctx.fillStyle = '#a6a399';
    ctx.font = '12px Consolas, monospace';
    const resourceLines = [
      `Modules:          ${inventory?.modules || 0}`,
      `Nominable Crates: ${inventory?.nominableCrates || 0}`,
      `Random Crates:    ${inventory?.randomCrates || 0}`,
      `Total Shards:     ${rolloverData.totalShards}`,
      `Post-Rollover:    ${rolloverData.totalKept} shards / +${rolloverData.totalThreadFromShards} thread`,
      `Saved Decks:      ${decks?.length || 0}`
    ];
    resourceLines.forEach((line, idx) => {
      ctx.fillText(line, 476, 296 + idx * 24);
    });

    // Footer stamp
    ctx.fillStyle = '#68665f';
    ctx.font = '10px Consolas, monospace';
    ctx.fillText('RECORDS OVERSIGHT // EXPORTED FROM LIMBUS TRACKER', 40, 468);
  }, [activeTab, managerProfile, playableIds.length, egosData.length, acquiredIds.size, acquiredEgos.size, bpState, advisorData, wantList, inventory, rolloverData, decks]);

  const downloadCardPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `LimbusTracker_Roster_${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  };

  const copyCardPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard?.write) return;
    try {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedCard(true);
        setTimeout(() => setCopiedCard(false), 2000);
      }
    } catch {
      downloadCardPng();
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1500px] mx-auto text-limbus-text space-y-6 pb-24">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-limbus-border">
        <div>
          <h1 className="text-3xl font-semibold font-limbus uppercase tracking-widest text-limbus-text">
            TOOLS
          </h1>
          <p className="text-xs font-mono text-limbus-muted mt-1">
            Shard planning, upgrade math, clash odds, boss counters, MD fusions, and rollover export.
          </p>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-limbus-border pb-4">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 text-xs font-mono uppercase tracking-wider border flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold'
                  : 'bg-limbus-surface text-limbus-muted border-limbus-border hover:text-limbus-text hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: SHARD ADVISOR ==================== */}
      {activeTab === 'advisor' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-5">
              <div className="text-[10px] font-mono uppercase text-limbus-muted">Ready Meta Teams (7/7)</div>
              <div className="text-2xl font-mono font-semibold text-limbus-text mt-1">
                {advisorData.readyTeams.length} <span className="text-sm text-limbus-muted">/ {(recommendedParties || []).length}</span>
              </div>
            </div>
            <div className="glass-card p-5">
              <div className="text-[10px] font-mono uppercase text-limbus-muted">One Short (6/7)</div>
              <div className="text-2xl font-mono font-semibold text-limbus-text mt-1">
                {advisorData.oneShortTeams.length}
              </div>
            </div>
            <div className="glass-card p-5">
              <div className="text-[10px] font-mono uppercase text-limbus-muted">Owned Identities</div>
              <div className="text-2xl font-mono font-semibold text-limbus-text mt-1">
                {acquiredIds.size} <span className="text-sm text-limbus-muted">/ {playableIds.length}</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-limbus-border pb-3">
              <h2 className="text-sm font-mono font-semibold uppercase tracking-widest text-limbus-text">
                Highest-Impact Unowned Identities
              </h2>
              <span className="text-[11px] font-mono text-limbus-muted">
                Ranked by teams completed immediately
              </span>
            </div>

            {advisorData.recommendations.length === 0 ? (
              <p className="text-xs text-limbus-muted">All meta team identities are owned.</p>
            ) : (
              <div className="divide-y divide-limbus-border">
                {advisorData.recommendations.map((rec, idx) => {
                  const inWish = wantList.has(rec.identity.name);
                  return (
                    <div key={rec.identity.name} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono text-limbus-muted w-6">#{idx + 1}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-limbus-text truncate">
                            {rec.identity.name}
                          </div>
                          <div className="text-[11px] font-mono text-limbus-muted">
                            {rec.identity.sinner} / {'0'.repeat(rec.identity.rarity || 3)} / Appears in {rec.totalDecks} meta decks
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {rec.unlocksComplete > 0 && (
                          <span className="text-[11px] font-mono px-2 py-0.5 bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold">
                            Completes {rec.unlocksComplete} team{rec.unlocksComplete === 1 ? '' : 's'}
                          </span>
                        )}
                        {rec.unlocksOneShort > 0 && (
                          <span className="text-[11px] font-mono px-2 py-0.5 bg-[var(--bg-recess)] border border-limbus-border text-limbus-muted">
                            +{rec.unlocksOneShort} near
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleWantList(rec.identity.name)}
                          className={`px-3 py-1 text-xs font-mono border cursor-pointer flex items-center gap-1 ${
                            inWish
                              ? 'bg-limbus-surface border-[var(--status-ok)] text-[var(--status-ok)]'
                              : 'bg-[var(--bg-recess)] border-limbus-border hover:border-[var(--border-strong)] text-limbus-text'
                          }`}
                        >
                          {inWish ? <><Check size={12} /> Queued</> : <><Plus size={12} /> Wishlist</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: THREAD & EXP PLANNER ==================== */}
      {activeTab === 'planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-limbus-border pb-3">
              <h2 className="text-sm font-mono font-semibold uppercase tracking-widest">Upgrade Configuration</h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlannerMode('single')}
                  className={`px-3 py-1 text-xs font-mono border cursor-pointer ${
                    plannerMode === 'single' ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)]' : 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border'
                  }`}
                >
                  Single Unit
                </button>
                <button
                  type="button"
                  onClick={() => setPlannerMode('wishlist')}
                  className={`px-3 py-1 text-xs font-mono border cursor-pointer ${
                    plannerMode === 'wishlist' ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)]' : 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border'
                  }`}
                >
                  Entire Wishlist ({wantList.size})
                </button>
              </div>
            </div>

            {plannerMode === 'single' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Unit Type</label>
                  <select value={plannerType} onChange={(e) => setPlannerType(e.target.value)} className="w-full p-2 text-xs font-mono">
                    <option value="id">Identity</option>
                    <option value="ego">E.G.O</option>
                  </select>
                </div>
                {plannerType === 'id' ? (
                  <div>
                    <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Rarity</label>
                    <select value={plannerRarity} onChange={(e) => setPlannerRarity(Number(e.target.value))} className="w-full p-2 text-xs font-mono">
                      <option value={3}>000 (3-Star)</option>
                      <option value={2}>00 (2-Star)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">E.G.O Grade</label>
                    <select value={plannerGrade} onChange={(e) => setPlannerGrade(e.target.value)} className="w-full p-2 text-xs font-mono">
                      {['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH'].map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Current Lv.</label>
                <input type="number" min="1" max="60" value={fromLevel} onChange={(e) => setFromLevel(Number(e.target.value) || 1)} className="w-full p-2 text-xs font-mono text-center" />
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Target Lv.</label>
                <input type="number" min="1" max="60" value={toLevel} onChange={(e) => setToLevel(Number(e.target.value) || 55)} className="w-full p-2 text-xs font-mono text-center" />
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Current Uptie</label>
                <select value={fromTier} onChange={(e) => setFromTier(Number(e.target.value))} className="w-full p-2 text-xs font-mono">
                  {[1, 2, 3, 4].map(t => <option key={t} value={t}>Tier {t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Target Uptie</label>
                <select value={toTier} onChange={(e) => setToTier(Number(e.target.value))} className="w-full p-2 text-xs font-mono">
                  {[1, 2, 3, 4].map(t => <option key={t} value={t}>Tier {t}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-limbus-border">
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">EXP Luxcavation Stage</label>
                <select value={expStageId} onChange={(e) => setExpStageId(e.target.value)} className="w-full p-2 text-xs font-mono">
                  {EXP_LUX_STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <label className="flex items-center gap-2 mt-2 text-xs text-limbus-muted cursor-pointer">
                  <input type="checkbox" checked={useSkipExp} onChange={(e) => setUseSkipExp(e.target.checked)} className="limbus-checkbox" />
                  Use Skip (6 mod / 1.5x EXP)
                </label>
              </div>
              <div>
                <label className="text-[11px] font-mono uppercase text-limbus-muted block mb-1.5">Thread Luxcavation Mode</label>
                <select value={threadModeId} onChange={(e) => setThreadModeId(e.target.value)} className="w-full p-2 text-xs font-mono">
                  {THREAD_LUX_MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <h2 className="text-sm font-mono font-semibold uppercase tracking-widest border-b border-limbus-border pb-3">
              Required Resources ({plannerSummary.itemCount} unit{plannerSummary.itemCount === 1 ? '' : 's'})
            </h2>
            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between p-2.5 bg-[var(--bg-recess)] border border-limbus-border">
                <span className="text-limbus-muted">Total EXP</span>
                <span className="text-limbus-text font-semibold">{plannerSummary.totalExp.toLocaleString()}</span>
              </div>
              <div className="flex justify-between p-2.5 bg-[var(--bg-recess)] border border-limbus-border">
                <span className="text-limbus-muted">Ticket IV (3,000 EXP)</span>
                <span className="text-limbus-text font-semibold">{plannerSummary.ticketsIV}</span>
              </div>
              <div className="flex justify-between p-2.5 bg-[var(--bg-recess)] border border-limbus-border">
                <span className="text-limbus-muted">Thread</span>
                <span className="text-limbus-text font-semibold">{plannerSummary.totalThread}</span>
              </div>
              <div className="flex justify-between p-2.5 bg-[var(--bg-recess)] border border-limbus-border">
                <span className="text-limbus-muted">Uptie IV Shards</span>
                <span className="text-limbus-text font-semibold">{plannerSummary.totalShards}</span>
              </div>
              <div className="pt-2 border-t border-limbus-border space-y-2">
                <div className="flex justify-between">
                  <span className="text-limbus-muted">EXP Lux Clears</span>
                  <span>{plannerSummary.expClears} ({plannerSummary.expModules} mod)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-limbus-muted">Thread Lux Clears</span>
                  <span>{plannerSummary.threadClears} ({plannerSummary.threadModules} mod)</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-limbus-border text-sm font-semibold">
                  <span>Total Modules</span>
                  <span>{plannerSummary.totalModules} mod</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: STANDALONE CLASH CALCULATOR ==================== */}
      {activeTab === 'clash' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Side A */}
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-limbus-border pb-3">
                <h2 className="text-sm font-mono font-semibold uppercase tracking-widest">Sinner Skill (Side A)</h2>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase text-limbus-muted block">Load from Identity (Optional)</label>
                <select
                  value={selectedClashId}
                  onChange={(e) => setSelectedClashId(e.target.value)}
                  className="w-full p-2 text-xs font-mono"
                >
                  <option value="">-- Manual Input --</option>
                  {playableIds.map(id => <option key={id.name} value={id.name}>{id.sinner} — {id.name}</option>)}
                </select>
                {selectedClashIdentity && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(selectedClashIdentity.ldSkills || selectedClashIdentity.skills || []).map((sk, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => loadSkillIntoSideA(sk)}
                        className="px-2.5 py-1 text-[11px] font-mono bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        S{idx + 1}: {sk.name || `Skill ${idx + 1}`} ({sk.basePower}+{sk.coinPower}x{sk.coinCount || sk.coins})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['basePower', 'Base Power'],
                  ['coinPower', 'Coin Power'],
                  ['coinCount', 'Coins'],
                  ['sanity', 'Sanity (-45..45)'],
                  ['offenseLevel', 'Offense Lv.'],
                  ['paralysis', 'Paralysis'],
                  ['clashMod', 'Clash Power +/-']
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="text-[10px] font-mono uppercase text-limbus-muted block mb-1">{label}</label>
                    <input
                      type="number"
                      value={sideA[field]}
                      onChange={(e) => setSideA(prev => ({ ...prev, [field]: Number(e.target.value) || 0 }))}
                      className="w-full p-2 text-xs font-mono text-center"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Side B */}
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-limbus-border pb-3">
                <h2 className="text-sm font-mono font-semibold uppercase tracking-widest">Enemy Skill (Side B)</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['basePower', 'Base Power'],
                  ['coinPower', 'Coin Power'],
                  ['coinCount', 'Coins'],
                  ['sanity', 'Sanity (-45..45)'],
                  ['offenseLevel', 'Offense Lv.'],
                  ['paralysis', 'Paralysis'],
                  ['clashMod', 'Clash Power +/-']
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="text-[10px] font-mono uppercase text-limbus-muted block mb-1">{label}</label>
                    <input
                      type="number"
                      value={sideB[field]}
                      onChange={(e) => setSideB(prev => ({ ...prev, [field]: Number(e.target.value) || 0 }))}
                      className="w-full p-2 text-xs font-mono text-center"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {clashResult && (
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-sm font-mono font-semibold uppercase tracking-widest border-b border-limbus-border pb-3">
                Exact Clash Probability (Markov DP)
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center font-mono">
                <div className="p-4 bg-[var(--bg-recess)] border border-limbus-border">
                  <div className="text-[10px] text-limbus-muted uppercase">Sinner Win</div>
                  <div className="text-2xl font-semibold text-[var(--status-ok)] mt-1">
                    {(clashResult.win * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="p-4 bg-[var(--bg-recess)] border border-limbus-border">
                  <div className="text-[10px] text-limbus-muted uppercase">Enemy Win</div>
                  <div className="text-2xl font-semibold text-[var(--status-alert)] mt-1">
                    {(clashResult.lose * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="p-4 bg-[var(--bg-recess)] border border-limbus-border">
                  <div className="text-[10px] text-limbus-muted uppercase">Round 1 Win / Tie</div>
                  <div className="text-lg font-semibold text-limbus-text mt-1.5">
                    {(clashResult.first.win * 100).toFixed(1)}% / {(clashResult.first.tie * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-4 bg-[var(--bg-recess)] border border-limbus-border">
                  <div className="text-[10px] text-limbus-muted uppercase">Avg Clash Rounds</div>
                  <div className="text-2xl font-semibold text-limbus-text mt-1">
                    {clashResult.expectedRounds.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: ENEMY WEAKNESS COUNTER FINDER ==================== */}
      {activeTab === 'counters' && (
        <div className="space-y-5">
          <div className="glass-card p-5 flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[10px] font-mono uppercase text-limbus-muted mb-1.5">Physical Fatal (2.0x)</div>
              <div className="flex gap-1.5">
                {ATTACK_TYPES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setWeakPhys(t)}
                    className={`px-3 py-1.5 text-xs font-mono uppercase border cursor-pointer ${
                      weakPhys === t ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold' : 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-mono uppercase text-limbus-muted mb-1.5">Sin Fatal (2.0x)</div>
              <div className="flex flex-wrap gap-1.5">
                {SINS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setWeakSin(s)}
                    className={`px-2.5 py-1.5 text-xs font-mono uppercase border cursor-pointer ${
                      weakSin === s ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold' : 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-mono text-limbus-text cursor-pointer ml-auto">
              <input type="checkbox" checked={countersOwnedOnly} onChange={(e) => setCountersOwnedOnly(e.target.checked)} className="limbus-checkbox" />
              Owned Only
            </label>
          </div>

          <div className="glass-card p-6 divide-y divide-limbus-border">
            {counterResults.length === 0 ? (
              <p className="text-xs font-mono text-limbus-muted">No matching counters found.</p>
            ) : (
              counterResults.map((row, idx) => (
                <div key={row.identity.name} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-limbus-muted w-6">#{idx + 1}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-limbus-text flex items-center gap-2">
                        <span className="truncate">{row.identity.name}</span>
                        {row.owned && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[var(--bg-recess)] border border-[var(--status-ok)] text-[var(--status-ok)]">
                            OWNED
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-limbus-muted">
                        {row.identity.sinner} / Peak {row.bestSkill.slot}: {row.bestSkill.name || row.bestSkill.slot} (Max {row.bestSkill.maxRoll} x {row.bestSkill.coinCount || row.bestSkill.coins || 1} coins)
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                    <span className={`px-2 py-0.5 border ${row.bestMult >= 4 ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold' : 'bg-[var(--bg-recess)] text-limbus-text border-limbus-border'}`}>
                      {row.bestMult.toFixed(1)}x
                    </span>
                    <span className="text-limbus-muted w-24 text-right">Score {row.bestScore}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: MIRROR DUNGEON GIFT FUSIONS ==================== */}
      {activeTab === 'fusions' && (
        <div className="space-y-5">
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <Search size={15} className="text-limbus-muted" />
              <input
                type="text"
                value={fusionSearch}
                onChange={(e) => setFusionSearch(e.target.value)}
                placeholder="Search gift, ingredient, or effect..."
                className="w-full p-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Bleed', 'Burn', 'Poise', 'Rupture', 'Sinking', 'Charge', 'Tremor', 'Universal'].map(kw => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setFusionKeyword(kw)}
                  className={`px-2.5 py-1 text-[11px] font-mono uppercase border cursor-pointer ${
                    fusionKeyword === kw ? 'bg-[var(--active-bg)] text-[var(--active-fg)] border-[var(--active-bg)] font-semibold' : 'bg-[var(--bg-recess)] text-limbus-muted border-limbus-border'
                  }`}
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFusions.map(rec => (
              <div key={rec.id} className="glass-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2 border-b border-limbus-border pb-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-limbus-text">{rec.name}</h3>
                    <div className="text-[11px] font-mono text-limbus-muted mt-0.5">{rec.method}</div>
                  </div>
                  <div className="flex gap-1.5 shrink-0 font-mono text-[10px]">
                    <span className="px-2 py-0.5 bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold">TIER {rec.tier}</span>
                    <span className="px-2 py-0.5 bg-[var(--bg-recess)] border border-limbus-border text-limbus-muted uppercase">{rec.keyword}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-limbus-muted">Ingredients</div>
                  {rec.ingredients.map((ing, i) => (
                    <div key={i} className="text-xs font-mono text-limbus-text bg-[var(--bg-recess)] border border-limbus-border px-2.5 py-1.5">
                      <span>{ing.name}</span> <span className="text-limbus-muted">[{ing.tier}]</span>
                      {ing.subRecipe && (
                        <div className="text-[10px] text-limbus-muted mt-0.5">
                          Fuse: {ing.subRecipe.join(' + ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <p className="text-xs text-limbus-muted leading-relaxed">{rec.effect}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 6: ROLLOVER SIMULATOR + PNG ROSTER CARD ==================== */}
      {activeTab === 'rollover' && (
        <div className="space-y-6">
          {/* Season Rollover Half-Shard Simulator */}
          <div className="glass-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-limbus-border pb-3">
              <div>
                <h2 className="text-sm font-mono font-semibold uppercase tracking-widest">Season Rollover Half-Shard Simulator</h2>
                <p className="text-xs text-limbus-muted mt-0.5">
                  On season end, half of Sinner shards and crates (rounded down) convert to Thread. Spend Sinners at 400+ before rollover.
                </p>
              </div>
              <div className="text-xs font-mono text-limbus-muted">
                Est. Thread Gained: <strong className="text-limbus-text">+{rolloverData.totalThreadFromShards + rolloverData.estCrateThread}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 bg-[var(--bg-recess)] border border-limbus-border">
                <div className="text-[10px] text-limbus-muted uppercase">Shards Kept</div>
                <div className="text-lg font-semibold mt-1">{rolloverData.totalKept}</div>
              </div>
              <div className="p-3 bg-[var(--bg-recess)] border border-limbus-border">
                <div className="text-[10px] text-limbus-muted uppercase">Shards -&gt; Thread</div>
                <div className="text-lg font-semibold mt-1">+{rolloverData.totalThreadFromShards}</div>
              </div>
              <div className="p-3 bg-[var(--bg-recess)] border border-limbus-border">
                <div className="text-[10px] text-limbus-muted uppercase">Nominable Crates</div>
                <div className="text-sm font-semibold mt-1">{rolloverData.nomCrates} -&gt; {rolloverData.keptNom} kept</div>
              </div>
              <div className="p-3 bg-[var(--bg-recess)] border border-limbus-border">
                <div className="text-[10px] text-limbus-muted uppercase">Random Crates</div>
                <div className="text-sm font-semibold mt-1">{rolloverData.randCrates} -&gt; {rolloverData.keptRand} kept</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {rolloverData.rows.map(r => (
                <div key={r.id} className={`p-3 border font-mono text-xs ${r.canDispenseNow ? 'bg-limbus-surface border-[var(--status-warn)]' : 'bg-[var(--bg-recess)] border-limbus-border'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-limbus-text">{r.name}</span>
                    {r.canDispenseNow && <span className="text-[9px] uppercase px-1 bg-[var(--active-bg)] text-[var(--active-fg)]">400+</span>}
                  </div>
                  <div className="text-[11px] text-limbus-muted mt-1">
                    {r.current} -&gt; {r.kept} kept (+{r.toThread} thread)
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shareable Brutalist Roster Card Export */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-limbus-border pb-3">
              <div>
                <h2 className="text-sm font-mono font-semibold uppercase tracking-widest">Shareable Roster Card (PNG)</h2>
                <p className="text-xs text-limbus-muted mt-0.5">
                  Monochrome concrete summary card generated locally for Discord or Reddit.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyCardPng}
                  className="px-3.5 py-2 text-xs font-mono bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCard ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy PNG</>}
                </button>
                <button
                  type="button"
                  onClick={downloadCardPng}
                  className="px-3.5 py-2 text-xs font-mono bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={13} /> Download PNG
                </button>
              </div>
            </div>

            <div className="overflow-x-auto bg-[var(--bg-recess)] p-3 border border-limbus-border">
              <canvas ref={canvasRef} className="max-w-full h-auto mx-auto block" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
