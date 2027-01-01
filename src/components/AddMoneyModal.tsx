import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { formatCurrency } from '../utils/rechargeLogic';

interface AddMoneyModalProps {
  open: boolean;
  currentBalance: number;
  onClose: () => void;
  onConfirm: (amount: number, method: string) => void;
}

const PRESETS = [1000, 2500, 5000, 10000];

export function AddMoneyModal({
  open,
  currentBalance,
  onClose,
  onConfirm,
}: AddMoneyModalProps) {
  const [amount, setAmount] = useState('2500');
  const [method, setMethod] = useState('UPI Instant');

  if (!open) return null;

  const numeric = Number(amount);
  const valid = Number.isFinite(numeric) && numeric >= 100 && numeric <= 100000;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onConfirm(numeric, method);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add money to retailer wallet"
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-[#131829] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Add Money to Wallet
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current balance:{' '}
              <span className="font-mono font-semibold tabular-nums">
                {formatCurrency(currentBalance)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add money dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 dark:border-slate-700 dark:bg-[#0D1220]">
          <label
            htmlFor="add-money-amount"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            Enter Amount (₹100 – ₹1,00,000)
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono text-2xl font-bold text-slate-400">₹</span>
            <input
              id="add-money-amount"
              type="number"
              min={100}
              max={100000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-transparent font-mono text-3xl font-bold tabular-nums text-slate-900 focus:outline-none dark:text-white"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(String(preset))}
              className={`min-h-[38px] rounded-full font-mono text-xs font-semibold tabular-nums transition-colors ${
                Number(amount) === preset
                  ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              +{formatCurrency(preset)}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Load Method
          </p>
          <div className="grid grid-cols-3 gap-2">
            {['UPI Instant', 'Bank IMPS', 'NEFT / RTGS'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                  method === m
                    ? 'border-[#1E1B4B] bg-[#1E1B4B]/8 text-[#1E1B4B] dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!valid}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-bold text-white transition-colors hover:bg-emerald-600 disabled:opacity-45"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add {valid ? formatCurrency(numeric) : 'Money'}
        </button>
      </form>
    </div>
  );
}
