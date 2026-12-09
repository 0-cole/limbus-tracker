import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

/**
 * Drop-in compatibility bridge so the existing React frontend (which talks to
 * window.electronAPI for Documents/LimbusTrackerSave.json persistence, links,
 * app version, auto-updates, and notifications) works identically inside Tauri v2.
 */
export function initTauriBridge() {
  if (typeof window === 'undefined') return;
  if (window.electronAPI) return; // Already running inside Electron
  if (!window.__TAURI_INTERNALS__) return; // Plain browser fallback

  let unlistenProgress = null;
  let unlistenAuthRecovery = null;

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
    downloadUpdate: (url, filename) => invoke('download_update', { url, filename }),
    onUpdateProgress: (cb) => {
      if (unlistenProgress) {
        unlistenProgress();
        unlistenProgress = null;
      }
      listen('update-progress', (event) => {
        if (typeof cb === 'function') cb(event.payload);
      }).then((fn) => {
        unlistenProgress = fn;
      });
    },
    removeUpdateProgress: () => {
      if (unlistenProgress) {
        unlistenProgress();
        unlistenProgress = null;
      }
    },
    getGameLaunchPreference: async () => false,
    setGameLaunchPreference: async () => false,
    startGasterFullscreen: () => invoke('start_gaster_lock'),
    endGasterFullscreen: () => invoke('end_gaster_lock'),
    dropArgFile: () => invoke('drop_arg_file'),
    openDocumentsFolder: () => invoke('open_documents_folder'),
    crashApp: () => invoke('crash_app'),
    startAuthRecoveryListener: () => invoke('start_auth_recovery_listener'),
    takePendingAuthRecovery: () => invoke('take_pending_auth_recovery'),
    onAuthRecoveryCallback: (cb) => {
      if (unlistenAuthRecovery) {
        unlistenAuthRecovery();
        unlistenAuthRecovery = null;
      }
      listen('auth-recovery-callback', (event) => {
        if (typeof cb === 'function') cb(event.payload);
      }).then((fn) => {
        unlistenAuthRecovery = fn;
      });
    },
    removeAuthRecoveryCallback: () => {
      if (unlistenAuthRecovery) {
        unlistenAuthRecovery();
        unlistenAuthRecovery = null;
      }
    },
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
