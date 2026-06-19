import { createClient } from '@supabase/supabase-js';
import { User, FocusSession, BlockedItem, SessionHistoryItem, FocusStats } from './types';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'MY_SUPABASE_URL' && 
  supabaseAnonKey !== 'MY_SUPABASE_ANON_KEY' &&
  !supabaseUrl.startsWith('YOUR_')
);

if (!isSupabaseConfigured) {
  console.warn(
    '⚠️ Supabase is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in settings or your .env file.\n' +
    'The app is running in a robust hybrid mode falling back to fully functional LocalStorage persistence.'
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Helper to convert snake_case (DB) to camelCase (JS) for User
export function mapDbUser(dbUser: any): User {
  return {
    name: dbUser.name || '',
    email: dbUser.email || '',
    avatarUrl: dbUser.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
    focusGoal: dbUser.focus_goal || undefined,
    isAuthenticated: true,
    currentStreak: dbUser.current_streak ?? 0,
    bestStreak: dbUser.best_streak ?? 0,
    totalFocusTime: dbUser.total_focus_time ?? 0,
    onboardingStep: dbUser.onboarding_step ?? 1,
  };
}

// ----------------------------------------------------
// DB INTEGRATION SERVICES
// ----------------------------------------------------

/**
 * Sync entire user profile to Supabase users table (inserts or updates)
 */
export async function syncUserToDb(email: string, userUpdate: Partial<User>): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const userId = session.user.id;
    const dbPayload: any = {};
    if (userUpdate.name !== undefined) dbPayload.name = userUpdate.name;
    if (userUpdate.email !== undefined) dbPayload.email = userUpdate.email;
    if (userUpdate.avatarUrl !== undefined) dbPayload.avatar_url = userUpdate.avatarUrl;
    if (userUpdate.focusGoal !== undefined) dbPayload.focus_goal = userUpdate.focusGoal;
    if (userUpdate.currentStreak !== undefined) dbPayload.current_streak = userUpdate.currentStreak;
    if (userUpdate.bestStreak !== undefined) dbPayload.best_streak = userUpdate.bestStreak;
    if (userUpdate.totalFocusTime !== undefined) dbPayload.total_focus_time = userUpdate.totalFocusTime;
    if (userUpdate.onboardingStep !== undefined) dbPayload.onboarding_step = userUpdate.onboardingStep;

    const { error } = await supabase
      .from('users')
      .upsert({ id: userId, email, ...dbPayload });

    if (error) {
      console.error('❌ [Supabase DB Write Error - "users" table upsert]:', {
        message: error.message,
        hint: error.hint,
        details: error.details,
        code: error.code,
        payload: { id: userId, email, ...dbPayload }
      });
    }
  } catch (err) {
    console.error('❌ [Supabase DB Critical Error in syncUserToDb]:', err);
  }
}

/**
 * Sync study statistics
 */
export async function syncStatsToDb(stats: FocusStats): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const userId = session.user.id;
    const dbPayload = {
      user_id: userId,
      deep_work_ratio: stats.deepWorkRatio,
      attention_retention: stats.attentionRetention,
      goal_completion: stats.goalCompletion,
      weekly_hours: stats.weeklyHours,
      total_focus_time: stats.totalFocusTime ?? 0,
      current_streak: stats.currentStreak ?? 0,
    };

    const { error } = await supabase
      .from('study_stats')
      .upsert(dbPayload);

    if (error) {
      console.error('❌ [Supabase DB Write Error - "study_stats" table upsert]:', {
        message: error.message,
        hint: error.hint,
        details: error.details,
        code: error.code,
        payload: dbPayload
      });
    }
  } catch (err) {
    console.error('❌ [Supabase DB Critical Error in syncStatsToDb]:', err);
  }
}

/**
 * Sync entire blocked items list
 */
export async function syncBlockedItemsToDb(items: BlockedItem[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const userId = session.user.id;

    // First delete existing blocked items for this user as a replace operation
    const { error: deleteError } = await supabase
      .from('blocked_items')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      console.error('❌ [Supabase DB Write Error - "blocked_items" table clean pre-sync]:', {
        message: deleteError.message,
        hint: deleteError.hint,
        details: deleteError.details,
        code: deleteError.code,
        userId
      });
      return;
    }

    if (items.length === 0) return;

    // Batch insert new ones
    const insertPayload = items.map((item) => {
      return {
        user_id: userId,
        name: item.name,
        type: item.type,
        is_blocked: item.isBlocked,
        category: item.category,
      };
    });

    const { error: insertError } = await supabase
      .from('blocked_items')
      .insert(insertPayload);

    if (insertError) {
      console.error('❌ [Supabase DB Write Error - "blocked_items" table batch insert]:', {
        message: insertError.message,
        hint: insertError.hint,
        details: insertError.details,
        code: insertError.code,
        payload: insertPayload
      });
    }
  } catch (err) {
    console.error('❌ [Supabase DB Critical Error in syncBlockedItemsToDb]:', err);
  }
}

/**
 * Save focus session starting details
 */
export async function saveSessionStartToDb(sessionId: string, durationMinutes: number, mode: string, goal: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const userId = session.user.id;
    const dbPayload = {
      id: sessionId,
      user_id: userId,
      start_time: new Date().toISOString(),
      duration: durationMinutes,
      mode,
      goal,
      completed: false,
    };

    const { error } = await supabase
      .from('focus_sessions')
      .insert(dbPayload);

    if (error) {
      console.error('❌ [Supabase DB Write Error - "focus_sessions" table start insert]:', {
        message: error.message,
        hint: error.hint,
        details: error.details,
        code: error.code,
        payload: dbPayload
      });
    }
  } catch (err) {
    console.error('❌ [Supabase DB Critical Error in saveSessionStartToDb]:', err);
  }
}

/**
 * Mark focus session as completed / finished
 */
export async function markSessionCompletedInDb(sessionId: string, completed: boolean = true): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    return;
  }

  try {
    const { error } = await supabase
      .from('focus_sessions')
      .update({ completed })
      .eq('id', sessionId);

    if (error) {
      console.error('❌ [Supabase DB Write Error - "focus_sessions" table update completion]:', {
        message: error.message,
        hint: error.hint,
        details: error.details,
        code: error.code,
        sessionId,
        completed
      });
    }
  } catch (err) {
    console.error('❌ [Supabase DB Critical Error in markSessionCompletedInDb]:', err);
  }
}

/**
 * Fetch all session logs/history from DB
 */
export async function fetchSessionHistoryFromDb(): Promise<SessionHistoryItem[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return [];

    const { data, error } = await supabase
      .from('focus_sessions')
      .select('*')
      .eq('user_id', session.user.id)
      .order('start_time', { ascending: false });

    if (error) {
      console.error('Error fetching history from Supabase:', error);
      return [];
    }

    if (!data) return [];

    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    return data.map((row: any) => {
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
    });
  } catch (err) {
    console.error('Unexpected error in fetchSessionHistoryFromDb:', err);
    return [];
  }
}

/**
 * Fetch initial user stats from database
 */
export async function fetchStatsFromDb(): Promise<FocusStats | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    const { data, error } = await supabase
      .from('study_stats')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching stats from Supabase:', error);
      return null;
    }

    if (!data) return null;

    return {
      deepWorkRatio: data.deep_work_ratio,
      attentionRetention: data.attention_retention,
      goalCompletion: data.goal_completion,
      weeklyHours: data.weekly_hours || {},
      totalFocusTime: data.total_focus_time ?? 0,
      currentStreak: data.current_streak ?? 0,
    };
  } catch (err) {
    console.error('Unexpected error in fetchStatsFromDb:', err);
    return null;
  }
}

/**
 * Fetch blocklist items from database
 */
export async function fetchBlockedItemsFromDb(): Promise<BlockedItem[] | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    const { data, error } = await supabase
      .from('blocked_items')
      .select('*')
      .eq('user_id', session.user.id);

    if (error) {
      console.error('Error fetching blocklist from Supabase:', error);
      return null;
    }

    if (!data || data.length === 0) return null;

    return data.map((row: any) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      isBlocked: row.is_blocked,
      category: row.category,
    }));
  } catch (err) {
    console.error('Unexpected error in fetchBlockedItemsFromDb:', err);
    return null;
  }
}
