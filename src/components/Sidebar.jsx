import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Sparkles,
  LayoutDashboard,
  Heart,
  ChevronLeft,
  ChevronRight,
  Battery,
  Calendar,
  GitBranch,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Settings,
  Swords,
  Zap,
  Wrench,
  HelpCircle,
  Search
} from 'lucide-react';
import AuthModal from './AuthModal';
import { syncEngine } from '../services/syncEngine';
import ManagerAvatar from './ManagerAvatar';
import { useStore } from '../stores/useStore';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'main', description: 'cycle & status' },
  { path: '/deckbuilder', icon: Swords, label: 'decks', description: 'loadouts' },
  { path: '/tools', icon: Wrench, label: 'tools', description: 'calculators' },
  { path: '/grinder-redirect', hidden: true },
  { path: '/mirror-grinder', icon: Zap, label: 'grinder', description: 'automation' },
  { path: '/schedule', icon: Calendar, label: 'schedule', description: 'md quota' },
  { path: '/inventory', icon: Battery, label: 'inventory', description: 'shards & crates' },
  { path: '/want-list', icon: Heart, label: 'wishlist', description: 'targets' },
  { path: '/identities', icon: Users, label: 'identities', description: 'id index' },
  { path: '/ego', icon: Sparkles, label: 'e.g.o', description: 'ego index' },
  { path: '/drills', icon: HelpCircle, label: 'drills', description: 'daily quiz' },
  { path: '/changelog', icon: GitBranch, label: 'records', description: 'changelog' },
  { path: '/settings', icon: Settings, label: 'settings', description: 'config' },
].filter(item => !item.hidden);

export default function Sidebar({ onOpenCommandPalette }) {
  const managerProfile = useStore((s) => s.managerProfile);
  const [collapsed, setCollapsed] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);
  const [easterEgg, setEasterEgg] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState(syncEngine.getSyncStatus());

  useEffect(() => {
    syncEngine.getUser().then(setCurrentUser);
    const { data: { subscription } } = syncEngine.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });
    const unsubSync = syncEngine.onSyncStatusChange((status) => {
      setSyncStatus(status);
    });
    return () => {
      subscription?.unsubscribe();
      unsubSync();
    };
  }, []);

  const handleLogoClick = () => {
    const now = Date.now();
    let next = 1;
    if (now - lastClickTime <= 2500) {
      next = clickCount + 1;
    }
    setClickCount(next);
    setLastClickTime(now);

    if (next === 5) {
      setEasterEgg({
        icon: '🎠',
        title: 'Don Quixote Intervention',
        msg: '"HALT, EVILDOER! JUSTICE SHALL PREVAIL! ROCHINANTE, CHARGE!!!"',
        bg: 'from-amber-600 via-yellow-500 to-amber-600',
        border: 'border-yellow-300',
        shadow: 'shadow-[0_0_30px_rgba(234,179,8,0.8)]',
        textColor: 'text-black',
        subColor: 'text-amber-950',
      });
      setTimeout(() => setEasterEgg(null), 4500);
    } else if (next === 9) {
      setEasterEgg({
        icon: '🚌',
        title: 'Mephistopheles Passenger Log',
        msg: '"Vroom vroom. Engine purrs happily. Charon wants star candies. Dante drive? No. Dante is bad driver. Charon drives."',
        bg: 'from-cyan-900 via-cyan-600 to-cyan-900',
        border: 'border-cyan-300',
        shadow: 'shadow-[0_0_30px_rgba(6,182,212,0.8)]',
        textColor: 'text-white',
        subColor: 'text-cyan-200',
      });
      setTimeout(() => setEasterEgg(null), 5000);
    } else if (next === 13) {
      setEasterEgg({
        icon: '🔴',
        title: 'Senior Guide Vergilius',
        msg: '"Dante... Why are you repeatedly hammering on the console? If you break the dashboard, the repair bill comes directly out of your paycheck."',
        bg: 'from-red-950 via-red-700 to-red-950',
        border: 'border-red-500',
        shadow: 'shadow-[0_0_30px_rgba(239,68,68,0.8)]',
        textColor: 'text-white',
        subColor: 'text-red-300',
      });
      setTimeout(() => setEasterEgg(null), 5000);
    } else if (next === 17) {
      setEasterEgg({
        icon: '🥪',
        title: 'The Black Silence : Roland',
        msg: '"That\'s that, and this is this. ...Say clockhead, all that frantic clicking is making me hungry. Know any good sandwich spots in this District?"',
        bg: 'from-slate-900 via-slate-700 to-slate-900',
        border: 'border-slate-400',
        shadow: 'shadow-[0_0_30px_rgba(148,163,184,0.8)]',
        textColor: 'text-white',
        subColor: 'text-slate-300',
      });
      setTimeout(() => setEasterEgg(null), 5000);
    } else if (next >= 21) {
      setEasterEgg({
        icon: '📖',
        title: 'Head Librarian : Angela',
        msg: '"Welcome to the Library of Ruina, Manager Dante. May you find your book in this place. Please do not disturb the patrons."',
        bg: 'from-teal-950 via-cyan-800 to-teal-950',
        border: 'border-cyan-400',
        shadow: 'shadow-[0_0_30px_rgba(45,212,191,0.8)]',
        textColor: 'text-white',
        subColor: 'text-cyan-200',
      });
      setClickCount(0);
      setTimeout(() => setEasterEgg(null), 5000);
    }
  };

  return (
    <motion.aside
      className="flex flex-col h-full bg-limbus-surface border-r border-limbus-border relative"
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.14, ease: 'linear' }}
    >
      {/* Easter Egg Floating Banner */}
      {easterEgg && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r ${easterEgg.bg} ${easterEgg.textColor} font-bold px-6 py-3 border ${easterEgg.border} flex items-center gap-3 max-w-lg`}
        >
          <span className="text-xl flex-shrink-0">{easterEgg.icon}</span>
          <div>
            <div className={`text-[10px] uppercase tracking-widest ${easterEgg.subColor} font-mono`}>{easterEgg.title}</div>
            <div className="text-xs md:text-sm font-limbus leading-snug">{easterEgg.msg}</div>
          </div>
        </motion.div>
      )}

      {/* Header */}
      <div 
        onClick={handleLogoClick}
        className="flex items-center gap-3.5 px-4 py-5 border-b border-limbus-border cursor-pointer select-none group"
        title="Limbus Tracker"
      >
        <div
          className="w-9 h-9 flex items-center justify-center font-mono font-bold text-xs tracking-widest flex-shrink-0 border border-[var(--border-strong)]"
          style={{
            backgroundColor: 'var(--active-bg)',
            color: 'var(--active-fg)',
          }}
        >
          LT
        </div>
        {!collapsed && (
          <div>
            <h1 className="font-limbus text-sm font-semibold uppercase tracking-widest text-limbus-text leading-tight">
              Limbus
            </h1>
            <p className="text-[11px] font-mono uppercase tracking-wider text-limbus-muted mt-0.5">Tracker</p>
          </div>
        )}
      </div>

      {/* Quick Command Palette Trigger */}
      {onOpenCommandPalette && (
        <div className="px-2.5 pt-2.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className={`w-full flex items-center gap-2.5 px-3 py-2 bg-[var(--bg-recess)] border border-limbus-border hover:border-[var(--border-strong)] text-limbus-muted hover:text-limbus-text transition-colors cursor-pointer ${
              collapsed ? 'justify-center px-0' : 'justify-between'
            }`}
            title="Command Palette (Ctrl+K)"
          >
            <span className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
              <Search size={13} />
              {!collapsed && <span>Search</span>}
            </span>
            {!collapsed && (
              <span className="text-[10px] font-mono border border-limbus-border px-1.5 py-0.5 leading-none">
                Ctrl+K
              </span>
            )}
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-0' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex-shrink-0">
                  <item.icon
                    size={17}
                    strokeWidth={1.75}
                    className={isActive ? 'text-[var(--active-fg)]' : 'text-limbus-muted'}
                  />
                </div>
                {!collapsed && (
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono uppercase text-[11px] tracking-wider leading-none">{item.label}</span>
                    <span className="text-[10px] text-limbus-muted leading-none">
                      {item.description}
                    </span>
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-8
                   bg-limbus-card border border-limbus-border flex items-center justify-center
                   text-limbus-muted hover:text-limbus-text hover:border-[var(--border-strong)]
                   transition-colors z-10 cursor-pointer"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {/* Cloud Sync Status / Button */}
      <div className="px-2.5 py-2.5 border-t border-limbus-border">
        <button
          onClick={() => setAuthModalOpen(true)}
          className={`w-full flex items-center gap-3 p-2.5 transition-colors border cursor-pointer ${
            currentUser
              ? syncStatus.status === 'error'
                ? 'bg-[var(--bg-recess)] border-[var(--status-alert)] text-[var(--status-alert)]'
                : syncStatus.status === 'syncing'
                ? 'bg-[var(--bg-recess)] border-[var(--border-strong)] text-limbus-text'
                : 'bg-[var(--bg-recess)] border-limbus-border hover:border-[var(--border-strong)] text-limbus-text'
              : 'bg-[var(--bg-recess)] border-limbus-border hover:border-[var(--border-strong)] text-limbus-muted hover:text-limbus-text'
          } ${collapsed ? 'justify-center' : ''}`}
          title={currentUser ? (syncStatus.status === 'error' ? `Sync error: ${syncStatus.error || 'Network'}` : `Synced: ${currentUser.email}`) : 'Sign in to sync data'}
        >
          <div className="relative flex-shrink-0">
            {currentUser ? (
              syncStatus.status === 'error' ? (
                <AlertTriangle size={16} />
              ) : syncStatus.status === 'syncing' ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Cloud size={16} />
              )
            ) : (
              <Cloud size={16} className="text-limbus-muted" />
            )}
          </div>
          {!collapsed && (
            <div className="flex flex-col text-left overflow-hidden gap-0.5">
              <div className="text-[11px] font-mono uppercase tracking-wider font-medium flex items-center gap-1.5 leading-none">
                <span>
                  {currentUser
                    ? syncStatus.status === 'error'
                      ? 'Sync Failed'
                      : syncStatus.status === 'syncing'
                      ? 'Syncing'
                      : 'Synced'
                    : 'Cloud Sync'}
                </span>
                {currentUser && syncStatus.status === 'synced' && <CheckCircle2 size={11} className="text-[var(--status-ok)]" />}
                {currentUser && syncStatus.status === 'error' && <AlertTriangle size={11} />}
              </div>
              <span className="text-[10px] text-limbus-muted truncate max-w-[145px] leading-none">
                {currentUser
                  ? syncStatus.status === 'error'
                    ? 'Retry'
                    : currentUser.email
                  : 'Sign in'}
              </span>
            </div>
          )}
        </button>
      </div>

      {/* Manager Profile Footer Card */}
      <div className="px-2.5 py-2.5 border-t border-limbus-border">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 p-2 transition-colors border ${
              isActive
                ? 'bg-[var(--bg-card)] border-[var(--border-strong)]'
                : 'border-transparent hover:border-limbus-border hover:bg-[var(--bg-card)]'
            } ${collapsed ? 'justify-center' : ''}`
          }
          title={`Manager: ${managerProfile?.callSign || 'Dante'}`}
        >
          <ManagerAvatar size="sm" showBorder={true} />
          {!collapsed && (
            <div className="flex flex-col text-left overflow-hidden min-w-0 gap-0.5">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-limbus-text truncate leading-none">
                {managerProfile?.callSign || 'Dante'}
              </span>
              <span className="text-[10px] text-limbus-muted truncate font-mono leading-none">
                Manager
              </span>
            </div>
          )}
        </NavLink>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </motion.aside>
  );
}
