import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Edit3, CheckCircle, Info, Sparkles, AlertTriangle, X, ShieldAlert, Star, Flame, Eye, Skull, Radio } from 'lucide-react';
import { useStore } from '../stores/useStore.js';
import { imagePreloader } from '../utils/imagePreloader.js';
import sinnersData from '../data/sinners.json';
import EgoDetailsModal from '../components/EgoDetailsModal.jsx';

const ALEPH_EGOS = [
  {
    id: 'whitenight',
    name: 'Paradise Lost',
    abnormality: 'WhiteNight (T-03-46)',
    sinner: 'Faust',
    grade: 'ALEPH',
    color: '#fef08a',
    accent: '#eab308',
    bgGradient: 'from-amber-950/90 via-[#181308] to-black',
    borderGlow: 'border-yellow-300 shadow-[0_0_30px_rgba(234,179,8,0.5)]',
    badge: '👑 SUPREME ALEPH',
    quote: "Faust: 'The wings of salvation do not bend to mere chance. When the twelve apostles kneel, all sins of this City are redeemed.'",
    awakenedSkill: {
      name: 'Adoration & Baptism',
      cost: ['Lust x4', 'Gloom x4', 'Pride x6'],
      sanity: '-45 SP',
      damage: 'Pure / Pierce',
      effect: '[Awakened] Targets all enemies. On Hit: Inflict 12 Rupture and 8 Sinking. Grant all Sinners 5 Protection and recover 30 SP. If a Sinner falls in combat, instantly resurrect them at 50% HP.'
    },
    corrosionSkill: {
      name: 'Doomsday Apostles',
      sanity: 'Uncontrollable Panic',
      damage: 'Absolute Wrath',
      effect: '[Corrosion] Indiscriminate attack. Inflicts 99 Sinking Count. All allies and enemies hear the toll of the twelfth bell. Those lacking faith are consumed.'
    },
    triggers: ['whitenight', 'paradise lost', 'white night', 'paradise']
  },
  {
    id: 'apocalypse-bird',
    name: 'Twilight',
    abnormality: 'Apocalypse Bird (O-02-40)',
    sinner: 'Outis',
    grade: 'ALEPH',
    color: '#f97316',
    accent: '#ea580c',
    bgGradient: 'from-orange-950/90 via-[#150a04] to-black',
    borderGlow: 'border-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.5)]',
    badge: '🌑 CATACLYSM ALEPH',
    quote: "Outis: 'Long ago, three birds guarded the Black Forest. To protect the peace, they merged their eyes, beak, and scales into one monster. Executive Manager Dante, behold total defense.'",
    awakenedSkill: {
      name: 'Peace of the Forest',
      cost: ['Wrath x4', 'Sloth x4', 'Gluttony x4', 'Pride x4'],
      sanity: '-40 SP',
      damage: 'Slash / Blunt / Pierce',
      effect: '[Awakened] Unleashes 3-hit combo carrying the eyes of Big Bird, the beak of Punishing Bird, and the scale of Judgement Bird. Inflicts 15 Bleed, 15 Burn, and 15 Rupture.'
    },
    corrosionSkill: {
      name: 'Eternal Darkness',
      sanity: 'Corrosion Override',
      damage: 'Chaos Slash',
      effect: '[Corrosion] Swallows the screen in darkness. Destroys all opposing skill slots for the next turn and deals damage equal to 40% of target max HP.'
    },
    triggers: ['apocalypse bird', 'twilight', 'apocalypse', 'black forest']
  },
  {
    id: 'nothing-there',
    name: 'Mimicry',
    abnormality: 'Nothing There (O-06-20)',
    sinner: 'Heathcliff',
    grade: 'ALEPH',
    color: '#ef4444',
    accent: '#dc2626',
    bgGradient: 'from-red-950/90 via-[#1a0505] to-black',
    borderGlow: 'border-red-600 shadow-[0_0_30px_rgba(239,68,68,0.5)]',
    badge: '🩸 BIO-HAZARD ALEPH',
    quote: "Heathcliff: 'Bloody hell! This greatsword is made out of twitching muscle and red shells! It just said \"Goodbye\" into me ear! Get this thing off me!'",
    awakenedSkill: {
      name: 'Goodbye / Hello?',
      cost: ['Wrath x6', 'Envy x5', 'Lust x3'],
      sanity: '-35 SP',
      damage: 'Slash / Flesh Cleave',
      effect: '[Awakened] Slams down a heavy carapace scythe. On Kill: Completely restores the user\'s HP and grants +5 Attack Power Up for 3 turns. Deals +100% damage against bleeding targets.'
    },
    corrosionSkill: {
      name: 'I Love You',
      sanity: 'Identity Liquefaction',
      damage: 'Carnage Cleave',
      effect: '[Corrosion] Heathcliff\'s form liquefies into red meat and carapace. Indiscriminate 5-coin rampage. Speaks distorted human greetings that inflict Panic.'
    },
    triggers: ['nothing there', 'mimicry', 'goodbye', 'hello?']
  },
  {
    id: 'blue-star',
    name: 'Sound of a Star',
    abnormality: 'Blue Star (O-03-93)',
    sinner: 'Yi Sang',
    grade: 'ALEPH',
    color: '#38bdf8',
    accent: '#0284c7',
    bgGradient: 'from-sky-950/90 via-[#031522] to-black',
    borderGlow: 'border-sky-400 shadow-[0_0_30px_rgba(56,189,248,0.5)]',
    badge: '🌌 COSMIC VOID ALEPH',
    quote: "Yi Sang: 'An azure gravity pulls at the seams of our worldly vessel. Let us all be embraced by the infinite cosmos, beyond the weight of our sins.'",
    awakenedSkill: {
      name: 'Celestial Absorption',
      cost: ['Gloom x7', 'Pride x5', 'Envy x2'],
      sanity: '-45 SP',
      damage: 'Blunt / Cosmic Resonance',
      effect: '[Awakened] Forms a glowing gravitational vortex. Absorbs all enemy buffs and converts them into Sinking Deluge. Stuns all targets who have below 0 SP.'
    },
    corrosionSkill: {
      name: 'Into the Great Void',
      sanity: 'Transcendence Failure',
      damage: 'Pure Gravity',
      effect: '[Corrosion] Pulls every entity on the battlefield toward the center. Deals massive True Damage proportional to current Sinking count on all targets.'
    },
    triggers: ['blue star', 'sound of a star', 'sound of star', 'azure star']
  }
];

function EasterEggEgoModal({ ego, onClose }) {
  if (!ego) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div 
        className="glass-card w-full max-w-2xl bg-[#0c0c0e] border-2 rounded-2xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]"
        style={{ borderColor: ego.accent }}
      >
        {/* Header */}
        <div className={`p-5 bg-gradient-to-r ${ego.bgGradient} border-b border-white/10 flex justify-between items-start`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-black px-2.5 py-0.5 rounded uppercase tracking-wider bg-black/60 border border-white/20" style={{ color: ego.color }}>
                {ego.badge}
              </span>
              <span className="text-xs text-red-400 font-mono font-bold animate-pulse">
                ⚠️ [PROHIBITED EXTRACTION ARCHIVE]
              </span>
            </div>
            <h2 className="text-2xl font-black font-limbus text-white tracking-wide drop-shadow-md">
              {ego.name}
            </h2>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Extracted Abnormality: <span className="text-white font-bold">{ego.abnormality}</span> | Sinner Synchronization: <span className="font-bold" style={{ color: ego.color }}>{ego.sinner}</span>
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg bg-black/40 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Sinner Quote */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 italic text-gray-300 font-serif leading-relaxed text-xs">
            "{ego.quote}"
          </div>

          {/* Awakened Skill */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
            <div className="flex justify-between items-center mb-2">
              <span className="font-black text-sm uppercase tracking-wider text-yellow-400 flex items-center gap-1.5">
                <Sparkles size={16} /> Awakened: {ego.awakenedSkill.name}
              </span>
              <span className="text-xs font-mono text-gray-400">
                Sanity: <span className="text-yellow-400 font-bold">{ego.awakenedSkill.sanity}</span> | {ego.awakenedSkill.damage}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {ego.awakenedSkill.cost.map((c, i) => (
                <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-black border border-white/15 text-gray-300 font-mono">
                  {c}
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              {ego.awakenedSkill.effect}
            </p>
          </div>

          {/* Corrosion Skill */}
          <div className="p-4 rounded-xl bg-red-950/20 border border-red-800/40">
            <div className="flex justify-between items-center mb-2">
              <span className="font-black text-sm uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                <AlertTriangle size={16} /> Corrosion: {ego.corrosionSkill.name}
              </span>
              <span className="text-xs font-mono text-red-400 font-bold">
                {ego.corrosionSkill.sanity}
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              {ego.corrosionSkill.effect}
            </p>
          </div>

          {/* Kenneth Memo */}
          <div className="p-3.5 bg-[#1a1a18] border border-[#3a3a35] text-xs">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#b5b2a8] block mb-1.5 font-mono">
              Kenneth — Cease &amp; Desist
            </span>
            <p className="text-[#d6d4cc] font-mono leading-relaxed">
              "Restricted ALEPH-class archive data detected. Clearance for this grade has not been issued. Close this record. Query logged."
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-black/60 border-t border-white/10 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Close Archive
          </button>
        </div>
      </div>
    </div>
  );
}
import { normalizeText, normalizeSinnerId, getSinnerInfo, getSinnerSortIndex, parseSeasonNumber, getCardImageUrl } from '../utils/textUtils.js';

const KEYWORD_COLORS = { Burn: '#ef4444', Bleed: '#dc2626', Tremor: '#eab308', Poise: '#22c55e', Charge: '#a855f7', Rupture: '#0ea5e9', Sinking: '#3b82f6' };
const SIN_COLORS = { Wrath: '#dc2626', Lust: '#ea580c', Sloth: '#ca8a04', Gluttony: '#16a34a', Gloom: '#0ea5e9', Pride: '#4f46e5', Envy: '#9333ea' };
const GRADE_COLORS = { ZAYIN: '#22c55e', TETH: '#06b6d4', HE: '#eab308', WAW: '#a855f7', ALEPH: '#ef4444' };
const GRADE_ORDER = { ZAYIN: 0, TETH: 1, HE: 2, WAW: 3, ALEPH: 4 };

const EgoCard = React.memo(function EgoCard({ ego, meta, acquired, onToggleAcquired, onEdit, onClickDetails }) {
  const sinnerInfo = getSinnerInfo(ego.sinner);
  const [imgError, setImgError] = useState(false);
  
  // Use LimbusDeck CDN for images
  const bgUrl = imgError ? null : getCardImageUrl(ego, true);

  return (
    <div 
      className={`relative flex flex-col group overflow-hidden rounded-xl border-2 transition-all cursor-pointer h-64 ${acquired ? 'border-[#c9a84c] shadow-[0_0_15px_rgba(201,168,76,0.2)]' : 'border-[#333] opacity-80 hover:opacity-100 hover:border-[#666]'}`}
      onClick={() => onClickDetails(ego)}
    >
      {/* Background Art - Asynchronous Off-thread Native Image */}
      {bgUrl ? (
        <img 
          src={bgUrl} 
          alt={ego.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)} 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 pointer-events-none" 
        />
      ) : (
        <div className="absolute inset-0 bg-[#121216]" />
      )}
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/60 pointer-events-none" />

      {/* Top Section */}
      <div className="relative flex justify-between items-start p-3 z-10">
        <span className="text-xs font-bold px-2 py-0.5 rounded bg-black/70 border border-white/10 shadow-sm" style={{ color: GRADE_COLORS[ego.grade] || '#fff' }}>
          {ego.grade}
        </span>
        <p className="text-sm font-bold drop-shadow-md" style={{ color: sinnerInfo?.color || '#fff' }}>
          {sinnerInfo?.name || ego.sinner}
        </p>
      </div>
      
      {/* Bottom Section */}
      <div className="relative mt-auto p-3 z-10">
        <h3 className="font-bold text-[16px] leading-tight text-white drop-shadow-md mb-2">{ego.name}</h3>
        
        <div className="flex flex-wrap gap-1 mb-3">
          {meta.keywords?.length > 0 ? meta.keywords.map(kw => (
            <span key={kw} className="text-[10px] px-1.5 py-0.5 rounded text-white font-medium bg-black/60 border border-white/20 shadow-sm" style={{ borderColor: KEYWORD_COLORS[kw] }}>
              <span style={{color: KEYWORD_COLORS[kw]}}>●</span> {kw}
            </span>
          )) : (
            <span className="text-[10px] text-gray-400 font-mono bg-black/60 px-1 rounded border border-gray-600 shadow-sm">No Tags</span>
          )}
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-white/20">
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="text-xs flex items-center gap-1 text-gray-300 hover:text-white transition-colors bg-black/60 hover:bg-black/80 px-2 py-1 rounded border border-white/10">
            <Edit3 size={12}/> Edit
          </button>
          <button onClick={(e) => { e.stopPropagation(); onToggleAcquired(ego.name); }} className={`text-xs px-2 py-1 rounded font-bold transition-colors flex items-center gap-1 ${acquired ? 'bg-[#c9a84c] text-black shadow-sm' : 'bg-black/70 text-white border border-white/20 hover:bg-white/20'}`}>
            {acquired ? <><CheckCircle size={12}/> Acquired</> : 'Acquire'}
          </button>
        </div>
      </div>
    </div>
  );
});

export default function EgoPage() {
  const { egosData, acquiredEgos, toggleAcquiredEgo, customMetadata, updateCustomMetadata } = useStore();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ sinners: new Set(), grades: new Set(), sins: new Set() });
  const [showAcquiredOnly, setShowAcquiredOnly] = useState(false);
  const [sortBy, setSortBy] = useState('Newest');
  
  const [editingId, setEditingId] = useState(null);
  const [detailsId, setDetailsId] = useState(null);
  const [eggModal, setEggModal] = useState(null);
  const [acquiredAlephs, setAcquiredAlephs] = useState(() => new Set());

  const matchedAlephs = useMemo(() => {
    const norm = normalizeText(search);
    if (!norm || norm.length < 3) return [];
    const isAlephCategory = ['aleph', 'restricted', 'forbidden', 'lobotomy'].includes(norm);
    if (isAlephCategory) return ALEPH_EGOS;
    return ALEPH_EGOS.filter(egg => {
      const matchTrigger = egg.triggers.some(t => normalizeText(t) === norm);
      const matchName = normalizeText(egg.name) === norm;
      const matchAbnormality = normalizeText(egg.abnormality) === norm;
      return matchTrigger || matchName || matchAbnormality;
    });
  }, [search]);

  const toggleFilter = (category, value) => {
    setFilters(prev => {
      const newFilters = { ...prev, [category]: new Set(prev[category]) };
      if (newFilters[category].has(value)) newFilters[category].delete(value);
      else newFilters[category].add(value);
      return newFilters;
    });
  };

  useEffect(() => {
    if (egosData && egosData.length > 0) {
      imagePreloader.preloadEgos(egosData);
    }
  }, [egosData]);

  const metadataMap = useMemo(() => {
    const map = new Map();
    if (!egosData) return map;

    for (const ego of egosData) {
      if (customMetadata?.[ego.name]) {
        map.set(ego.name, customMetadata[ego.name]);
        continue;
      }

      let sins = new Set();
      let keywords = new Set();

      if (ego.sins) ego.sins.forEach(s => sins.add(s));

      const skillsToScan = (ego.upties && ego.upties[4]) ? ego.upties[4] : (ego.skills || []);
      skillsToScan.forEach(skill => {
        if (skill.affinity) sins.add(skill.affinity);
        if (skill.sin) sins.add(skill.sin);

        const effectStr = JSON.stringify(skill.effects || []).toLowerCase();
        ['burn', 'bleed', 'tremor', 'poise', 'sinking', 'charge', 'rupture'].forEach(kw => {
          if (effectStr.includes(kw)) keywords.add(kw.charAt(0).toUpperCase() + kw.slice(1));
        });
      });

      map.set(ego.name, {
        cost: Array.from(sins),
        sins: Array.from(sins),
        keywords: Array.from(keywords)
      });
    }
    return map;
  }, [egosData, customMetadata]);

  const getMetadata = useCallback((ego) => {
    return metadataMap.get(ego.name) || { cost: [], sins: [], keywords: [] };
  }, [metadataMap]);

  const filteredEgos = useMemo(() => {
    const normSearch = normalizeText(search);
    const selectedSinnerIds = new Set(Array.from(filters.sinners).map(s => normalizeSinnerId(s)));

    let result = (egosData || []).filter(ego => {
      if (!ego.grade) return false;
      if (normSearch) {
        const normName = normalizeText(ego.name);
        const normSinner = normalizeText(ego.sinner);
        const isRodyaSearch = normSearch === 'rodya' || normSearch.includes('rodya');
        const matchesRodya = isRodyaSearch && (normSinner.includes('rodion') || normName.includes('rodion'));
        if (!normName.includes(normSearch) && !normSinner.includes(normSearch) && !matchesRodya) return false;
      }
      if (showAcquiredOnly && !acquiredEgos.has(ego.name)) return false;
      if (selectedSinnerIds.size > 0 && !selectedSinnerIds.has(normalizeSinnerId(ego.sinner))) return false;
      if (filters.grades.size > 0 && !filters.grades.has(ego.grade)) return false;
      
      const meta = getMetadata(ego);
      if (filters.sins.size > 0 && !meta.cost?.some(sin => filters.sins.has(sin))) return false;
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === 'Name') return a.name.localeCompare(b.name);
      if (sortBy === 'By Sinner') {
        const sinA = getSinnerSortIndex(a.sinner);
        const sinB = getSinnerSortIndex(b.sinner);
        if (sinA !== sinB) return sinA - sinB;
        const seasonDiff = parseSeasonNumber(b.season) - parseSeasonNumber(a.season);
        if (seasonDiff !== 0) return seasonDiff;
        const gradeA = GRADE_ORDER[a.grade] ?? -1;
        const gradeB = GRADE_ORDER[b.grade] ?? -1;
        if (gradeA !== gradeB) return gradeB - gradeA;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'By Grade') {
        const gradeA = GRADE_ORDER[a.grade] ?? -1;
        const gradeB = GRADE_ORDER[b.grade] ?? -1;
        if (gradeA !== gradeB) return gradeB - gradeA;
        const seasonDiff = parseSeasonNumber(b.season) - parseSeasonNumber(a.season);
        if (seasonDiff !== 0) return seasonDiff;
        return a.name.localeCompare(b.name);
      }
      // Default: 'Newest'
      const seasonDiff = parseSeasonNumber(b.season) - parseSeasonNumber(a.season);
      if (seasonDiff !== 0) return seasonDiff;
      const gradeA = GRADE_ORDER[a.grade] ?? -1;
      const gradeB = GRADE_ORDER[b.grade] ?? -1;
      if (gradeA !== gradeB) return gradeB - gradeA;
      return a.name.localeCompare(b.name);
    });
    return result;
  }, [search, filters, showAcquiredOnly, sortBy, acquiredEgos, customMetadata, getMetadata]);

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="p-6 text-[#e5e5e5] min-h-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-4xl font-bold font-limbus lowercase text-[#c9a84c]">e.g.o</h1>
        <div className="flex gap-2">
          {['Newest', 'By Sinner', 'By Grade', 'Name'].map(sort => (
            <button key={sort} onClick={() => setSortBy(sort)} className={`px-4 py-2 rounded glass-card text-sm font-bold transition-colors ${sortBy === sort ? 'text-[#c9a84c] border-[#c9a84c]' : 'text-[#737373] hover:text-white'}`}>
              {sort}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card p-5 mb-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div className="relative w-1/3">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-[#737373]" />
            <input type="text" placeholder={`Search ${egosData.length} E.G.O.s...`} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-[#0a0a0a] border border-[#333] rounded pl-10 pr-4 py-2 focus:border-[#c9a84c] outline-none transition-colors" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={showAcquiredOnly} onChange={() => setShowAcquiredOnly(!showAcquiredOnly)} className="limbus-checkbox" />
            <span className="font-bold text-sm">Acquired Only</span>
          </label>
        </div>
        
        <div className="space-y-3 pt-2 border-t border-[#333]">
          <div className="flex justify-between items-center mb-1">
            {(() => {
              const activeCount =
                filters.sinners.size +
                filters.grades.size +
                filters.sins.size +
                (search.trim() ? 1 : 0) +
                (showAcquiredOnly ? 1 : 0);
              return (
                <>
                  <span className="text-xs text-[#737373] uppercase tracking-widest font-bold">
                    Filters {activeCount > 0 ? `(${activeCount} active)` : ''}
                  </span>
                  <button
                    onClick={() => {
                      setFilters({ sinners: new Set(), grades: new Set(), sins: new Set() });
                      setSearch('');
                      setShowAcquiredOnly(false);
                    }}
                    className={`text-xs transition-colors border px-3 py-1 rounded-full cursor-pointer ${
                      activeCount > 0
                        ? 'bg-[#c9a84c] text-black border-[#c9a84c] font-bold hover:opacity-90'
                        : 'text-[#c9a84c] hover:text-white border-[#c9a84c]'
                    }`}
                  >
                    {activeCount > 0 ? `Reset Filters (${activeCount})` : 'Clear Filters'}
                  </button>
                </>
              );
            })()}
          </div>

          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="font-bold text-[#737373] w-24">Sinner:</span>
            {sinnersData.map(s => (
              <button key={s.id} onClick={() => toggleFilter('sinners', s.name)} className={`filter-chip transition-all ${filters.sinners.has(s.name) ? 'bg-[#c9a84c] text-black border-[#c9a84c] font-black shadow-[0_0_10px_rgba(201,168,76,0.5)] scale-105' : 'hover:border-gray-400'}`}>{s.name}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="font-bold text-[#737373] w-24">Grade:</span>
            {Object.keys(GRADE_COLORS).map(g => (
              <button key={g} onClick={() => toggleFilter('grades', g)} className={`filter-chip transition-all ${filters.grades.has(g) ? 'bg-[#c9a84c] text-black border-[#c9a84c] font-black shadow-[0_0_10px_rgba(201,168,76,0.5)] scale-105' : 'hover:border-gray-400'}`}>{g}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="font-bold text-[#737373] w-24">Cost Sins:</span>
            {Object.keys(SIN_COLORS).map(sin => (
              <button key={sin} onClick={() => toggleFilter('sins', sin)} className={`filter-chip transition-all ${filters.sins.has(sin) ? 'text-white border-white font-black ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'hover:border-gray-400'}`} style={filters.sins.has(sin) ? { backgroundColor: SIN_COLORS[sin] } : {}}>{sin}</button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-[#737373] mb-4">
        {filteredEgos.length + matchedAlephs.length} results {matchedAlephs.length > 0 && <span className="text-yellow-400 font-bold ml-2 animate-pulse">⚠️ [RESTRICTED ALEPH ARCHIVE UNLOCKED]</span>}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5 pb-12">
        {/* 👑 Restricted ALEPH Easter Egg Cards */}
          {matchedAlephs.map(egg => {
            const isAcquired = acquiredAlephs.has(egg.id);
            return (
              <motion.div
                key={egg.id}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.88 }}
                onClick={() => setEggModal(egg)}
                className={`relative flex flex-col group overflow-hidden rounded-xl border-2 transition-all cursor-pointer h-64 bg-gradient-to-b ${egg.bgGradient} ${egg.borderGlow}`}
              >
                {/* Radiant Glow Effect */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
                <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-20 pointer-events-none" style={{ backgroundColor: egg.accent }} />

                {/* Top Badges */}
                <div className="relative flex justify-between items-start p-3 z-10">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black px-2 py-0.5 rounded shadow-lg uppercase tracking-wider bg-black/80 border border-yellow-500/50 text-yellow-300 flex items-center gap-1">
                      <Sparkles size={12} className="animate-spin" style={{ animationDuration: '4s' }} /> ALEPH
                    </span>
                  </div>
                  <p className="text-sm font-black drop-shadow-md tracking-wide" style={{ color: egg.color }}>
                    {egg.sinner}
                  </p>
                </div>

                {/* Center Abnormality Codename */}
                <div className="relative z-10 px-3 py-1 my-auto text-center">
                  <div className="inline-block px-2.5 py-1 rounded-full bg-black/60 border border-white/15 text-[11px] font-mono text-gray-300">
                    ☣️ {egg.abnormality}
                  </div>
                </div>

                {/* Bottom Section */}
                <div className="relative mt-auto p-3 z-10">
                  <h3 className="font-black text-[17px] leading-tight text-white drop-shadow-lg mb-1 flex items-center gap-1.5">
                    {egg.name}
                  </h3>
                  <p className="text-[11px] italic text-gray-300 line-clamp-1 font-serif mb-2">
                    "{egg.quote}"
                  </p>
                  <div className="flex justify-between items-center pt-2 border-t border-white/15">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEggModal(egg); }} 
                      className="text-xs flex items-center gap-1 text-yellow-300 hover:text-white transition-colors bg-black/50 px-2 py-1 rounded border border-yellow-500/30 font-bold cursor-pointer"
                    >
                      <ShieldAlert size={12}/> Inspect Lore
                    </button>
                    <button 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setAcquiredAlephs(prev => {
                          const next = new Set(prev);
                          if (next.has(egg.id)) next.delete(egg.id);
                          else next.add(egg.id);
                          return next;
                        });
                      }} 
                      className={`text-xs px-2 py-1 rounded font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                        isAcquired ? 'bg-yellow-400 text-black shadow-[0_0_10px_rgba(250,204,21,0.6)]' : 'bg-black/70 text-white border border-white/20 hover:bg-white/20'
                      }`}
                    >
                      {isAcquired ? <><CheckCircle size={12}/> Synchronized</> : 'Synchronize'}
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {filteredEgos.map(ego => (
            <EgoCard 
              key={ego.name} 
              ego={ego} 
              meta={getMetadata(ego)} 
              acquired={acquiredEgos.has(ego.name)} 
              onToggleAcquired={toggleAcquiredEgo} 
              onEdit={() => setEditingId(ego)}
              onClickDetails={() => setDetailsId(ego)}
            />
          ))}
      </div>

      {editingId && (
        <EditMetadataModal 
          egoData={editingId} 
          currentMeta={getMetadata(editingId)} 
          onSave={(meta) => { updateCustomMetadata(editingId.name, meta); setEditingId(null); }} 
          onClose={() => setEditingId(null)} 
        />
      )}

      {detailsId && (
        <EgoDetailsModal 
          egoData={detailsId} 
          meta={getMetadata(detailsId)} 
          onClose={() => setDetailsId(null)} 
        />
      )}

      {eggModal && (
        <EasterEggEgoModal 
          ego={eggModal} 
          onClose={() => setEggModal(null)} 
        />
      )}
    </motion.div>
  );
}

function EditMetadataModal({ egoData, currentMeta, onSave, onClose }) {
  const [meta, setMeta] = useState(currentMeta);
  
  const toggleCost = (sin) => setMeta(prev => {
    const arr = prev.cost || [];
    return { ...prev, cost: arr.includes(sin) ? arr.filter(s => s !== sin) : [...arr, sin] };
  });

  const setAffinity = (sin) => setMeta(prev => ({ ...prev, affinity: prev.affinity === sin ? null : sin }));

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="glass-card max-w-md w-full p-6 relative bg-[#0a0a0a]" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-1 font-limbus text-[#c9a84c]">Edit E.G.O Data</h2>
        <p className="text-sm text-[#737373] mb-6">{egoData.name}</p>
        
        <div className="space-y-6">
          <div>
            <p className="text-sm font-bold mb-2">Resource Cost</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(SIN_COLORS).map(sin => (
                <button key={sin} onClick={() => toggleCost(sin)} className={`text-xs px-2 py-1 rounded border ${meta.cost?.includes(sin) ? 'border-white text-white' : 'border-[#333] text-[#737373]'}`} style={meta.cost?.includes(sin) ? {backgroundColor: SIN_COLORS[sin]} : {}}>
                  {sin}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-bold mb-2">Defensive Affinity</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(SIN_COLORS).map(sin => (
                <button key={sin} onClick={() => setAffinity(sin)} className={`text-xs px-2 py-1 rounded border ${meta.affinity === sin ? 'border-white text-white' : 'border-[#333] text-[#737373]'}`} style={meta.affinity === sin ? {backgroundColor: SIN_COLORS[sin]} : {}}>
                  {sin}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-8">
          <button onClick={onClose} className="px-4 py-2 rounded text-sm text-[#737373] hover:text-white transition-colors">Cancel</button>
          <button onClick={() => onSave(meta)} className="px-4 py-2 rounded text-sm font-bold bg-[#c9a84c] text-black hover:bg-[#d4b96b] transition-colors">Save Data</button>
        </div>
      </div>
    </div>
  );
}
