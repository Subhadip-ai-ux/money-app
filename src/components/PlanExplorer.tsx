import { useState } from 'react';
import {
  Search,
  Scale,
  X,
  Tv,
  Sparkles,
  Check,
  ArrowRight,
} from 'lucide-react';
import type {
  Operator,
  PlanCategory,
  RechargePlan,
  ServiceType,
} from '../types';
import {
  calculateCommission,
  filterPlans,
  formatCurrency,
  formatDecimalCurrency,
} from '../utils/rechargeLogic';

interface PlanExplorerProps {
  service: ServiceType;
  operator: Operator | undefined;
  plans: RechargePlan[];
  onSelectPlan: (plan: RechargePlan) => void;
  onCustomAmountSubmit: (amount: number, label: string) => void;
}

const CATEGORIES: PlanCategory[] = [
  'Popular',
  'Unlimited 5G',
  'Data Booster',
  'Cricket Pack',
  'Annual',
];

export function PlanExplorer({
  service,
  operator,
  plans,
  onSelectPlan,
  onCustomAmountSubmit,
}: PlanExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<PlanCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [compareMode, setCompareMode] = useState(false);
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [customAmount, setCustomAmount] = useState('');
  const [showCompareModal, setShowCompareModal] = useState(false);

  const commissionRate = operator?.commissionRate ?? 2.0;

  const visiblePlans = filterPlans(
    plans,
    service,
    operator?.id ?? '',
    service === 'prepaid' ? selectedCategory : 'All',
    searchQuery
  );

  const comparedPlans = comparedIds
    .map((id) => plans.find((p) => p.id === id))
    .filter((p): p is RechargePlan => Boolean(p));

  const toggleComparePlan = (planId: string) => {
    setComparedIds((prev) => {
      if (prev.includes(planId)) return prev.filter((id) => id !== planId);
      if (prev.length >= 2) return [prev[1], planId];
      return [...prev, planId];
    });
  };

  const handleCustomPay = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(customAmount);
    if (!Number.isFinite(numeric) || numeric < 10 || numeric > 50000) return;
    const labelMap: Record<ServiceType, string> = {
      prepaid: 'Custom Prepaid Recharge',
      postpaid: 'Postpaid Bill Payment',
      dth: 'Custom DTH Top-up',
      fastag: 'FASTag Wallet Top-up',
    };
    onCustomAmountSubmit(numeric, `${formatCurrency(numeric)} · ${labelMap[service]}`);
  };

  const customNumeric = Number(customAmount);
  const customValid =
    Number.isFinite(customNumeric) && customNumeric >= 10 && customNumeric <= 50000;
  const customCommission = customValid
    ? calculateCommission(customNumeric, commissionRate)
    : 0;

  return (
    <section
      aria-label="Plan Explorer"
      className="space-y-4 rounded-3xl bg-white p-5 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {service === 'postpaid'
              ? 'Bill Payment Amount'
              : service === 'fastag'
                ? 'FASTag Top-up'
                : service === 'dth'
                  ? 'DTH Packs & Custom Top-up'
                  : 'Explore Plans'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {operator?.name ?? 'Select Operator'} ·{' '}
            <span className="mr-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {commissionRate}%
            </span>
            retailer margin
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCompareMode((prev) => !prev);
            if (compareMode) {
              setComparedIds([]);
              setShowCompareModal(false);
            }
          }}
          aria-pressed={compareMode}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] whitespace-nowrap shrink-0 ${
            compareMode
              ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Compare 2 Plans
        </button>
      </div>

      {/* Custom Amount Box for Postpaid, DTH, FASTag (or optional custom prepaid) */}
      {service !== 'prepaid' && (
        <form
          onSubmit={handleCustomPay}
          className="flex flex-col gap-3 rounded-2xl bg-[#F8FAFC] p-4 dark:bg-[#0D1220] sm:flex-row sm:items-center"
        >
          <div className="min-w-0 flex-1">
            <label
              htmlFor="custom-recharge-amount"
              className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Enter custom amount (₹10 – ₹50,000)
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-bold text-slate-400">₹</span>
              <input
                id="custom-recharge-amount"
                type="number"
                min={10}
                max={50000}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder={service === 'fastag' ? '1000' : '499'}
                className="w-full bg-transparent font-mono text-xl font-bold tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>
            {customValid && (
              <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                Instant margin: +{formatDecimalCurrency(customCommission)} ({commissionRate}%)
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={!customValid}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#1E1B4B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2668] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 whitespace-nowrap shrink-0"
          >
            Proceed
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      )}

      {/* Search & Category Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by price, data, validity, or OTT perk"
            aria-label="Search recharge plans"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700/80 dark:bg-[#0D1220] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
          />
        </div>

        {service === 'prepaid' && (
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {(['All', ...CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] whitespace-nowrap ${
                    active
                      ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Compare Bar */}
      {compareMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-indigo-50 px-4 py-3 text-xs dark:bg-indigo-950/60">
          <p className="font-medium text-[#1E1B4B] dark:text-indigo-200">
            {comparedPlans.length === 0
              ? 'Select any 2 plans below to compare side-by-side.'
              : comparedPlans.length === 1
                ? `Selected ₹${comparedPlans[0].price}. Pick 1 more plan to compare.`
                : `Ready to compare ₹${comparedPlans[0].price} vs ₹${comparedPlans[1].price}.`}
          </p>
          <div className="flex items-center gap-2">
            {comparedPlans.length === 2 && (
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="inline-flex min-h-[34px] items-center rounded-full bg-[#1E1B4B] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#2b276a] dark:bg-emerald-500 dark:text-slate-950"
              >
                View Comparison
              </button>
            )}
            <button
              type="button"
              onClick={() => setComparedIds([])}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Bento Plan Grid */}
      {visiblePlans.length === 0 ? (
        <div className="rounded-2xl bg-[#F8FAFC] px-6 py-10 text-center dark:bg-[#0D1220]">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No matching plans found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try switching categories or clearing your search filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-3 inline-flex min-h-[36px] items-center rounded-full bg-[#1E1B4B] px-4 py-1.5 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-slate-950"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {visiblePlans.map((plan) => {
            const comm = calculateCommission(plan.price, commissionRate);
            const isCompared = comparedIds.includes(plan.id);
            return (
              <div
                key={plan.id}
                className={`group flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-all ${
                  isCompared
                    ? 'border-[#1E1B4B] bg-indigo-50/40 ring-2 ring-[#1E1B4B]/15 dark:border-emerald-400 dark:bg-emerald-500/10'
                    : 'border-slate-200/80 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-[#0D1220] dark:hover:border-slate-700 dark:hover:bg-[#111729]'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Price + Commission text */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(plan.price)}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {plan.validity} · {plan.category}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{formatDecimalCurrency(comm)} comm.
                    </span>
                  </div>

                  {/* Specs Line */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <span>{plan.data}</span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span>{plan.calls}</span>
                    {plan.sms !== '—' && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{plan.sms}</span>
                      </>
                    )}
                  </div>

                  {/* Perks (clean unboxed metadata) */}
                  {plan.perks.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {service === 'dth' ? (
                        <Tv className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                      )}
                      <span className="truncate">{plan.perks.join(' · ')}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  {compareMode ? (
                    <button
                      type="button"
                      onClick={() => toggleComparePlan(plan.id)}
                      className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                        isCompared
                          ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700'
                      }`}
                    >
                      {isCompared && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {isCompared ? 'Selected for Compare' : 'Select to Compare'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectPlan(plan)}
                      aria-label={`Select ${formatCurrency(plan.price)} plan, ${plan.data}, ${plan.validity}`}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1E1B4B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2b276a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                    >
                      Recharge {formatCurrency(plan.price)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Compare Modal */}
      {showCompareModal && comparedPlans.length === 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare two recharge plans"
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="animate-sheet-up w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#131829] dark:ring-1 dark:ring-slate-800">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Plan Comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compare value per day and instant retailer margin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                aria-label="Close comparison"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              {comparedPlans.map((plan) => {
                const comm = calculateCommission(plan.price, commissionRate);
                const perDay = plan.price / Math.max(1, plan.validityDays);
                return (
                  <div
                    key={plan.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl bg-[#F8FAFC] p-4 dark:bg-[#0D1220]"
                  >
                    <div className="space-y-2.5">
                      <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(plan.price)}
                      </p>
                      <dl className="space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">Validity</dt>
                          <dd className="font-semibold text-slate-900 dark:text-white">{plan.validity}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">Cost/day</dt>
                          <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatDecimalCurrency(perDay)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">Data</dt>
                          <dd className="text-right font-semibold text-slate-900 dark:text-white">{plan.data}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">Commission</dt>
                          <dd className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            +{formatDecimalCurrency(comm)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 dark:text-slate-400">Perks</dt>
                          <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                            {plan.perks.join(' · ') || 'Standard'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowCompareModal(false);
                        setCompareMode(false);
                        setComparedIds([]);
                        onSelectPlan(plan);
                      }}
                      className="min-h-[42px] w-full rounded-full bg-[#1E1B4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2b276a] dark:bg-emerald-500 dark:text-slate-950"
                    >
                      Pick {formatCurrency(plan.price)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
