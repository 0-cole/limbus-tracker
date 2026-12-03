import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../stores/useStore.js';
import { CheckCircle, XCircle, AlertCircle, Calendar, Target, Flame, CalendarDays, Battery, Archive, Award, Trash2, Clock, Check, Sparkles, X, RotateCcw, Moon, ArrowRight, ShieldAlert } from 'lucide-react';
import { calculateLimbusGrind, generateRoadmap } from '../utils/limbusCalculator.js';
import { getNextResets, getLimbusCycleInfo } from '../utils/timeUtils.js';
import { getSeasonEndDate } from '../utils/seasonUtils.js';

import { useLocation, useNavigate } from 'react-router-dom';
import DailyCycleTracker from '../components/DailyCycleTracker.jsx';
import GasterApologyModal from '../components/GasterApologyModal.jsx';
import ManagerAvatar from '../components/ManagerAvatar.jsx';
import sinnersData from '../data/sinners.json';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DANTE_CLOCK_REACTIONS = [
  { sinner: 'Dante', quote: '< Tick-tock-tick-tock! > (The hands of your clock head revolve furiously in reverse, spewing bright red embers!)', color: '#ef4444' },
  { sinner: 'Faust', quote: '< Tick-tock... > Dante, Faust reminds you that winding the executive chronometer will not accelerate tomorrow\'s 05:00 server reset.', color: '#c084fc' },
  { sinner: 'Heathcliff', quote: 'Oi clockhead! Stop cranking your neck like a wind-up toy! You\'re making the whole bus rattle!', color: '#fb923c' },
  { sinner: 'Don Quixote', quote: 'HARK! MANAGER DANTE CRANKS THE SACRED CHRONOMETER OF DESTINY! TO BATTLE, VALIANT STEED!', color: '#fbbf24' },
  { sinner: 'Sinclair', quote: 'W-wait, did someone get wiped out in the mirror dungeon?! Why are you winding the clock right now, Dante?!', color: '#a78bfa' },
  { sinner: 'Ryōshū', quote: 'T.T. (Time-wasting Toddler). Spin that flame one more time and I\'ll carve off both hands.', color: '#f87171' },
  { sinner: 'Meursault', quote: 'Manager. Winding the clock without casualties expends Enkephalin with zero tactical return.', color: '#a3a3a3' },
  { sinner: 'Charon', quote: 'Tick tock. Dante sounds like metal cicada. Charon wants star candies, not ticking noises.', color: '#06b6d4' },
  { sinner: 'Vergilius', quote: 'Dante... If you break that clock handle off, you will be paying for the technician with your own liver.', color: '#ef4444' },
  { sinner: 'Hong Lu', quote: 'My, what a lovely ticking melody! It reminds me of the antique clockwork music boxes in my family manor~', color: '#34d399' },
  { sinner: 'Ishmael', quote: 'Dante, please stop playing with your head. We have real mirror dungeon routes to calculate.', color: '#38bdf8' }
];

export default function DashboardPage() {
  const { 
    weeklyProgress, updateWeekly, scheduleState, updateScheduleState, 
    bpState, updateBpState, inventory, wantList, identitiesData, egosData, 
    activeBanner, weeklyArchive = [], archiveCurrentWeek, deleteWeeklyArchive,
    resetWeeklyCalendar, managerProfile, injectBpExp
  } = useStore();
  const [showWhenGameStarts, setShowWhenGameStarts] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [showGasterApology, setShowGasterApology] = useState(false);
  const [showWalpurgisBanner, setShowWalpurgisBanner] = useState(() => {
    try {
      return sessionStorage.getItem('lt_walpurgis_banner_hidden') !== 'true';
    } catch (e) {
      return true;
    }
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hasParam = params.get('incident') === 'gaster_anomaly';
    const hasPendingSession = sessionStorage.getItem('limbus_gaster_apology_pending') === 'true';

    if (hasParam || hasPendingSession) {
      sessionStorage.removeItem('limbus_gaster_apology_pending');
      setShowGasterApology(true);
      navigate('/', { replace: true });
    }
  }, [location.search, navigate]);

  const cantoUnlockedHard = (bpState.canto === undefined || bpState.canto >= 8);
  const preferHardMd = bpState.preferHardMd !== false;
  const effectiveHasMdHard = cantoUnlockedHard && preferHardMd && (bpState.hasMdHard !== false);

  const [currentDayStr, setCurrentDayStr] = useState('');
  const [currentDayIndex, setCurrentDayIndex] = useState(0);

  const seasonEndDate = getSeasonEndDate(bpState);

  const targetItems = React.useMemo(() => {
    return [...(wantList || [])].map(name => {
      return identitiesData?.find(id => id.name === name) || egosData?.find(ego => ego.name === name);
    }).filter(Boolean);
  }, [wantList, identitiesData, egosData]);

  const calcItems = React.useMemo(() => {
    return targetItems.map(item => ({ sinnerId: item.sinner, rarity: !!item.grade ? 'EGO' : (item.rarity === 3 ? '000' : '00') }));
  }, [targetItems]);

  const calcResult = React.useMemo(() => calculateLimbusGrind(
    calcItems, inventory, { ...bpState, hasMdHard: effectiveHasMdHard }, scheduleState, seasonEndDate
  ), [calcItems, inventory, bpState, effectiveHasMdHard, scheduleState, seasonEndDate]);

  const roadmapData = React.useMemo(() => generateRoadmap(
    calcResult.daysLeft, calcResult.plannedRuns, scheduleState, { ...bpState, hasMdHard: effectiveHasMdHard }, targetItems, inventory
  ), [calcResult.daysLeft, calcResult.plannedRuns, scheduleState, bpState, effectiveHasMdHard, targetItems, inventory]);
  
  const todayRoadmap = (roadmapData?.roadmap ? roadmapData.roadmap[0] : roadmapData?.[0]) || { runs: 0, runsList: [] };
  const totalRequiredMd = todayRoadmap.runs || 0;

  useEffect(() => {
    const cycleInfo = getLimbusCycleInfo();
    const currentCycleKey = cycleInfo.cycleKey;
    const now = new Date();
    const localTodayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    setCurrentDayStr(localTodayKey);
    setCurrentDayIndex(now.getDay());

    const updated = { ...(weeklyProgress || {}) };
    if (!updated.dailyStatus) updated.dailyStatus = {};

    let needsUpdate = false;

    // Check if a local day rollover occurred (only mark missed across actual midnight local day boundaries)
    if (updated.lastCheckedLocalDate && updated.lastCheckedLocalDate !== localTodayKey) {
      if (updated.dailyStatus[updated.lastCheckedLocalDate] !== 'done') {
        if (scheduleState.dailiesDone || (scheduleState.dailiesProgress || 0) >= 5) {
          updated.dailyStatus[updated.lastCheckedLocalDate] = 'done';
        } else {
          updated.dailyStatus[updated.lastCheckedLocalDate] = 'missed';
        }
      }
      updated.lastCheckedLocalDate = localTodayKey;
      updated.lastCheckedCycle = currentCycleKey;
      needsUpdate = true;
    } else if (!updated.lastCheckedLocalDate) {
      updated.lastCheckedLocalDate = localTodayKey;
      updated.lastCheckedCycle = currentCycleKey;
      needsUpdate = true;
    }

    // Current local day entry
    if ((scheduleState.dailiesDone || (scheduleState.dailiesProgress || 0) >= 5) && updated.dailyStatus[localTodayKey] !== 'done') {
      updated.dailyStatus[localTodayKey] = 'done';
      needsUpdate = true;
    }

    if (needsUpdate) {
      updateWeekly(updated);
    }
  }, [updateWeekly, scheduleState.dailiesDone, scheduleState.dailiesProgress]);

  useEffect(() => {
    if (!window.electronAPI?.getGameLaunchPreference) return;
    window.electronAPI.getGameLaunchPreference().then(setShowWhenGameStarts).catch(() => {});
  }, []);

  // Calculate missed days to suggest backup plans
  const missedDaysCount = Object.values(weeklyProgress?.dailyStatus || {}).filter(v => v === 'missed').length;

  // Dante Clock Rewind Easter Egg
  const [clockSpinning, setClockSpinning] = useState(false);
  const [danteToast, setDanteToast] = useState(null);
  const danteTimeoutRef = useRef(null);

  const handleRewindClock = () => {
    setClockSpinning(true);
    setTimeout(() => setClockSpinning(false), 900);

    const randomReaction = DANTE_CLOCK_REACTIONS[Math.floor(Math.random() * DANTE_CLOCK_REACTIONS.length)];
    setDanteToast(randomReaction);

    if (danteTimeoutRef.current) clearTimeout(danteTimeoutRef.current);
    danteTimeoutRef.current = setTimeout(() => {
      setDanteToast(null);
    }, 6000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="p-6 text-limbus-text h-full overflow-y-auto">
      {/* Dante Clock Rewind Toast */}
      <AnimatePresence>
        {danteToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="dante-chrono-toast mb-6 p-4 rounded-xl border-2 shadow-[0_0_30px_rgba(239,68,68,0.35)] flex items-center justify-between gap-4 bg-gradient-to-r from-[#0e0a0a] via-[#1a0f0f] to-[#0e0a0a] relative overflow-hidden"
            style={{ borderColor: danteToast.color, color: '#f9fafb' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-black text-lg shrink-0 shadow-lg"
                style={{ backgroundColor: danteToast.color }}
              >
                ⏰
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-wider block" style={{ color: danteToast.color }}>
                  {danteToast.sinner} — Chrono Response
                </span>
                <p 
                  className="dante-chrono-text text-xs italic font-serif leading-relaxed mt-0.5"
                  style={{ color: '#f3f4f6' }}
                >
                  "{danteToast.quote}"
                </p>
              </div>
            </div>
            <button
              onClick={() => setDanteToast(null)}
              className="text-gray-400 hover:text-white p-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex justify-between items-center mb-8 pb-5 border-b border-limbus-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 
              onClick={handleRewindClock}
              className="text-3xl font-semibold font-limbus uppercase tracking-widest text-limbus-text cursor-pointer select-none hover:opacity-80 transition-opacity flex items-center gap-2"
              title="Wind Dante's clock"
            >
              MAIN
            </h1>
          </div>
          <p className="text-xs font-mono text-limbus-muted mt-1.5 flex items-center gap-2 tracking-wide">
            <Calendar size={14} /> {DAYS[currentDayIndex]}, {currentDayStr}
          </p>
        </div>

        {/* Manager Live Badge */}
        <div 
          onClick={() => navigate('/settings')}
          className="flex items-center gap-3.5 px-4 py-2.5 bg-limbus-surface border border-limbus-border hover:border-[var(--border-strong)] transition-colors cursor-pointer group"
          title="Manager settings"
        >
          <ManagerAvatar size="md" showBorder={true} />
          <div className="text-left hidden sm:block space-y-0.5">
            <div className="text-xs font-semibold text-limbus-text font-mono uppercase tracking-wider">
              Manager {managerProfile?.callSign || 'Dante'}
            </div>
            <div className="text-[11px] text-limbus-muted font-mono">
              Co-Pilot: {sinnersData.find(s => s.id === managerProfile?.favoriteSinner)?.name || 'Yi Sang'}
            </div>
          </div>
        </div>
      </div>

      {/* Active Target Extraction Notice (Nov 26 - Dec 10, 2026) */}
      {showWalpurgisBanner && (
        <div className="mb-6 p-4 bg-limbus-surface border border-limbus-border border-l-2 border-l-[var(--border-strong)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-limbus-text">
                Extraction [Nov 26 - Dec 10]
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-limbus-border text-limbus-muted">
                Season 8: Punctum
              </span>
            </div>
            <p className="text-xs text-limbus-muted leading-relaxed">
              [000] Haute Couture::Le Rouge B2F Skein Nest Gregor / [000] Le Noir B3F Drying Room Yi Sang (+ Overseer Announcer). Next: Spring Cultivation Rerun, Christmas Event.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/identities')}
              className="px-3.5 py-1.5 text-[11px] font-mono font-medium uppercase tracking-wider bg-limbus-card border border-limbus-border text-limbus-text hover:border-[var(--border-strong)] cursor-pointer flex items-center gap-1.5"
            >
              <span>IDs</span>
              <ArrowRight size={13} />
            </button>
            <button
              onClick={() => {
                setShowWalpurgisBanner(false);
                try { sessionStorage.setItem('lt_walpurgis_banner_hidden', 'true'); } catch (e) {}
              }}
              className="p-1.5 text-limbus-muted hover:text-limbus-text cursor-pointer"
              title="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 items-start">
        {/* Daily Cycle Tracker (Unified) */}
        <div className="lg:col-span-2">
          <DailyCycleTracker />
        </div>

        {/* Right Column: Battle Pass, Preferences & Contingency */}
        <div className="space-y-6">
          {/* Permanent Battle Pass Level & EXP Widget */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-limbus-border gap-2">
              <h2 className="text-sm font-semibold font-limbus uppercase tracking-widest text-limbus-text flex items-center gap-2">
                <Award size={16} className="text-limbus-muted" /> Battle Pass
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 bg-[var(--active-bg)] text-[var(--active-fg)]">
                  S8
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-[var(--bg-recess)] text-limbus-muted border border-limbus-border">
                  {bpState?.isPremium ? 'Limbus Pass' : 'Standard'}
                </span>
              </div>
            </div>

            {/* Level Controls */}
            <div className="space-y-5">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[11px] font-mono font-medium text-limbus-muted uppercase tracking-wider">
                    Pass Level
                  </label>
                  <span className="text-[11px] text-limbus-muted font-mono">
                    Target: Lv. {calcResult?.levelsNeeded || 120}+
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateBpState({ level: Math.max(1, (bpState?.level || 1) - 1) })}
                    className="w-9 h-9 bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text font-mono text-base flex items-center justify-center transition-colors cursor-pointer"
                    title="-1 Level"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={bpState?.level || 1}
                    onChange={(e) => updateBpState({ level: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="flex-1 bg-[var(--bg-recess)] border border-limbus-border px-3 py-1.5 text-center text-limbus-text font-mono font-semibold text-base outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateBpState({ level: (bpState?.level || 1) + 1 })}
                    className="w-9 h-9 bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text font-mono text-base flex items-center justify-center transition-colors cursor-pointer"
                    title="+1 Level"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBpState({ level: (bpState?.level || 1) + 5 })}
                    className="px-2.5 h-9 bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text font-mono text-xs flex items-center justify-center transition-colors cursor-pointer"
                    title="+5 Levels"
                  >
                    +5
                  </button>
                </div>
              </div>

              {/* EXP Progress Bar & Quick Adjustments */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[11px] font-mono font-medium text-limbus-muted uppercase tracking-wider">
                    Current EXP
                  </label>
                  <span className="text-xs font-mono text-limbus-text">
                    {bpState?.currentExp || 0} / 10
                  </span>
                </div>
                
                {/* Visual Progress Bar */}
                <div className="w-full bg-[var(--bg-recess)] h-2 overflow-hidden border border-limbus-border mb-3">
                  <div 
                    className="h-full bg-[var(--active-bg)] transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, ((bpState?.currentExp || 0) / 10) * 100))}%` }}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const curExp = bpState?.currentExp || 0;
                      if (curExp >= 2) updateBpState({ currentExp: curExp - 2 });
                      else if ((bpState?.level || 1) > 1) updateBpState({ level: (bpState?.level || 1) - 1, currentExp: curExp + 8 });
                    }}
                    className="flex-1 py-1.5 text-[11px] bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-muted hover:text-limbus-text font-mono transition-colors cursor-pointer"
                  >
                    -2 EXP
                  </button>
                  <button
                    type="button"
                    onClick={() => injectBpExp(2)}
                    className="flex-1 py-1.5 text-[11px] bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text font-mono transition-colors cursor-pointer"
                  >
                    +2 Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => injectBpExp(4)}
                    className="flex-1 py-1.5 text-[11px] bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-text font-mono transition-colors cursor-pointer"
                  >
                    +4 Weekly
                  </button>
                </div>
              </div>

              {/* Reset to Level 1 Action */}
              <div className="pt-3 border-t border-limbus-border flex justify-between items-center">
                <span className="text-[11px] text-limbus-muted font-mono">Season 8</span>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset Battle Pass to Level 1 (0 EXP)?')) {
                      updateBpState({ level: 1, currentExp: 0 });
                    }
                  }}
                  className="text-[11px] text-[var(--status-alert)] hover:underline font-mono transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw size={11} /> Reset Lv. 1
                </button>
              </div>
            </div>
          </div>

          {/* MD Hard Mode Preference Card */}
          <div className="glass-card p-6">
            <h2 className="text-sm font-semibold mb-3 font-limbus uppercase tracking-widest text-limbus-text flex items-center gap-2">
              <Flame size={16} className="text-limbus-muted" /> Mirror Dungeon Mode
            </h2>
            {cantoUnlockedHard ? (
              <div>
                <p className="text-xs text-limbus-muted mb-4 leading-relaxed">
                  Hard Mode unlocked. Plan 1 Hard run (18 mod, 225 EXP) or 3 Regular runs (15 mod, 135 EXP).
                </p>
                <div className="space-y-2">
                  <label className={`flex items-center justify-between p-3 border cursor-pointer transition-colors ${
                    preferHardMd ? 'bg-limbus-surface border-[var(--border-strong)]' : 'bg-[var(--bg-recess)] border-limbus-border hover:border-[var(--border-strong)]'
                  }`}>
                    <div>
                      <div className="text-limbus-text text-xs font-semibold">Hard Mode (18 mod)</div>
                      <div className="text-[11px] text-limbus-muted mt-0.5">225 EXP, 3 bonuses at once</div>
                    </div>
                    <input 
                      type="radio" 
                      name="mdPref" 
                      checked={preferHardMd} 
                      onChange={() => updateBpState({ preferHardMd: true, hasMdHard: true })} 
                      className="w-4 h-4 accent-[var(--active-bg)]" 
                    />
                  </label>

                  <label className={`flex items-center justify-between p-3 border cursor-pointer transition-colors ${
                    !preferHardMd ? 'bg-limbus-surface border-[var(--border-strong)]' : 'bg-[var(--bg-recess)] border-limbus-border hover:border-[var(--border-strong)]'
                  }`}>
                    <div>
                      <div className="text-limbus-text text-xs font-semibold">Regular Only (5 mod/run)</div>
                      <div className="text-[11px] text-limbus-muted mt-0.5">45 EXP per bonus, 15 mod total</div>
                    </div>
                    <input 
                      type="radio" 
                      name="mdPref" 
                      checked={!preferHardMd} 
                      onChange={() => updateBpState({ preferHardMd: false, hasMdHard: false })} 
                      className="w-4 h-4 accent-[var(--active-bg)]" 
                    />
                  </label>
                </div>
              </div>
            ) : (
              <p className="text-xs text-limbus-muted leading-relaxed">
                Progress: <strong className="text-limbus-text">Canto {bpState.canto || 1}</strong>. Hard Mode unlocks at Canto VIII. Weekly runs calculated as Regular (5 mod).
              </p>
            )}
          </div>

          {/* Missed Days & Backup Plans */}
          <div className="glass-card p-6">
            <h2 className="text-sm font-semibold mb-3 font-limbus uppercase tracking-widest text-limbus-text flex items-center gap-2">
              <AlertCircle size={16} className={missedDaysCount > 0 ? 'text-[var(--status-alert)]' : 'text-limbus-muted'} /> Contingency
            </h2>
            {missedDaysCount === 0 ? (
              <p className="text-limbus-muted text-xs leading-relaxed">On schedule. No adjustment required.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs text-limbus-text">Missed <span className="font-mono font-semibold text-[var(--status-alert)]">{missedDaysCount}</span> daily cycle(s).</p>
                  <button 
                    onClick={() => {
                      const updated = { ...(weeklyProgress || {}) };
                      const newStatus = { ...(updated.dailyStatus || {}) };
                      Object.keys(newStatus).forEach(k => {
                        if (newStatus[k] === 'missed') newStatus[k] = 'done';
                      });
                      updateWeekly({ ...updated, dailyStatus: newStatus });
                    }}
                    className="text-[11px] px-2.5 py-1 bg-[var(--bg-recess)] text-limbus-text border border-limbus-border hover:border-[var(--border-strong)] font-mono transition-colors cursor-pointer"
                  >
                    Clear Missed
                  </button>
                </div>
                <div className="p-3 bg-[var(--bg-recess)] border border-limbus-border">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-limbus-text mb-1">Schedule Adjusted</p>
                  <p className="text-xs text-limbus-muted leading-relaxed">Missed EXP redistributed across remaining season days.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Weekly Calendar Overview */}
      {(() => {
        const { nextWeekly } = getNextResets(Date.now());
        const resetDate = new Date(nextWeekly);
        const resetDayIndex = resetDate.getDay();
        const resetDayName = DAYS[resetDayIndex];
        const resetTimeStr = resetDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

        const activeCycle = getLimbusCycleInfo();
        const now = new Date();
        const localDayIndex = now.getDay();
        const localDayName = DAYS[localDayIndex];

        // Sunday of current local week
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - localDayIndex);
        startOfWeek.setHours(0, 0, 0, 0);

        return (
          <div className="glass-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-limbus-border">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-sm font-semibold font-limbus uppercase tracking-widest text-limbus-text">Weekly Log</h2>
                <span className="text-[11px] px-2.5 py-1 font-mono bg-[var(--bg-recess)] text-limbus-muted border border-limbus-border">
                  {activeCycle.isAfterResetToday 
                    ? `${localDayName} Post-Reset (5:00 PM - 11:59 PM)`
                    : `${localDayName} Pre-Reset (12:00 AM - ${activeCycle.resetLocalTime})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Clear daily status marks for this week?")) {
                      resetWeeklyCalendar();
                    }
                  }}
                  className="btn-inline text-[11px] text-limbus-muted hover:text-limbus-text bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] px-2.5 py-1 font-mono transition-colors cursor-pointer"
                  title="Clear weekly marks"
                >
                  Reset Week
                </button>
                {bpState.asapMode && (
                  <span className="text-[10px] px-2 py-0.5 font-mono uppercase bg-[var(--active-bg)] text-[var(--active-fg)]">
                    ASAP
                  </span>
                )}
              </div>
              <span className="text-[11px] font-mono text-limbus-muted w-fit">
                Resets {resetDayName}, {resetTimeStr} (06:00 KST)
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {DAYS.map((day, idx) => {
                const colDate = new Date(startOfWeek);
                colDate.setDate(startOfWeek.getDate() + idx);
                const colYear = colDate.getFullYear();
                const colMonth = String(colDate.getMonth() + 1).padStart(2, '0');
                const colDayNum = String(colDate.getDate()).padStart(2, '0');
                const localDateKey = `${colYear}-${colMonth}-${colDayNum}`;

                const isCurrentCycle = (idx === localDayIndex);
                const isPastDay = (idx < localDayIndex);
                const isResetDay = idx === resetDayIndex;

                const status = weeklyProgress?.dailyStatus?.[localDateKey] || (isCurrentCycle && (scheduleState.dailiesDone || (scheduleState.dailiesProgress || 0) >= 5) ? 'done' : undefined);

                const todayRuns = scheduleState.todayLoggedRuns || [];
                const mdDoneToday = isCurrentCycle && (totalRequiredMd > 0 ? todayRuns.length >= totalRequiredMd : (scheduleState.mdTodayDone || todayRuns.length > 0));
                const mdInProgressToday = isCurrentCycle && (totalRequiredMd > 0 && todayRuns.length > 0 && todayRuns.length < totalRequiredMd);

                let bgClass = "bg-limbus-surface/60 border-limbus-border/60 text-limbus-text";
                let icon = null;

                if (status === 'done') {
                  bgClass = "bg-amber-500/15 border-amber-500 text-limbus-text shadow-[0_0_12px_rgba(201,168,76,0.2)]";
                  icon = <CheckCircle className="text-amber-500 mx-auto mt-2" size={20} />;
                } else if (status === 'missed' && isPastDay) {
                  bgClass = "bg-red-500/15 border-red-500/40 text-limbus-text";
                  icon = (
                    <div className="flex flex-col items-center">
                      <XCircle className="text-red-500 mx-auto mt-2" size={20} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const updated = { ...(weeklyProgress || {}) };
                          const newStatus = { ...(updated.dailyStatus || {}) };
                          newStatus[localDateKey] = 'done';
                          updateWeekly({ ...updated, dailyStatus: newStatus });
                        }}
                        className="btn-inline text-[9px] text-emerald-600 dark:text-emerald-400 hover:underline mt-1 cursor-pointer font-bold"
                      >
                        Mark Done
                      </button>
                    </div>
                  );
                } else if (isPastDay) {
                  bgClass = "bg-limbus-surface/30 border-limbus-border/30 opacity-70 text-limbus-muted";
                } else if (isCurrentCycle) {
                  bgClass = mdDoneToday 
                    ? "bg-emerald-500/15 border-2 border-emerald-500/80 text-limbus-text shadow-[0_0_12px_rgba(16,185,129,0.25)]" 
                    : mdInProgressToday 
                      ? "bg-amber-500/15 border-2 border-amber-500/80 text-limbus-text shadow-[0_0_12px_rgba(245,158,11,0.25)]" 
                      : "bg-limbus-surface border-2 border-amber-400/90 text-limbus-text shadow-[0_0_12px_rgba(234,179,8,0.25)]";
                }

                return (
                  <div key={day} className={`p-3 rounded-lg border text-center transition-all ${bgClass}`}>
                    <div className="flex items-center justify-center gap-1">
                      <p className={`text-xs font-black tracking-wide ${isCurrentCycle ? 'text-amber-500 dark:text-amber-400 font-extrabold' : 'text-limbus-text font-bold'}`}>{day.slice(0,3)}</p>
                      {isResetDay && <span className="text-[8px] bg-amber-500/30 text-amber-600 dark:text-amber-300 font-black px-1 rounded">Reset</span>}
                    </div>
                    <p className={`text-[11px] font-mono font-bold mt-0.5 ${isCurrentCycle ? 'text-amber-600 dark:text-amber-300' : 'text-limbus-muted'}`}>{colDate.getDate()}</p>
                    {isCurrentCycle && (
                      <span className="text-[8px] bg-amber-500/25 text-amber-700 dark:text-amber-300 font-black px-1.5 py-0.5 rounded block mt-1 uppercase tracking-wider">Active</span>
                    )}
                    {icon}
                    {mdDoneToday && (
                      <div className="mt-1.5 text-[9px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-bold px-1 py-0.5 rounded border border-emerald-500/30">
                        MD Done
                      </div>
                    )}
                    {mdInProgressToday && (
                      <div className="mt-1.5 text-[9px] bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold px-1 py-0.5 rounded border border-amber-500/30">
                        ⏳ MD {todayRuns.length}/{totalRequiredMd}
                      </div>
                    )}
                    {isResetDay && scheduleState.weekliesDone && (
                      <div className="mt-1.5 text-[9px] bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold px-1 py-0.5 rounded border border-amber-500/30">
                        Weeklies
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ── Total User Progress & Weekly Archives ── */}
      {(() => {
        const curWeek = scheduleState.currentWeekStats || {};
        const todayRuns = scheduleState.todayLoggedRuns || [];
        const todayShards = scheduleState.todayLoggedShards || [];
        
        const currentWeekRuns = (curWeek.mdRuns || 0) + todayRuns.length;
        const currentWeekExp = (curWeek.expEarned || 0) + todayRuns.reduce((s, r) => s + (r.exp || 0), 0);
        const currentWeekShards = (curWeek.shardsEarned || 0) + todayShards.reduce((s, sh) => s + (sh.amount > 0 ? sh.amount : 0), 0);
        const currentWeekCrates = (curWeek.cratesEarned || 0) + todayShards.filter(s => s.crateType).reduce((s, c) => s + (c.amount > 0 ? c.amount : 0), 0);

        const lifetimeRuns = weeklyArchive.reduce((acc, a) => acc + (a.mdRunsCompleted || 0), 0) + currentWeekRuns;
        const lifetimeExp = weeklyArchive.reduce((acc, a) => acc + (a.totalExpEarned || 0), 0) + currentWeekExp;
        const lifetimeShards = weeklyArchive.reduce((acc, a) => acc + (a.shardsEarned || 0), 0) + currentWeekShards;
        const lifetimeCrates = weeklyArchive.reduce((acc, a) => acc + (a.cratesEarned || 0), 0) + currentWeekCrates;

        return (
          <div className="mt-10 pt-8 border-t border-limbus-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-semibold font-limbus uppercase tracking-widest text-limbus-text flex items-center gap-2">
                  <Award size={18} className="text-limbus-muted" /> Totals &amp; Archives
                </h2>
                <p className="text-xs text-limbus-muted mt-1">
                  Lifetime output and archived weekly cycles.
                </p>
              </div>

              <button
                onClick={() => {
                  if (window.confirm('Archive current weekly cycle?')) {
                    archiveCurrentWeek();
                  }
                }}
                className="px-3.5 py-2 bg-limbus-surface border border-limbus-border hover:border-[var(--border-strong)] text-xs font-mono text-limbus-text transition-colors flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                title="Archive current cycle"
              >
                <Archive size={14} />
                <span>Archive Cycle</span>
              </button>
            </div>

            {/* Lifetime Summary KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="glass-card p-4 text-center">
                <span className="text-[10px] font-mono uppercase text-limbus-muted tracking-wider block mb-1.5">Lifetime MD Runs</span>
                <span className="text-2xl font-semibold text-limbus-text font-mono">{lifetimeRuns}</span>
              </div>
              <div className="glass-card p-4 text-center">
                <span className="text-[10px] font-mono uppercase text-limbus-muted tracking-wider block mb-1.5">Lifetime EXP</span>
                <span className="text-2xl font-semibold text-limbus-text font-mono">+{lifetimeExp}</span>
              </div>
              <div className="glass-card p-4 text-center">
                <span className="text-[10px] font-mono uppercase text-limbus-muted tracking-wider block mb-1.5">Shards Logged</span>
                <span className="text-2xl font-semibold text-limbus-text font-mono">+{lifetimeShards}</span>
              </div>
              <div className="glass-card p-4 text-center">
                <span className="text-[10px] font-mono uppercase text-limbus-muted tracking-wider block mb-1.5">Archived Weeks</span>
                <span className="text-2xl font-semibold text-limbus-text font-mono">{weeklyArchive.length}</span>
              </div>
            </div>

            {/* Current Cycle Live Stats */}
            <div className="bg-limbus-surface border border-limbus-border p-4 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-limbus-text">Current Cycle</span>
                <span className="text-[11px] text-limbus-muted font-mono">Resets Wed 5:00 PM EST</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[var(--bg-recess)] p-3 border border-limbus-border">
                  <span className="text-limbus-muted text-[10px] font-mono uppercase block mb-1">Runs</span>
                  <span className="text-limbus-text font-semibold font-mono text-sm">{currentWeekRuns}</span>
                </div>
                <div className="bg-[var(--bg-recess)] p-3 border border-limbus-border">
                  <span className="text-limbus-muted text-[10px] font-mono uppercase block mb-1">EXP</span>
                  <span className="text-limbus-text font-semibold font-mono text-sm">+{currentWeekExp}</span>
                </div>
                <div className="bg-[var(--bg-recess)] p-3 border border-limbus-border">
                  <span className="text-limbus-muted text-[10px] font-mono uppercase block mb-1">Shards</span>
                  <span className="text-limbus-text font-semibold font-mono text-sm">+{currentWeekShards}</span>
                </div>
                <div className="bg-[var(--bg-recess)] p-3 border border-limbus-border">
                  <span className="text-limbus-muted text-[10px] font-mono uppercase block mb-1">Bonuses Left</span>
                  <span className="text-limbus-text font-semibold font-mono text-sm">{Math.max(0, 3 - (scheduleState.mdBonusesClaimed || 0))} / 3</span>
                </div>
              </div>
            </div>

            {/* Past Weekly Archives Accordion / History */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-widest text-limbus-muted flex items-center gap-2">
                <Archive size={14} /> Archived Records ({weeklyArchive.length})
              </h3>

              {weeklyArchive.length === 0 ? (
                <div className="glass-card p-8 text-center">
                  <Archive size={26} className="mx-auto text-limbus-muted mb-2 opacity-60" />
                  <p className="text-sm font-medium text-limbus-text">No archived cycles</p>
                  <p className="text-xs text-limbus-muted max-w-md mx-auto mt-1">
                    Cycles archive automatically on Wednesday 5:00 PM EST reset.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {weeklyArchive.map((entry) => (
                    <div
                      key={entry.id}
                      className="glass-card bg-limbus-surface border border-limbus-border/60 hover:border-amber-500/40 transition-colors rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-limbus-text text-sm">{entry.weekLabel}</span>
                          {entry.weekliesCompleted && (
                            <span className="text-[9px] bg-yellow-500/20 text-yellow-300 font-bold px-1.5 py-0.5 rounded border border-yellow-500/30">
                              Weeklies Completed
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-limbus-muted font-mono">
                          <span>MDs: <strong className="text-limbus-text">{entry.mdRunsCompleted || 0}</strong></span>
                          <span>EXP: <strong className="text-green-400">+{entry.totalExpEarned || 0}</strong></span>
                          <span>Shards: <strong className="text-yellow-400">+{entry.shardsEarned || 0}</strong></span>
                          {entry.cratesEarned > 0 && <span>Crates: <strong className="text-amber-300">+{entry.cratesEarned}</strong></span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end md:self-auto">
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete archive record for ${entry.weekLabel}?`)) {
                              deleteWeeklyArchive(entry.id);
                            }
                          }}
                          className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                          title="Delete archive entry"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Data Management Section */}
      <div className="mt-12 pt-8 border-t border-[#333]">
        <h2 className="text-xl font-bold mb-4 font-limbus text-red-400 flex items-center gap-2">
          <AlertCircle size={20} /> App Settings & Data
        </h2>
        
        <div className="space-y-4">

          {window.electronAPI?.setGameLaunchPreference && (
            <label className="glass-card bg-limbus-surface border border-limbus-border/60 p-6 rounded-xl flex flex-col md:flex-row items-center justify-between gap-6 cursor-pointer">
              <div>
                <h3 className="font-bold text-limbus-text mb-1">Open when Limbus Company starts</h3>
                <p className="text-sm text-limbus-muted">The tracker starts quietly in the background with Windows so it can open when the game launches. Turn this off to disable both behaviors.</p>
              </div>
              <input
                type="checkbox"
                checked={showWhenGameStarts}
                onChange={async (event) => {
                  const enabled = event.target.checked;
                  setShowWhenGameStarts(enabled);
                  const saved = await window.electronAPI.setGameLaunchPreference(enabled);
                  if (!saved) setShowWhenGameStarts(!enabled);
                }}
                className="w-5 h-5 accent-[#c9a84c]"
              />
            </label>
          )}

          <div className="bg-red-900/10 border border-red-900/50 p-6 rounded-lg flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-bold text-white mb-1">Hard Reset Database</h3>
              <p className="text-sm text-gray-400">This will permanently wipe all of your inventory, settings, and checklists, and run the initial setup wizard again.</p>
            </div>
            <button 
              onClick={async () => {
                if (window.confirm('Are you absolutely sure you want to wipe all data? This will reset all IDs, inventory, and settings, and start the setup wizard again.')) {
                   await useStore.getState().resetAllData();
                   window.location.reload();
                }
              }}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded transition-colors whitespace-nowrap shadow-[0_0_15px_rgba(220,38,38,0.3)]"
            >
              Wipe All Data
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showGasterApology && (
          <GasterApologyModal
            isOpen={showGasterApology}
            onClose={() => setShowGasterApology(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
