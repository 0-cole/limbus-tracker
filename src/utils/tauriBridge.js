import { invoke } from '@tauri-apps/api/core';

/**
 * Drop-in compatibility bridge so the existing React frontend (which talks to
 * window.electronAPI for Documents/LimbusTrackerSave.json persistence, links,
 * app version, and notifications) works identically inside Tauri v2.
 */
export function initTauriBridge() {
  if (typeof window === 'undefined') return;
  if (window.electronAPI) return; // Already running inside Electron
  if (!window.__TAURI_INTERNALS__) return; // Plain browser fallback

  window.electronAPI = {
    loadData: () => invoke('load_data'),
    saveData: (data) => invoke('save_data', { data }),
    wipeData: () => invoke('wipe_data'),
    getDataPath: () => invoke('get_data_path'),
    loadDynamicData: () => invoke('load_dynamic_data'),
    logError: (msg) => invoke('log_error', { msg: String(msg ?? '') }),
    getAppVersion: () => invoke('get_app_version'),
    getSystemUsername: () => invoke('get_system_username'),
    openExternalUrl: (url) => invoke('open_external_url', { url }),
    getGameLaunchPreference: async () => false,
    setGameLaunchPreference: async () => false,
    showNotification: async ({ title, body } = {}) => {
      try {
        if (typeof Notification !== 'undefined') {
          if (Notification.permission === 'granted') {
            new Notification(title || 'Limbus Tracker', { body });
          } else if (Notification.permission !== 'denied') {
            const perm = await Notification.requestPermission();
            if (perm === 'granted') {
              new Notification(title || 'Limbus Tracker', { body });
            }
          }
        }
      } catch (_) {}
      return true;
    },
  };
}
