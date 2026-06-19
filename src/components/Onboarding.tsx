import { useState } from 'react';
import { Calendar, BookOpen, GraduationCap, Rocket, CheckCircle, Award, Sparkles } from 'lucide-react';
import { User } from '../types';

interface OnboardingProps {
  user: User;
  onComplete: (goal: string) => void;
}

export default function Onboarding({ user, onComplete }: OnboardingProps) {
  const [selectedGoal, setSelectedGoal] = useState('DAILY LECTURES');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const goals = [
    {
      id: 'EXAM PREP',
      label: 'Exam Prep',
      icon: Calendar,
      description: 'Strict blocking modes to survive cram sessions and midterms.',
    },
    {
      id: 'RESEARCH WRITING',
      label: 'Research Writing',
      icon: BookOpen,
      description: 'Long-term stamina focused work to assemble bibliographies and drafts.',
    },
    {
      id: 'DAILY LECTURES',
      label: 'Daily Lectures',
      icon: GraduationCap,
      description: 'Medium duration sessions to coordinate notes and digest lectures.',
    },
    {
      id: 'PERSONAL PROJECTS',
      label: 'Personal Projects',
      icon: Rocket,
      description: 'Moderate levels of blockers to launch side hustles and code.',
    },
  ];

  const handleContinue = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      onComplete(selectedGoal);
      setIsSubmitting(false);
    }, 700);
  };

  return (
    <div className="w-full flex flex-col min-h-[calc(100vh-64px)] justify-center px-4 py-8" id="onboarding-screen">
      {/* Step Header */}
      <div className="w-full max-w-5xl mx-auto flex justify-between items-center pb-4 mb-6 border-b border-outline-variant">
        <span className="font-extrabold text-primary text-xl tracking-tight select-none">
          AntiDopamine
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-outline uppercase font-mono">Step 2 of 2</span>
        </div>
      </div>

      {/* Progress Line */}
      <div className="w-full h-1 bg-surface-container mb-8 max-w-5xl mx-auto">
        <div className="h-full bg-primary" style={{ width: '100%' }}></div>
      </div>

      <main className="max-w-5xl w-full mx-auto flex flex-col md:flex-row gap-8 lg:gap-12 items-center">
        {/* Left Bento: Visual aesthetic details as represented in Onboarding 2/2 design */}
        <div className="hidden md:grid grid-cols-2 gap-4 w-1/2 aspect-square max-w-[420px]" id="bento-box-left">
          <div className="bg-primary p-6 flex flex-col justify-end text-white relative">
            <BookOpen size={48} className="stroke-[1.5] text-secondary-container" />
            <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-[#799dd6]">
              Library Focus
            </p>
          </div>
          <div className="bg-surface-container-high overflow-hidden relative">
            <img
              alt="Academic setting"
              className="absolute inset-0 w-full h-full object-cover grayscale mix-blend-multiply opacity-80"
              src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=350&auto=format&fit=crop"
            />
          </div>
          <div className="col-span-2 border border-outline-variant p-5 flex items-center gap-3 bg-white">
            <Award size={20} className="text-primary animate-bounce" />
            <p className="font-bold text-xs text-primary uppercase tracking-widest font-mono text-left">
              Cognitive Clarity Guaranteed
            </p>
          </div>
        </div>

        {/* Right Tab: Interactive Cards and Controls */}
        <div className="w-full md:w-1/2 flex flex-col space-y-6">
          <div className="space-y-2 text-left">
            <h2 className="text-2xl md:text-3xl font-extrabold text-primary tracking-tight leading-none">
              What is your primary focus goal?
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              We'll tailor your blocking intensity and focus sessions based on your current academic priority.
            </p>
          </div>

          {/* Goal Option List */}
          <div className="grid grid-cols-1 gap-3" id="goals-card-list">
            {goals.map((g) => {
              const Icon = g.icon;
              const isSelected = selectedGoal === g.id;

              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGoal(g.id)}
                  className={`w-full group text-left border p-4 flex gap-4 transition-all duration-150 relative cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-surface-container-low shadow-[4px_4px_0px_0px_var(--shadow-color)]'
                      : 'border-outline-variant bg-white hover:border-primary hover:bg-surface-container-lowest'
                  }`}
                  id={`goal-option-${g.id.toLowerCase().replace('_', '-')}`}
                >
                  <div className={`p-2 h-max border ${
                    isSelected ? 'bg-primary text-white border-primary' : 'bg-surface-container text-primary border-outline-variant'
                  }`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex-grow select-none">
                    <h3 className="font-bold text-sm text-primary uppercase font-mono">
                      {g.label}
                    </h3>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      {g.description}
                    </p>
                  </div>
                  {isSelected && (
                    <div className="absolute top-4 right-4 text-primary">
                      <CheckCircle size={18} className="fill-primary text-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Submit Action Block */}
          <div className="pt-4 text-left">
            <button
              onClick={handleContinue}
              disabled={isSubmitting}
              className="w-full shiny-button uppercase py-4 font-extrabold text-xs tracking-widest cursor-pointer hover:bg-primary-container disabled:opacity-50"
            >
              {isSubmitting ? 'Personalizing Experience...' : 'CONTINUE'}
            </button>
            <p className="text-center text-[11px] text-outline font-medium mt-3 uppercase tracking-wider">
              You can change your primary focus at any time in settings.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
