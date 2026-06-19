import { useState } from 'react';
import { AlertTriangle, ShieldOff, Clock, Trash2, Check, ArrowLeft, Mail, Share2 } from 'lucide-react';
import { User, FocusSession } from '../types';

interface EmergencyExitProps {
  user: User;
  session: FocusSession;
  onCancelQuit: () => void;
  onConfirmTerminate: () => void;
}

export default function EmergencyExit({
  user,
  session,
  onCancelQuit,
  onConfirmTerminate,
}: EmergencyExitProps) {
  const [isTerminating, setIsTerminating] = useState(false);

  // Formulate calculation values representing earned stats
  const minsScheduled = session.duration;
  const secondsLeft = session.timeRemaining;
  const secondsTotal = minsScheduled * 60;
  const secondsEarned = secondsTotal - secondsLeft;
  const minsEarned = Math.floor(secondsEarned / 60);
  
  const progressPercent = secondsTotal > 0 ? Math.round((secondsEarned / secondsTotal) * 100) : 0;

  const handleTerminateAction = () => {
    setIsTerminating(true);
    setTimeout(() => {
      onConfirmTerminate();
      setIsTerminating(false);
    }, 800);
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 md:p-8" id="emergency-exit-screen">
      <div className="max-w-xl w-full bg-white border-2 border-primary shadow-[6px_6px_0px_0px_var(--shadow-color)] relative overflow-hidden text-left">
        {/* Red warning strip */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-error"></div>

        <div className="p-6 md:p-8 space-y-6">
          {/* Main Title Banner with warning icon */}
          <div className="flex items-center gap-3 text-error">
            <AlertTriangle size={28} className="stroke-[2.5] text-red-600 animate-bounce" />
            <h2 className="text-2xl md:text-3xl font-extrabold uppercase tracking-tight font-serif select-none">
              Emergency Exit
            </h2>
          </div>

          <p className="text-sm font-medium text-on-surface-variant leading-relaxed">
            You are attempting to end your focus session before the scheduled completion. This action will result in an immediate session termination.
          </p>

          {/* Impact Stats Bento Section matching Image 3 structure */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Stats block (Blue background) */}
            <div className="bg-primary text-white p-4 flex flex-col justify-between border border-primary">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold font-mono uppercase tracking-widest text-[#799dd6]">
                  Time Earned
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight font-mono">{minsEarned}</span>
                  <span className="text-lg font-bold font-mono text-[#799dd6]">m</span>
                </div>
              </div>

              <div className="mt-4 pt-1">
                {/* Custom inner progress track */}
                <div className="h-1 w-full bg-white/20 overflow-hidden mb-1">
                  <div className="h-full bg-white" style={{ width: `${progressPercent}%` }} />
                </div>
                <p className="text-[9px] text-right font-mono font-bold text-[#799dd6]">
                  {progressPercent}% of goal reached
                </p>
              </div>
            </div>

            {/* Streak Warning block */}
            <div className="bg-surface-container p-4 border-l-4 border-primary flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase font-mono tracking-wider text-primary">
                  Streak Warning
                </span>
                <p className="text-xs font-medium text-on-surface mt-1.5 leading-relaxed">
                  Your {user.currentStreak}-day focus streak will be frozen until tomorrow.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-primary text-[10px] font-mono font-bold mt-4">
                <ShieldOff size={14} className="text-primary animate-pulse" />
                <span>Streak Preservation Disabled</span>
              </div>
            </div>

          </div>

          {/* Access Restore details matching Image 3 list */}
          <div className="space-y-2 border-t border-dashed border-outline-variant pt-4">
            <h3 className="text-[10px] font-extrabold text-primary uppercase font-mono tracking-wider">
              Restoring Access To:
            </h3>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-2.5 border-b border-surface-container">
                <div className="flex items-center gap-2 font-bold text-primary">
                  <Share2 size={14} className="text-on-surface-variant" />
                  <span>Social Media Cluster</span>
                </div>
                <span className="text-[10px] font-mono font-extrabold text-red-600 uppercase tracking-widest animate-pulse">
                  Unlocking
                </span>
              </div>

              <div className="flex justify-between items-center py-2.5 border-b border-surface-container">
                <div className="flex items-center gap-2 font-bold text-primary">
                  <Mail size={14} className="text-on-surface-variant" />
                  <span>Work Email / Portals</span>
                </div>
                <span className="text-[10px] font-mono font-extrabold text-red-600 uppercase tracking-widest animate-pulse">
                  Unlocking
                </span>
              </div>
            </div>
          </div>

          {/* Action Row Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={onCancelQuit}
              disabled={isTerminating}
              className="flex-1 py-4 bg-white border-2 border-primary text-primary hover:bg-surface-container font-extrabold text-xs uppercase tracking-widest cursor-pointer disabled:opacity-40"
            >
              Stay Focused
            </button>
            <button
              onClick={handleTerminateAction}
              disabled={isTerminating}
              className="flex-1 py-4 bg-primary text-white border-2 border-primary hover:bg-neutral-800 font-extrabold text-xs uppercase tracking-widest cursor-pointer disabled:opacity-40"
            >
              {isTerminating ? 'Canceling Locks...' : 'Terminate Now'}
            </button>
          </div>

          <p className="text-center font-mono text-[10px] text-on-surface-variant italic font-bold uppercase tracking-wide pt-4 opacity-75">
            "Discipline is choosing between what you want now and what you want most."
          </p>
        </div>
      </div>
    </div>
  );
}
