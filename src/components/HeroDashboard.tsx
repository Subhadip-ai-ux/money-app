import { Plus, ArrowUpRight, RotateCw } from 'lucide-react';
import type { Operator, QuickRepeatItem, Retailer } from '../types';
import { formatCurrency, formatDecimalCurrency } from '../utils/rechargeLogic';
import { BrandBadge } from './BrandBadge';
import walletSurfaceImg from '../assets/images/indigo_wallet_surface_1797858973726.jpg';

interface HeroDashboardProps {
  retailer: Retailer;
  operators: Operator[];
  quickRepeat: QuickRepeatItem[];
  onAddMoney: () => void;
  onQuickRepeatSelect: (item: QuickRepeatItem) => void;
  onOpenCommission: () => void;
}

const WALLET_SURFACE = walletSurfaceImg;

export function HeroDashboard({
  retailer,
  operators,
  quickRepeat,
  onAddMoney,
  onQuickRepeatSelect,
  onOpenCommission,
}: HeroDashboardProps) {
  const firstName = retailer.name.split(' ')[0];

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <section aria-label="Dashboard Overview" className="space-y-5">
      {/* Greeting Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {retailer.shopName} · {retailer.city}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-[28px]">
            {greeting}, {firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenCommission}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-emerald-500/12 px-4 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 whitespace-nowrap shrink-0"
        >
          <span>Today&apos;s Commission</span>
          <span className="font-mono font-bold tabular-nums">
            +{formatDecimalCurrency(retailer.commissionEarnedToday)}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Wallet Balance Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1E1B4B] p-6 text-white shadow-[0_18px_40px_-18px_rgba(30,27,75,0.55)] sm:p-7">
        <img
          src={WALLET_SURFACE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1E1B4B]/70 via-[#1E1B4B]/55 to-[#0F172A]/85"
        />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-wide text-indigo-200/90">
              Retailer Wallet Balance
            </p>
            <div className="font-mono text-3xl font-bold tracking-tight tabular-nums text-white sm:text-4xl">
              {formatDecimalCurrency(retailer.walletBalance)}
            </div>
            <p className="text-xs text-indigo-200/80">
              This month earned{' '}
              <span className="font-mono font-semibold tabular-nums text-emerald-300">
                +{formatCurrency(retailer.commissionEarnedMonth)}
              </span>{' '}
              · Instant settlement enabled
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onAddMoney}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Money
            </button>
          </div>
        </div>
      </div>

      {/* Quick Repeat Horizontal Carousel */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quick Repeat
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            One-tap recent recharges
          </span>
        </div>

        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
          {quickRepeat.map((item) => {
            const operator = operators.find((o) => o.id === item.operatorId);
            const pct = Math.max(
              8,
              Math.min(100, Math.round((item.daysLeft / Math.max(1, item.totalDays)) * 100))
            );
            const isExpiring = item.daysLeft <= 5;
            return (
              <div
                key={item.id}
                className="flex min-w-[238px] shrink-0 flex-col justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.12)] transition-transform hover:-translate-y-0.5 dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90"
              >
                <div className="flex items-center gap-3">
                  <BrandBadge operator={operator} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.label}
                    </p>
                    <p className="truncate font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {item.subscriberId} · {operator?.shortName}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span
                      className={
                        isExpiring
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {item.daysLeft} days left
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {item.service.toUpperCase()}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isExpiring ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickRepeatSelect(item)}
                  aria-label={`Quick recharge ${item.label} for ${formatCurrency(item.lastAmount)}`}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1E1B4B]/6 px-3 py-1.5 text-xs font-semibold text-[#1E1B4B] transition-colors hover:bg-[#1E1B4B] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-emerald-500 dark:hover:text-slate-950 whitespace-nowrap"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Repeat</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(item.lastAmount)}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
