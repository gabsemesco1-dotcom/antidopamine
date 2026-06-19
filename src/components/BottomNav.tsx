import { Timer, Ban, BarChart3 } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  disabled?: boolean;
}

export default function BottomNav({ activeTab, onNavigate, disabled = false }: BottomNavProps) {
  const items = [
    { id: 'focus', label: 'Focus', icon: Timer },
    { id: 'blocker', label: 'Blocker', icon: Ban },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full z-40 bg-background border-t border-outline-variant flex justify-around items-center h-16 shadow-lg">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            disabled={disabled}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center p-2 flex-grow h-full space-y-1 select-none transition-all cursor-pointer ${
              isActive
                ? 'bg-primary text-white border-b-4 border-secondary'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
            } disabled:opacity-30 disabled:cursor-not-allowed`}
            id={`nav-btn-${item.id}`}
          >
            <Icon size={20} className={isActive ? "stroke-[2.5]" : "stroke-[2]"} />
            <span className="text-[11px] font-bold uppercase tracking-wider">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
