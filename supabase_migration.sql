-- ====================================================================
-- AntiDopamine Supabase Database Migration & Schema Blueprint
-- ====================================================================
-- This script drops any existing tables with matching names to rebuild
-- the clean relational integrity required by the app, then configures
-- Row Level Security (RLS) policies to allow fully authorized read/write actions.

-- Clean up any legacy tables (ordered correctly to avoid foreign key errors)
DROP TABLE IF EXISTS "blocked_items" CASCADE;
DROP TABLE IF EXISTS "focus_sessions" CASCADE;
DROP TABLE IF EXISTS "study_stats" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;

-- 1. Create the 'users' Table
-- Stores user profiles. Row ID matches auth.users.id
CREATE TABLE "users" (
    "id" UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    "email" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "avatar_url" TEXT DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
    "focus_goal" TEXT,
    "current_streak" INTEGER NOT NULL DEFAULT 0,
    "best_streak" INTEGER NOT NULL DEFAULT 0,
    "total_focus_time" INTEGER NOT NULL DEFAULT 0,
    "onboarding_step" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for users
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;

-- users RLS Policies
CREATE POLICY "Users can create their own profile" 
ON "users" FOR INSERT 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can read their own profile" 
ON "users" FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
ON "users" FOR UPDATE 
USING (auth.uid() = id);

CREATE POLICY "Users can delete their own profile" 
ON "users" FOR DELETE 
USING (auth.uid() = id);


-- 2. Create the 'study_stats' Table
-- Keeps track of weekly hours and focus diagnostic ratios
CREATE TABLE "study_stats" (
    "user_id" UUID PRIMARY KEY REFERENCES "users"(id) ON DELETE CASCADE,
    "deep_work_ratio" INTEGER NOT NULL DEFAULT 0,
    "attention_retention" INTEGER NOT NULL DEFAULT 0,
    "goal_completion" INTEGER NOT NULL DEFAULT 0,
    "weekly_hours" JSONB NOT NULL DEFAULT '{"MON": 0, "TUE": 0, "WED": 0, "THU": 0, "FRI": 0, "SAT": 0, "SUN": 0}'::jsonb,
    "total_focus_time" INTEGER NOT NULL DEFAULT 0,
    "current_streak" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for study_stats
ALTER TABLE "study_stats" ENABLE ROW LEVEL SECURITY;

-- study_stats RLS Policies
CREATE POLICY "Users can manage their own study stats"
ON "study_stats" FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- 3. Create the 'blocked_items' Table
-- Lists target apps or domains filtering active shield intercepts
CREATE TABLE "blocked_items" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "is_blocked" BOOLEAN NOT NULL DEFAULT TRUE,
    "category" TEXT,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for blocked_items
ALTER TABLE "blocked_items" ENABLE ROW LEVEL SECURITY;

-- blocked_items RLS Policies
CREATE POLICY "Users can manage their own blocked items list"
ON "blocked_items" FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


-- 4. Create the 'focus_sessions' Table
-- Log active focus sessions, timers, goals, modes, and completion state
CREATE TABLE "focus_sessions" (
    "id" TEXT PRIMARY KEY,
    "user_id" UUID NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
    "start_time" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    "duration" INTEGER NOT NULL,
    "mode" TEXT NOT NULL,
    "goal" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT FALSE,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for focus_sessions
ALTER TABLE "focus_sessions" ENABLE ROW LEVEL SECURITY;

-- focus_sessions RLS Policies
CREATE POLICY "Users can manage their own focus sessions logs"
ON "focus_sessions" FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ====================================================================
-- End of Migration Script
-- ====================================================================
