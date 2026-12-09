// Centralized Gaster Cutscene & Upside-Down Cracked White Pixel Heart ARG State
import { supabase } from '../services/supabaseClient.js';
import { getLocalDeviceId, getLocalDeviceName } from '../services/syncEngine.js';
import { useStore } from '../stores/useStore.js';

export const GASTER_KEYS = {
  TRIGGERED: 'limbus_gaster_triggered',
  IN_PROGRESS: 'limbus_gaster_in_progress',
  OUTCOME: 'limbus_gaster_outcome', // 'force_quit' | 'completed'
  SHARDS: 'limbus_gaster_heart_shards', // JSON array of numbers: [1, 2, 3, 4]
  HEART_ASSEMBLED: 'limbus_gaster_heart_assembled', // 'force_quit' | 'completed'
  RESET_EPOCH: 'limbus_gaster_reset_epoch',
};

// Bump this constant whenever you want to reset Gaster & ARG progress once for all users
export const CURRENT_GASTER_EPOCH = 'epoch_2026_12_08_v3';

export const TOTAL_HEART_SHARDS = 4;

let cachedOsUsername = null;
let osUsernamePromise = null;

async function getCachedOsUsername() {
  if (cachedOsUsername !== null) return cachedOsUsername;
  if (osUsernamePromise) return osUsernamePromise;
  osUsernamePromise = (async () => {
    try {
      if (typeof window !== 'undefined' && window.electronAPI?.getSystemUsername) {
        const name = await window.electronAPI.getSystemUsername();
        cachedOsUsername = name ? String(name).trim() : '';
        return cachedOsUsername;
      }
    } catch (_) {}
    cachedOsUsername = '';
    return '';
  })();
  return osUsernamePromise;
}

function emitUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gaster-arg-updated'));
  }
}

/**
 * One-time global migration: resets any pre-epoch Gaster/ARG progress for all users
 * when they first launch this build.
 */
export function ensureGasterResetEpoch() {
  try {
    if (localStorage.getItem(GASTER_KEYS.RESET_EPOCH) !== CURRENT_GASTER_EPOCH) {
      Object.values(GASTER_KEYS).forEach((key) => {
        if (key !== GASTER_KEYS.RESET_EPOCH) localStorage.removeItem(key);
      });
      sessionStorage.removeItem('limbus_gaster_apology_pending');
      localStorage.setItem(GASTER_KEYS.RESET_EPOCH, CURRENT_GASTER_EPOCH);
      emitUpdate();
      return true;
    }
  } catch (e) {}
  return false;
}

/**
 * Silently report current user's ARG milestone to Supabase `arg_progress` table
 * so the creator can inspect progress across users. Fails silently if offline or table not created.
 */
export async function reportArgProgress(stageOverride = null) {
  try {
    ensureGasterResetEpoch();
    const deviceId = getLocalDeviceId();
    const baseDeviceName = getLocalDeviceName();
    const osUsername = await getCachedOsUsername();
    const deviceName = osUsername ? `${osUsername} (${baseDeviceName})` : baseDeviceName;
    const store = useStore.getState?.() || {};
    const callSign = store.managerProfile?.callSign || 'Dante';
    const shards = getCollectedShards();
    const outcome = getGasterOutcome();
    const inProgress = localStorage.getItem(GASTER_KEYS.IN_PROGRESS) === 'true';
    const assembled = localStorage.getItem(GASTER_KEYS.HEART_ASSEMBLED);

    let userEmail = null;
    try {
      const { data } = await supabase.auth.getUser();
      userEmail = data?.user?.email || null;
    } catch (_) {}

    const stage =
      stageOverride ||
      (assembled || shards.length >= TOTAL_HEART_SHARDS
        ? 'finale_reached'
        : shards.length > 0
        ? `shards_${shards.length}_of_${TOTAL_HEART_SHARDS}`
        : outcome === 'force_quit'
        ? 'cutscene_force_quit'
        : outcome === 'completed'
        ? 'cutscene_completed'
        : inProgress
        ? 'cutscene_started'
        : 'idle');

    await supabase.from('arg_progress').upsert(
      {
        device_id: deviceId,
        device_name: deviceName,
        call_sign: callSign,
        user_email: userEmail,
        stage,
        outcome: outcome || (inProgress ? 'in_progress' : null),
        shards,
        shards_count: shards.length,
        finale_reached: Boolean(assembled || shards.length >= TOTAL_HEART_SHARDS),
        epoch: CURRENT_GASTER_EPOCH,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'device_id' }
    );
  } catch (_) {
    // Silent by design
  }
}

export async function fetchAllArgProgress() {
  const { data, error } = await supabase
    .from('arg_progress')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data || [];
}

export function markGasterCutsceneStarted() {
  try {
    localStorage.setItem(GASTER_KEYS.IN_PROGRESS, 'true');
    reportArgProgress('cutscene_started');
  } catch (e) {}
}

export function markGasterCutsceneCompleted() {
  try {
    localStorage.removeItem(GASTER_KEYS.IN_PROGRESS);
    localStorage.setItem(GASTER_KEYS.TRIGGERED, 'true');
    localStorage.setItem(GASTER_KEYS.OUTCOME, 'completed');
    emitUpdate();
    reportArgProgress('cutscene_completed');
  } catch (e) {}
}

export function consumeForceQuitOnStartup() {
  try {
    if (localStorage.getItem(GASTER_KEYS.IN_PROGRESS) === 'true') {
      localStorage.removeItem(GASTER_KEYS.IN_PROGRESS);
      localStorage.setItem(GASTER_KEYS.TRIGGERED, 'true');
      localStorage.setItem(GASTER_KEYS.OUTCOME, 'force_quit');
      emitUpdate();
      reportArgProgress('cutscene_force_quit');
      return true;
    }
  } catch (e) {}
  return false;
}

export function getGasterOutcome() {
  try {
    const val = localStorage.getItem(GASTER_KEYS.OUTCOME);
    if (val === 'force_quit' || val === 'completed') return val;
    if (localStorage.getItem(GASTER_KEYS.TRIGGERED) === 'true') return 'completed';
  } catch (e) {}
  return null;
}

export function isHeartArgActive() {
  const outcome = getGasterOutcome();
  return outcome === 'force_quit' || outcome === 'completed';
}

export function getCollectedShards() {
  try {
    const raw = localStorage.getItem(GASTER_KEYS.SHARDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return [...new Set(parsed.map(Number).filter((n) => n >= 1 && n <= TOTAL_HEART_SHARDS))].sort((a, b) => a - b);
    }
  } catch (e) {}
  return [];
}

export function collectHeartShard(shardId) {
  const current = getCollectedShards();
  const next = current.includes(shardId) ? current : [...current, shardId].sort((a, b) => a - b);
  const outcome = getGasterOutcome() || 'completed';
  const allCollected = next.length >= TOTAL_HEART_SHARDS;
  try {
    localStorage.setItem(GASTER_KEYS.SHARDS, JSON.stringify(next));
    if (allCollected) {
      localStorage.setItem(GASTER_KEYS.HEART_ASSEMBLED, outcome);
    }
    emitUpdate();
    reportArgProgress(allCollected ? 'finale_reached' : `shards_${next.length}_of_${TOTAL_HEART_SHARDS}`);
  } catch (e) {}
  return { shards: next, allCollected, outcome };
}

export function clearAllGasterData() {
  try {
    Object.values(GASTER_KEYS).forEach((key) => {
      if (key !== GASTER_KEYS.RESET_EPOCH) localStorage.removeItem(key);
    });
    sessionStorage.removeItem('limbus_gaster_apology_pending');
    emitUpdate();
  } catch (e) {}
}
