import React, { useState } from 'react';
import { Target, Flame, CalendarDays, CheckCircle, Swords, PackagePlus, Sparkles, Zap, X, Shuffle } from 'lucide-react';
import { useStore } from '../stores/useStore';
import { calculateLimbusGrind, generateRoadmap, normalizeSinnerId, getOwnedShards } from '../utils/limbusCalculator.js';
import { getNextResets, getLimbusCycleInfo } from '../utils/timeUtils.js';
import { getSeasonEndDate } from '../utils/seasonUtils.js';
import { getEnkephalinCapForLevel, getEnkephalinCountdown } from '../utils/enkephalinLevels.js';
import sinnersData from '../data/sinners.json';

export default function DailyCycleTracker() {
  const { 
    scheduleState, 
    updateScheduleState, 
    weeklyProgress,
    updateWeekly,
    bpState, 
    updateBpState,
    injectBpExp, 
    logMdRun, 
    undoMdRun, 
    addShards,
    undoAddShards,
    openCratesForSinner,
    addCrates,
    inventory, 
    updateInventory,
    toggleDailyMissionStep,
    setAllDailyMissions,
    toggleWeeklyMissionStep,
    setAllWeeklyMissions,
    saveStore,
    wantList, 
    identitiesData, 
    egosData 
  } = useStore();

  const cantoUnlockedHard = (bpState.canto === undefined || bpState.canto >= 8);
  const effectiveHasMdHard = cantoUnlockedHard && (bpState.preferHardMd !== false) && (bpState.hasMdHard !== false);

  const seasonEndDate = getSeasonEndDate(bpState);

  const targetItems = [...(wantList || [])].map(name => {
    return identitiesData?.find(id => id.name === name) || egosData?.find(ego => ego.name === name);
  }).filter(Boolean);
  const calcItems = targetItems.map(item => ({ sinnerId: item.sinner, rarity: !!item.grade ? 'EGO' : (item.rarity === 3 ? '000' : '00') }));

  const calcResult = React.useMemo(() => calculateLimbusGrind(
    calcItems, inventory, { ...bpState, hasMdHard: effectiveHasMdHard }, scheduleState, seasonEndDate
  ), [calcItems, inventory, bpState, effectiveHasMdHard, scheduleState, seasonEndDate]);

  const roadmapData = React.useMemo(() => generateRoadmap(
    calcResult.daysLeft, calcResult.plannedRuns, scheduleState, { ...bpState, hasMdHard: effectiveHasMdHard }, targetItems, inventory
  ), [calcResult.daysLeft, calcResult.plannedRuns, scheduleState, bpState, effectiveHasMdHard, targetItems, inventory]);
  
  const todayRoadmap = (roadmapData?.roadmap ? roadmapData.roadmap[0] : roadmapData?.[0]) || { runs: 0, runsList: [] };
  const mdRequiredToday = todayRoadmap.runs > 0;

  const [timeUntilDaily, setTimeUntilDaily] = useState('');
  const [timeUntilMd, setTimeUntilMd] = useState('');
  const [showManualLogger, setShowManualLogger] = useState(false);
  const [showShardLogger, setShowShardLogger] = useState(false);

  const defaultTargetSinner = bpState.targetSinnerForCrates || (targetItems[0]?.sinner ? normalizeSinnerId(targetItems[0].sinner) : 'sinclair');

  const [selectedSinner, setSelectedSinner] = useState(defaultTargetSinner);
  const [shardAmount, setShardAmount] = useState(20);

  const [shardLoggerTab, setShardLoggerTab] = useState((inventory.nominableCrates || 0) > 0 ? 'open_crates' : 'direct_log');
  const [cratesToOpen, setCratesToOpen] = useState(1);
  const [cratesShardsResult, setCratesShardsResult] = useState(2);
  const [cratesTargetSinner, setCratesTargetSinner] = useState(defaultTargetSinner);
  const [manualShardsEdited, setManualShardsEdited] = useState(false);

  const handleCratesCountChange = (count) => {
    const clamped = Math.max(1, count);
    setCratesToOpen(clamped);
    if (!manualShardsEdited) {
      const rate = bpState.safeMath ? 1.5 : 2.0;
      setCratesShardsResult(Math.round(clamped * rate));
    }
  };

  const [randomCratesToOpen, setRandomCratesToOpen] = useState(5);
  const [randomShardsResult, setRandomShardsResult] = useState(10);
  const [randomTargetSinner, setRandomTargetSinner] = useState(defaultTargetSinner);
  const [randomShardsEdited, setRandomShardsEdited] = useState(false);

  const handleRandomCratesCountChange = (count) => {
    const clamped = Math.max(1, count);
    setRandomCratesToOpen(clamped);
    if (!randomShardsEdited) {
      const rate = bpState.safeMath ? 1.5 : 2.0;
      setRandomShardsResult(Math.round(clamped * rate));
    }
  };

  const [showEnkephalinModal, setShowEnkephalinModal] = useState(false);
  const [enkephalinModalTrigger, setEnkephalinModalTrigger] = useState('md');
  const [enkephalinInputVal, setEnkephalinInputVal] = useState(inventory.enkephalin !== undefined ? inventory.enkephalin : (inventory.maxEnkephalin || 119));
  const [companyLevelInputVal, setCompanyLevelInputVal] = useState(inventory.companyLevel || 35);
  const [enkephalinCountdown, setEnkephalinCountdown] = useState(() => getEnkephalinCountdown(inventory));

  React.useEffect(() => {
    const updateCountdown = () => {
      setEnkephalinCountdown(getEnkephalinCountdown(inventory));
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [inventory]);

  const promptEnkephalinSync = (trigger = 'md') => {
    setEnkephalinModalTrigger(trigger);
    setEnkephalinInputVal(inventory.enkephalin !== undefined ? inventory.enkephalin : (inventory.maxEnkephalin || 119));
    setCompanyLevelInputVal(inventory.companyLevel || 35);
    setShowEnkephalinModal(true);
  };

  const [cycleInfo, setCycleInfo] = useState(getLimbusCycleInfo());

  React.useEffect(() => {
    const updateTimers = () => {
      const now = Date.now();
      const info = getLimbusCycleInfo(now);
      setCycleInfo(info);

      const { nextDaily, nextMdWeekly } = getNextResets(now);
      const nextDailyDate = new Date(nextDaily);
      const nextMdDate = new Date(nextMdWeekly);
      
      const localTimeDaily = nextDailyDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      const localDayMd = nextMdDate.toLocaleDateString('en-US', { weekday: 'short' });
      const localTimeMd = nextMdDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

      const formatDiff = (target) => {
        const diffMs = target - now;
        if (diffMs <= 0) return 'Resetting...';
        const d = Math.floor(diffMs / 86400000);
        const h = Math.floor((diffMs % 86400000) / 3600000);
        const m = Math.floor((diffMs % 3600000) / 60000);
        return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
      };
      
      setTimeUntilDaily(`${formatDiff(nextDaily)} (${localTimeDaily})`);
      setTimeUntilMd(`${formatDiff(nextMdWeekly)} (${localDayMd} ${localTimeMd})`);
    };
    updateTimers();
    const interval = setInterval(updateTimers, 60000);
    return () => clearInterval(interval);
  }, []);

  const bonusesClaimed = scheduleState.mdBonusesClaimed || 0;
  const bonusesAvailable = Math.max(0, 3 - bonusesClaimed);
  
  // Strictly filter logged runs & shards so they disappear after the 2-part daily cycle resets
  const activeCycle = getLimbusCycleInfo();
  const todayRuns = (scheduleState.todayLoggedRuns || []).filter(r => (r.timestamp || 0) >= activeCycle.cycleStartMs);
  const todayShards = (scheduleState.todayLoggedShards || []).filter(s => (s.timestamp || 0) >= activeCycle.cycleStartMs);

  const totalRequiredMd = todayRoadmap?.plannedRuns !== undefined ? todayRoadmap.plannedRuns : (todayRoadmap?.runs || 0);
  const isMdCompletedToday = scheduleState.mdTodayDone || (totalRequiredMd > 0 ? todayRuns.length >= totalRequiredMd : todayRuns.length > 0);
  const isMdInProgress = !isMdCompletedToday && totalRequiredMd > 0 && todayRuns.length > 0 && todayRuns.length < totalRequiredMd;

  // Toggle today's required runs
  const handleToggleRequiredMd = () => {
    if (isMdCompletedToday) {
      // Undo all runs logged today
      todayRuns.forEach(r => undoMdRun(r.id));
      updateScheduleState({ mdTodayDone: false });
    } else {
      // Automatically log the remaining runs specified in today's roadmap
      if (todayRoadmap.runsList && todayRoadmap.runsList.length > 0) {
        todayRoadmap.runsList.forEach(run => {
          logMdRun(run.runKey || (run.type === 'Hard Bonus' ? 'hard_bonus' : run.type === 'Normal Bonus' ? 'normal_bonus' : 'normal_nobonus'));
        });
      } else {
        // Fallback default run for rest day
        if (effectiveHasMdHard && bonusesAvailable >= 3) {
          logMdRun('hard_bonus');
        } else if (bonusesAvailable >= 1) {
          logMdRun('normal_bonus');
        } else {
          logMdRun('normal_nobonus');
        }
      }
      updateScheduleState({ mdTodayDone: true });
      promptEnkephalinSync('md');
    }
  };

  return (
    <div className="glass-card p-0 overflow-hidden h-full flex flex-col">
      <div className="bg-limbus-surface px-5 py-4 border-b border-limbus-border flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-sm font-semibold font-limbus uppercase tracking-widest text-limbus-text flex items-center gap-2">
          <CalendarDays size={16} className="text-limbus-muted" /> Daily Cycle
        </h2>
        <div className="text-right flex items-center gap-4 flex-wrap">
          <button 
            onClick={() => promptEnkephalinSync('manual')}
            className="text-xs bg-[var(--bg-recess)] hover:bg-limbus-card border border-limbus-border hover:border-[var(--border-strong)] px-3 py-1.5 flex items-center gap-2.5 transition-colors text-limbus-text cursor-pointer"
            title={`Manager Lv. ${inventory.companyLevel || 35} | Cap ${inventory.maxEnkephalin || 119}`}
          >
            <span className="text-[11px] font-mono text-limbus-muted">
              Lv.{inventory.companyLevel || 35}
            </span>
            <div className="flex items-center gap-1 font-mono">
              <Zap size={12} className="text-limbus-muted" />
              <span className="font-semibold text-limbus-text text-xs">
                {inventory.enkephalin !== undefined ? inventory.enkephalin : (inventory.maxEnkephalin || 119)}
              </span>
              {(inventory.enkephalin || 0) > (inventory.maxEnkephalin || 119) ? (
                <span className="text-[10px] text-limbus-muted font-mono">OVER</span>
              ) : (
                <span className="text-[11px] text-limbus-muted">/{inventory.maxEnkephalin || 119}</span>
              )}
            </div>
            {!enkephalinCountdown.isFull && (
              <span className="text-[11px] text-limbus-muted font-mono pl-2 border-l border-limbus-border">
                +{enkephalinCountdown.nextPointStr}
              </span>
            )}
          </button>
          <div className="text-xs text-limbus-muted font-mono">Daily <span className="text-limbus-text">{timeUntilDaily}</span></div>
          <div className="text-xs text-limbus-muted font-mono">MD <span className="text-limbus-text">{timeUntilMd}</span></div>
        </div>
      </div>

      {/* ACTIVE CYCLE DISTINCTION BANNER */}
      <div className="bg-[var(--bg-recess)] px-5 py-3 border-b border-limbus-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="px-2 py-0.5 font-mono uppercase tracking-wider text-[10px] bg-[var(--active-bg)] text-[var(--active-fg)] font-semibold">
            {cycleInfo.isAfterResetToday ? "Next Cycle" : "Active Cycle"}
          </span>
          <span className="text-limbus-text font-mono">
            {cycleInfo.cycleDateLabel}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 border border-limbus-border text-limbus-muted bg-limbus-surface">
            {cycleInfo.windowPhase} ({cycleInfo.windowTimeRange})
          </span>
          <span className="text-limbus-muted text-[11px] font-mono">
            {cycleInfo.isAfterResetToday 
              ? `Since ${cycleInfo.startLocalTime} / 06:00 KST` 
              : `Until ${cycleInfo.resetLocalTime} / 06:00 KST`}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-limbus-muted font-mono shrink-0">
          <span>Reset</span>
          <span className="text-limbus-text font-semibold">{cycleInfo.remainingStr}</span>
          <div className="relative group cursor-pointer text-limbus-muted hover:text-limbus-text">
            <span className="inline-flex items-center justify-center w-4 h-4 border border-limbus-border text-[10px]">?</span>
            <div className="absolute right-0 top-6 z-50 w-72 p-3.5 bg-limbus-card border border-[var(--border-strong)] text-[11px] text-limbus-muted opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none leading-relaxed font-sans">
              <p className="font-mono font-semibold text-limbus-text mb-1.5 uppercase tracking-wider">Server Cycle (06:00 KST)</p>
              <p className="mb-1.5">Daily reset occurs at 06:00 KST ({cycleInfo.resetLocalTime} local).</p>
              <p>{cycleInfo.isAfterResetToday 
                ? `Current entries count toward ${cycleInfo.cycleDayName}'s cycle until ${cycleInfo.resetLocalTime} tomorrow.` 
                : `Current entries count toward ${cycleInfo.cycleDayName}'s cycle until ${cycleInfo.resetLocalTime} today.`}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5 flex-1 flex flex-col justify-start">
        
        {/* REQUIRED MD TODAY SECTION */}
        <div className={`p-5 border transition-colors ${
          isMdCompletedToday 
            ? 'bg-limbus-surface border-[var(--status-ok)]' 
            : 'bg-[var(--bg-recess)] border-[var(--border-strong)]'
        }`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <Flame size={16} className={isMdCompletedToday ? 'text-[var(--status-ok)]' : 'text-limbus-muted'} />
                <h3 className="font-semibold text-base text-limbus-text">
                  {isMdCompletedToday 
                    ? "Mirror Dungeon Complete" 
                    : isMdInProgress
                      ? `Mirror Dungeon (${todayRuns.length}/${totalRequiredMd})`
                      : mdRequiredToday 
                        ? "Mirror Dungeon Due" 
                        : "No Mirror Dungeon Scheduled"}
                </h3>
              </div>
              
              {mdRequiredToday ? (
                <div>
                  <p className="text-xs text-limbus-muted mb-2.5 leading-relaxed">
                    {isMdCompletedToday 
                      ? `${todayRuns.length}/${totalRequiredMd} logged. Pass EXP and weekly bonuses updated.` 
                      : isMdInProgress
                        ? `${totalRequiredMd - todayRuns.length} run(s) remaining for this cycle.`
                        : `Required today: ${totalRequiredMd} run(s).`}
                  </p>
                  {isMdCompletedToday ? (
                    <div className="flex flex-wrap gap-2">
                      {todayRuns.map((r, i) => (
                        <span key={i} className="text-xs font-mono px-2.5 py-1 bg-limbus-card text-limbus-text border border-limbus-border flex items-center gap-1.5">
                          <span>{r.label || r.type}</span>
                          <span className="text-[11px] text-limbus-muted">+{r.exp} EXP</span>
                        </span>
                      ))}
                    </div>
                  ) : isMdInProgress ? (
                    <div className="space-y-2">
                      {todayRuns.length > 0 && (
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="text-[10px] text-limbus-muted font-mono uppercase">Logged:</span>
                          {todayRuns.map((r, i) => (
                            <span key={i} className="text-xs font-mono px-2.5 py-0.5 bg-limbus-card text-limbus-text border border-limbus-border">
                              {r.label || r.type} (+{r.exp} EXP)
                            </span>
                          ))}
                        </div>
                      )}
                      {todayRoadmap.runsList && todayRoadmap.runsList.length > 0 && (
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="text-[10px] text-limbus-muted font-mono uppercase">Remaining:</span>
                          {todayRoadmap.runsList.map((run, i) => (
                            <span key={i} className="text-xs font-mono px-2.5 py-0.5 bg-limbus-surface text-limbus-text border border-limbus-border">
                              {run.type} ({run.exp} EXP / {run.modules} mod)
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {todayRoadmap.runsList?.map((run, i) => (
                        <span key={i} className="text-xs font-mono px-2.5 py-1 bg-limbus-surface text-limbus-text border border-limbus-border">
                          {run.type} ({run.exp} EXP / {run.modules} mod)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-limbus-muted leading-relaxed">
                  {isMdCompletedToday 
                    ? "Extra run logged. Schedule updated." 
                    : "On pace. Optional runs can be logged below."}
                </p>
              )}
            </div>

            <button 
              onClick={handleToggleRequiredMd}
              className={`w-11 h-11 border shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
                isMdCompletedToday 
                  ? 'bg-[var(--active-bg)] border-[var(--active-bg)] text-[var(--active-fg)]' 
                  : 'bg-limbus-surface border-[var(--border-strong)] text-transparent hover:text-limbus-muted'
              }`}
              title={isMdCompletedToday ? "Undo completion" : "Mark complete"}
            >
              <CheckCircle size={20} className={isMdCompletedToday ? 'text-[var(--active-fg)]' : ''} />
            </button>
          </div>
        </div>

        {/* LOG A RUN (MANUAL / AD-HOC LOGGING) */}
        <div className="glass-card p-4">
          <div className="flex justify-between items-center gap-3">
            <div>
              <h4 className="font-semibold text-sm text-limbus-text flex items-center gap-2">
                <Swords size={15} className="text-limbus-muted" /> Log Mirror Dungeon Run
              </h4>
              <p className="text-xs text-limbus-muted mt-0.5 font-mono">
                Weekly bonuses: {bonusesAvailable} / 3
              </p>
            </div>
            <button 
              type="button"
              onClick={() => setShowManualLogger(!showManualLogger)} 
              className="btn-inline px-3 py-1.5 text-xs font-mono text-limbus-text bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] cursor-pointer shrink-0"
            >
              {showManualLogger ? 'Close' : '+ Log Run'}
            </button>
          </div>

          {showManualLogger && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-limbus-border/40">
              {/* Hard Bonus Option */}
              <button
                type="button"
                disabled={!cantoUnlockedHard || !effectiveHasMdHard || bonusesAvailable < 3}
                onClick={() => {
                  logMdRun('hard_bonus');
                  promptEnkephalinSync('md');
                }}
                className={`card-btn p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  cantoUnlockedHard && effectiveHasMdHard && bonusesAvailable >= 3
                    ? 'bg-red-950/30 border-red-800 hover:border-red-500 text-white cursor-pointer'
                    : 'bg-limbus-surface/40 border-limbus-border/40 text-limbus-muted cursor-not-allowed opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-red-400">Hard Bonus</span>
                  <span className="text-[10px] text-red-300 font-mono">18 mod</span>
                </div>
                <div className="text-[11px] text-limbus-muted mt-1">
                  +225 EXP <span className="text-[9px] text-limbus-muted/70">(3 bonuses)</span>
                </div>
              </button>

              {/* Normal Bonus Option */}
              <button
                type="button"
                disabled={bonusesAvailable < 1}
                onClick={() => {
                  logMdRun('normal_bonus');
                  promptEnkephalinSync('md');
                }}
                className={`card-btn p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  bonusesAvailable >= 1
                    ? 'bg-yellow-950/30 border-yellow-800 hover:border-[#c9a84c] text-white cursor-pointer'
                    : 'bg-limbus-surface/40 border-limbus-border/40 text-limbus-muted cursor-not-allowed opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#eab308]">Normal Bonus</span>
                  <span className="text-[10px] text-yellow-300 font-mono">5 mod</span>
                </div>
                <div className="text-[11px] text-limbus-muted mt-1">
                  +45 EXP <span className="text-[9px] text-limbus-muted/70">(1 bonus)</span>
                </div>
              </button>

              {/* Normal No Bonus Option */}
              <button
                type="button"
                onClick={() => {
                  logMdRun('normal_nobonus');
                  promptEnkephalinSync('md');
                }}
                className="card-btn p-2.5 rounded-xl border bg-limbus-surface border-limbus-border/60 hover:border-gray-400 text-limbus-text text-left flex flex-col justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-limbus-text">Normal (No Bonus)</span>
                  <span className="text-[10px] text-limbus-muted font-mono">5 mod</span>
                </div>
                <div className="text-[11px] text-limbus-muted mt-1">
                  +30 EXP <span className="text-[9px] text-limbus-muted/70">(0 bonus)</span>
                </div>
              </button>

            </div>
          )}

          {/* List of runs logged today */}
          {todayRuns.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#222]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Runs Logged Today</div>
              <div className="flex flex-wrap gap-2">
                {todayRuns.map(run => (
                  <div key={run.id} className="bg-black/60 border border-[#444] rounded px-2.5 py-1 flex items-center gap-2 text-xs">
                    <span className="text-white font-medium">{run.label || run.type}</span>
                    <span className="text-green-400 font-bold">+{run.exp} EXP</span>
                    <button 
                      onClick={() => undoMdRun(run.id)}
                      className="text-limbus-muted hover:text-[var(--status-alert)] ml-1 transition-colors cursor-pointer"
                      title="Undo run"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* LOG EGOSHARDS & CRATES TODAY */}
        <div className="glass-card p-4">
          <div className="flex justify-between items-center gap-3">
            <div>
              <h4 className="font-semibold text-sm text-limbus-text flex items-center gap-2">
                <PackagePlus size={15} className="text-limbus-muted" /> Crates &amp; Shards
              </h4>
              <p className="text-xs text-limbus-muted mt-0.5">
                Open crates or log shard drops.
              </p>
            </div>
            <button 
              type="button"
              onClick={() => setShowShardLogger(!showShardLogger)} 
              className="btn-inline px-3 py-1.5 text-xs font-mono text-limbus-text bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] cursor-pointer shrink-0"
            >
              {showShardLogger ? 'Close' : '+ Log Shards'}
            </button>
          </div>

          {showShardLogger && (
            <div className="pt-2 border-t border-limbus-border/40 space-y-3">
              {/* Tab Navigation: Choice Crates vs Random Crates vs Direct Log */}
              <div className="flex border-b border-limbus-border/40 gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShardLoggerTab('open_crates')}
                  className={`btn-inline pb-2 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    shardLoggerTab === 'open_crates'
                      ? 'border-[#c9a84c] text-[#c9a84c]'
                      : 'border-transparent text-limbus-muted hover:text-limbus-text'
                  }`}
                >
                  <PackagePlus size={14} /> Open Choice Crates
                </button>
                <button
                  type="button"
                  onClick={() => setShardLoggerTab('open_random')}
                  className={`btn-inline pb-2 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    shardLoggerTab === 'open_random'
                      ? 'border-purple-400 text-purple-400'
                      : 'border-transparent text-limbus-muted hover:text-limbus-text'
                  }`}
                >
                  <Shuffle size={14} /> Open Random Crates
                </button>
                <button
                  type="button"
                  onClick={() => setShardLoggerTab('direct_log')}
                  className={`btn-inline pb-2 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    shardLoggerTab === 'direct_log'
                      ? 'border-[#c9a84c] text-[#c9a84c]'
                      : 'border-transparent text-limbus-muted hover:text-limbus-text'
                  }`}
                >
                  Direct Log (Drops / Gacha)
                </button>
              </div>

              {/* TAB 1: OPEN CHOICE (NOMINABLE) CRATES */}
              {shardLoggerTab === 'open_crates' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Target Sinner</label>
                      <select 
                        value={cratesTargetSinner}
                        onChange={(e) => setCratesTargetSinner(e.target.value)}
                        className="w-full bg-black border border-[#444] rounded p-2 text-xs text-white focus:border-[#c9a84c] outline-none"
                      >
                        {sinnersData.map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({getOwnedShards(inventory.shards, s.id)} owned)</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Crates to Use</label>
                      </div>
                      <div className="flex gap-1.5">
                        <input 
                          type="number"
                          min="1"
                          value={cratesToOpen}
                          onChange={(e) => handleCratesCountChange(parseInt(e.target.value) || 1)}
                          className="w-20 bg-black border border-[#444] rounded p-1.5 text-sm text-white font-mono text-center focus:border-[#c9a84c] outline-none"
                        />
                        <div className="flex gap-1 flex-wrap">
                          {[1, 5, 10, 20, 50].map(val => (
                            <button 
                              key={val}
                              type="button"
                              onClick={() => handleCratesCountChange((cratesToOpen || 0) + val)}
                              className="btn-inline px-2 py-1 text-xs bg-limbus-surface border border-limbus-border hover:border-[#c9a84c] rounded text-limbus-text font-mono cursor-pointer"
                            >
                              +{val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Shards Gained</label>
                        <span className="text-[9px] text-gray-500 italic">avg ~2/crate</span>
                      </div>
                      <input 
                        type="number"
                        min="1"
                        value={cratesShardsResult}
                        onChange={(e) => {
                          setCratesShardsResult(Math.max(1, parseInt(e.target.value) || 1));
                          setManualShardsEdited(true);
                        }}
                        className="w-full bg-black border border-[#444] rounded p-1.5 text-sm text-green-400 font-mono font-bold text-center focus:border-[#c9a84c] outline-none"
                        title="Defaults to ~2 shards/crate. Adjust if your in-game roll differed!"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1 flex-wrap gap-2">
                    <span className="text-[11px] text-gray-400 italic">
                      Opening {cratesToOpen} choice crate(s) will add {cratesShardsResult} shards for {(sinnersData.find(s => s.id === cratesTargetSinner) || { name: cratesTargetSinner }).name}.
                    </span>
                    <button 
                      type="button"
                      disabled={cratesToOpen < 1 || cratesShardsResult < 1}
                      onClick={() => {
                        openCratesForSinner(cratesTargetSinner, cratesToOpen, cratesShardsResult, null, null, 'nominable');
                        setCratesToOpen(1);
                        setManualShardsEdited(false);
                        const rate = bpState.safeMath ? 1.5 : 2.0;
                        setCratesShardsResult(Math.round(1 * rate));
                      }}
                      className="px-4 py-2 bg-[#c9a84c] hover:bg-[#d4b96a] disabled:bg-[#333] disabled:text-gray-500 disabled:cursor-not-allowed text-black font-bold text-xs rounded transition-colors flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(201,168,76,0.3)]"
                    >
                      <PackagePlus size={14} /> Open {cratesToOpen} Choice Crates +{cratesShardsResult} Shards
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: OPEN RANDOM (NON-NOMINABLE) CRATES */}
              {shardLoggerTab === 'open_random' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block mb-1">Target Sinner Rolled</label>
                      <select 
                        value={randomTargetSinner}
                        onChange={(e) => setRandomTargetSinner(e.target.value)}
                        className="w-full bg-black border border-purple-800/60 rounded p-2 text-xs text-white focus:border-purple-400 outline-none"
                      >
                        {sinnersData.map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({getOwnedShards(inventory.shards, s.id)} owned)</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Random Crates Opened</label>
                      </div>
                      <div className="flex gap-1.5">
                        <input 
                          type="number"
                          min="1"
                          value={randomCratesToOpen}
                          onChange={(e) => handleRandomCratesCountChange(parseInt(e.target.value) || 1)}
                          className="w-20 bg-black border border-[#444] rounded p-1.5 text-sm text-white font-mono text-center focus:border-purple-400 outline-none"
                        />
                        <div className="flex gap-1 flex-wrap">
                          {[1, 5, 10, 20, 50].map(val => (
                            <button 
                              key={val}
                              type="button"
                              onClick={() => handleRandomCratesCountChange((randomCratesToOpen || 0) + val)}
                              className="btn-inline px-2 py-1 text-xs bg-limbus-surface border border-limbus-border hover:border-purple-400 rounded text-limbus-text font-mono cursor-pointer"
                            >
                              +{val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Shards Gained</label>
                        <span className="text-[9px] text-gray-500 italic">avg ~2/crate</span>
                      </div>
                      <input 
                        type="number"
                        min="1"
                        value={randomShardsResult}
                        onChange={(e) => {
                          setRandomShardsResult(Math.max(1, parseInt(e.target.value) || 1));
                          setRandomShardsEdited(true);
                        }}
                        className="w-full bg-black border border-[#444] rounded p-1.5 text-sm text-purple-300 font-mono font-bold text-center focus:border-purple-400 outline-none"
                        title="Random crates yield ~1-3 shards/crate. Adjust to the exact amount you received!"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1 flex-wrap gap-2">
                    <span className="text-[11px] text-purple-300/80 italic">
                      Random crates yield random shards. Log {randomShardsResult} shards rolled for {(sinnersData.find(s => s.id === randomTargetSinner) || { name: randomTargetSinner }).name}.
                    </span>
                    <button 
                      type="button"
                      disabled={randomCratesToOpen < 1 || randomShardsResult < 1}
                      onClick={() => {
                        openCratesForSinner(randomTargetSinner, randomCratesToOpen, randomShardsResult, null, null, 'random');
                        setRandomCratesToOpen(5);
                        setRandomShardsEdited(false);
                        const rate = bpState.safeMath ? 1.5 : 2.0;
                        setRandomShardsResult(Math.round(5 * rate));
                      }}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-[#333] disabled:text-gray-500 disabled:cursor-not-allowed text-white font-bold text-xs rounded transition-colors flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.3)]"
                    >
                      <Shuffle size={14} /> Log Random Batch ({randomCratesToOpen} Crates) +{randomShardsResult} Shards
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: DIRECT LOG */}
              {shardLoggerTab === 'direct_log' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Target Sinner / Resource</label>
                      <select 
                        value={selectedSinner}
                        onChange={(e) => setSelectedSinner(e.target.value)}
                        className="w-full bg-black border border-[#444] rounded p-2 text-xs text-white focus:border-[#c9a84c] outline-none"
                      >
                        <optgroup label="Sinner Egoshards">
                          {sinnersData.map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({getOwnedShards(inventory.shards, s.id)} owned)</option>
                          ))}
                        </optgroup>
                        <optgroup label="Egocrates">
                          <option value="crate_nominable">Nominable Egocrates ({inventory.nominableCrates || 0} owned)</option>
                          <option value="crate_random">Random Egocrates ({inventory.randomCrates || 0} owned)</option>
                        </optgroup>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Amount Gained</label>
                      <div className="flex gap-2">
                        <input 
                          type="number"
                          min="1"
                          max="999"
                          value={shardAmount}
                          onChange={(e) => setShardAmount(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-20 bg-black border border-[#444] rounded p-1.5 text-sm text-white font-mono text-center focus:border-[#c9a84c] outline-none"
                        />
                        <div className="flex gap-1">
                          {[10, 20, 50].map(val => (
                            <button 
                              key={val}
                              type="button"
                              onClick={() => setShardAmount(val)}
                              className="px-2 py-1 text-xs bg-black/50 border border-[#333] hover:border-gray-500 rounded text-gray-300 font-mono cursor-pointer"
                            >
                              +{val}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button 
                      onClick={() => {
                        if (selectedSinner === 'crate_nominable') {
                          addCrates('nominable', shardAmount);
                        } else if (selectedSinner === 'crate_random') {
                          addCrates('random', shardAmount);
                        } else {
                          const sinnerObj = sinnersData.find(s => s.id === selectedSinner);
                          addShards(selectedSinner, shardAmount, `+${shardAmount} ${sinnerObj?.name || selectedSinner} Shards`);
                        }
                      }}
                      className="px-4 py-1.5 bg-[#c9a84c] text-black font-bold text-xs rounded hover:bg-[#d4b96a] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <PackagePlus size={14} /> Add to Inventory
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* List of shards/crates logged today in active cycle */}
          {todayShards.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#222]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Shards & Crates Logged Today</div>
              <div className="flex flex-wrap gap-2">
                {todayShards.map(item => (
                  <div key={item.id} className="bg-black/60 border border-[#444] rounded px-2.5 py-1 flex items-center gap-2 text-xs">
                    <span className="text-white font-medium">{item.label}</span>
                    <button 
                      onClick={() => {
                        if (item.sinnerId) undoAddShards(item.id);
                        else if (item.crateType) {
                          // Undo crate
                          const prop = item.crateType === 'nominable' ? 'nominableCrates' : 'randomCrates';
                          const cur = inventory[prop] || 0;
                          useStore.getState().updateInventory({ [prop]: Math.max(0, cur - item.amount) });
                          const newLogged = (scheduleState.todayLoggedShards || []).filter(r => r.id !== item.id);
                          updateScheduleState({ todayLoggedShards: newLogged });
                        }
                      }}
                      className="text-limbus-muted hover:text-[var(--status-alert)] ml-1 transition-colors cursor-pointer"
                      title="Undo entry"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* DAILY MISSIONS (5 STEPS) */}
        <div className={`p-5 border transition-colors ${scheduleState.dailiesProgress >= 5 ? 'bg-limbus-surface border-[var(--status-ok)]' : 'glass-card'}`}>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <h3 className="font-mono font-semibold text-sm uppercase tracking-widest text-limbus-text flex items-center gap-2">
                <Target size={15} className="text-limbus-muted" /> Daily Missions
              </h3>
              <p className="text-xs text-limbus-muted mt-1">
                10 EXP total (+2 each). Thread Lux: 2 mod. EXP Lux: 2-3 mod.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const allDone = scheduleState.dailiesProgress >= 5;
                  useStore.getState().setAllDailyMissions(!allDone);
                  if (!allDone) promptEnkephalinSync('dailies');
                }}
                className="btn-inline px-3 py-1.5 text-xs font-mono border border-limbus-border hover:border-[var(--border-strong)] bg-[var(--bg-recess)] text-limbus-text transition-colors cursor-pointer"
              >
                {scheduleState.dailiesProgress >= 5 ? 'Reset Dailies' : 'Complete All (+10 EXP)'}
              </button>
              <div className="text-xl font-mono font-semibold text-limbus-text">
                {scheduleState.dailiesProgress} <span className="text-sm text-limbus-muted">/ 5</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {(() => {
              const expLuxCost = scheduleState.expLuxModules || ((bpState?.canto !== undefined && bpState.canto < 4) ? 2 : 3);
              return [
                { 
                  step: 1, 
                  name: 'Assemble 1 Module', 
                  desc: 'Assemble 1 Enkephalin module', 
                  cost: '20 Enk → +1 Mod', 
                  icon: '' 
                },
                { 
                  step: 2, 
                  name: 'Clear Any Stage 2x', 
                  desc: 'Clear any stage 2 time(s)', 
                  cost: 'Free', 
                  icon: '' 
                },
                { 
                  step: 3, 
                  name: 'Defeat 10 Enemies', 
                  desc: 'Defeat 10 enemies in combat', 
                  cost: 'Free', 
                  icon: '' 
                },
                { 
                  step: 4, 
                  name: 'EXP Luxcavation 1x', 
                  desc: expLuxCost === 3 ? 'Clear EXP Lux (Canto 4+)' : 'Clear EXP Lux (Canto 1-3)', 
                  cost: `${expLuxCost} Mod (${expLuxCost * 20} Enk)`, 
                  icon: '',
                  isExpLux: true 
                },
                { 
                  step: 5, 
                  name: 'Thread Luxcavation 1x', 
                  desc: 'Clear thread luxcavation 1x', 
                  cost: '2 Mod (40 Enk)', 
                  icon: '' 
                }
              ].map(m => {
                const isDone = !!(scheduleState.dailyMissionSteps?.[m.step] ?? (scheduleState.dailiesProgress >= m.step));
                const deduction = scheduleState.dailyMissionDeductions?.[m.step];
                return (
                  <button
                    key={m.step}
                    type="button"
                    data-done={isDone}
                    onClick={() => {
                      const res = toggleDailyMissionStep(m.step);
                      if (res?.isAllDone) {
                        promptEnkephalinSync('dailies');
                      }
                    }}
                    className={`card-btn p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer select-none ${
                      isDone
                        ? 'card-done bg-amber-500/15 border-amber-500 text-limbus-text shadow-[0_0_12px_rgba(201,168,76,0.25)]'
                        : 'glass-card bg-limbus-surface border-limbus-border/60 hover:border-amber-500/50 text-limbus-text'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-base select-none">{m.icon}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isDone 
                          ? 'bg-[#c9a84c] text-black font-extrabold' 
                          : 'bg-limbus-surface text-limbus-muted border border-limbus-border/60 font-semibold'
                      }`}>
                        {isDone ? 'DONE' : '+2 EXP'}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xs text-limbus-text leading-tight">{m.name}</div>
                      <div className="text-[10px] text-limbus-muted mt-0.5 leading-snug">{m.desc}</div>
                      {m.isExpLux && !isDone && (
                        <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[9px] text-limbus-muted font-bold">Tier:</span>
                          <button
                            type="button"
                            onClick={() => updateScheduleState({ expLuxModules: 2 })}
                            className={`btn-inline px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                              expLuxCost === 2 
                                ? 'bg-[#c9a84c] text-black shadow-sm' 
                                : 'bg-limbus-surface text-limbus-muted hover:text-limbus-text border border-limbus-border/60'
                            }`}
                            title="Canto I-III EXP Lux (2 Modules / 40 Enk)"
                          >
                            2m
                          </button>
                          <button
                            type="button"
                            onClick={() => updateScheduleState({ expLuxModules: 3 })}
                            className={`btn-inline px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                              expLuxCost === 3 
                                ? 'bg-[#c9a84c] text-black shadow-sm' 
                                : 'bg-limbus-surface text-limbus-muted hover:text-limbus-text border border-limbus-border/60'
                            }`}
                            title="Canto IV+ EXP Lux (3 Modules / 60 Enk)"
                          >
                            3m
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-limbus-border/30 flex items-center justify-between text-[10px]">
                      <span className={`font-mono font-bold ${isDone ? 'text-amber-500 dark:text-amber-300' : 'text-limbus-muted'}`}>
                        {m.cost}
                      </span>
                      {deduction && (
                        <span className={`text-[9px] font-mono font-bold ${deduction.modulesAdded ? 'text-amber-500 dark:text-amber-300' : 'text-red-500 dark:text-red-400'}`}>
                          {deduction.modulesAdded ? `+${deduction.modulesAdded}m ` : ''}
                          {deduction.modules > 0 ? `-${deduction.modules}m ` : ''}
                          {deduction.enkephalin > 0 ? `-${deduction.enkephalin}e` : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        </div>

        {/* WEEKLIES SECTION (5 MISSIONS, 4 EXP EACH = 20 EXP TOTAL) */}
        <div className={`p-5 border transition-colors ${scheduleState.weekliesDone ? 'bg-limbus-surface border-[var(--status-ok)]' : 'glass-card'}`}>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <h3 className="font-mono font-semibold text-sm uppercase tracking-widest text-limbus-text flex items-center gap-2">
                <Target size={15} className="text-limbus-muted" /> Weekly Missions
              </h3>
              <p className="text-xs text-limbus-muted mt-1">
                20 EXP total (+4 each). Resets Thursday 06:00 KST.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const allDone = scheduleState.weekliesDone || (scheduleState.weekliesProgress >= 5);
                  setAllWeeklyMissions(!allDone);
                }}
                className="btn-inline px-3 py-1.5 text-xs font-mono border border-limbus-border hover:border-[var(--border-strong)] bg-[var(--bg-recess)] text-limbus-text transition-colors cursor-pointer"
              >
                {scheduleState.weekliesDone || (scheduleState.weekliesProgress >= 5) ? 'Reset Weeklies' : 'Complete All (+20 EXP)'}
              </button>
              <div className="text-xl font-mono font-semibold text-limbus-text">
                {scheduleState.weekliesProgress !== undefined ? scheduleState.weekliesProgress : (scheduleState.weekliesDone ? 5 : 0)} <span className="text-sm text-limbus-muted">/ 5</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {[
              { step: 1, name: 'Clear Any Stage 10x', desc: 'Clear any stage 10 time(s)', icon: '' },
              { step: 2, name: 'Enter Mirror Dungeon 1x', desc: 'Enter mirror dungeon 1 time(s)', icon: '' },
              { step: 3, name: 'Defeat 100 Enemies', desc: 'Defeat 100 enemies in combat', icon: '' },
              { step: 4, name: 'Thread Luxcavation 5x', desc: 'Clear thread luxcavation 5x', icon: '' },
              { step: 5, name: 'EXP Luxcavation 5x', desc: 'Clear exp luxcavation 5x', icon: '' },
            ].map(m => {
              const isDone = !!(scheduleState.weeklyMissionSteps?.[m.step] ?? scheduleState.weekliesDone);
              return (
                <button
                  key={m.step}
                  type="button"
                  data-done={isDone}
                  onClick={() => {
                    toggleWeeklyMissionStep(m.step);
                  }}
                  className={`card-btn p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer select-none ${
                    isDone
                      ? 'card-done bg-amber-500/15 border-amber-500 text-limbus-text shadow-[0_0_12px_rgba(201,168,76,0.25)]'
                      : 'glass-card bg-limbus-surface border-limbus-border/60 hover:border-amber-500/50 text-limbus-text'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-base select-none">{m.icon}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isDone 
                        ? 'bg-[#c9a84c] text-black font-extrabold' 
                        : 'bg-limbus-surface text-limbus-muted border border-limbus-border/60 font-semibold'
                    }`}>
                      {isDone ? 'DONE' : '+4 EXP'}
                    </span>
                  </div>
                  <div>
                    <div className="font-bold text-xs text-limbus-text leading-tight">{m.name}</div>
                    <div className="text-[10px] text-limbus-muted mt-0.5 leading-snug">{m.desc}</div>
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-limbus-border/30 flex items-center justify-between text-[10px]">
                    <span className={`font-mono font-bold ${isDone ? 'text-amber-500 dark:text-amber-300' : 'text-limbus-muted'}`}>
                      {isDone ? 'Claimed' : 'Weekly Rota'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* ENKEPHALIN & COMPANY LEVEL PROMPT MODAL */}
      {showEnkephalinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-[#c9a84c]/50 rounded-2xl max-w-md w-full p-6 shadow-[0_0_35px_rgba(201,168,76,0.25)] flex flex-col space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-[#c9a84c]">
                <Zap size={22} className="text-[#eab308]" />
                <h3 className="font-bold text-lg font-limbus text-white">Manager Level & Enkephalin</h3>
              </div>
              <button 
                onClick={() => setShowEnkephalinModal(false)}
                className="text-gray-500 hover:text-white p-1 rounded transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-limbus-muted leading-relaxed">
              Set Company Level to calculate cap, then enter current Enkephalin.
            </p>

            {/* SECTION 1: COMPANY LEVEL INPUT & AUTO-BALANCED CAP */}
            <div className="bg-black/60 border border-[#333] rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Company (Manager) Level</label>
                <span className="text-xs font-mono font-bold text-amber-400">
                  Auto Cap: <span className="text-white text-sm underline">{getEnkephalinCapForLevel(companyLevelInputVal)}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="1"
                  max="300"
                  value={companyLevelInputVal}
                  onChange={(e) => setCompanyLevelInputVal(Math.max(1, Math.min(300, parseInt(e.target.value) || 1)))}
                  className="w-24 bg-limbus-surface border border-limbus-border/80 rounded-lg p-2 text-xl font-bold font-mono text-center text-limbus-text focus:border-[#c9a84c] focus:outline-none"
                />
                <div className="flex gap-1 flex-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCompanyLevelInputVal(prev => Math.max(1, prev - 1))}
                    className="px-2.5 py-1 text-xs bg-limbus-card hover:bg-limbus-surface border border-limbus-border/80 rounded text-limbus-text font-mono cursor-pointer"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyLevelInputVal(prev => Math.min(300, prev + 1))}
                    className="px-2.5 py-1 text-xs bg-limbus-card hover:bg-limbus-surface border border-limbus-border/80 rounded text-limbus-text font-mono cursor-pointer"
                  >
                    +1
                  </button>
                  {[35, 50, 70, 100].map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setCompanyLevelInputVal(lvl)}
                      className="px-2 py-1 text-[11px] bg-black/20 hover:bg-black/40 border border-limbus-border/60 rounded text-limbus-muted hover:text-limbus-text font-mono cursor-pointer"
                    >
                      Lv.{lvl}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-limbus-muted">
                Official Limbus table: Level 1 = 60 cap • Level 35 = 119 cap • Level 300 = 216 cap.
              </p>
            </div>

            {/* SECTION 2: CURRENT ENKEPHALIN INPUT */}
            <div className="glass-card bg-limbus-card border border-limbus-border/60 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-limbus-text uppercase tracking-wider">Current Enkephalin</label>
                <span className="text-xs text-limbus-muted font-mono">
                  Cap: <strong className="text-limbus-text">{getEnkephalinCapForLevel(companyLevelInputVal)}</strong>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <input 
                  type="number"
                  min="0"
                  max="999"
                  value={enkephalinInputVal}
                  onChange={(e) => setEnkephalinInputVal(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-limbus-surface border border-limbus-border/80 rounded-lg p-2.5 text-xl font-bold font-mono text-center text-limbus-text focus:border-[#c9a84c] focus:outline-none"
                />
              </div>

              {enkephalinInputVal > getEnkephalinCapForLevel(companyLevelInputVal) && (
                <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs text-amber-300 flex items-start gap-2">
                  <Zap size={16} className="shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <span className="font-bold">Overfilled Energy: </span>
                    +{enkephalinInputVal - getEnkephalinCapForLevel(companyLevelInputVal)} above cap. 
                    <span className="block text-[11px] text-amber-400/80 mt-0.5">
                      Natural regeneration will pause until energy drops below {getEnkephalinCapForLevel(companyLevelInputVal)}.
                    </span>
                  </div>
                </div>
              )}

              {/* Quick Adjustment Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button 
                  type="button"
                  onClick={() => setEnkephalinInputVal(getEnkephalinCapForLevel(companyLevelInputVal))}
                  className="btn-inline px-2.5 py-1 text-xs bg-[#c9a84c]/20 hover:bg-[#c9a84c]/30 border border-[#c9a84c]/40 text-[#eab308] rounded font-bold transition-colors cursor-pointer"
                >
                  Set to Cap ({getEnkephalinCapForLevel(companyLevelInputVal)})
                </button>
                <button 
                  type="button"
                  onClick={() => setEnkephalinInputVal(prev => prev + getEnkephalinCapForLevel(companyLevelInputVal))}
                  className="btn-inline px-2.5 py-1 text-xs bg-limbus-card hover:bg-limbus-surface border border-limbus-border/80 text-limbus-text rounded transition-colors cursor-pointer"
                >
                  +{getEnkephalinCapForLevel(companyLevelInputVal)} (Level Up)
                </button>
                <button 
                  type="button"
                  onClick={() => setEnkephalinInputVal(prev => prev + 20)}
                  className="btn-inline px-2.5 py-1 text-xs bg-limbus-card hover:bg-limbus-surface border border-limbus-border/80 text-limbus-text rounded font-mono transition-colors cursor-pointer"
                >
                  +20 Box
                </button>
                <button 
                  type="button"
                  onClick={() => setEnkephalinInputVal(prev => prev + 60)}
                  className="btn-inline px-2.5 py-1 text-xs bg-limbus-card hover:bg-limbus-surface border border-limbus-border/80 text-limbus-text rounded font-mono transition-colors cursor-pointer"
                >
                  +60 Box
                </button>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button 
                type="button"
                onClick={() => setShowEnkephalinModal(false)}
                className="btn-inline px-4 py-2 text-xs text-limbus-muted hover:text-limbus-text rounded transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  const targetCap = getEnkephalinCapForLevel(companyLevelInputVal);
                  updateInventory({
                    companyLevel: companyLevelInputVal,
                    maxEnkephalin: targetCap,
                    enkephalin: enkephalinInputVal
                  });
                  saveStore();
                  setShowEnkephalinModal(false);
                }}
                className="px-5 py-2 text-xs font-bold bg-[#c9a84c] hover:bg-[#d4b96a] text-black rounded-lg transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <CheckCircle size={15} /> Save & Auto-Balance Cap
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
