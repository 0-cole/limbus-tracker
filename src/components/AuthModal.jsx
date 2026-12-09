import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cloud, X, AlertCircle, CheckCircle2, Lock, Mail, RefreshCw, LogOut, ArrowRight, KeyRound, Link2 } from 'lucide-react';
import { syncEngine } from '../services/syncEngine';

export default function AuthModal({ isOpen, onClose, initialMode = 'signin', initialError = '' }) {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [recoveryUrl, setRecoveryUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode || 'signin');
      setErrorMsg(initialError || '');
      setSuccessMsg('');
      setNewPassword('');
      setConfirmNewPassword('');
      setRecoveryUrl('');
      syncEngine.getUser().then((currentUser) => {
        setUser(currentUser);
      });
    }
  }, [isOpen, initialMode, initialError]);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'forgot') {
      window.electronAPI?.startAuthRecoveryListener?.().catch(() => {});
    }
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    let lastHandledNonce = 0;
    return syncEngine.onRecoveryStateChange((state) => {
      if (!state?.active || state.nonce === lastHandledNonce) return;
      lastHandledNonce = state.nonce;
      if (state.error) {
        setMode('forgot');
        setErrorMsg(state.error);
        setSuccessMsg('');
      } else {
        setMode('reset');
        setErrorMsg('');
        setSuccessMsg('Recovery link verified! Enter your new password below.');
        syncEngine.getUser().then((currentUser) => {
          setUser(currentUser);
        });
      }
    });
  }, [isOpen]);

  const handleClose = () => {
    syncEngine.clearRecoveryState();
    onClose();
  };

  if (!isOpen) return null;

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const data = await syncEngine.signIn(email, password);
      setUser(data.user);
      setSuccessMsg('Signed in successfully! Syncing your data...');
      setIsSyncing(true);
      await syncEngine.pullSaveFromCloud(true);
      setIsSyncing(false);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    setLoading(true);
    try {
      const data = await syncEngine.signUp(email, password);
      if (data.session) {
        setUser(data.user);
        setSuccessMsg('Account created and signed in! Uploading current save to cloud...');
        setIsSyncing(true);
        await syncEngine.pushSaveToCloud();
        setIsSyncing(false);
        setTimeout(() => onClose(), 1500);
      } else {
        setSuccessMsg('Account created! Please check your inbox if email verification is required.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      await syncEngine.resetPasswordForEmail(email);
      setSuccessMsg('Password reset email sent! Click the link in your inbox (Limbus Tracker is listening for it), or paste the browser URL below.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecoveryUrl = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const data = await syncEngine.consumeRecoveryUrl(recoveryUrl);
      const currentUser = data?.user || await syncEngine.getUser();
      setUser(currentUser);
      setMode('reset');
      setRecoveryUrl('');
      setSuccessMsg('Recovery link verified! Enter your new password below.');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired recovery link.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    setLoading(true);
    try {
      const data = await syncEngine.updatePassword(newPassword);
      const currentUser = data?.user || await syncEngine.getUser();
      setUser(currentUser);
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('signin');
      syncEngine.clearRecoveryState();
      setSuccessMsg('Password updated! Syncing your cloud save...');
      setIsSyncing(true);
      await syncEngine.pullSaveFromCloud(true);
      setIsSyncing(false);
      setSuccessMsg('Password updated and account synced!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualPush = async () => {
    setIsSyncing(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await syncEngine.pushSaveToCloud();
      setSuccessMsg('Local data successfully backed up to cloud!');
    } catch (e) {
      setErrorMsg('Failed to backup data.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleManualPull = async () => {
    setIsSyncing(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await syncEngine.pullSaveFromCloud(true);
      if (res && res.success) {
        setSuccessMsg('Data successfully downloaded from cloud!');
      } else {
        setErrorMsg(res?.reason === 'not_logged_in' ? 'Please sign in first.' : (res?.reason || 'No cloud data found.'));
      }
    } catch (e) {
      setErrorMsg('Failed to download cloud data.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await syncEngine.signOut();
      setUser(null);
      setMode('signin');
      setSuccessMsg('Signed out of cloud sync.');
    } catch (err) {
      setErrorMsg('Failed to sign out.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-auth-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-[#141414] border border-[#c9a84c]/30 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl shadow-black/80 flex flex-col relative"
      >
        <div className="bg-gradient-to-r from-[#1c1912] via-[#2a2415] to-[#1c1912] px-6 py-5 border-b border-[#c9a84c]/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#c9a84c]/10 border border-[#c9a84c]/30 flex items-center justify-center text-[#c9a84c]">
              <Cloud size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#e5e5e5] flex items-center gap-2">
                Cloud Sync
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#c9a84c]/20 text-[#c9a84c] border border-[#c9a84c]/30">
                  Cross-Device
                </span>
              </h2>
              <p className="text-xs text-neutral-400">Sync your IDs, crates, schedule & inventory anywhere</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-center gap-2.5"
              >
                <AlertCircle size={16} className="flex-shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </motion.div>
            )}
            {successMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2.5"
              >
                <CheckCircle2 size={16} className="flex-shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {mode === 'reset' ? (
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 leading-relaxed">
                {user?.email ? (
                  <span>Choose a new password for <strong className="text-[#c9a84c] font-mono">{user.email}</strong>.</span>
                ) : (
                  <span>Choose a new password for your Cloud Sync account.</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs text-neutral-300 font-medium">New Password</label>
                <div className="relative">
                  <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-neutral-300 font-medium">Confirm New Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#e6c86e] text-black font-bold text-xs hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#c9a84c]/20 disabled:opacity-50"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <KeyRound size={14} />}
                Save New Password & Sign In
              </button>
            </form>
          ) : user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                <div className="text-xs text-neutral-400">Connected Account</div>
                <div className="text-sm font-semibold text-white flex items-center gap-2 font-mono">
                  <Mail size={15} className="text-[#c9a84c]" />
                  {user.email}
                </div>
                <div className="text-[11px] text-emerald-400 flex items-center gap-1 pt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Auto-sync active (saves automatically sync on change)
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleManualPush}
                  disabled={isSyncing}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 border border-neutral-700 hover:border-neutral-600 transition-all disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin text-[#c9a84c]' : 'text-neutral-400'} />
                  Push to Cloud
                </button>
                <button
                  type="button"
                  onClick={handleManualPull}
                  disabled={isSyncing}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#c9a84c]/10 hover:bg-[#c9a84c]/20 text-xs font-semibold text-[#c9a84c] border border-[#c9a84c]/30 transition-all disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin text-[#c9a84c]' : 'text-[#c9a84c]'} />
                  Pull from Cloud
                </button>
              </div>

              <div className="pt-3 border-t border-neutral-800 flex justify-between items-center">
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={loading}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1.5 py-1 px-2 rounded hover:bg-red-950/30 transition-colors"
                >
                  <LogOut size={13} />
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-xs text-neutral-400 hover:text-neutral-200 px-3 py-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex rounded-xl bg-neutral-900/90 p-1 border border-neutral-800 mb-4">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                  className={'flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ' + (mode === 'signin' ? 'bg-[#c9a84c] text-black font-semibold shadow' : 'text-neutral-400 hover:text-white')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                  className={'flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ' + (mode === 'signup' ? 'bg-[#c9a84c] text-black font-semibold shadow' : 'text-neutral-400 hover:text-white')}
                >
                  Register
                </button>
              </div>

              {mode === 'signin' && (
                <form onSubmit={handleSignIn} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-300 font-medium">Email Address</label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="dante@limbuscompany.com"
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-xs text-neutral-300 font-medium">Password</label>
                      <button
                        type="button"
                        onClick={() => { setMode('forgot'); setErrorMsg(''); setSuccessMsg(''); }}
                        className="text-[11px] text-[#c9a84c] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#e6c86e] text-black font-bold text-xs hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#c9a84c]/20 disabled:opacity-50"
                  >
                    {loading ? <RefreshCw size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                    Sign In & Sync
                  </button>
                </form>
              )}

              {mode === 'signup' && (
                <form onSubmit={handleSignUp} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-300 font-medium">Email Address</label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="dante@limbuscompany.com"
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-neutral-300 font-medium">Password</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-neutral-300 font-medium">Confirm Password</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#e6c86e] text-black font-bold text-xs hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#c9a84c]/20 disabled:opacity-50"
                  >
                    {loading ? <RefreshCw size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                    Create Free Account & Sync
                  </button>
                </form>
              )}

              {mode === 'forgot' && (
                <div className="space-y-4">
                  <form onSubmit={handleForgotPassword} className="space-y-3">
                    <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-400 leading-relaxed">
                      Enter the email registered with your account. Click the link in your email while Limbus Tracker is open to automatically open the password reset screen.
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs text-neutral-300 font-medium">Email Address</label>
                      <div className="relative">
                        <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="dante@limbuscompany.com"
                          className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#c9a84c] to-[#e6c86e] text-black font-bold text-xs hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#c9a84c]/20 disabled:opacity-50"
                    >
                      {loading ? <RefreshCw size={14} className="animate-spin" /> : <Mail size={14} />}
                      Send Password Reset Email
                    </button>
                  </form>

                  <form onSubmit={handleVerifyRecoveryUrl} className="pt-3 border-t border-neutral-800 space-y-2.5">
                    <label className="text-[11px] text-neutral-400 font-medium block">
                      Already clicked the email link? Paste the full <code className="text-[#c9a84c]">localhost:3000/#access_token=...</code> URL from your browser:
                    </label>
                    <div className="relative">
                      <Link2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="text"
                        value={recoveryUrl}
                        onChange={(e) => setRecoveryUrl(e.target.value)}
                        placeholder="http://localhost:3000/#access_token=..."
                        className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-800 focus:border-[#c9a84c] rounded-xl text-xs text-white placeholder-neutral-600 outline-none transition-colors font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !recoveryUrl.trim()}
                      className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 border border-neutral-700 transition-all flex items-center justify-center gap-2 disabled:opacity-40"
                    >
                      <KeyRound size={13} className="text-[#c9a84c]" />
                      Verify Link & Set New Password
                    </button>
                  </form>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                      className="text-xs text-neutral-400 hover:text-white transition-colors"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
