import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, Terminal, BookOpen, Zap, Sun, Moon, CheckCircle } from 'lucide-react';
import { useStore } from '../stores/useStore.js';
import { statusDictionary } from '../utils/limbusDeckEngine.js';
import IdDetailsModal from './IdDetailsModal.jsx';
import EgoDetailsModal from './EgoDetailsModal.jsx';

const NAV_COMMANDS = [
  { id: 'nav-main', label: 'Main / Daily Cycle', sub: 'Overview & daily checklist', path: '/' },
  { id: 'nav-decks', label: 'Decks / Loadouts', sub: 'Team builder & synergy', path: '/deckbuilder' },
  { id: 'nav-tools', label: 'Tools / Calculators', sub: 'Shard Advisor, Thread/EXP, Clash Calc, Counters, MD Fusions', path: '/tools' },
  { id: 'nav-schedule', label: 'Schedule / MD Quota', sub: 'Season roadmap', path: '/schedule' },
  { id: 'nav-inventory', label: 'Inventory / Shards & Crates', sub: 'Enkephalin, modules, shards', path: '/inventory' },
  { id: 'nav-wishlist', label: 'Wishlist / Targets', sub: 'Priority shard queue', path: '/want-list' },
  { id: 'nav-ids', label: 'Identities Index', sub: 'Browse all identities', path: '/identities' },
  { id: 'nav-ego', label: 'E.G.O Index', sub: 'Browse all E.G.O', path: '/ego' },
  { id: 'nav-drills', label: 'Drills / Daily Quiz', sub: 'Daily Limbusdle & Skill Quiz', path: '/drills' },
  { id: 'nav-records', label: 'Records / Changelog', sub: 'Revision history', path: '/changelog' },
  { id: 'nav-settings', label: 'Settings / Config', sub: 'Profile, theme, sync', path: '/settings' }
];

export default function CommandPalette({ isOpen, onClose }) {
  const navigate = useNavigate();
  const {
    identitiesData = [],
    egosData = [],
    appSettings,
    updateAppSettings,
    logMdRun,
    setAllDailyMissions
  } = useStore();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedIdModal, setSelectedIdModal] = useState(null);
  const [selectedEgoModal, setSelectedEgoModal] = useState(null);
  const [statusPreview, setStatusPreview] = useState(null);
  const [actionToast, setActionToast] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIdx(0);
      setStatusPreview(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const statusEntries = useMemo(() => {
    if (!statusDictionary || typeof statusDictionary !== 'object') return [];
    return Object.entries(statusDictionary).map(([key, val]) => ({
      key,
      name: val?.name || val?.nameEn || key,
      desc: val?.desc || val?.description || val?.descriptionEn || ''
    }));
  }, []);

  const quickActions = useMemo(() => [
    {
      id: 'act-md-normal',
      type: 'action',
      label: 'Log MD Normal (Bonus)',
      sub: '+45 EXP, 5 modules',
      run: () => {
        logMdRun('normal_bonus');
        setActionToast('Logged Normal MD Bonus (+45 EXP).');
      }
    },
    {
      id: 'act-md-hard',
      type: 'action',
      label: 'Log MD Hard (3 Bonuses)',
      sub: '+225 EXP, 18 modules',
      run: () => {
        logMdRun('hard_bonus');
        setActionToast('Logged Hard MD Bonus (+225 EXP).');
      }
    },
    {
      id: 'act-dailies',
      type: 'action',
      label: 'Complete All 5 Daily Missions',
      sub: '+10 Battle Pass EXP',
      run: () => {
        setAllDailyMissions(true);
        setActionToast('Daily missions marked complete.');
      }
    },
    {
      id: 'act-theme',
      type: 'action',
      label: appSettings?.activeTheme === 'light' ? 'Switch to Dark Concrete Mode' : 'Switch to Light Concrete Mode',
      sub: 'Toggle brutalist concrete palette',
      run: () => {
        const next = appSettings?.activeTheme === 'light' ? 'dark' : 'light';
        updateAppSettings({ activeTheme: next });
        setActionToast(`Theme set to ${next}.`);
      }
    }
  ], [appSettings?.activeTheme, logMdRun, setAllDailyMissions, updateAppSettings]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    // Actions & Navigation
    const matchedActions = quickActions.filter(a => !q || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q));
    const matchedNav = NAV_COMMANDS.filter(n => !q || n.label.toLowerCase().includes(q) || n.sub.toLowerCase().includes(q));

    if (!q) {
      list.push(...matchedActions.map(a => ({ ...a, group: 'ACTION' })));
      list.push(...matchedNav.slice(0, 7).map(n => ({ ...n, type: 'nav', group: 'NAV' })));
      return list;
    }

    list.push(...matchedActions.slice(0, 3).map(a => ({ ...a, group: 'ACTION' })));
    list.push(...matchedNav.slice(0, 4).map(n => ({ ...n, type: 'nav', group: 'NAV' })));

    // Identities
    const matchedIds = identitiesData
      .filter(id => !id.isDummy && (
        (id.name || '').toLowerCase().includes(q) ||
        (id.sinner || '').toLowerCase().includes(q)
      ))
      .slice(0, 8)
      .map(id => ({
        id: `id-${id.name}`,
        type: 'identity',
        group: 'ID',
        label: id.name,
        sub: `${id.sinner} / ${'0'.repeat(id.rarity || 2)} / S${id.season ?? '?'}`,
        payload: id
      }));
    list.push(...matchedIds);

    // E.G.O
    const matchedEgos = egosData
      .filter(e => (e.name || '').toLowerCase().includes(q) || (e.sinner || '').toLowerCase().includes(q))
      .slice(0, 6)
      .map(e => ({
        id: `ego-${e.name}`,
        type: 'ego',
        group: 'E.G.O',
        label: e.name,
        sub: `${e.sinner} / ${e.grade || 'EGO'}`,
        payload: e
      }));
    list.push(...matchedEgos);

    // Status dictionary
    const matchedStatuses = statusEntries
      .filter(s => s.name.toLowerCase().includes(q) || s.key.toLowerCase().includes(q))
      .slice(0, 5)
      .map(s => ({
        id: `status-${s.key}`,
        type: 'status',
        group: 'STATUS',
        label: s.name,
        sub: s.desc ? s.desc.replace(/\n/g, ' ').slice(0, 90) : s.key,
        payload: s
      }));
    list.push(...matchedStatuses);

    return list;
  }, [query, quickActions, identitiesData, egosData, statusEntries]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const executeItem = (item) => {
    if (!item) return;
    if (item.type === 'nav') {
      navigate(item.path);
      onClose();
    } else if (item.type === 'action') {
      item.run();
      setTimeout(() => {
        setActionToast('');
        onClose();
      }, 650);
    } else if (item.type === 'identity') {
      setSelectedIdModal(item.payload);
      onClose();
    } else if (item.type === 'ego') {
      setSelectedEgoModal(item.payload);
      onClose();
    } else if (item.type === 'status') {
      setStatusPreview(item.payload);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx(prev => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx(prev => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(results[selectedIdx]);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 flex items-start justify-center pt-[12vh] px-4"
          onClick={onClose}
        >
          <div
            className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Row */}
            <div className="flex items-center gap-3 px-4 py-3.5 bg-[var(--bg-recess)] border-b border-limbus-border">
              <Search size={16} className="text-limbus-muted shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search IDs, E.G.O, status terms, or commands..."
                className="flex-1 bg-transparent border-0 text-sm text-limbus-text font-mono focus:outline-none"
                style={{ border: 'none', boxShadow: 'none' }}
              />
              <span className="text-[10px] font-mono text-limbus-muted border border-limbus-border px-1.5 py-0.5">
                ESC
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-limbus-muted hover:text-limbus-text cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {actionToast && (
              <div className="px-4 py-2 bg-limbus-surface border-b border-limbus-border text-xs font-mono text-[var(--status-ok)] flex items-center gap-2">
                <CheckCircle size={13} /> {actionToast}
              </div>
            )}

            {statusPreview && (
              <div className="px-4 py-3 bg-limbus-surface border-b border-limbus-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-limbus-text">
                    Status: {statusPreview.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStatusPreview(null)}
                    className="text-[10px] font-mono text-limbus-muted hover:text-limbus-text cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-limbus-muted leading-relaxed whitespace-pre-line">
                  {statusPreview.desc || 'No description recorded.'}
                </p>
              </div>
            )}

            {/* Results */}
            <div className="max-h-[55vh] overflow-y-auto divide-y divide-limbus-border">
              {results.length === 0 ? (
                <div className="p-6 text-center text-xs font-mono text-limbus-muted">
                  No matching entries.
                </div>
              ) : (
                results.map((item, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => executeItem(item)}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--active-bg)] text-[var(--active-fg)]'
                          : 'bg-transparent text-limbus-text hover:bg-limbus-surface'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`text-[10px] font-mono uppercase px-1.5 py-0.5 border shrink-0 ${
                            active
                              ? 'border-[var(--active-fg)] text-[var(--active-fg)]'
                              : 'border-limbus-border text-limbus-muted'
                          }`}
                        >
                          {item.group}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{item.label}</div>
                          <div
                            className={`text-[11px] truncate ${
                              active ? 'opacity-80' : 'text-limbus-muted'
                            }`}
                          >
                            {item.sub}
                          </div>
                        </div>
                      </div>
                      <ArrowRight size={13} className="shrink-0 opacity-70" />
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 bg-[var(--bg-recess)] border-t border-limbus-border flex items-center justify-between text-[10px] font-mono text-limbus-muted">
              <span>Arrows: move / Enter: open</span>
              <span>{identitiesData.length} IDs / {egosData.length} E.G.O / {statusEntries.length} Statuses</span>
            </div>
          </div>
        </div>
      )}

      {selectedIdModal && (
        <IdDetailsModal
          identity={selectedIdModal}
          onClose={() => setSelectedIdModal(null)}
        />
      )}

      {selectedEgoModal && (
        <EgoDetailsModal
          egoData={selectedEgoModal}
          meta={{ cost: selectedEgoModal.sins || [], sins: selectedEgoModal.sins || [], keywords: [] }}
          onClose={() => setSelectedEgoModal(null)}
        />
      )}
    </>
  );
}
