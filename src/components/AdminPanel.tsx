import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Lock,
  LogOut,
  Search,
  Save,
  ShieldCheck,
  TrendingUp,
  Users,
  IndianRupee,
  Activity,
  Ban,
  CheckCircle2,
  Plus,
  Minus,
  RotateCcw,
} from 'lucide-react';
import type { Operator, Retailer, Transaction } from '../types';
import {
  computeAdminKpis,
  formatCurrency,
  formatDecimalCurrency,
  formatRelativeTime,
} from '../utils/rechargeLogic';
import { BrandBadge } from './BrandBadge';

interface AdminPanelProps {
  adminToken: string | null;
  operators: Operator[];
  retailers: Retailer[];
  transactions: Transaction[];
  onAuthenticated: (token: string) => void;
  onLogout: () => void;
  onClose: () => void;
  onUpdateCommission: (operatorId: string, newRate: number) => void;
  onToggleRetailerStatus: (retailerId: string) => void;
  onAdjustRetailerBalance: (
    retailerId: string,
    delta: number,
    note: string
  ) => void;
  onOverrideTransactionStatus: (
    txnId: string,
    status: 'success' | 'failed'
  ) => void;
}

type AdminSection = 'commissions' | 'retailers' | 'transactions';

export function AdminPanel({
  adminToken,
  operators,
  retailers,
  transactions,
  onAuthenticated,
  onLogout,
  onClose,
  onUpdateCommission,
  onToggleRetailerStatus,
  onAdjustRetailerBalance,
  onOverrideTransactionStatus,
}: AdminPanelProps) {
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'setup-required' | 'login' | 'server-unavailable'
  >('loading');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [section, setSection] = useState<AdminSection>('commissions');
  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});
  const [txnSearch, setTxnSearch] = useState('');
  const [adjustTarget, setAdjustTarget] = useState<{
    retailer: Retailer;
    mode: 'add' | 'deduct';
  } | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const op of operators) {
      initial[op.id] = String(op.commissionRate);
    }
    setRateDrafts(initial);
  }, [operators]);

  useEffect(() => {
    if (adminToken) return;
    let active = true;
    fetch('/api/admin/status')
      .then(async (res) => {
        if (!res.ok) throw new Error('API unavailable');
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Static host detected');
        }
        return (await res.json()) as { configured?: boolean };
      })
      .then((data) => {
        if (!active) return;
        setAuthStatus(data.configured ? 'login' : 'setup-required');
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus('server-unavailable');
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not configure admin password.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token);
    } catch {
      setAuthError('Unable to reach server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password) {
      setAuthError('Enter your admin password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Incorrect admin password.');
        return;
      }
      setPassword('');
      onAuthenticated(data.token);
    } catch {
      setAuthError('Unable to reach server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const amt = Number(adjustAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const delta = adjustTarget.mode === 'add' ? amt : -amt;
    onAdjustRetailerBalance(
      adjustTarget.retailer.id,
      delta,
      adjustNote.trim() ||
        (adjustTarget.mode === 'add' ? 'Admin Wallet Credit' : 'Admin Wallet Deduction')
    );
    setAdjustTarget(null);
    setAdjustAmount('');
    setAdjustNote('');
  };

  // Unauthenticated View: Sleek Admin Auth Gate
  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md py-6 sm:py-12">
        <button
          type="button"
          onClick={onClose}
          className="mb-4 inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to PayMint
        </button>

        <div className="rounded-3xl bg-white p-7 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.2)] dark:bg-[#131829] dark:ring-1 dark:ring-slate-800">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E1B4B] text-emerald-400">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {authStatus === 'setup-required' ? 'Set Up Admin Password' : 'Admin Control Login'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {authStatus === 'setup-required'
              ? 'First-run security setup. Create an admin password to protect commission slabs, retailer wallets, and transaction overrides. It is hashed securely on the server.'
              : 'Sign in with your administrator password to manage operator commissions, retailers, and live transactions.'}
          </p>

          {authStatus === 'loading' ? (
            <div className="mt-6 h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ) : authStatus === 'server-unavailable' ? (
            <div className="mt-6 space-y-4 rounded-2xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              <p className="font-semibold">
                Admin authentication server is not active on this host.
              </p>
              <p>
                Static hosts like GitHub Pages only serve the frontend build. Run the full PayMint app with a Node.js backend (such as AI Studio, Render, or Railway) to enable password-protected Admin sign-in.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] w-full rounded-full bg-[#1E1B4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2a2668] dark:bg-emerald-500 dark:text-slate-950"
              >
                Return to Retailer Dashboard
              </button>
            </div>
          ) : authStatus === 'setup-required' ? (
            <form onSubmit={handleSetup} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-setup-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  New Admin Password
                </label>
                <input
                  id="admin-setup-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-setup-confirm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-setup-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
                  autoComplete="new-password"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-full bg-[#1E1B4B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2668] disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950"
              >
                {submitting ? 'Securing...' : 'Save & Open Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-login-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Admin Password
                </label>
                <input
                  id="admin-login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
                  autoComplete="current-password"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-full bg-[#1E1B4B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2668] disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950"
              >
                {submitting ? 'Verifying...' : 'Sign In to Admin Panel'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Authenticated Admin Control Dashboard
  const kpis = computeAdminKpis(transactions, retailers);
  const filteredTransactions = transactions.filter((txn) => {
    if (!txnSearch.trim()) return true;
    const q = txnSearch.trim().toLowerCase();
    return (
      txn.id.toLowerCase().includes(q) ||
      txn.subscriberId.toLowerCase().includes(q) ||
      txn.operatorName.toLowerCase().includes(q) ||
      txn.retailerName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Retailer Dashboard"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 dark:bg-[#131829] dark:text-slate-200 dark:ring-1 dark:ring-slate-800"
          >
            <ArrowLeft className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Admin Control Panel
              <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time operator margins, retailer wallets, and transaction monitor
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl bg-[#1E1B4B] p-5 text-white">
          <p className="flex items-center gap-2 text-xs font-medium text-indigo-200">
            <TrendingUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Total Recharge Volume
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
            {formatCurrency(kpis.totalVolume)}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Users className="h-4 w-4 text-[#1E1B4B] dark:text-indigo-300" aria-hidden="true" />
            Active Retailers
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {kpis.activeRetailers}{' '}
            <span className="text-sm font-medium text-slate-400">
              / {kpis.totalRetailers}
            </span>
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <IndianRupee className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Commission Paid
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatDecimalCurrency(kpis.totalCommissionPaid)}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Activity className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Txn Breakdown
          </p>
          <div className="mt-2.5 flex items-center gap-3 font-mono text-sm font-bold tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">
              {kpis.successCount} OK
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              {kpis.pendingCount} PND
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              {kpis.failedCount} FLD
            </span>
          </div>
        </div>
      </div>

      {/* Section Switcher */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-slate-200/70 p-1.5 dark:bg-slate-800/80">
        {(
          [
            { id: 'commissions', label: 'Operator Commissions' },
            { id: 'retailers', label: 'Retailer Management' },
            { id: 'transactions', label: 'Live Transactions' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              section === tab.id
                ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Operator Commission Manager */}
      {section === 'commissions' && (
        <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Operator Commission Manager
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit percentage margins below — changes apply instantly across plan cards and checkout
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {operators.map((op) => {
              const draft = rateDrafts[op.id] ?? String(op.commissionRate);
              const parsed = Number(draft);
              const isValid = Number.isFinite(parsed) && parsed >= 0 && parsed <= 25;
              const isDirty = isValid && parsed !== op.commissionRate;

              return (
                <div
                  key={op.id}
                  className="flex flex-col gap-3 rounded-2xl bg-[#F8FAFC] p-4 dark:bg-[#0D1220]"
                >
                  <div className="flex items-center gap-3">
                    <BrandBadge operator={op} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {op.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {op.services.map((s) => s.toUpperCase()).join(' / ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={25}
                        value={draft}
                        aria-label={`${op.name} commission percentage`}
                        onChange={(e) =>
                          setRateDrafts((prev) => ({
                            ...prev,
                            [op.id]: e.target.value,
                          }))
                        }
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 pr-7 font-mono text-sm font-bold tabular-nums text-slate-900 focus:border-[#1E1B4B] focus:outline-none dark:border-slate-700 dark:bg-[#131829] dark:text-white"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                        %
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!isDirty}
                      onClick={() => onUpdateCommission(op.id, parsed)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#2a2668] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-emerald-500 dark:text-slate-950"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Retailer Management Table */}
      {section === 'retailers' && (
        <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Retailer Accounts &amp; Wallet Loads
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Approve or block accounts and credit or deduct wallet balances manually
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-3 font-semibold">Retailer</th>
                  <th className="pb-3 font-semibold">City · Phone</th>
                  <th className="pb-3 text-right font-semibold">Wallet Balance</th>
                  <th className="pb-3 font-semibold text-center">Status</th>
                  <th className="pb-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {retailers.map((ret) => (
                  <tr key={ret.id}>
                    <td className="py-3.5 pr-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {ret.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ret.shopName} · <span className="font-mono">{ret.id}</span>
                      </p>
                    </td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">
                      {ret.city} · <span className="font-mono tabular-nums">{ret.phone}</span>
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatDecimalCurrency(ret.walletBalance)}
                    </td>
                    <td className="py-3.5 text-center">
                      <span
                        className={`font-semibold ${
                          ret.status === 'active'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {ret.status === 'active' ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAdjustTarget({ retailer: ret, mode: 'add' })}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdjustTarget({ retailer: ret, mode: 'deduct' })}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                          Deduct
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleRetailerStatus(ret.id)}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                            ret.status === 'active'
                              ? 'bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-[#1E1B4B] text-white hover:bg-[#2a2668] dark:bg-emerald-500 dark:text-slate-950'
                          }`}
                        >
                          {ret.status === 'active' ? (
                            <>
                              <Ban className="h-3 w-3" aria-hidden="true" />
                              Block
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Approve
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live Transaction Monitor */}
      {section === 'transactions' && (
        <section className="rounded-3xl bg-white p-5 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Live Transaction Monitor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Override pending/failed recharge statuses or issue instant refunds
              </p>
            </div>
            <div className="relative sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={txnSearch}
                onChange={(e) => setTxnSearch(e.target.value)}
                placeholder="Search TXN ID, number, retailer"
                aria-label="Search live transactions"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 text-xs text-slate-900 focus:border-[#1E1B4B] focus:outline-none dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-3 font-semibold">TXN ID</th>
                  <th className="pb-3 font-semibold">Subscriber / Operator</th>
                  <th className="pb-3 font-semibold">Retailer</th>
                  <th className="pb-3 text-right font-semibold">Amount</th>
                  <th className="pb-3 text-center font-semibold">Status</th>
                  <th className="pb-3 text-right font-semibold">Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredTransactions.map((txn) => (
                  <tr key={txn.id}>
                    <td className="py-3 pr-2">
                      <p className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {txn.id}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(txn.createdAt)}
                      </p>
                    </td>
                    <td className="py-3 pr-2">
                      <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {txn.subscriberId}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {txn.operatorName} · {txn.service.toUpperCase()}
                      </p>
                    </td>
                    <td className="py-3 pr-2 text-slate-700 dark:text-slate-200">
                      {txn.retailerName}
                    </td>
                    <td className="py-3 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatDecimalCurrency(txn.amount)}
                    </td>
                    <td className="py-3 text-center">
                      <span
                        className={`font-semibold capitalize ${
                          txn.status === 'success'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : txn.status === 'pending'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {txn.status !== 'success' && (
                          <button
                            type="button"
                            onClick={() => onOverrideTransactionStatus(txn.id, 'success')}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Mark Success
                          </button>
                        )}
                        {txn.status !== 'failed' && (
                          <button
                            type="button"
                            onClick={() => onOverrideTransactionStatus(txn.id, 'failed')}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-rose-500/12 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:bg-rose-500/20 dark:text-rose-300"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Refund Failed
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Manual Balance Adjustment Modal */}
      {adjustTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adjust retailer wallet balance"
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleAdjustSubmit}
            className="animate-sheet-up w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#131829] dark:ring-1 dark:ring-slate-800"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {adjustTarget.mode === 'add' ? 'Add Wallet Balance' : 'Deduct Wallet Balance'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {adjustTarget.retailer.name} · Current{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {formatDecimalCurrency(adjustTarget.retailer.walletBalance)}
                </span>
              </p>
            </div>

            <div>
              <label
                htmlFor="admin-adjust-amount"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Amount (₹)
              </label>
              <input
                id="admin-adjust-amount"
                type="number"
                min={1}
                step="0.01"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="1000"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 font-mono text-base font-bold tabular-nums text-slate-900 focus:border-[#1E1B4B] focus:outline-none dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="admin-adjust-note"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Remark / Reference
              </label>
              <input
                id="admin-adjust-note"
                type="text"
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="e.g. NEFT Wallet Load Request #412"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none dark:border-slate-700 dark:bg-[#0D1220] dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="min-h-[42px] rounded-full bg-slate-100 px-4 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`min-h-[42px] rounded-full px-5 text-xs font-semibold text-white ${
                  adjustTarget.mode === 'add'
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirm {adjustTarget.mode === 'add' ? 'Credit' : 'Deduction'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
