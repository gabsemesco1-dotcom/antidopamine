import { useState, FormEvent } from 'react';
import { Eye, EyeOff, Mail, Lock, User as UserIcon, ShieldAlert, Award } from 'lucide-react';
import { User } from '../types';
import { supabase, isSupabaseConfigured, mapDbUser } from '../supabaseClient';

interface AuthProps {
  onSuccess: (user: User) => void;
}

export default function Auth({ onSuccess }: AuthProps) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [fullName, setFullName] = useState('Alex Rivera');
  const [email, setEmail] = useState('a.rivera@university.edu');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Default beautiful Unsplash academic student avatars mapping
  const studentAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=256&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=256&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop'
  ];

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isSignUp && !fullName.trim()) {
      setErrorMsg('Full Name is required for creating account.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid university email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        if (isSignUp) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
              }
            }
          });

          if (error) {
            setErrorMsg(error.message);
            setIsLoading(false);
            return;
          }

          if (data && data.user) {
            const randomAvatar = studentAvatars[Math.floor(Math.random() * studentAvatars.length)];
            const authenticatedUser: User = {
              name: fullName,
              email: email,
              avatarUrl: randomAvatar,
              isAuthenticated: true,
              currentStreak: 0,
              bestStreak: 0,
              totalFocusTime: 0,
              onboardingStep: 2, // step 2 select goal select
            };

            // Write user row to the 'users' table in Supabase
            const { error: upsertError } = await supabase.from('users').upsert({
              id: data.user.id,
              email: email,
              name: fullName,
              avatar_url: randomAvatar,
              current_streak: 0,
              best_streak: 0,
              total_focus_time: 0,
              onboarding_step: 2,
            });

            if (upsertError) {
              console.error('Error creating users record in DB:', upsertError.message);
            }

            // Also check/create study stats row
            await supabase.from('study_stats').upsert({
              user_id: data.user.id,
              deep_work_ratio: 0,
              attention_retention: 0,
              goal_completion: 0,
              weekly_hours: { MON: 0, TUE: 0, WED: 0, THU: 0, FRI: 0, SAT: 0, SUN: 0 },
              total_focus_time: 0,
              current_streak: 0,
            });

            setIsLoading(false);
            onSuccess(authenticatedUser);
          } else {
            setErrorMsg('Auth succeeded but no user returned.');
            setIsLoading(false);
          }
        } else {
          // SIGN IN
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            setErrorMsg(error.message);
            setIsLoading(false);
            return;
          }

          if (data && data.user) {
            const userId = data.user.id;
            // Fetch users record
            const { data: dbUser, error: fetchError } = await supabase
              .from('users')
              .select('*')
              .eq('id', userId)
              .maybeSingle();

            let authenticatedUser: User;
            if (dbUser) {
              authenticatedUser = mapDbUser(dbUser);
            } else {
              const randomAvatar = studentAvatars[Math.floor(Math.random() * studentAvatars.length)];
              const displayName = data.user.user_metadata?.full_name || 'Academic Scholar';
              authenticatedUser = {
                name: displayName,
                email: email,
                avatarUrl: randomAvatar,
                isAuthenticated: true,
                currentStreak: 12,
                bestStreak: 18,
                totalFocusTime: 420,
                onboardingStep: 3, // Already onboarded if has record or default
              };

              await supabase.from('users').upsert({
                id: userId,
                email: email,
                name: displayName,
                avatar_url: randomAvatar,
                current_streak: 12,
                best_streak: 18,
                total_focus_time: 420,
                onboarding_step: 3,
              });
            }

            setIsLoading(false);
            onSuccess(authenticatedUser);
          } else {
            setErrorMsg('Login succeeded but no user returned.');
            setIsLoading(false);
          }
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'An unexpected authentication error occurred.');
        setIsLoading(false);
      }
    } else {
      // Fallback local simulated auth
      setTimeout(() => {
        setIsLoading(false);
        const randomAvatar = studentAvatars[Math.floor(Math.random() * studentAvatars.length)];
        
        const authenticatedUser: User = {
          name: isSignUp ? fullName : 'Alex Rivera',
          email: email,
          avatarUrl: randomAvatar,
          isAuthenticated: true,
          currentStreak: 12,
          bestStreak: 18,
          totalFocusTime: 420,
          onboardingStep: isSignUp ? 2 : 3,
          focusGoal: isSignUp ? undefined : 'DAILY LECTURES'
        };

        onSuccess(authenticatedUser);
      }, 850);
    }
  };


  const fillQuickDemoUser = () => {
    setFullName('Alex Rivera');
    setEmail('a.rivera@university.edu');
    setPassword('password123');
  };

  return (
    <div className="w-full max-w-[480px] space-y-8 px-4 py-8 mx-auto" id="auth-screen-container">
      {/* Brand Header */}
      <header className="text-center space-y-2 select-none">
        <h1 className="text-4xl md:text-5xl font-extrabold text-primary tracking-tight">Active Shield</h1>
        <p className="text-lg text-on-surface-variant font-medium">Reclaim your focus, one session at a time.</p>
      </header>

      {/* Main Form container */}
      <main className="bg-white p-6 md:p-8 border-2 border-primary shadow-[6px_6px_0px_0px_var(--shadow-color)]">
        <div className="flex justify-between items-baseline mb-6">
          <h2 className="text-xl md:text-2xl font-extrabold text-primary">
            {isSignUp ? 'Create your account' : 'Log In to Account'}
          </h2>
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg('');
              fillQuickDemoUser();
            }}
            className="text-xs font-bold text-secondary uppercase hover:underline cursor-pointer tracking-wider shrink-0"
          >
            {isSignUp ? 'or log in' : 'or sign up'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 text-red-800 border border-red-300 text-xs font-medium flex items-center gap-2 mb-4">
            <ShieldAlert size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="space-y-5" onSubmit={handleAuthSubmit}>
          {/* Full Name Field */}
          {isSignUp && (
            <div className="relative border border-outline bg-white p-1">
              <label className="absolute -top-3 left-3 bg-white px-1 font-bold text-xs uppercase tracking-wider text-primary">
                Full Name
              </label>
              <div className="flex items-center">
                <span className="p-2 text-on-surface-variant">
                  <UserIcon size={18} />
                </span>
                <input
                  name="fullname"
                  className="w-full p-2 text-sm text-primary focus:outline-hidden"
                  placeholder="John Doe"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {/* University Email Field */}
          <div className="relative border border-outline bg-white p-1">
            <label className="absolute -top-3 left-3 bg-white px-1 font-bold text-xs uppercase tracking-wider text-primary">
              University Email
            </label>
            <div className="flex items-center">
              <span className="p-2 text-on-surface-variant">
                <Mail size={18} />
              </span>
              <input
                name="email"
                className="w-full p-2 text-sm text-primary focus:outline-hidden"
                placeholder="j.doe@university.edu"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="relative border border-outline bg-white p-1">
            <label className="absolute -top-3 left-3 bg-white px-1 font-bold text-xs uppercase tracking-wider text-primary">
              {isSignUp ? 'Create Password' : 'Password'}
            </label>
            <div className="flex items-center">
              <span className="p-2 text-on-surface-variant">
                <Lock size={18} />
              </span>
              <input
                name="password"
                className="w-full p-2 text-sm text-primary focus:outline-hidden"
                placeholder="••••••••"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-2 text-on-surface-variant hover:text-primary cursor-pointer"
                title="Toggle password view"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full shiny-button text-xs font-extrabold uppercase py-4 tracking-widest cursor-pointer hover:bg-primary-container disabled:opacity-50"
          >
            {isLoading 
              ? 'Securing Connection...' 
              : isSignUp ? 'Create Account' : 'Log In'
            }
          </button>
        </form>

        {/* Quick Demo Helper */}
        <div className="mt-4 p-2 bg-surface-container border border-outline-variant text-[11px] text-center">
          <button 
            onClick={fillQuickDemoUser}
            className="text-primary font-bold hover:underline cursor-pointer"
          >
            ⚡ Click here to auto-fill sample university values
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="h-[1px] bg-outline-variant flex-grow"></div>
          <span className="font-bold text-[10px] text-on-surface-variant uppercase tracking-widest">
            or continue with
          </span>
          <div className="h-[1px] bg-outline-variant flex-grow"></div>
        </div>

        {/* Social logins */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setIsLoading(true);
              setTimeout(() => {
                setIsLoading(false);
                onSuccess({
                  name: 'Alex Rivera',
                  email: 'a.rivera@university.edu',
                  avatarUrl: studentAvatars[0],
                  isAuthenticated: true,
                  currentStreak: 12,
                  bestStreak: 18,
                  totalFocusTime: 420,
                  onboardingStep: 2
                });
              }, 750);
            }}
            className="flex items-center justify-center gap-2 py-2.5 border border-outline-variant hover:border-primary bg-white hover:bg-surface-container text-xs font-bold uppercase cursor-pointer"
          >
            <img
              alt="Google"
              className="w-4 h-4 rounded-avatar"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgL6UgwrHWRREhXViEE6m6t_oesw2Api2pJ_aQM5zTOIYweLkQ7q507BbCtmS0cofunC2YJXtQfEO7bRHCMteVYyz5RO4jDs_QQ28JLMTYQ_mXcikopl5Qm5cdAEUHTmWJbFERLbJfwOErqCvoM2bVv4r1s6G1Ro8wWIZE2O93WIQVr6w6-CX7WrgXbttrfpmD3dd1OtZkdFY8LLiWG1ugy1xCxa2iTQghwKpwQhBqJ3v4vPYjU26QAzuCA3usrAOV1uGX9c2GuAY"
            />
            <span>Google</span>
          </button>
          <button
            onClick={() => {
              setIsLoading(true);
              setTimeout(() => {
                setIsLoading(false);
                onSuccess({
                  name: 'Alex Rivera',
                  email: 'a.rivera@university.edu',
                  avatarUrl: studentAvatars[1],
                  isAuthenticated: true,
                  currentStreak: 12,
                  bestStreak: 18,
                  totalFocusTime: 420,
                  onboardingStep: 2
                });
              }, 750);
            }}
            className="flex items-center justify-center gap-2 py-2.5 border border-outline-variant hover:border-primary bg-white hover:bg-surface-container text-xs font-bold uppercase cursor-pointer"
          >
            <span className="font-extrabold text-on-background bg-zinc-100 px-1 border border-zinc-300"></span>
            <span>Apple</span>
          </button>
        </div>
      </main>

      {/* Footer warning */}
      <footer className="text-center space-y-3">
        <p className="text-sm text-on-surface-variant font-medium">
          {isSignUp ? 'Already have an account?' : 'Don\'t have an account?'}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-primary font-bold hover:underline decoration-2 underline-offset-4 ml-1 cursor-pointer"
          >
            {isSignUp ? 'Log In' : 'Sign Up'}
          </button>
        </p>
        <div className="pt-2 opacity-60">
          <p className="text-[10px] text-on-surface-variant leading-relaxed uppercase tracking-wider">
            By signing up, you agree to our Terms of Service <br /> and Academic Integrity Policy.
          </p>
        </div>
      </footer>
    </div>
  );
}
