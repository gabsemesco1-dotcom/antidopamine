export interface User {
  name: string;
  email: string;
  avatarUrl: string;
  focusGoal?: string;
  isAuthenticated: boolean;
  currentStreak: number;
  bestStreak: number;
  totalFocusTime: number; // in minutes
  onboardingStep: number;
}

export type FocusMode = 'Deep Focus' | 'Classic Pomodoro' | 'Casual Study' | 'Silent Mode';

export interface FocusSession {
  id?: string; // Supabase row identifier
  duration: number; // target duration in minutes
  mode: FocusMode;
  timeRemaining: number; // in seconds
  isActive: boolean;
  isPaused: boolean;
  startTime?: number; // timestamp
  currentGoal: string;
}

export interface BlockedItem {
  id: string;
  name: string;
  type: 'app' | 'website';
  isBlocked: boolean;
  category: string;
}

export interface Milestone {
  id: string;
  title: string;
  subtitle: string;
  icon: string; // lucide icon name
  timeAgo: string;
}

export interface SessionHistoryItem {
  id: string;
  date: string; // e.g., '2026-05-24'
  dayOfWeek: string; // 'MON', 'TUE', etc.
  duration: number; // minutes focused
  mode: FocusMode;
  goal: string;
  completed: boolean;
}

export interface FocusStats {
  deepWorkRatio: number; // percentage
  attentionRetention: number; // percentage
  goalCompletion: number; // percentage
  weeklyHours: { [key: string]: number }; // MON -> hours
  totalFocusTime?: number;
  currentStreak?: number;
}
