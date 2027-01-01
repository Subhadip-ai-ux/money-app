import { Home, Clock, Wallet, UserRound } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'commission', label: 'Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 md:hidden">
      <nav
        aria-label="Primary mobile navigation"
        className="pointer-events-auto grid w-full max-w-sm grid-cols-4 items-center rounded-full border border-slate-200/80 bg-white/92 p-1.5 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.28)] backdrop-blur-md dark:border-slate-700/70 dark:bg-[#131829]/92"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-semibold transition-all ${
                active
                  ? 'bg-[#1E1B4B] text-white shadow-sm dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
