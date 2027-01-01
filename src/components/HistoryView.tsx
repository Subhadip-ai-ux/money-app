import { useState } from 'react';
import { Search, ReceiptText, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { Operator, Transaction, TransactionStatus } from '../types';
import {
  formatDecimalCurrency,
  formatRelativeTime,
} from '../utils/rechargeLogic';
import { BrandBadge } from './BrandBadge';

interface HistoryViewProps {
  transactions: Transaction[];
  operators: Operator[];
  onOpenReceipt: (txn: Transaction) => void;
}

const STATUS_FILTERS: { id: TransactionStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'success', label: 'Success' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export function HistoryView({
  transactions,
  operators,
  onOpenReceipt,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TransactionStatus | 'all'>('all');

  const filtered = transactions.filter((txn) => {
    if (statusFilter !== 'all' && txn.status !== statusFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      txn.id.toLowerCase().includes(q) ||
      txn.subscriberId.toLowerCase().includes(q) ||
      txn.operatorName.toLowerCase().includes(q) ||
      txn.planLabel.toLowerCase().includes(q)
    );
  });

  const renderStatus = (status: TransactionStatus) => {
    if (status === 'success') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Success
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Failed
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Recharge History
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tap any transaction to view, download, or share its WhatsApp receipt
        </p>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search number, operator, or TXN ID"
              aria-label="Search transaction history"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700/80 dark:bg-[#0D1220] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((sf) => {
              const active = statusFilter === sf.id;
              return (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => setStatusFilter(sf.id)}
                  className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {sf.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <ReceiptText className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                No transactions found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try adjusting your search query or status filter.
              </p>
            </div>
          ) : (
            filtered.map((txn) => {
              const op = operators.find((o) => o.id === txn.operatorId);
              return (
                <button
                  key={txn.id}
                  type="button"
                  onClick={() => onOpenReceipt(txn)}
                  className="flex min-h-[68px] w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] dark:hover:bg-slate-800/40"
                >
                  <BrandBadge operator={op} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {txn.subscriberId}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {txn.operatorName} · {txn.service.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {txn.planLabel} · <span className="font-mono tabular-nums">{txn.id}</span> ·{' '}
                      {formatRelativeTime(txn.createdAt)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatDecimalCurrency(txn.amount)}
                    </p>
                    <div className="mt-0.5 flex items-center justify-end gap-2">
                      {txn.status === 'success' && (
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{formatDecimalCurrency(txn.commissionAmount)}
                        </span>
                      )}
                      {renderStatus(txn.status)}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
