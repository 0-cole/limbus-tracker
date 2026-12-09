import React, { useEffect, useState, useCallback } from 'react';
import GasterSequenceModal from './GasterSequenceModal.jsx';
import {
  ensureGasterResetEpoch,
  reportArgProgress,
  fetchAllArgProgress,
  clearAllGasterData,
  TOTAL_HEART_SHARDS,
} from '../utils/gasterArgState.js';

const FLAT_FONT_STYLE = {
  fontFamily: "'Determination Mono', '8bitoperator JVE', 'Lucida Console', 'Courier New', monospace",
  WebkitFontSmoothing: 'none',
  MozOsxFontSmoothing: 'grayscale',
  fontSmooth: 'never',
  textShadow: 'none',
};

const ARG_PROGRESS_SQL = `create table if not exists public.arg_progress (
  device_id text primary key,
  device_name text,
  call_sign text,
  user_email text,
  stage text,
  outcome text,
  shards jsonb default '[]'::jsonb,
  shards_count integer default 0,
  finale_reached boolean default false,
  epoch text,
  updated_at timestamptz default now()
);
alter table public.arg_progress enable row level security;
create policy "anon upsert arg_progress" on public.arg_progress for insert to anon, authenticated with check (true);
create policy "anon update arg_progress" on public.arg_progress for update to anon, authenticated using (true) with check (true);
create policy "read arg_progress" on public.arg_progress for select to anon, authenticated using (true);`;

function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

function ActivityMonitorModal({ onClose, onPreviewEnding }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await fetchAllArgProgress();
      setRows(data);
    } catch (e) {
      setError(e?.message || 'Failed to query arg_progress table.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(false);
    const interval = setInterval(() => load(true), 15000);
    return () => clearInterval(interval);
  }, [load]);

  const nowMs = Date.now();
  const isOnline = (r) => r?.updated_at && nowMs - new Date(r.updated_at).getTime() <= 120_000;
  const onlineCount = rows.filter(isOnline).length;

  const handleCopySql = () => {
    navigator.clipboard?.writeText(ARG_PROGRESS_SQL).then(() => {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-[99998] bg-black/92 flex items-center justify-center p-4"
      style={FLAT_FONT_STYLE}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[85vh] bg-black border-2 border-white flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/25">
          <div>
            <div className="text-xs font-bold text-white tracking-[0.2em] flex items-center gap-3">
              <span>LIVE ACTIVITY &amp; PROGRESS MONITOR</span>
              <span className="text-[10px] px-2 py-0.5 border border-emerald-500 text-emerald-400">
                ● ONLINE NOW: {onlineCount}
              </span>
            </div>
            <div className="text-[10px] text-neutral-400 tracking-[0.15em] mt-0.5">
              {rows.length} TOTAL DEVICE(S) • AUTO-REFRESHES EVERY 15s
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPreviewEnding}
              className="px-3 py-1 bg-black text-emerald-300 border border-emerald-500/60 text-[10px] tracking-[0.18em] cursor-pointer hover:border-emerald-300"
              title="Preview the ending sequence directly without crashing or altering your save"
            >
              [PREVIEW ENDING]
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllGasterData();
                reportArgProgress('idle');
                load(false);
              }}
              className="px-3 py-1 bg-black text-amber-300 border border-amber-500/60 text-[10px] tracking-[0.18em] cursor-pointer hover:border-amber-300"
              title="Reset your own local cutscene & puzzle state without wiping your Limbus save"
            >
              [RESET MY STATE]
            </button>
            <button
              type="button"
              onClick={() => load(false)}
              className="px-3 py-1 bg-white text-black text-[10px] font-bold tracking-[0.18em] cursor-pointer hover:bg-neutral-200"
            >
              [REFRESH]
            </button>
            <button
              type="button"
              onClick={handleCopySql}
              className="px-3 py-1 bg-black text-white border border-white/50 text-[10px] tracking-[0.18em] cursor-pointer hover:border-white"
            >
              {copiedSql ? '[SQL COPIED]' : '[COPY SETUP SQL]'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-xs text-neutral-400 hover:text-white cursor-pointer"
            >
              [X]
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <p className="text-xs text-neutral-400 tracking-[0.2em]">QUERYING SUPABASE...</p>
          ) : error ? (
            <div className="space-y-3">
              <p className="text-xs text-red-400">{error}</p>
              <p className="text-[11px] text-neutral-400">
                If the <code className="text-white">arg_progress</code> table doesn&apos;t exist yet in Supabase, click [COPY SETUP SQL] above and run it once in your Supabase SQL Editor.
              </p>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-xs text-neutral-400 tracking-[0.16em]">No users recorded yet.</p>
          ) : (
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-white/25 text-neutral-400 uppercase tracking-[0.15em]">
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">User / Device</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Shards</th>
                  <th className="py-2 pr-3">Finale</th>
                  <th className="py-2">Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const active = isOnline(r);
                  return (
                    <tr key={r.device_id} className="border-b border-neutral-900 text-neutral-200">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {active ? (
                          <span className="text-emerald-400 font-bold">● ONLINE</span>
                        ) : (
                          <span className="text-neutral-600">○ offline</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="font-bold text-white">{r.call_sign || 'Dante'}</div>
                        <div className="text-[10px] text-neutral-400">
                          {r.device_name || r.device_id}
                        </div>
                        {r.user_email && (
                          <div className="text-[10px] text-neutral-500">
                            {r.user_email}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-3 uppercase">{r.outcome || '—'}</td>
                      <td className="py-2 pr-3">{r.stage || '—'}</td>
                      <td className="py-2 pr-3">
                        {r.shards_count || 0}/{TOTAL_HEART_SHARDS}{' '}
                        {Array.isArray(r.shards) && r.shards.length > 0 ? `[${r.shards.join(',')}]` : ''}
                      </td>
                      <td className="py-2 pr-3 font-bold">
                        {r.finale_reached ? 'YES' : '—'}
                      </td>
                      <td
                        className="py-2 text-neutral-400 whitespace-nowrap"
                        title={r.updated_at ? new Date(r.updated_at).toLocaleString() : ''}
                      >
                        {formatRelativeTime(r.updated_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Standalone live presence heartbeat & creator activity monitor.
 * Decoupled from GasterHeartArgLayer so it continues working independently.
 * Open via Ctrl + Shift + Alt + G or window.__argAdmin().
 */
export default function LiveActivityMonitor() {
  const [showMonitor, setShowMonitor] = useState(false);
  const [showEndingPreview, setShowEndingPreview] = useState(false);

  // 45-second presence heartbeat while app is open & visible
  useEffect(() => {
    ensureGasterResetEpoch();
    reportArgProgress();
    const hb = setInterval(() => {
      if (document.visibilityState === 'visible') {
        reportArgProgress();
      }
    }, 45000);
    return () => clearInterval(hb);
  }, []);

  // Creator shortcut: Ctrl + Shift + Alt + G or window.__argAdmin()
  useEffect(() => {
    window.__argAdmin = () => setShowMonitor(true);
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowMonitor((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.__argAdmin;
    };
  }, []);

  return (
    <>
      {showMonitor && (
        <ActivityMonitorModal
          onClose={() => setShowMonitor(false)}
          onPreviewEnding={() => {
            setShowMonitor(false);
            setShowEndingPreview(true);
          }}
        />
      )}
      {showEndingPreview && (
        <GasterSequenceModal
          previewEnding={true}
          onClose={() => setShowEndingPreview(false)}
        />
      )}
    </>
  );
}
