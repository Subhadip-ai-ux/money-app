import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  INITIAL_LEDGER,
  INITIAL_OPERATORS,
  INITIAL_PLANS,
  INITIAL_QUICK_REPEAT,
  INITIAL_RECENT_CONTACTS,
  INITIAL_RETAILERS,
  INITIAL_TRANSACTIONS,
  WEEKLY_COMMISSION_TREND,
} from './data/seed';
import {
  checkFirebaseConnection,
  firebaseConfig,
  type FirebaseSyncStatus,
} from './lib/firebase';
import {
  loadLocalState,
  saveLocalState,
  syncLedgerToFirebase,
  syncOperatorToFirebase,
  syncRetailerToFirebase,
  syncTransactionToFirebase,
} from './lib/storage';
import type {
  AppTab,
  Operator,
  PaymentMethod,
  QuickRepeatItem,
  RecentContact,
  RechargePlan,
  Retailer,
  ServiceType,
  ToastItem,
  Transaction,
  WalletLedgerEntry,
} from './types';
import {
  calculateCheckoutSummary,
  detectOperatorAndCircle,
  formatCurrency,
  generateId,
  roundMoney,
  validateRechargeInput,
} from './utils/rechargeLogic';
import { HeroDashboard } from './components/HeroDashboard';
import { RechargeSwitcher } from './components/RechargeSwitcher';
import { PlanExplorer } from './components/PlanExplorer';
import { CommissionHub } from './components/CommissionHub';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';
import { CheckoutSheet, type CheckoutDraft } from './components/CheckoutSheet';
import { AddMoneyModal } from './components/AddMoneyModal';
import { BottomNav } from './components/BottomNav';
import { ToastContainer } from './components/ToastContainer';
import { DashboardSkeleton } from './components/Skeletons';

const ACTIVE_RETAILER_ID = 'ret-101';

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadLocalState<boolean>('theme', false)
  );

  // Core persisted app state
  const [operators, setOperators] = useState<Operator[]>(() =>
    loadLocalState<Operator[]>('operators', INITIAL_OPERATORS)
  );
  const [retailers, setRetailers] = useState<Retailer[]>(() =>
    loadLocalState<Retailer[]>('retailers', INITIAL_RETAILERS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadLocalState<Transaction[]>('transactions', INITIAL_TRANSACTIONS)
  );
  const [ledger, setLedger] = useState<WalletLedgerEntry[]>(() =>
    loadLocalState<WalletLedgerEntry[]>('ledger', INITIAL_LEDGER)
  );
  const [quickRepeat, setQuickRepeat] = useState<QuickRepeatItem[]>(INITIAL_QUICK_REPEAT);

  // Recharge composer state
  const [service, setService] = useState<ServiceType>('prepaid');
  const [subscriberId, setSubscriberId] = useState('9820411820');
  const [operatorId, setOperatorId] = useState('jio');
  const [circle, setCircle] = useState('Mumbai');
  const [detected, setDetected] = useState(true);
  const [validationError, setValidationError] = useState<string | undefined>();

  // Overlays
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Firebase status
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseSyncStatus>({
    connected: false,
    mode: 'local-fallback',
    projectId: firebaseConfig.projectId,
    message: 'Checking connection to Firebase project...',
    lastChecked: new Date().toISOString(),
  });
  const [checkingFirebase, setCheckingFirebase] = useState(false);

  const activeRetailer =
    retailers.find((r) => r.id === ACTIVE_RETAILER_ID) || retailers[0];
  const activeOperator = useMemo(
    () => operators.find((o) => o.id === operatorId) || operators[0],
    [operators, operatorId]
  );

  // Toast helper
  const pushToast = (message: string, tone: ToastItem['tone'] = 'info') => {
    const id = generateId('TST');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveLocalState('theme', darkMode);
  }, [darkMode]);

  // Persist local state
  useEffect(() => {
    saveLocalState('operators', operators);
  }, [operators]);

  useEffect(() => {
    saveLocalState('retailers', retailers);
  }, [retailers]);

  useEffect(() => {
    saveLocalState('transactions', transactions);
  }, [transactions]);

  useEffect(() => {
    saveLocalState('ledger', ledger);
  }, [ledger]);

  // Boot skeleton + Firebase connectivity check
  const runFirebaseCheck = async (showFeedback = false) => {
    setCheckingFirebase(true);
    const status = await checkFirebaseConnection();
    setFirebaseStatus(status);
    setCheckingFirebase(false);
    if (showFeedback) {
      pushToast(
        status.connected
          ? `Connected to Firebase (${status.projectId})`
          : `Firebase reachable — local backup active until rules are deployed`,
        status.connected ? 'success' : 'info'
      );
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setBootLoading(false), 260);
    runFirebaseCheck(false);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handlers
  const handleServiceChange = (nextService: ServiceType) => {
    setService(nextService);
    setValidationError(undefined);
    const firstOp = operators.find((o) => o.services.includes(nextService));
    if (firstOp) setOperatorId(firstOp.id);
    if (nextService === 'dth' || nextService === 'fastag') {
      setCircle('All India (DTH / FASTag)');
      setSubscriberId(nextService === 'dth' ? '1048293012' : 'MH12AB4829');
      setDetected(true);
    } else {
      setCircle('Mumbai');
      setSubscriberId('9820411820');
      setDetected(true);
    }
  };

  const handleSubscriberChange = (value: string) => {
    setSubscriberId(value);
    if (validationError) setValidationError(undefined);
    const result = detectOperatorAndCircle(service, value);
    setDetected(result.detected);
    if (result.detected) {
      setOperatorId(result.operatorId);
      setCircle(result.circle);
    }
  };

  const handleSelectContact = (contact: RecentContact) => {
    setSubscriberId(contact.subscriberId);
    setOperatorId(contact.operatorId);
    setCircle(contact.circle);
    setDetected(true);
    setValidationError(undefined);
  };

  const openCheckout = (amount: number, planLabel: string) => {
    const check = validateRechargeInput(service, subscriberId);
    if (!check.valid) {
      setValidationError(check.error);
      pushToast(check.error || 'Please enter a valid number.', 'error');
      const inputEl = document.getElementById('subscriber-id-input');
      inputEl?.focus();
      return;
    }
    if (activeRetailer.status === 'blocked') {
      pushToast('This retailer account is blocked. Contact admin.', 'error');
      return;
    }
    if (!activeOperator) return;
    setValidationError(undefined);
    setActiveReceipt(null);
    setCheckoutDraft({
      service,
      subscriberId: subscriberId.trim().toUpperCase(),
      operator: activeOperator,
      circle,
      amount,
      planLabel,
    });
  };

  const handleSelectPlan = (plan: RechargePlan) => {
    openCheckout(plan.price, `${formatCurrency(plan.price)} · ${plan.data} (${plan.validity})`);
  };

  const handleQuickRepeatSelect = (item: QuickRepeatItem) => {
    const op = operators.find((o) => o.id === item.operatorId) || operators[0];
    setService(item.service);
    setSubscriberId(item.subscriberId);
    setOperatorId(op.id);
    setCircle(item.circle);
    setDetected(true);
    setValidationError(undefined);
    setActiveReceipt(null);
    setCheckoutDraft({
      service: item.service,
      subscriberId: item.subscriberId,
      operator: op,
      circle: item.circle,
      amount: item.lastAmount,
      planLabel: `${formatCurrency(item.lastAmount)} · Quick Repeat Recharge`,
    });
  };

  const handleConfirmRecharge = async (
    draft: CheckoutDraft,
    paymentMethod: PaymentMethod
  ) => {
    await new Promise((resolve) => window.setTimeout(resolve, 650));

    const summary = calculateCheckoutSummary(
      draft.amount,
      draft.operator.commissionRate,
      activeRetailer.walletBalance
    );

    const txnId = generateId('TXN');
    const nowIso = new Date().toISOString();
    const newTxn: Transaction = {
      id: txnId,
      retailerId: activeRetailer.id,
      retailerName: activeRetailer.name,
      service: draft.service,
      operatorId: draft.operator.id,
      operatorName: draft.operator.name,
      subscriberId: draft.subscriberId,
      circle: draft.circle,
      planLabel: draft.planLabel,
      amount: summary.amount,
      commissionRate: summary.commissionRate,
      commissionAmount: summary.commissionAmount,
      netPayable: summary.netPayable,
      paymentMethod,
      status: 'success',
      createdAt: nowIso,
      utr: `${draft.operator.monogram}${Math.floor(100000000 + Math.random() * 899999999)}`,
    };

    const nextBalance =
      paymentMethod === 'wallet'
        ? summary.remainingBalance
        : roundMoney(activeRetailer.walletBalance + summary.commissionAmount);

    const updatedRetailer: Retailer = {
      ...activeRetailer,
      walletBalance: nextBalance,
      commissionEarnedToday: roundMoney(
        activeRetailer.commissionEarnedToday + summary.commissionAmount
      ),
      commissionEarnedMonth: roundMoney(
        activeRetailer.commissionEarnedMonth + summary.commissionAmount
      ),
    };

    const newLedgerEntries: WalletLedgerEntry[] = [
      {
        id: generateId('LDG'),
        retailerId: activeRetailer.id,
        type: 'commission',
        direction: 'credit',
        amount: summary.commissionAmount,
        balanceAfter: nextBalance,
        title: `Instant Commission · ${draft.operator.name}`,
        subtitle: `${summary.commissionRate}% margin on ${txnId}`,
        referenceId: txnId,
        createdAt: nowIso,
      },
    ];

    if (paymentMethod === 'wallet') {
      newLedgerEntries.push({
        id: generateId('LDG'),
        retailerId: activeRetailer.id,
        type: 'recharge',
        direction: 'debit',
        amount: summary.amount,
        balanceAfter: roundMoney(activeRetailer.walletBalance - summary.amount),
        title: `${draft.operator.name} ${draft.service.toUpperCase()} Recharge`,
        subtitle: `${draft.subscriberId} · ${draft.circle}`,
        referenceId: txnId,
        createdAt: nowIso,
      });
    }

    setTransactions((prev) => [newTxn, ...prev]);
    setRetailers((prev) =>
      prev.map((r) => (r.id === updatedRetailer.id ? updatedRetailer : r))
    );
    setLedger((prev) => [...newLedgerEntries, ...prev]);
    setQuickRepeat((prev) => {
      const existing = prev.find((q) => q.subscriberId === draft.subscriberId);
      if (existing) {
        return prev.map((q) =>
          q.id === existing.id
            ? { ...q, lastAmount: summary.amount, daysLeft: q.totalDays }
            : q
        );
      }
      return [
        {
          id: generateId('QR'),
          label: `${draft.operator.shortName} ${draft.subscriberId.slice(-4)}`,
          subscriberId: draft.subscriberId,
          service: draft.service,
          operatorId: draft.operator.id,
          circle: draft.circle,
          lastAmount: summary.amount,
          daysLeft: 28,
          totalDays: 28,
        },
        ...prev.slice(0, 5),
      ];
    });

    setCheckoutDraft(null);
    setActiveReceipt(newTxn);
    pushToast(
      `Recharge successful! +${formatCurrency(summary.commissionAmount)} commission credited.`,
      'success'
    );

    // Non-blocking Firebase sync when cloud rules allow writes
    void syncTransactionToFirebase(newTxn, firebaseStatus.connected);
    void syncRetailerToFirebase(updatedRetailer, firebaseStatus.connected);
    for (const entry of newLedgerEntries) {
      void syncLedgerToFirebase(entry, firebaseStatus.connected);
    }
  };

  const handleAddMoney = (amount: number, method: string) => {
    const nowIso = new Date().toISOString();
    const refId = generateId('TOP');
    const nextBalance = roundMoney(activeRetailer.walletBalance + amount);
    const updatedRetailer: Retailer = {
      ...activeRetailer,
      walletBalance: nextBalance,
    };
    const entry: WalletLedgerEntry = {
      id: generateId('LDG'),
      retailerId: activeRetailer.id,
      type: 'add_money',
      direction: 'credit',
      amount,
      balanceAfter: nextBalance,
      title: `Wallet Load · ${method}`,
      subtitle: `Instant credit confirmed`,
      referenceId: refId,
      createdAt: nowIso,
    };

    setRetailers((prev) =>
      prev.map((r) => (r.id === updatedRetailer.id ? updatedRetailer : r))
    );
    setLedger((prev) => [entry, ...prev]);
    pushToast(`${formatCurrency(amount)} added to your wallet.`, 'success');

    void syncRetailerToFirebase(updatedRetailer, firebaseStatus.connected);
    void syncLedgerToFirebase(entry, firebaseStatus.connected);
  };

  // Admin Actions
  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminOpen(false);
    pushToast('Signed out of Admin Panel.', 'info');
  };

  const handleUpdateCommission = (opId: string, newRate: number) => {
    let updatedOp: Operator | undefined;
    setOperators((prev) =>
      prev.map((op) => {
        if (op.id !== opId) return op;
        updatedOp = { ...op, commissionRate: roundMoney(newRate) };
        return updatedOp;
      })
    );
    if (updatedOp) {
      pushToast(`${updatedOp.name} commission updated to ${updatedOp.commissionRate}%.`, 'success');
      void syncOperatorToFirebase(updatedOp, firebaseStatus.connected);
    }
  };

  const handleToggleRetailerStatus = (retId: string) => {
    let updated: Retailer | undefined;
    setRetailers((prev) =>
      prev.map((r) => {
        if (r.id !== retId) return r;
        updated = { ...r, status: r.status === 'active' ? 'blocked' : 'active' };
        return updated;
      })
    );
    if (updated) {
      pushToast(
        `${updated.name} marked as ${updated.status === 'active' ? 'Active' : 'Blocked'}.`,
        'info'
      );
      void syncRetailerToFirebase(updated, firebaseStatus.connected);
    }
  };

  const handleAdjustRetailerBalance = (
    retId: string,
    delta: number,
    note: string
  ) => {
    const target = retailers.find((r) => r.id === retId);
    if (!target) return;
    const nextBalance = roundMoney(Math.max(0, target.walletBalance + delta));
    const updated: Retailer = { ...target, walletBalance: nextBalance };
    setRetailers((prev) => prev.map((r) => (r.id === retId ? updated : r)));

    const entry: WalletLedgerEntry = {
      id: generateId('LDG'),
      retailerId: retId,
      type: 'admin_adjust',
      direction: delta >= 0 ? 'credit' : 'debit',
      amount: Math.abs(roundMoney(delta)),
      balanceAfter: nextBalance,
      title: delta >= 0 ? 'Admin Wallet Credit' : 'Admin Wallet Deduction',
      subtitle: note,
      referenceId: generateId('ADM'),
      createdAt: new Date().toISOString(),
    };
    setLedger((prev) => [entry, ...prev]);
    pushToast(
      `Updated ${target.name}'s wallet to ${formatCurrency(nextBalance)}.`,
      'success'
    );
    void syncRetailerToFirebase(updated, firebaseStatus.connected);
    void syncLedgerToFirebase(entry, firebaseStatus.connected);
  };

  const handleOverrideTransactionStatus = (
    txnId: string,
    status: 'success' | 'failed'
  ) => {
    const target = transactions.find((t) => t.id === txnId);
    if (!target || target.status === status) return;

    const updatedTxn: Transaction = { ...target, status };
    setTransactions((prev) => prev.map((t) => (t.id === txnId ? updatedTxn : t)));

    // Refund retailer wallet if marking a previously non-failed txn as failed
    if (status === 'failed') {
      const ret = retailers.find((r) => r.id === target.retailerId);
      if (ret) {
        const nextBalance = roundMoney(ret.walletBalance + target.netPayable);
        const updatedRet: Retailer = { ...ret, walletBalance: nextBalance };
        setRetailers((prev) =>
          prev.map((r) => (r.id === ret.id ? updatedRet : r))
        );
        const refundEntry: WalletLedgerEntry = {
          id: generateId('LDG'),
          retailerId: ret.id,
          type: 'refund',
          direction: 'credit',
          amount: target.netPayable,
          balanceAfter: nextBalance,
          title: `Admin Refund · ${target.operatorName}`,
          subtitle: `Reversed ${target.id}`,
          referenceId: target.id,
          createdAt: new Date().toISOString(),
        };
        setLedger((prev) => [refundEntry, ...prev]);
        void syncRetailerToFirebase(updatedRet, firebaseStatus.connected);
        void syncLedgerToFirebase(refundEntry, firebaseStatus.connected);
      }
      pushToast(`Marked ${txnId} as Failed and refunded wallet.`, 'info');
    } else {
      pushToast(`Marked ${txnId} as Success.`, 'success');
    }

    void syncTransactionToFirebase(updatedTxn, firebaseStatus.connected);
  };

  const desktopNavItems: { id: AppTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'history', label: 'History' },
    { id: 'commission', label: 'Commission' },
    { id: 'profile', label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 transition-colors dark:bg-[#0B0F1A] dark:text-slate-100">
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F8FAFC]/88 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F1A]/88">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16">
          <button
            type="button"
            onClick={() => {
              setAdminOpen(false);
              setActiveTab('home');
            }}
            className="text-lg font-extrabold tracking-tight text-[#1E1B4B] dark:text-white whitespace-nowrap shrink-0"
          >
            Pay<span className="text-emerald-500">Mint</span>
          </button>

          <nav
            aria-label="Primary desktop navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {desktopNavItems.map((item) => {
              const active = !adminOpen && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAdminOpen(false);
                    setActiveTab(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1E1B4B] dark:text-emerald-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 rounded-full bg-[#1E1B4B] dark:bg-emerald-400 lg:-bottom-[22px]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              aria-label="Open Admin Login"
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                adminOpen
                  ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-[#131829] dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-14 lg:pt-8">
        {bootLoading ? (
          <DashboardSkeleton />
        ) : adminOpen ? (
          <AdminPanel
            adminToken={adminToken}
            operators={operators}
            retailers={retailers}
            transactions={transactions}
            onAuthenticated={(token) => {
              setAdminToken(token);
              pushToast('Admin authenticated successfully.', 'success');
            }}
            onLogout={handleAdminLogout}
            onClose={() => setAdminOpen(false)}
            onUpdateCommission={handleUpdateCommission}
            onToggleRetailerStatus={handleToggleRetailerStatus}
            onAdjustRetailerBalance={handleAdjustRetailerBalance}
            onOverrideTransactionStatus={handleOverrideTransactionStatus}
          />
        ) : activeTab === 'home' ? (
          <div className="space-y-6">
            <HeroDashboard
              retailer={activeRetailer}
              operators={operators}
              quickRepeat={quickRepeat}
              onAddMoney={() => setAddMoneyOpen(true)}
              onQuickRepeatSelect={handleQuickRepeatSelect}
              onOpenCommission={() => setActiveTab('commission')}
            />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <RechargeSwitcher
                  service={service}
                  subscriberId={subscriberId}
                  operatorId={operatorId}
                  circle={circle}
                  detected={detected}
                  validationError={validationError}
                  operators={operators}
                  contacts={INITIAL_RECENT_CONTACTS}
                  onServiceChange={handleServiceChange}
                  onSubscriberChange={handleSubscriberChange}
                  onOperatorChange={(id) => {
                    setOperatorId(id);
                    setDetected(false);
                  }}
                  onCircleChange={setCircle}
                  onSelectContact={handleSelectContact}
                />
              </div>

              <div className="lg:col-span-7">
                <PlanExplorer
                  service={service}
                  operator={activeOperator}
                  plans={INITIAL_PLANS}
                  onSelectPlan={handleSelectPlan}
                  onCustomAmountSubmit={openCheckout}
                />
              </div>
            </div>
          </div>
        ) : activeTab === 'history' ? (
          <HistoryView
            transactions={transactions}
            operators={operators}
            onOpenReceipt={(txn) => {
              setCheckoutDraft(null);
              setActiveReceipt(txn);
            }}
          />
        ) : activeTab === 'commission' ? (
          <CommissionHub
            retailer={activeRetailer}
            operators={operators}
            ledger={ledger}
            weeklyTrend={WEEKLY_COMMISSION_TREND}
            onAddMoney={() => setAddMoneyOpen(true)}
          />
        ) : (
          <ProfileView
            retailer={activeRetailer}
            darkMode={darkMode}
            firebaseStatus={firebaseStatus}
            checkingFirebase={checkingFirebase}
            onToggleDarkMode={() => setDarkMode((prev) => !prev)}
            onOpenAdmin={() => setAdminOpen(true)}
            onRecheckFirebase={() => runFirebaseCheck(true)}
          />
        )}
      </main>

      {/* Mobile Floating Bottom Nav */}
      {!adminOpen && (
        <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
      )}

      {/* Checkout & Receipt Drawer */}
      <CheckoutSheet
        draft={checkoutDraft}
        receipt={activeReceipt}
        retailer={activeRetailer}
        onClose={() => {
          setCheckoutDraft(null);
          setActiveReceipt(null);
        }}
        onConfirm={handleConfirmRecharge}
        onAddMoneyShortcut={() => {
          setCheckoutDraft(null);
          setAddMoneyOpen(true);
        }}
      />

      {/* Add Money Modal */}
      <AddMoneyModal
        open={addMoneyOpen}
        currentBalance={activeRetailer.walletBalance}
        onClose={() => setAddMoneyOpen(false)}
        onConfirm={handleAddMoney}
      />

      {/* Toasts */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
