import { useState, useEffect, useRef } from 'react';
import { Play, Pause, LogOut, Check, ChevronRight, Sparkles, BookOpen, AlertTriangle, RefreshCw } from 'lucide-react';
import { User, FocusSession, BlockedItem, FocusMode, SessionHistoryItem, FocusStats } from '../types';
import { supabase, isSupabaseConfigured, saveSessionStartToDb, markSessionCompletedInDb } from '../supabaseClient';

interface FocusTabProps {
  user: User;
  session: FocusSession;
  blockedItems: BlockedItem[];
  onUpdateSession: (session: FocusSession) => void;
  onUpdateUser: (user: User) => void;
  onGoToEmergencyExit: () => void;
  onAddHistoryItem?: (item: SessionHistoryItem) => void;
  onNavigate?: (tab: string) => void;
  onLoadSampleData?: (user: User, stats: FocusStats, history: SessionHistoryItem[], blocked: BlockedItem[]) => void;
}

export default function FocusTab({
  user,
  session,
  blockedItems,
  onUpdateSession,
  onUpdateUser,
  onGoToEmergencyExit,
  onAddHistoryItem,
  onNavigate,
  onLoadSampleData,
}: FocusTabProps) {
  const [goalText, setGoalText] = useState(session.currentGoal);
  const [progressVal, setProgressVal] = useState(65); // 65% matched to Image 1
  const [selectedPreset, setSelectedPreset] = useState<number>(25);
  const [customMinutes, setCustomMinutes] = useState<string>('50');
  const [showCustomInput, setShowCustomInput] = useState(false);

  // Focus Modes
  const focusModes: FocusMode[] = ['Deep Focus', 'Classic Pomodoro', 'Casual Study', 'Silent Mode'];

  // Timer reference
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Only show BLOCKED items under the Active Blocks card
  const activeBlockedApps = blockedItems.filter((item) => item.isBlocked);

  // Sync state if session updates from outside
  useEffect(() => {
    setGoalText(session.currentGoal);
  }, [session.currentGoal]);

  // Handle countdown ticks
  useEffect(() => {
    if (session.isActive && !session.isPaused) {
      timerRef.current = setInterval(() => {
        if (session.timeRemaining > 0) {
          const nextTime = session.timeRemaining - 1;
          onUpdateSession({
            ...session,
            timeRemaining: nextTime,
          });
        } else {
          // Timer finished!
          clearInterval(timerRef.current!);
          timerRef.current = null;
          handleSessionCompletion();
        }
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [session.isActive, session.isPaused, session.timeRemaining]);

  const handleSessionCompletion = () => {
    // Add completed focus time
    const addedTime = session.duration;
    const updatedUser = {
      ...user,
      totalFocusTime: user.totalFocusTime + addedTime,
      currentStreak: user.currentStreak + 1,
    };
    if (updatedUser.currentStreak > updatedUser.bestStreak) {
      updatedUser.bestStreak = updatedUser.currentStreak;
    }
    onUpdateUser(updatedUser);

    onUpdateSession({
      ...session,
      isActive: false,
      isPaused: false,
      timeRemaining: session.duration * 60,
    });

    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const completedSession: SessionHistoryItem = {
      id: session.id || Math.random().toString(36).substring(2, 9),
      date: new Date().toISOString().split('T')[0],
      dayOfWeek: days[new Date().getDay()],
      duration: addedTime,
      mode: session.mode,
      goal: session.currentGoal,
      completed: true,
    };

    if (onAddHistoryItem) {
      onAddHistoryItem(completedSession);
    }

    // Save session finish status to DB
    if (isSupabaseConfigured && supabase && session.id) {
      markSessionCompletedInDb(session.id, true);
    }

    alert(`🎉 Session Completed! You stayed focused for ${addedTime} minutes. Keep up the momentum!`);
  };

  const handleStartSession = () => {
    const duration = showCustomInput ? parseInt(customMinutes) || 25 : selectedPreset;
    const sessionId = Math.random().toString(36).substring(2, 10);

    onUpdateSession({
      ...session,
      id: sessionId,
      duration: duration,
      timeRemaining: duration * 60,
      isActive: true,
      isPaused: false,
      currentGoal: goalText,
      startTime: Date.now(),
    });

    // Save session start to Supabase DB table "focus_sessions"
    if (isSupabaseConfigured && supabase) {
      saveSessionStartToDb(sessionId, duration, session.mode, goalText);
    }
  };

  const handleTogglePause = () => {
    onUpdateSession({
      ...session,
      isPaused: !session.isPaused,
    });
  };

  const resetTimer = () => {
    const duration = showCustomInput ? parseInt(customMinutes) || 25 : selectedPreset;
    onUpdateSession({
      ...session,
      isActive: false,
      isPaused: false,
      timeRemaining: duration * 60,
    });
  };

  const handleModeChange = (mode: FocusMode) => {
    let presetVal = 25;
    if (mode === 'Deep Focus') presetVal = 45;
    else if (mode === 'Classic Pomodoro') presetVal = 25;
    else if (mode === 'Casual Study') presetVal = 15;
    else if (mode === 'Silent Mode') presetVal = 60;

    setSelectedPreset(presetVal);
    setShowCustomInput(false);

    onUpdateSession({
      ...session,
      mode: mode,
      duration: presetVal,
      timeRemaining: presetVal * 60,
    });
  };

  // Convert seconds to MM:SS
  const formatTimeStr = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 max-w-xl mx-auto pb-10" id="focus-tab-container">
      {/* 1. Session Goals Section (Matches Image 1 exactly in appearance) */}
      <section className="bg-white border-2 border-primary p-5" id="session-goals-card">
        <div className="flex items-center gap-2 text-primary font-extrabold mb-3">
          <BookOpen size={18} className="stroke-[2.5]" />
          <h2 className="text-sm font-mono uppercase tracking-wider">Session Goals</h2>
        </div>
        
        {/* Interactive Goal text edit box */}
        <input
          type="text"
          className="w-full text-base font-bold text-primary focus:outline-hidden border-b border-dashed border-outline hover:border-primary py-1 mb-4"
          value={goalText}
          onChange={(e) => {
            setGoalText(e.target.value);
            onUpdateSession({ ...session, currentGoal: e.target.value });
          }}
          placeholder="What are you studying today?"
          title="Click to edit current study goal"
        />

        {/* Progress Slider Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between items-center text-xs font-bold font-mono">
            <span className="text-[#737780] tracking-wider uppercase">Progress</span>
            <span className="text-primary bg-surface-container px-1.5 py-0.5 border border-outline-variant inline-block">
              {progressVal}%
            </span>
          </div>
          <div className="space-y-2">
            <input
              type="range"
              min="0"
              max="100"
              value={progressVal}
              onChange={(e) => setProgressVal(parseInt(e.target.value))}
              className="w-full cursor-pointer h-2 bg-slate-200 outline-hidden accent-primary"
              title="Drag to change session progress"
            />
            <div className="h-4 bg-slate-100 border border-outline-variant overflow-hidden relative">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressVal}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold text-on-surface">
                CRITICAL PATHWAY PROGRESSION
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Active Blocks List Card (Matches Image 1) */}
      <section className="bg-white border text-left border-outline-variant p-5" id="active-blocks-card">
        <div className="flex items-center gap-2 text-primary font-bold mb-4">
          <span className="text-red-600 bg-red-100 p-1 font-bold text-[11px] font-mono">🚫</span>
          <h3 className="text-normal font-mono uppercase tracking-wider">Active Blocks</h3>
        </div>

        <div className="space-y-3">
          {activeBlockedApps.length > 0 ? (
            activeBlockedApps.slice(0, 4).map((app) => (
              <div key={app.id} className="flex justify-between items-center py-2 border-b border-surface-container-high last:border-b-0">
                <span className="text-sm font-bold text-primary">{app.name}</span>
                <span className="text-[10px] font-extrabold font-mono uppercase bg-red-50 text-red-600 px-2 py-1 border border-red-300 select-none">
                  Blocked
                </span>
              </div>
            ))
          ) : (
            <>
              {/* Default Mock List fallback matching Image 1 */}
              <div className="flex justify-between items-center py-2 border-b border-surface-container">
                <span className="text-sm font-bold text-primary">Instagram</span>
                <span className="text-[10px] font-extrabold font-mono uppercase bg-red-50 text-red-600 px-2 py-1 border border-red-300">
                  Blocked
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-container">
                <span className="text-sm font-bold text-primary">YouTube</span>
                <span className="text-[10px] font-extrabold font-mono uppercase bg-red-50 text-red-600 px-2 py-1 border border-red-300">
                  Blocked
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-container">
                <span className="text-sm font-bold text-primary">TikTok</span>
                <span className="text-[10px] font-extrabold font-mono uppercase bg-red-50 text-red-600 px-2 py-1 border border-red-300">
                  Blocked
                </span>
              </div>
            </>
          )}
        </div>
        <p className="text-[10px] text-outline font-mono uppercase tracking-wider text-right mt-3">
          Auto Lock on focus activation
        </p>
      </section>

      {/* 3. Central Focus Timer Control Panel */}
      <section className="bg-surface-container-low border-2 border-primary p-6 text-center shadow-md space-y-6" id="timer-box-widget">
        
        {/* Mode Selector pills for active customization */}
        <div className="flex flex-wrap gap-2 justify-center mb-4">
          {focusModes.map((mode) => (
            <button
              key={mode}
              disabled={session.isActive}
              onClick={() => handleModeChange(mode)}
              className={`text-[10px] font-bold uppercase tracking-wider font-mono py-1.5 px-3 border border-outline select-none cursor-pointer ${
                session.mode === mode
                  ? 'bg-primary text-white border-primary border-b-2'
                  : 'bg-white text-primary hover:bg-zinc-100 disabled:opacity-40'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Huge aesthetic Circular Clock Face (Image 1) */}
        <div className="flex justify-center py-3">
          <div 
            className={`w-64 h-64 border-[6px] border-primary flex flex-col justify-center items-center select-none ${
              session.isActive && !session.isPaused ? 'animate-pulse-slow bg-white' : 'bg-white'
            }`}
          >
            <span className="text-5xl md:text-6xl font-extrabold tracking-tight text-primary font-mono select-all">
              {formatTimeStr(session.timeRemaining)}
            </span>
            <span className="text-xs font-bold font-mono tracking-widest text-[#737780] uppercase mt-2">
              {session.isActive 
                ? session.isPaused ? 'SESSION PAUSED' : 'FOCUSING...' 
                : 'READY TO STUDY'
              }
            </span>
            <span className="text-[9px] font-mono text-secondary uppercase font-semibold mt-1">
              Intensity: {session.mode}
            </span>
          </div>
        </div>

        {/* Custom Duration preset selections (Disabled when session is active) */}
        {!session.isActive && (
          <div className="bg-white p-3 border border-outline-variant space-y-2">
            <span className="text-[10px] font-bold uppercase font-mono tracking-wider text-outline block text-left">
              Session Preset Duration (Minutes)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[25, 45, 60].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setSelectedPreset(preset);
                    setShowCustomInput(false);
                    onUpdateSession({
                      ...session,
                      duration: preset,
                      timeRemaining: preset * 60,
                    });
                  }}
                  className={`py-2 text-xs font-bold font-mono border cursor-pointer ${
                    selectedPreset === preset && !showCustomInput
                      ? 'bg-primary border-primary text-white'
                      : 'bg-white border-outline text-primary hover:bg-surface-container'
                  }`}
                >
                  {preset}m
                </button>
              ))}
              <button
                onClick={() => setShowCustomInput(true)}
                className={`py-2 text-xs font-bold font-mono border cursor-pointer ${
                  showCustomInput
                    ? 'bg-primary border-primary text-white'
                    : 'bg-white border-outline text-primary hover:bg-surface-container'
                }`}
              >
                Custom
              </button>
            </div>

            {showCustomInput && (
              <div className="flex gap-2 items-center text-xs p-1">
                <span className="font-bold text-primary font-mono shrink-0">Minutes:</span>
                <input
                  type="number"
                  min="5"
                  max="180"
                  className="w-full p-1.5 border border-primary font-mono font-bold text-center text-primary"
                  value={customMinutes}
                  onChange={(e) => {
                    setCustomMinutes(e.target.value);
                    const mins = parseInt(e.target.value) || 25;
                    onUpdateSession({
                      ...session,
                      duration: mins,
                      timeRemaining: mins * 60,
                    });
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* Active controls action row */}
        <div className="space-y-3 pt-2">
          {!session.isActive ? (
            <button
              onClick={handleStartSession}
              className="w-full shiny-button py-4 font-extrabold text-sm uppercase tracking-widest cursor-pointer shadow-md flex justify-center items-center gap-2"
            >
              <Play size={16} fill="white" />
              START SESSION
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3" id="active-session-play-pause-row">
              <button
                onClick={handleTogglePause}
                className="py-4 border-2 border-primary text-primary hover:bg-surface-container bg-white text-xs font-bold uppercase tracking-wider cursor-pointer flex justify-center items-center gap-1.5"
              >
                {session.isPaused ? (
                  <>
                    <Play size={14} fill="currentColor" />
                    RESUME
                  </>
                ) : (
                  <>
                    <Pause size={14} fill="currentColor" />
                    PAUSE
                  </>
                )}
              </button>
              <button
                onClick={resetTimer}
                className="py-4 bg-primary text-white border-2 border-primary text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer flex justify-center items-center gap-1.5"
              >
                <RefreshCw size={14} />
                RESET
              </button>
            </div>
          )}

          {/* Emergency cancel triggers exit warning warning block */}
          {session.isActive && (
            <button
              onClick={onGoToEmergencyExit}
              className="w-full py-4 border-2 border-primary tracking-widest bg-white hover:bg-red-50 text-red-600 font-extrabold text-xs uppercase cursor-pointer"
            >
              EMERGENCY LOGOUT
            </button>
          )}
        </div>
      </section>

    </div>
  );
}
