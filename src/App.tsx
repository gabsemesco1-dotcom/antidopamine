import { useState, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import Auth from './components/Auth';
import Onboarding from './components/Onboarding';
import FocusTab from './components/FocusTab';
import BlockerTab from './components/BlockerTab';
import ProgressTab from './components/ProgressTab';
import EmergencyExit from './components/EmergencyExit';
import SettingsModal from './components/SettingsModal';
import { ShieldAlert, RefreshCw } from 'lucide-react';

import { User, FocusSession, BlockedItem, SessionHistoryItem, FocusStats } from './types';
import {
  supabase,
  isSupabaseConfigured,
  syncUserToDb,
  syncStatsToDb,
  syncBlockedItemsToDb,
  markSessionCompletedInDb,
  mapDbUser,
  fetchSessionHistoryFromDb,
  fetchStatsFromDb,
  fetchBlockedItemsFromDb,
} from './supabaseClient';

const DEFAULT_USER: User = {
  name: 'Alex Rivera',
  email: 'a.rivera@university.edu',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
  isAuthenticated: false,
  currentStreak: 12,
  bestStreak: 18,
  totalFocusTime: 420,
  onboardingStep: 1,
};

const DEFAULT_SESSION: FocusSession = {
  duration: 25,
  mode: 'Classic Pomodoro',
  timeRemaining: 1500,
  isActive: false,
  isPaused: false,
  currentGoal: 'Finish Research Paper Draft',
};

const DEFAULT_BLOCKED_ITEMS: BlockedItem[] = [
  { id: '1', name: 'Instagram', type: 'app', isBlocked: true, category: 'Social Media' },
  { id: '2', name: 'YouTube', type: 'app', isBlocked: true, category: 'Video Streaming' },
  { id: '3', name: 'TikTok', type: 'app', isBlocked: true, category: 'Social Media' },
  { id: '4', name: 'Twitter / X', type: 'app', isBlocked: false, category: 'Social Media' },
  { id: '5', name: 'Reddit', type: 'app', isBlocked: false, category: 'Social Media' },
  { id: '6', name: 'Netflix', type: 'app', isBlocked: false, category: 'Entertainment' },
  { id: '7', name: 'instagram.com', type: 'website', isBlocked: true, category: 'Social Media' },
  { id: '8', name: 'youtube.com', type: 'website', isBlocked: true, category: 'Video Streaming' },
  { id: '9', name: 'tiktok.com', type: 'website', isBlocked: true, category: 'Social Media' },
  { id: '10', name: 'twitter.com', type: 'website', isBlocked: false, category: 'Social Media' },
];

const DEFAULT_STATS: FocusStats = {
  deepWorkRatio: 84,
  attentionRetention: 72,
  goalCompletion: 95,
  weeklyHours: {
    MON: 3.2,
    TUE: 5.2,
    WED: 7.2,
    THU: 4.0,
    FRI: 6.0,
    SAT: 2.4,
    SUN: 1.2,
  },
  totalFocusTime: 420,
  currentStreak: 12,
};

const clearLocalAuthTokens = () => {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('sb-') || key.includes('auth-token') || key.includes('supabase.auth'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  } catch (e) {
    console.error('Failed clearing local auth tokens:', e);
  }
};

export default function App() {
  // Sync states in-memory (No database fallbacks to localStorage)
  const [user, setUser] = useState<User>(() => DEFAULT_USER);
  const [session, setSession] = useState<FocusSession>(() => DEFAULT_SESSION);
  const [blockedItems, setBlockedItems] = useState<BlockedItem[]>(() => DEFAULT_BLOCKED_ITEMS);
  const [history, setHistory] = useState<SessionHistoryItem[]>(() => []);
  const [stats, setStats] = useState<FocusStats>(() => DEFAULT_STATS);

  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [bypassSupabase, setBypassSupabase] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const activeSupabase = isSupabaseConfigured && !bypassSupabase;

  // Blocked app navigator overlay control
  const [blockedAppToDisplay, setBlockedAppToDisplay] = useState<string | null>(null);

  // Navigation / views state
  const [activeTab, setActiveTab] = useState('focus');
  const [showSettings, setShowSettings] = useState(false);
  const [showEmergencyExit, setShowEmergencyExit] = useState(false);

  // Sync state modifications directly to Supabase if logged in
  useEffect(() => {
    if (user.isAuthenticated && activeSupabase && user.email) {
      syncUserToDb(user.email, user).catch((err) => {
        console.error('syncUserToDb failed, checking if auth error:', err);
      });
      syncStatsToDb({
        ...stats,
        totalFocusTime: user.totalFocusTime,
        currentStreak: user.currentStreak,
      }).catch((err) => {
        console.error('syncStatsToDb failed:', err);
      });
    }
  }, [user, activeSupabase]);

  useEffect(() => {
    if (user.isAuthenticated && activeSupabase) {
      syncBlockedItemsToDb(blockedItems).catch((err) => {
        console.error('syncBlockedItemsToDb failed:', err);
      });
    }
  }, [blockedItems, activeSupabase]);

  useEffect(() => {
    if (user.isAuthenticated && activeSupabase) {
      syncStatsToDb({
        ...stats,
        totalFocusTime: user.totalFocusTime,
        currentStreak: user.currentStreak,
      }).catch((err) => {
        console.error('syncStatsToDb from stats hook failed:', err);
      });
    }
  }, [stats, activeSupabase]);

  // Global channel listener for live blocker sandbox triggering
  useEffect(() => {
    (window as any).__triggerGlobalBlockScreen = (appName: string) => {
      setBlockedAppToDisplay(appName);
    };
    return () => {
      delete (window as any).__triggerGlobalBlockScreen;
    };
  }, []);

  // ----------------------------------------------------
  // SUPABASE SESSION LIFECYCLE SYNC
  // ----------------------------------------------------
  const loadAllDataFromSupabase = async (userId: string, email: string) => {
    if (!supabase) return;
    setIsLoading(true);
    setDbError(null);
    try {
      // 1. Fetch user profile matching auth
      const { data: dbUser, error: userError } = await supabase.from('users').select('*').eq('id', userId).maybeSingle();
      if (userError) throw userError;

      let fetchedUser: User;
      if (dbUser) {
        fetchedUser = mapDbUser(dbUser);
      } else {
        fetchedUser = {
          name: 'Alex Rivera',
          email,
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
          isAuthenticated: true,
          currentStreak: 12,
          bestStreak: 18,
          totalFocusTime: 420,
          onboardingStep: 1,
        };
        const { error: syncErr } = await supabase.from('users').upsert({
          id: userId,
          email,
          name: fetchedUser.name,
          avatar_url: fetchedUser.avatarUrl,
          current_streak: fetchedUser.currentStreak,
          best_streak: fetchedUser.bestStreak,
          total_focus_time: fetchedUser.totalFocusTime,
          onboarding_step: fetchedUser.onboardingStep,
        });
        if (syncErr) throw syncErr;
      }

      // 2. Fetch stats
      const { data: dbStats, error: statsError } = await supabase
        .from('study_stats')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (statsError) throw statsError;

      let fetchedStats: FocusStats;
      if (dbStats) {
        fetchedStats = {
          deepWorkRatio: dbStats.deep_work_ratio,
          attentionRetention: dbStats.attention_retention,
          goalCompletion: dbStats.goal_completion,
          weeklyHours: dbStats.weekly_hours || {},
          totalFocusTime: dbStats.total_focus_time ?? 0,
          currentStreak: dbStats.current_streak ?? 0,
        };
      } else {
        fetchedStats = {
          deepWorkRatio: 84,
          attentionRetention: 72,
          goalCompletion: 95,
          weeklyHours: {
            MON: 3.2,
            TUE: 5.2,
            WED: 7.2,
            THU: 4.0,
            FRI: 6.0,
            SAT: 2.4,
            SUN: 1.2,
          },
          totalFocusTime: 420,
          currentStreak: 12,
        };
        const { error: statsSyncErr } = await supabase.from('study_stats').upsert({
          user_id: userId,
          deep_work_ratio: fetchedStats.deepWorkRatio,
          attention_retention: fetchedStats.attentionRetention,
          goal_completion: fetchedStats.goalCompletion,
          weekly_hours: fetchedStats.weeklyHours,
          total_focus_time: fetchedStats.totalFocusTime,
          current_streak: fetchedStats.currentStreak,
        });
        if (statsSyncErr) throw statsSyncErr;
      }

      // Sync Dashboard metrics from study_stats table direct
      fetchedUser.totalFocusTime = fetchedStats.totalFocusTime ?? 0;
      fetchedUser.currentStreak = fetchedStats.currentStreak ?? 0;

      setUser(fetchedUser);
      setStats(fetchedStats);

      // 3. Fetch blocked list items
      const { data: dbBlocked, error: blockedError } = await supabase
        .from('blocked_items')
        .select('*')
        .eq('user_id', userId);

      if (blockedError) throw blockedError;

      if (dbBlocked && dbBlocked.length > 0) {
        setBlockedItems(dbBlocked.map((row: any) => ({
          id: row.id,
          name: row.name,
          type: row.type,
          isBlocked: row.is_blocked,
          category: row.category,
        })));
      } else {
        const { data: insertedBlocked, error: blockSyncErr } = await supabase
          .from('blocked_items')
          .insert(
            DEFAULT_BLOCKED_ITEMS.map((item) => ({
              user_id: userId,
              name: item.name,
              type: item.type,
              is_blocked: item.isBlocked,
              category: item.category,
            }))
          )
          .select();

        if (blockSyncErr) throw blockSyncErr;

        if (insertedBlocked && insertedBlocked.length > 0) {
          setBlockedItems(insertedBlocked.map((row: any) => ({
            id: row.id,
            name: row.name,
            type: row.type,
            isBlocked: row.is_blocked,
            category: row.category,
          })));
        } else {
          setBlockedItems(DEFAULT_BLOCKED_ITEMS);
        }
      }

      // 4. Fetch history logs (Progress sessions)
      const { data: dbHistory, error: historyError } = await supabase
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('start_time', { ascending: false });

      if (historyError) throw historyError;

      if (dbHistory && dbHistory.length > 0) {
        const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        setHistory(dbHistory.map((row: any) => {
          const dateObj = new Date(row.start_time);
          const dateStr = dateObj.toISOString().split('T')[0];
          const dayName = days[dateObj.getDay()];
          return {
            id: row.id,
            date: dateStr,
            dayOfWeek: dayName,
            duration: row.duration,
            mode: row.mode,
            goal: row.goal,
            completed: row.completed,
          };
        }));
      } else {
        setHistory([]);
      }
    } catch (err: any) {
      console.error('Error synchronizing database contents from Supabase:', err);
      const isAuthError = err.message?.toLowerCase().includes('refresh_token') || 
                          err.message?.toLowerCase().includes('refresh token') ||
                          err.message?.toLowerCase().includes('invalid token') ||
                          err.message?.toLowerCase().includes('token not found') ||
                          err.message?.toLowerCase().includes('jwt');
      if (isAuthError) {
        console.warn('Caught session refresh error during sync. Signing out to clear.', err);
        clearLocalAuthTokens();
        setUser((prev) => ({ ...prev, isAuthenticated: false }));
        setDbError(null);
      } else {
        setDbError(err.message || 'Error occurred while loading live data from Supabase.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeSupabase && supabase) {
      setIsLoading(true);
      supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
        if (activeSession && activeSession.user) {
          loadAllDataFromSupabase(activeSession.user.id, activeSession.user.email || '');
        } else {
          setIsLoading(false);
        }
      }).catch((err) => {
        setIsLoading(false);
        const isAuthError = err.message?.toLowerCase().includes('refresh_token') || 
                            err.message?.toLowerCase().includes('refresh token') ||
                            err.message?.toLowerCase().includes('invalid token') ||
                            err.message?.toLowerCase().includes('token not found') ||
                            err.message?.toLowerCase().includes('jwt');
        if (isAuthError) {
          console.warn('Caught session refresh error on mount. Signing out to clear.', err);
          clearLocalAuthTokens();
          setUser((prev) => ({ ...prev, isAuthenticated: false }));
        } else {
          setDbError(err.message);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, activeSession) => {
        if (event === 'SIGNED_IN' && activeSession?.user) {
          loadAllDataFromSupabase(activeSession.user.id, activeSession.user.email || '');
        } else if (event === 'SIGNED_OUT') {
          setBlockedAppToDisplay(null);
          setUser({
            name: 'Alex Rivera',
            email: 'a.rivera@university.edu',
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
            isAuthenticated: false,
            currentStreak: 0,
            bestStreak: 0,
            totalFocusTime: 0,
            onboardingStep: 1,
          });
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [activeSupabase]);

  // Theme support
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('antidopamine_theme') as 'light' | 'dark') || 'light';
  });

  useEffect(() => {
    localStorage.setItem('antidopamine_theme', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Auth Callbacks
  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
  };

  // Onboarding Callback
  const handleOnboardingComplete = (selectedGoal: string) => {
    setUser((prev) => ({
      ...prev,
      focusGoal: selectedGoal,
      onboardingStep: 3, // Revealed Dashboard!
    }));

    setSession((prev) => ({
      ...prev,
      currentGoal: selectedGoal === 'EXAM PREP'
        ? 'Cram Physiology and Midterm Materials'
        : selectedGoal === 'RESEARCH WRITING'
        ? 'Finish Research Paper Draft'
        : selectedGoal === 'DAILY LECTURES'
        ? 'Write Lecture Notes Summaries'
        : 'Code Personal Project UI Modules',
    }));
  };

  // Sign out triggers
  const handleLogoutAction = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.error('Sign out auth error:', err);
    } finally {
      clearLocalAuthTokens();
      setUser((prev) => ({
        ...prev,
        isAuthenticated: false,
        onboardingStep: 1,
      }));
      setBypassSupabase(false);
      setIsSigningOut(false);
    }
  };

  // Hard Reset Action
  const handleHardResetStats = async () => {
    if (!supabase) return;

    setIsLoading(true);
    try {
      const { data: { session: activeSession } } = await supabase.auth.getSession();
      if (activeSession && activeSession.user) {
        const userId = activeSession.user.id;
        
        // 1. Delete from blocked_items
        await supabase.from('blocked_items').delete().eq('user_id', userId);
        // 2. Delete from focus_sessions
        await supabase.from('focus_sessions').delete().eq('user_id', userId);
        // 3. Reset study_stats values
        await supabase.from('study_stats').upsert({
          user_id: userId,
          deep_work_ratio: 84,
          attention_retention: 72,
          goal_completion: 95,
          weekly_hours: { MON: 0, TUE: 0, WED: 0, THU: 0, FRI: 0, SAT: 0, SUN: 0 },
          total_focus_time: 0,
          current_streak: 0,
        });
        // 4. Reset user profile
        await supabase.from('users').update({
          current_streak: 0,
          best_streak: 0,
          total_focus_time: 0,
        }).eq('id', userId);

        await loadAllDataFromSupabase(userId, activeSession.user.email || '');
      }
      setActiveTab('focus');
      alert('System Database reset completed. All focus statistics, milestones, and locks cleared successfully.');
    } catch (err: any) {
      alert(`Reset failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Emergency Actions
  const handleCancelEmergencyClose = () => {
    setShowEmergencyExit(false);
  };

  const handleConfirmEmergencyTerminate = () => {
    // Terminated! Applying penalty
    const penaltyStats = {
      ...stats,
      weeklyHours: {
        ...stats.weeklyHours,
        WED: Math.max(0, (stats.weeklyHours.WED || 7.2) - 1.5), // deduct academic value penalty
      },
      totalFocusTime: stats.totalFocusTime,
      currentStreak: 0,
    };
    setStats(penaltyStats);

    const updatedUser = {
      ...user,
      currentStreak: 0, // Reset Streak Momentum as penalty warning!
    };
    setUser(updatedUser);

    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    // Append session as failed to history Log
    const failedSession: SessionHistoryItem = {
      id: session.id || Math.random().toString(36).substring(2, 9),
      date: new Date().toISOString().split('T')[0],
      dayOfWeek: days[new Date().getDay()],
      duration: Math.floor((session.duration * 60 - session.timeRemaining) / 60),
      mode: session.mode,
      goal: session.currentGoal,
      completed: false, // Session Terminated!
    };
    setHistory([failedSession, ...history]);

    if (isSupabaseConfigured && supabase && session.id) {
      markSessionCompletedInDb(session.id, false);
    }

    // Reset actual timer values
    setSession({
      ...session,
      isActive: false,
      isPaused: false,
      timeRemaining: session.duration * 60,
    });

    setShowEmergencyExit(false);
    setActiveTab('focus');
    alert('⚠️ Emergency termination logged. Streak reset to 0 Days, streak freeze Applied, and blockers bypassed.');
  };

  // Render View helper
  const renderTabContent = () => {
    switch (activeTab) {
      case 'focus':
        return (
          <FocusTab
            user={user}
            session={session}
            blockedItems={blockedItems}
            onUpdateSession={setSession}
            onUpdateUser={setUser}
            onGoToEmergencyExit={() => setShowEmergencyExit(true)}
            onNavigate={setActiveTab}
            onLoadSampleData={(newUser, newStats, newHistory, newBlocked) => {
              setUser(newUser);
              setStats(newStats);
              setHistory(newHistory);
              setBlockedItems(newBlocked);
            }}
            onAddHistoryItem={(item) => {
              setHistory((prev) => [item, ...prev]);
              // Also update stats! Add duration to weeklyHours
              const currentDay = item.dayOfWeek;
              const nextWeeklyHours = { ...stats.weeklyHours };
              nextWeeklyHours[currentDay] = (nextWeeklyHours[currentDay] || 0) + item.duration / 60;
              
              const updatedStats = {
                ...stats,
                weeklyHours: nextWeeklyHours,
                goalCompletion: Math.min(100, Math.round(stats.goalCompletion + 1)), // increment slight progress
                totalFocusTime: (stats.totalFocusTime || 0) + item.duration,
                currentStreak: (stats.currentStreak || 0) + 1,
              };
              setStats(updatedStats);

              // Update user state too
              setUser((prev) => {
                const nextUser = {
                  ...prev,
                  totalFocusTime: (prev.totalFocusTime || 0) + item.duration,
                  currentStreak: (prev.currentStreak || 0) + 1,
                };
                if (nextUser.currentStreak > (nextUser.bestStreak || 0)) {
                  nextUser.bestStreak = nextUser.currentStreak;
                }
                return nextUser;
              });

              // Write session item to focus_sessions in Supabase
              if (isSupabaseConfigured && supabase) {
                supabase.auth.getSession().then(({ data: { session: activeSession } }) => {
                  if (activeSession && activeSession.user) {
                    supabase.from('focus_sessions').upsert({
                      id: item.id,
                      user_id: activeSession.user.id,
                      start_time: new Date(item.date).toISOString(),
                      duration: item.duration,
                      mode: item.mode,
                      goal: item.goal,
                      completed: item.completed,
                    }).then(({ error }) => {
                      if (error) console.error('Error writing session completion to Supabase focus_sessions:', error);
                    });
                  }
                });
              }
            }}
          />
        );
      case 'blocker':
        return (
          <BlockerTab
            blockedItems={blockedItems}
            session={session}
            onUpdateBlockedItems={setBlockedItems}
          />
        );
      case 'progress':
        return (
          <ProgressTab
            user={user}
            stats={stats}
            history={history}
            onResetStats={async () => {
              if (!isSupabaseConfigured || !supabase) {
                setHistory([]);
                return;
              }
              setIsLoading(true);
              try {
                const { data: { session: activeSession } } = await supabase.auth.getSession();
                if (activeSession && activeSession.user) {
                  const { error } = await supabase
                    .from('focus_sessions')
                    .delete()
                    .eq('user_id', activeSession.user.id);
                  if (error) throw error;
                }
                setHistory([]);
              } catch (err: any) {
                alert(`Error deleting history logs: ${err.message}`);
              } finally {
                setIsLoading(false);
              }
            }}
          />
        );
      default:
        return null;
    }
  };

  // 1. Unauthorized state -> Show welcome login
  if (!user.isAuthenticated) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col justify-center items-center">
        <Auth onSuccess={handleAuthSuccess} />
      </div>
    );
  }

  // 1.5. Loading and database-specific error indicators
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col justify-center items-center p-6 text-center select-none">
        <div className="max-w-xs w-full bg-white border-4 border-primary p-6 space-y-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-left">
          <div className="flex items-center gap-2 border-b border-outline-variant pb-3 justify-center mb-2">
            <RefreshCw className="animate-spin text-primary stroke-[3]" size={18} />
            <span className="font-extrabold text-primary text-xs uppercase font-mono tracking-widest animate-pulse">
              SYNCING DISCIPLINE...
            </span>
          </div>
          <p className="text-xs font-mono font-bold text-center text-on-surface-variant uppercase tracking-wider">
            Loading Live Supabase Data
          </p>
        </div>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col justify-center items-center p-6 text-center select-none">
        <div className="max-w-md w-full bg-white border-4 border-error p-6 space-y-4 shadow-[8px_8px_0px_0px_rgba(239,68,68,1)] text-left">
          <div className="flex items-center gap-2 text-error border-b border-red-200 pb-3 justify-center mb-2">
            <ShieldAlert size={24} className="stroke-[2.5]" />
            <span className="font-extrabold text-xs uppercase font-mono tracking-widest">
              DATABASE INTERRUPTED
            </span>
          </div>
          <p className="text-xs text-on-surface-variant font-medium leading-relaxed bg-red-50 p-3 border border-red-200 uppercase font-mono">
            {dbError}
          </p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={async () => {
                setDbError(null);
                if (supabase) {
                  try {
                    const { data: { session: activeSession } } = await supabase.auth.getSession();
                    if (activeSession && activeSession.user) {
                      await loadAllDataFromSupabase(activeSession.user.id, activeSession.user.email || '');
                    } else {
                      setUser((prev) => ({ ...prev, isAuthenticated: false }));
                    }
                  } catch (e: any) {
                    setDbError(e.message || 'Still unable to connect.');
                  }
                }
              }}
              className="w-full bg-error hover:bg-red-700 text-white font-mono font-extrabold text-[10px] py-3.5 px-6 uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,0.15)] cursor-pointer"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={() => {
                setDbError(null);
                setBypassSupabase(true);
              }}
              className="w-full bg-gray-100 hover:bg-gray-200 text-primary border border-slate-300 font-mono font-bold text-[10px] py-3 px-6 uppercase tracking-widest cursor-pointer"
            >
              Continue Offline (Local Mode)
            </button>
            <button
              type="button"
              onClick={async () => {
                setDbError(null);
                await handleLogoutAction();
              }}
              className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-mono font-bold text-[10px] py-3 px-6 uppercase tracking-widest cursor-pointer font-semibold"
            >
              Sign Out / Return to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Step 2 (Onboarding Goals selection)
  if (user.onboardingStep === 2) {
    return (
      <div className="min-h-screen bg-background text-on-background">
        <Onboarding user={user} onComplete={handleOnboardingComplete} />
      </div>
    );
  }

  // 3. High impact Emergency Exit Screen State Active override
  if (showEmergencyExit) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col">
        <Header
          user={user}
          onNavigate={setActiveTab}
          activeTab={activeTab}
          onLogout={handleLogoutAction}
          onOpenSettings={() => setShowSettings(true)}
        />
        <main className="flex-grow max-w-7xl w-full mx-auto px-4 py-6">
          <EmergencyExit
            user={user}
            session={session}
            onCancelQuit={handleCancelEmergencyClose}
            onConfirmTerminate={handleConfirmEmergencyTerminate}
          />
        </main>
      </div>
    );
  }

  // 4. Standard fully authorized core application layout
  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col pb-20">
      <Header
        user={user}
        onNavigate={setActiveTab}
        activeTab={activeTab}
        onLogout={handleLogoutAction}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 py-6 md:px-6">
        {renderTabContent()}
      </main>

      {/* Global Bottom Tab Bar Controls */}
      <BottomNav activeTab={activeTab} onNavigate={setActiveTab} />

      {/* Settings Modal popover overlay */}
      {showSettings && (
        <SettingsModal
          user={user}
          onUpdateUser={setUser}
          theme={theme}
          onUpdateTheme={setTheme}
          onClose={() => setShowSettings(false)}
          onResetAll={handleHardResetStats}
        />
      )}

      {/* 5. simulated blocking screen overlay (Task 5) */}
      {blockedAppToDisplay && (
        <div className="fixed inset-0 bg-primary/95 text-white z-[9999] flex flex-col justify-center items-center p-6 text-center">
          <div className="max-w-md w-full bg-white text-primary border-4 border-red-600 p-6 md:p-8 space-y-6 shadow-[8px_8px_0px_0px_rgba(220,38,38,1)] text-left">
            <div className="flex justify-center text-red-600">
              <ShieldAlert size={64} className="stroke-[2.5]" />
            </div>
            
            <div className="text-center">
              <span className="text-[10px] bg-red-600 text-white font-mono font-extrabold px-2.5 py-1 uppercase tracking-widest leading-none">
                ⛔ ACCESS BLOCK ACTIVE
              </span>
              <h2 className="text-xl font-black uppercase mt-4 tracking-tight text-primary">
                Active Shield Intercepted access
              </h2>
              <p className="text-xs font-bold font-mono mt-1.5 text-red-600 bg-red-50 p-2 border border-red-200">
                URL Destination: {blockedAppToDisplay}
              </p>
            </div>

            <div className="h-[1px] bg-outline-variant w-full"></div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              Rules dictate that you are locked out of this workspace or application while your Active Shield focus clock is ticking. Complete the timer to restore unfiltered network access.
            </p>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockedAppToDisplay(null)}
                className="w-full bg-primary hover:bg-neutral-800 text-white font-mono font-extrabold text-[10px] py-3.5 px-6 uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,0.15)] cursor-pointer"
              >
                Acknowledge & Return to Focus
              </button>
              <button
                type="button"
                onClick={() => {
                  setBlockedAppToDisplay(null);
                  setShowEmergencyExit(true);
                }}
                className="w-full bg-white border-2 border-primary hover:bg-red-50 text-red-600 font-mono font-extrabold text-[10px] py-2 px-6 uppercase tracking-widest cursor-pointer"
              >
                Request Emergency Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
