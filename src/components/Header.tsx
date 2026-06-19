import { useState } from 'react';
import { Menu, User, LogOut, Settings, Award, AlertCircle, X, Check } from 'lucide-react';
import { User as UserType } from '../types';

interface HeaderProps {
  user: UserType;
  onNavigate: (tab: string) => void;
  activeTab: string;
  onLogout: () => void;
  onOpenSettings: () => void;
}

export default function Header({ user, onNavigate, activeTab, onLogout, onOpenSettings }: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profilePopoverOpen, setProfilePopoverOpen] = useState(false);

  const tabs = [
    { id: 'focus', title: 'Focus Timer', badge: null },
    { id: 'blocker', title: 'Blocker Setup', badge: 'Active' },
    { id: 'progress', title: 'Performance Analytics', badge: `${user.currentStreak}d streak` },
  ];

  const handleTabClick = (tabId: string) => {
    onNavigate(tabId);
    setDrawerOpen(false);
  };

  return (
    <>
      <header className="w-full sticky top-0 z-40 bg-background border-b border-outline-variant">
        <div className="flex justify-between items-center px-4 py-3 w-full max-w-7xl mx-auto">
          {/* Left section: Hamburger + Name */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-1 px-2 hover:bg-surface-container border border-transparent hover:border-outline text-primary transition-all cursor-pointer font-bold inline-flex items-center"
              title="Open Navigation"
              id="menu-trigger-btn"
            >
              <Menu size={22} className="stroke-[2.5]" />
            </button>
            <h1 
              onClick={() => handleTabClick('focus')}
              className="text-xl md:text-2xl font-extrabold text-primary tracking-tight cursor-pointer select-none"
            >
              AntiDopamine
            </h1>
          </div>

          {/* Right section: Profile Circle */}
          <div className="relative">
            {user.isAuthenticated ? (
              <button
                onClick={() => setProfilePopoverOpen(!profilePopoverOpen)}
                className="rounded-avatar w-10 h-10 border border-outline-variant flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-all"
                title="Account Settings"
                id="profile-trigger-btn"
              >
                <img
                  alt="Profile"
                  className="w-full h-full object-cover"
                  src={user.avatarUrl}
                  referrerPolicy="no-referrer"
                />
              </button>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-1.5 border border-outline bg-surface-container text-primary font-mono select-none">
                UNAUTHORIZED
              </span>
            )}

            {/* Backdrop closer to ensure robust dismiss handling on touch and click */}
            <div 
              className={`fixed inset-0 z-[90] cursor-default bg-black/5 md:bg-transparent ${
                profilePopoverOpen && user.isAuthenticated 
                  ? 'pointer-events-auto block animate-fade-in' 
                  : 'pointer-events-none hidden'
              }`}
              onClick={() => setProfilePopoverOpen(false)}
            />

            {/* Profile Popover card */}
            {profilePopoverOpen && user.isAuthenticated && (
              <div 
                className="absolute right-0 mt-2 w-72 bg-white border-2 border-primary shadow-[4px_4px_0px_0px_var(--shadow-color)] z-[100] p-4 pointer-events-auto"
                id="profile-dropdown-card"
              >
                <div className="flex justify-between items-start border-b border-outline-variant pb-3 mb-3">
                  <div>
                    <h3 className="font-bold text-primary text-base">{user.name}</h3>
                    <p className="text-xs text-on-surface-variant font-mono mt-0.5">{user.email}</p>
                  </div>
                  <button 
                    onClick={() => setProfilePopoverOpen(false)}
                    className="p-1 text-on-surface-variant hover:text-primary hover:bg-surface-container border border-transparent hover:border-outline"
                    title="Close"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-on-surface-variant font-medium">Primary Focus Goal:</span>
                    <span className="font-bold text-primary uppercase font-mono bg-surface-container px-2 py-0.5 border border-outline-variant">
                      {user.focusGoal ? user.focusGoal.replace('_', ' ') : 'Not Set'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-on-surface-variant font-medium">Academic Streak:</span>
                    <span className="font-bold text-primary">{user.currentStreak} Days (Record: {user.bestStreak}d)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-on-surface-variant font-medium">Total Focus Hours:</span>
                    <span className="font-bold text-primary font-mono">{(user.totalFocusTime / 60).toFixed(1)} hrs</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <button
                    onClick={() => {
                      onOpenSettings();
                      setProfilePopoverOpen(false);
                    }}
                    className="flex items-center justify-center gap-1.5 py-3 md:py-2 px-3 bg-surface-container hover:bg-surface-container-high active:bg-surface-container-highest border border-outline hover:border-primary uppercase font-bold tracking-wider cursor-pointer text-xs transition-all active:scale-[0.97] select-none min-h-[44px] md:min-h-0"
                  >
                    <Settings size={14} />
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      onLogout();
                      setProfilePopoverOpen(false);
                    }}
                    className="flex items-center justify-center gap-1.5 py-3 md:py-2 px-3 bg-red-600 active:bg-red-700 text-white hover:bg-red-500 border border-red-700 uppercase font-bold tracking-wider cursor-pointer text-xs transition-all active:scale-[0.97] select-none min-h-[44px] md:min-h-0"
                    title="Sign Out of the Session"
                  >
                    <LogOut size={14} className="stroke-[2.5]" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Slideout Drawer menu for mobile and desktop */}
      <div 
        className={`fixed inset-0 z-[150] flex ${
          drawerOpen ? 'pointer-events-auto block animate-fade-in' : 'pointer-events-none hidden'
        }`}
        id="navigation-sidebar-overlay"
      >
        {/* Backdrop click closer */}
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 bg-black/40 z-[140] transition-opacity cursor-pointer"
        />

        {/* Drawer content */}
        <div className="relative w-80 max-w-[85vw] bg-background border-r-2 border-primary h-full flex flex-col p-5 z-[150] transition-transform duration-300">
          <div className="flex justify-between items-center border-b border-outline-variant pb-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs uppercase bg-primary text-white px-2 py-0.5 inline-block font-mono">
                STUDY SHIELD
              </span>
              <span className="font-extrabold text-primary text-lg tracking-tight">Navigation</span>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              className="p-1 text-primary hover:bg-surface-container border border-primary cursor-pointer font-bold"
              title="Close drawer"
              id="drawer-close-btn"
            >
              <X size={18} />
            </button>
          </div>

          {/* App state summary */}
          {user.isAuthenticated && (
            <div className="p-3 border border-outline bg-surface-container mb-6 text-xs text-left">
              <p className="font-bold text-primary uppercase text-[10px] tracking-wider mb-2 font-mono flex items-center gap-1">
                <Award size={12} className="text-secondary" /> ACTIVE PROFILE
              </p>
              <p className="font-bold text-primary text-sm">{user.name}</p>
              <p className="text-on-surface-variant font-mono mb-2">{user.email}</p>
              <div className="h-[1px] bg-outline-variant my-2" />
              <div className="flex justify-between">
                <span>Current Momentum:</span>
                <span className="font-bold text-primary font-mono">{user.currentStreak} DAYS</span>
              </div>
            </div>
          )}

          {/* Navigation links */}
          <div className="flex-grow space-y-3">
            <p className="font-bold text-[10px] uppercase font-mono tracking-widest text-outline mb-1 text-left">
              SYSTEM MODULES
            </p>
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => handleTabClick(t.id)}
                disabled={!user.isAuthenticated}
                className={`w-full flex justify-between items-center p-3 text-left border ${
                  activeTab === t.id
                    ? 'bg-primary text-white border-primary border-l-[6px]'
                    : 'bg-white hover:bg-surface-container border-outline text-primary hover:border-primary'
                } transition-all duration-100 uppercase text-xs font-bold tracking-wider disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <span>{t.title}</span>
                {t.badge && (
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 uppercase border ${
                    activeTab === t.id 
                      ? 'border-white bg-white/20 text-white' 
                      : 'border-outline-variant bg-surface-container text-on-surface'
                  }`}>
                    {t.badge}
                  </span>
                )}
              </button>
            ))}

            <p className="font-bold text-[10px] uppercase font-mono tracking-widest text-outline pt-4 mb-1 text-left">
              PREFERENCES & HELP
            </p>
            <button
              disabled={!user.isAuthenticated}
              onClick={() => {
                onOpenSettings();
                setDrawerOpen(false);
              }}
              className="w-full text-left p-3.5 uppercase text-xs font-bold tracking-wider text-primary hover:bg-surface-container border border-outline bg-white hover:border-primary flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed select-none min-h-[44px] cursor-pointer transition-all active:scale-[0.99]"
            >
              <Settings size={14} />
              <span>Global Settings</span>
            </button>

            {user.isAuthenticated && (
              <button
                onClick={() => {
                  onLogout();
                  setDrawerOpen(false);
                }}
                className="w-full text-left p-3.5 mt-2 uppercase text-xs font-extrabold tracking-wider text-red-600 bg-red-50 hover:bg-red-100/80 active:bg-red-200 border border-red-200 hover:border-red-400 flex items-center gap-2 transition-all cursor-pointer select-none min-h-[44px] shadow-[2px_2px_0px_0px_rgba(220,38,38,0.15)]"
                title="Sign Out of AntiDopamine"
              >
                <LogOut size={14} className="text-red-600 stroke-[2.5]" />
                <span>Sign Out Session</span>
              </button>
            )}
          </div>

          {/* Developer/System tag */}
          <div className="mt-auto border-t border-outline-variant pt-4 text-center">
            <p className="text-[10px] text-outline font-mono uppercase tracking-widest text-left">
              ANTIDOPAMINE OS v1.2
            </p>
            <p className="text-[9px] text-on-surface-variant text-left mt-1">
              A rigid academic tool designed for cognitive clarity.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
