import { useState, FormEvent } from 'react';
import { Bell, Trash2, Sun, Moon, Key, RotateCcw, X, ShieldAlert, Check } from 'lucide-react';
import { User } from '../types';

interface SettingsModalProps {
  user: User;
  onUpdateUser: (user: User) => void;
  theme: 'light' | 'dark';
  onUpdateTheme: (theme: 'light' | 'dark') => void;
  onClose: () => void;
  onResetAll: () => void;
}

export default function SettingsModal({ user, onUpdateUser, theme, onUpdateTheme, onClose, onResetAll }: SettingsModalProps) {
  const [userName, setUserName] = useState(user.name);
  const [userEmail, setUserEmail] = useState(user.email);
  
  // Notification setups
  const [weeklyReport, setWeeklyReport] = useState(true);
  const [motivationFeed, setMotivationFeed] = useState(true);
  const [unlockedNotifs, setUnlockedNotifs] = useState(false);

  // Success indicator
  const [successMsg, setSuccessMsg] = useState('');

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');

    if (!userName.trim()) return;

    onUpdateUser({
      ...user,
      name: userName,
      email: userEmail,
    });

    setSuccessMsg('Parameters archived successfully.');
    setTimeout(() => setSuccessMsg(''), 2000);
  };

  const handleResetDataBtn = () => {
    onResetAll();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" id="settings-modal-overlay">
      <div className="bg-white border-2 border-primary max-w-md w-full p-6 text-left space-y-5 relative shadow-[6px_6px_0px_0px_var(--shadow-color)]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 border border-primary text-primary hover:bg-surface-container cursor-pointer font-bold"
          title="Close Settings"
        >
          <X size={16} />
        </button>

        <div className="text-left border-b border-outline-variant pb-3">
          <span className="text-[10px] font-extrabold uppercase bg-primary text-white font-mono px-2 py-0.5 inline-block mb-1">
            PREFERENCES
          </span>
          <h2 className="text-xl font-extrabold text-primary tracking-tight">
            System Settings
          </h2>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold p-2.5 flex items-center gap-1.5 font-mono">
            <Check size={14} className="stroke-[3]" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-4">
          
          {/* Theme Setup */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase font-mono text-outline block">
              Application Theme
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onUpdateTheme('light')}
                className={`py-2 px-3 font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-primary border-primary text-white'
                    : 'bg-white border-outline text-primary hover:bg-zinc-100'
                }`}
              >
                <Sun size={14} />
                LIGHT MODE
              </button>
              <button
                type="button"
                onClick={() => onUpdateTheme('dark')}
                className={`py-2 px-3 font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-primary border-primary text-white'
                    : 'bg-white border-outline text-primary hover:bg-zinc-100'
                }`}
              >
                <Moon size={14} />
                DARK MODE
              </button>
            </div>
          </div>

          {/* Account Details */}
          <div className="space-y-3 pt-2">
            <span className="text-[10px] font-extrabold uppercase font-mono text-outline block">
              Academic Account Details
            </span>
            
            <div className="relative border border-outline bg-white p-1">
              <label className="absolute -top-3 left-3 bg-white px-1 font-bold text-[9px] uppercase tracking-wider text-primary font-mono">
                Student Full Name
              </label>
              <input
                type="text"
                className="w-full p-1 text-xs font-bold text-primary focus:outline-hidden"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
              />
            </div>

            <div className="relative border border-outline bg-white p-1">
              <label className="absolute -top-3 left-3 bg-white px-1 font-bold text-[9px] uppercase tracking-wider text-primary font-mono">
                University Email Address
              </label>
              <input
                type="email"
                className="w-full p-1 text-xs font-bold text-primary focus:outline-hidden"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
              />
            </div>
          </div>

          {/* Notifications config checkboxes */}
          <div className="space-y-2 pt-2 text-xs text-left">
            <span className="text-[10px] font-extrabold uppercase font-mono text-outline block">
              Notification Transmissions
            </span>

            <label className="flex items-center gap-2 cursor-pointer font-medium p-1 select-none">
              <input
                type="checkbox"
                checked={weeklyReport}
                onChange={() => setWeeklyReport(!weeklyReport)}
                className="accent-primary border border-outline shrink-0"
              />
              <span>Send me weekly academic statistics digest</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-medium p-1 select-none">
              <input
                type="checkbox"
                checked={motivationFeed}
                onChange={() => setMotivationFeed(!motivationFeed)}
                className="accent-primary border border-outline shrink-0"
              />
              <span>Trigger motivational reminders & study streaks</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-medium p-1 select-none">
              <input
                type="checkbox"
                checked={unlockedNotifs}
                onChange={() => setUnlockedNotifs(!unlockedNotifs)}
                className="accent-primary border border-outline shrink-0"
              />
              <span>Show instant blocker unlock warning notes</span>
            </label>
          </div>

          {/* Controls footer */}
          <div className="grid grid-cols-2 gap-2 pt-4 border-t border-dashed border-outline-variant">
            <button
              type="button"
              onClick={handleResetDataBtn}
              className="py-3 border border-red-300 text-red-600 font-bold uppercase text-[10px] tracking-widest hover:bg-red-50 cursor-pointer flex justify-center items-center gap-1 shrink-0"
            >
              <RotateCcw size={12} />
              Reset Data
            </button>
            <button
              type="submit"
              className="py-3 bg-primary text-white font-bold uppercase text-[10px] tracking-widest hover:brightness-110 cursor-pointer"
            >
              Save Changes
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
