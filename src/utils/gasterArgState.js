// Centralized Gaster Cutscene & Upside-Down Cracked White Pixel Heart ARG State

export const GASTER_KEYS = {
  TRIGGERED: 'limbus_gaster_triggered',
  IN_PROGRESS: 'limbus_gaster_in_progress',
  OUTCOME: 'limbus_gaster_outcome', // 'force_quit' | 'completed'
  SHARDS: 'limbus_gaster_heart_shards', // JSON array of numbers: [1, 2, 3, 4]
  HEART_ASSEMBLED: 'limbus_gaster_heart_assembled', // 'force_quit' | 'completed'
};

export const TOTAL_HEART_SHARDS = 4;

function emitUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gaster-arg-updated'));
  }
}

export function markGasterCutsceneStarted() {
  try {
    localStorage.setItem(GASTER_KEYS.IN_PROGRESS, 'true');
  } catch (e) {}
}

export function markGasterCutsceneCompleted() {
  try {
    localStorage.removeItem(GASTER_KEYS.IN_PROGRESS);
    localStorage.setItem(GASTER_KEYS.TRIGGERED, 'true');
    localStorage.setItem(GASTER_KEYS.OUTCOME, 'completed');
    emitUpdate();
  } catch (e) {}
}

/**
 * Called once on app startup.
 * If the user force-quit (Alt+F4, Task Manager, etc.) during the Gaster cutscene,
 * IN_PROGRESS is still 'true'. We lock Gaster out permanently (until user data is wiped),
 * record outcome = 'force_quit', unlock the hidden heart shard ARG, and return true
 * so the floating warning notification is shown.
 */
export function consumeForceQuitOnStartup() {
  try {
    if (localStorage.getItem(GASTER_KEYS.IN_PROGRESS) === 'true') {
      localStorage.removeItem(GASTER_KEYS.IN_PROGRESS);
      localStorage.setItem(GASTER_KEYS.TRIGGERED, 'true');
      localStorage.setItem(GASTER_KEYS.OUTCOME, 'force_quit');
      emitUpdate();
      return true;
    }
  } catch (e) {}
  return false;
}

export function getGasterOutcome() {
  try {
    const val = localStorage.getItem(GASTER_KEYS.OUTCOME);
    if (val === 'force_quit' || val === 'completed') return val;
    // Backwards compatibility for saves that already finished Gaster before this update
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
  } catch (e) {}
  return { shards: next, allCollected, outcome };
}

export function clearAllGasterData() {
  try {
    Object.values(GASTER_KEYS).forEach((key) => localStorage.removeItem(key));
    sessionStorage.removeItem('limbus_gaster_apology_pending');
    emitUpdate();
  } catch (e) {}
}
