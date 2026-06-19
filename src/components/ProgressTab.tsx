import { useState } from 'react';
import { Award, Calendar, Ban, BookOpen, Flame, History, BarChart3, TrendingUp, Sparkles, RefreshCw } from 'lucide-react';
import { User, FocusStats, Milestone, SessionHistoryItem } from '../types';

interface ProgressTabProps {
  user: User;
  stats: FocusStats;
  history: SessionHistoryItem[];
  onResetStats: () => void;
}

export default function ProgressTab({ user, stats, history, onResetStats }: ProgressTabProps) {
  const [selectedDay, setSelectedDay] = useState<string>('WED'); // WED active default per Image 2

  // Achievements Milestones corresponding exactly to Image 2
  const milestones: Milestone[] = [
    {
      id: 'm1',
      title: 'Deep Focus Master',
      subtitle: '4 hours of uninterrupted work completed.',
      icon: 'history_edu',
      timeAgo: '2H AGO',
    },
    {
      id: 'm2',
      title: 'Weekly Warrior',
      subtitle: 'Completed 5 consecutive days of study goals.',
      icon: 'calendar_today',
      timeAgo: 'YESTERDAY',
    },
    {
      id: 'm3',
      title: 'Digital Fortress',
      subtitle: 'Blocked 50+ distracting notifications today.',
      icon: 'block',
      timeAgo: '1D AGO',
    },
  ];

  const handleDaySelect = (day: string) => {
    setSelectedDay(day);
  };

  const dayFocusHours: Record<string, number> = {
    MON: stats.weeklyHours?.MON ?? 3.2,
    TUE: stats.weeklyHours?.TUE ?? 5.2,
    WED: stats.weeklyHours?.WED ?? 7.2,
    THU: stats.weeklyHours?.THU ?? 4.0,
    FRI: stats.weeklyHours?.FRI ?? 6.0,
    SAT: stats.weeklyHours?.SAT ?? 2.4,
    SUN: stats.weeklyHours?.SUN ?? 1.2,
  };

  const maxHours = Math.max(...Object.values(dayFocusHours), 1);
  const getBarHeightStyle = (hours: number) => {
    const percent = Math.min(100, Math.max(10, Math.round((hours / maxHours) * 90)));
    return { height: `${percent}%` };
  };

  return (
    <div className="space-y-6 max-w-xl mx-auto pb-10" id="analytics-tab-container">
      {/* Overview Headings */}
      <section className="text-left space-y-1 mb-6">
        <h2 className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight">
          Performance Analytics
        </h2>
        <p className="text-sm text-on-surface-variant font-medium">
          Quantifying your focus and academic discipline.
        </p>
      </section>

      {/* 1. Momentum Streak Card (High contrast Navy gradient, Images 2 bento card) */}
      <section 
        className="shiny-navy-gradient text-white p-6 min-h-[160px] flex flex-col justify-between border-2 border-primary shadow-[4px_4px_0px_0px_var(--shadow-color)] relative overflow-hidden"
        id="focus-streak-bento-card"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-secondary"></div>
        
        <div className="text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#799dd6] font-mono">
            Current Momentum
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-5xl font-extrabold tracking-tight font-mono">{user.currentStreak}</span>
            <span className="text-lg font-bold font-mono text-[#799dd6]">DAYS</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-bold mt-6 pt-3 border-t border-white/10">
          <Award size={16} fill="white" className="text-secondary animate-pulse" />
          <span>Personal Record: {user.bestStreak} Days</span>
        </div>
      </section>

      {/* 2. Weekly Study Hours Bar Chart (Image 2 custom visual layout) */}
      <section className="bg-white border border-outline-variant p-5 text-left" id="weekly-study-hours-bento-card">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-extrabold text-sm font-mono uppercase text-primary tracking-wider">
            Weekly Study Hours
          </h3>
          <span className="text-[10px] font-bold font-mono bg-surface-container px-2.5 py-1 text-primary border border-outline-variant">
            LAST 7 DAYS
          </span>
        </div>

        {/* Visual bar graph representation */}
        <div className="h-44 flex items-end justify-between gap-3 pt-6 border-b border-outline-variant pb-2">
          {(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const).map((day) => {
            const isHighlighted = selectedDay === day;
            const hoursVal = dayFocusHours[day];

            return (
              <div 
                key={day}
                onClick={() => handleDaySelect(day)}
                className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end"
                title={`${day}: ${hoursVal} focus hours`}
              >
                {/* Visual block bar stack */}
                <div className="w-full bg-surface-container hover:bg-surface-container-high h-full flex flex-col justify-end relative select-none">
                  <div 
                    style={getBarHeightStyle(hoursVal)}
                    className={`w-full absolute bottom-0 transition-all duration-300 ${
                      isHighlighted 
                        ? 'shiny-navy-gradient border-t-2 border-secondary' 
                        : 'bg-primary-container brightness-110 hover:brightness-125'
                    }`}
                  />
                  {isHighlighted && (
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-primary text-white text-[9px] font-bold px-1 py-0.5 font-mono">
                      {hoursVal}h
                    </div>
                  )}
                </div>

                <span 
                  className={`text-[10px] font-mono font-extrabold ${
                    isHighlighted ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {day}
                </span>
              </div>
            );
          })}
        </div>

        {/* Dynamic Detail indicator based on highlighted day selection */}
        <div className="flex justify-between items-center mt-3 text-[11px] font-mono text-on-surface-variant leading-none">
          <span>Focus Metrics for {selectedDay}:</span>
          <span className="font-bold text-primary">
            {dayFocusHours[selectedDay]} Hours Locked Mode
          </span>
        </div>
      </section>

      {/* 3. Focus Quality Index Progress Sliders (Image 2) */}
      <section className="bg-white border text-left border-outline-variant p-5 space-y-5" id="focus-quality-index-card">
        <h3 className="font-extrabold text-sm font-mono uppercase text-primary tracking-wider mb-2">
          Focus Quality
        </h3>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs font-mono font-bold mb-1.5">
              <span>DEEP WORK RATIO</span>
              <span className="text-primary">{stats.deepWorkRatio}%</span>
            </div>
            <div className="h-4 w-full bg-surface-container border border-outline-variant overflow-hidden relative">
              <div className="h-full shiny-navy-gradient" style={{ width: `${stats.deepWorkRatio}%` }}></div>
              <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-mono font-bold text-on-surface">
                MEDIAN EXAM INTENSITY
              </span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono font-bold mb-1.5">
              <span>ATTENTION RETENTION</span>
              <span className="text-primary">{stats.attentionRetention}%</span>
            </div>
            <div className="h-4 w-full bg-surface-container border border-outline-variant overflow-hidden relative">
              <div className="h-full shiny-navy-gradient" style={{ width: `${stats.attentionRetention}%` }}></div>
              <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-mono font-bold text-on-surface">
                PEAK ATTENTION STATE
              </span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono font-bold mb-1.5">
              <span>GOAL COMPLETION</span>
              <span className="text-primary">{stats.goalCompletion}%</span>
            </div>
            <div className="h-4 w-full bg-surface-container border border-outline-variant overflow-hidden relative">
              <div className="h-full shiny-navy-gradient" style={{ width: `${stats.goalCompletion}%` }}></div>
              <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-mono font-bold text-on-surface font-semibold">
                CURRICULAR COMPLIANCE
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Recent Milestones / Achievements Bento section (Image 2) */}
      <section className="bg-white border text-left border-outline-variant p-5 space-y-4" id="recent-achievements-list">
        <h3 className="font-extrabold text-sm font-mono uppercase text-primary tracking-wider">
          Recent Milestones
        </h3>

        <div className="space-y-3">
          {milestones.map((m) => {
            return (
              <div 
                key={m.id} 
                className="flex items-center p-3.5 border border-outline-variant bg-white hover:border-primary transition-colors duration-150 select-none"
              >
                {/* Sharp square badge matching Image 2 */}
                <div className="w-11 h-11 flex items-center justify-center bg-primary text-white shrink-0 mr-4 border border-outline">
                  {m.icon === 'history_edu' && <BookOpen size={18} className="stroke-[2.5]" />}
                  {m.icon === 'calendar_today' && <Calendar size={18} />}
                  {m.icon === 'block' && <Ban size={18} />}
                </div>

                <div className="flex-grow">
                  <h4 className="font-extrabold text-xs text-primary uppercase font-mono tracking-wide leading-none mb-1">
                    {m.title}
                  </h4>
                  <p className="text-xs text-on-surface-variant font-medium leading-none">
                    {m.subtitle}
                  </p>
                </div>

                <span className="text-[10px] font-extrabold font-mono text-on-surface-variant tracking-wider shrink-0 ml-2">
                  {m.timeAgo}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Session History log (Required for fully complete history tracking) */}
      <section className="bg-white border text-left border-outline-variant p-5 space-y-3" id="session-history-logs">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-sm font-mono uppercase text-primary tracking-wider">
            Academic Logging History
          </h3>
          <button
            onClick={() => {
              onResetStats();
            }}
            className="text-[10px] font-bold font-mono text-red-600 uppercase hover:underline cursor-pointer"
          >
            Clear logs
          </button>
        </div>

        <div className="space-y-2">
          {history.length > 0 ? (
            history.map((h) => (
              <div key={h.id} className="p-3 bg-surface-container border border-outline-variant text-xs flex justify-between items-center">
                <div className="space-y-1 text-left">
                  <div className="flex gap-2 items-center">
                    <span className="font-extrabold text-primary font-mono bg-white px-2 py-0.5 border border-outline-variant">
                      {h.dayOfWeek}
                    </span>
                    <span className="font-bold text-primary uppercase text-[10px]">{h.mode}</span>
                  </div>
                  <p className="font-medium text-on-surface-variant font-mono">{h.goal}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-primary font-mono block">{h.duration} min</span>
                  <span className="text-[10px] text-primary font-bold uppercase tracking-wider font-mono">
                    ✓ Verified
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-4 text-center text-xs font-mono text-outline border border-dashed border-outline-variant">
              No sessions recorded yet. Start focusing to generate analytics logs!
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
