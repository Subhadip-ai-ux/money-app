import { useState } from 'react';
import { Plus, ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import type {
  DailyCommissionPoint,
  LedgerEntryType,
  Operator,
  Retailer,
  WalletLedgerEntry,
} from '../types';
import {
  formatCurrency,
  formatDecimalCurrency,
  formatRelativeTime,
} from '../utils/rechargeLogic';
import { BrandBadge } from './BrandBadge';

interface CommissionHubProps {
  retailer: Retailer;
  operators: Operator[];
  ledger: WalletLedgerEntry[];
  weeklyTrend: DailyCommissionPoint[];
  onAddMoney: () => void;
}

type LedgerFilter = 'all' | 'recharge' | 'commission' | 'add_money';

const FILTER_OPTIONS: { id: LedgerFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'recharge', label: 'Recharges' },
  { id: 'commission', label: 'Commissions' },
  { id: 'add_money', label: 'Add Money' },
];

export function CommissionHub({
  retailer,
  operators,
  ledger,
  weeklyTrend,
  onAddMoney,
}: CommissionHubProps) {
  const [filter, setFilter] = useState<LedgerFilter>('all');

  const maxAmount = Math.max(...weeklyTrend.map((d) => d.amount), 1);
  const filteredLedger = ledger.filter((entry) => {
    if (filter === 'all') return true;
    return entry.type === filter;
  });

  const getTypeLabel = (type: LedgerEntryType) => {
    switch (type) {
      case 'recharge':
        return 'Recharge';
      case 'commission':
        return 'Commission';
      case 'add_money':
        return 'Wallet Load';
      case 'refund':
        return 'Refund';
      case 'admin_adjust':
        return 'Admin Adjustment';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Commission &amp; Wallet
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live operator margins, earnings summary, and ledger history
          </p>
        </div>
        <button
          type="button"
          onClick={onAddMoney}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-emerald-500 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Money
        </button>
      </div>

      {/* Summary Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl bg-[#1E1B4B] p-5 text-white">
          <p className="flex items-center gap-2 text-xs font-medium text-indigo-200">
            <Wallet className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Available Balance
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
            {formatDecimalCurrency(retailer.walletBalance)}
          </p>
          <p className="mt-1 text-[11px] text-indigo-200/80">
            Ready for instant recharges
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Commission
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{formatDecimalCurrency(retailer.commissionEarnedToday)}
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{
                width: `${Math.min(100, Math.round((retailer.commissionEarnedToday / 600) * 100))}%`,
              }}
            />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Daily target ₹600
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Monthly Commission
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            +{formatCurrency(retailer.commissionEarnedMonth)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Auto-credited per transaction
          </p>
        </div>
      </div>

      {/* Two Column Bento: Chart + Margin Slabs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mini 7-Day Commission Chart */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                7-Day Commission Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily margin earned in INR
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatCurrency(weeklyTrend.reduce((s, d) => s + d.amount, 0))}
            </span>
          </div>

          <div
            className="mt-6 flex h-44 items-end justify-between gap-2"
            role="img"
            aria-label="Bar chart showing daily commission earnings over the last 7 days"
          >
            {weeklyTrend.map((point) => {
              const heightPct = Math.max(12, Math.round((point.amount / maxAmount) * 100));
              return (
                <div
                  key={point.day}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    ₹{point.amount}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[30px] rounded-t-xl bg-[#1E1B4B] transition-all hover:bg-emerald-500 dark:bg-emerald-500/80 dark:hover:bg-emerald-400"
                      style={{ height: `${heightPct}%` }}
                      title={`${point.day}: ₹${point.amount} commission on ₹${point.volume} volume`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {point.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Operator Margin Slab Table */}
        <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Operator-Wise Margin Slabs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updated live whenever Admin modifies operator commissions
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">Operator</th>
                  <th className="pb-2.5 font-semibold">Category</th>
                  <th className="pb-2.5 text-right font-semibold">Margin %</th>
                  <th className="pb-2.5 text-right font-semibold">On ₹1,000</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {operators.map((op) => (
                  <tr
                    key={op.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2.5">
                        <BrandBadge operator={op} size="sm" />
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {op.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400">
                      {op.services.map((s) => s.toUpperCase()).join(' / ')}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {op.commissionRate.toFixed(1)}%
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      +{formatDecimalCurrency((1000 * op.commissionRate) / 100)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Wallet Ledger */}
      <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Wallet Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every credit, debit, recharge deduction, and instant cashback
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter wallet ledger">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`inline-flex min-h-[34px] items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          {filteredLedger.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No ledger entries match this filter yet.
            </p>
          ) : (
            filteredLedger.map((entry) => {
              const isCredit = entry.direction === 'credit';
              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 py-3.5"
                >
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      isCredit
                        ? 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                    aria-hidden="true"
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="h-4.5 w-4.5" />
                    ) : (
                      <ArrowUpRight className="h-4.5 w-4.5" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {entry.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {entry.subtitle} · {getTypeLabel(entry.type)} ·{' '}
                      <span className="font-mono tabular-nums">{entry.referenceId}</span>
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isCredit
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatDecimalCurrency(entry.amount)}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      Bal {formatCurrency(entry.balanceAfter)} · {formatRelativeTime(entry.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
