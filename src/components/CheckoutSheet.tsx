import { useState } from 'react';
import {
  X,
  Wallet,
  Smartphone,
  Landmark,
  CheckCircle2,
  Download,
  Share2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type {
  Operator,
  PaymentMethod,
  Retailer,
  ServiceType,
  Transaction,
} from '../types';
import {
  buildWhatsAppReceiptText,
  buildWhatsAppShareUrl,
  calculateCheckoutSummary,
  formatDecimalCurrency,
} from '../utils/rechargeLogic';
import { BrandBadge } from './BrandBadge';

export interface CheckoutDraft {
  service: ServiceType;
  subscriberId: string;
  operator: Operator;
  circle: string;
  amount: number;
  planLabel: string;
}

interface CheckoutSheetProps {
  draft: CheckoutDraft | null;
  receipt: Transaction | null;
  retailer: Retailer;
  onClose: () => void;
  onConfirm: (draft: CheckoutDraft, paymentMethod: PaymentMethod) => Promise<void>;
  onAddMoneyShortcut: () => void;
}

function downloadReceiptImage(txn: Transaction): void {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 880;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean card background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(40, 40, 640, 200);

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(360, 118, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(347, 119);
  ctx.lineTo(356, 128);
  ctx.lineTo(374, 108);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PayMint Digital Receipt', 360, 182);

  ctx.fillStyle = '#A5B4FC';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Status: ${txn.status.toUpperCase()}`, 360, 212);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(40, 240, 640, 560);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`₹${txn.amount.toFixed(2)}`, 360, 322);

  ctx.fillStyle = '#64748B';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(txn.planLabel, 360, 358);

  const rows: [string, string][] = [
    ['Transaction ID', txn.id],
    ['Operator', `${txn.operatorName} (${txn.service.toUpperCase()})`],
    ['Subscriber / ID', txn.subscriberId],
    ['Circle', txn.circle],
    ['Operator Ref (UTR)', txn.utr || '—'],
    ['Retailer Commission', `+₹${txn.commissionAmount.toFixed(2)} (${txn.commissionRate}%)`],
    ['Net Wallet Debit', `₹${txn.netPayable.toFixed(2)}`],
    ['Date & Time', new Date(txn.createdAt).toLocaleString('en-IN')],
    ['Retailer', txn.retailerName],
  ];

  ctx.textAlign = 'left';
  let y = 425;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#64748B';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(label, 84, y);
    ctx.fillStyle = label === 'Retailer Commission' ? '#059669' : '#0F172A';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(value, 636, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(84, y + 14, 552, 1);
    y += 40;
  }

  ctx.fillStyle = '#94A3B8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Thank you for recharging with PayMint', 360, 842);

  const link = document.createElement('a');
  link.download = `PayMint-${txn.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function CheckoutSheet({
  draft,
  receipt,
  retailer,
  onClose,
  onConfirm,
  onAddMoneyShortcut,
}: CheckoutSheetProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [processing, setProcessing] = useState(false);

  if (!draft && !receipt) return null;

  // Receipt Success View
  if (receipt) {
    const shareUrl = buildWhatsAppShareUrl(receipt);
    const isSuccess = receipt.status === 'success';
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Recharge receipt"
        className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      >
        <div className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-[#131829] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Digital Receipt
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2 text-center">
            <div
              className={`animate-pop-scale mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full ${
                isSuccess
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : receipt.status === 'pending'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-rose-500/15 text-rose-500'
              }`}
            >
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>

            <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
              {isSuccess
                ? 'Recharge Successful'
                : receipt.status === 'pending'
                  ? 'Recharge Pending'
                  : 'Recharge Failed'}
            </h2>
            <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatDecimalCurrency(receipt.amount)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {receipt.planLabel}
            </p>
          </div>

          <dl className="mt-5 space-y-2.5 rounded-2xl bg-[#F8FAFC] p-4 text-xs dark:bg-[#0D1220]">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Transaction ID</dt>
              <dd className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {receipt.id}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Operator</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {receipt.operatorName} ({receipt.service.toUpperCase()})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Subscriber / ID</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {receipt.subscriberId}
              </dd>
            </div>
            {receipt.utr && (
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Operator Ref</dt>
                <dd className="font-mono font-medium tabular-nums text-slate-700 dark:text-slate-200">
                  {receipt.utr}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400">Commission Earned</dt>
              <dd className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                +{formatDecimalCurrency(receipt.commissionAmount)} ({receipt.commissionRate}%)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Net Wallet Debit</dt>
              <dd className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {formatDecimalCurrency(receipt.netPayable)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => downloadReceiptImage(receipt)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-slate-100 px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Save Receipt
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={buildWhatsAppReceiptText(receipt)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              WhatsApp Share
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-3 min-h-[44px] w-full rounded-full bg-[#1E1B4B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2668] dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // Checkout Confirmation Drawer
  if (!draft) return null;
  const summary = calculateCheckoutSummary(
    draft.amount,
    draft.operator.commissionRate,
    retailer.walletBalance
  );

  const canPay =
    paymentMethod !== 'wallet' || summary.sufficientBalance;

  const handlePayClick = async () => {
    if (!canPay || processing) return;
    setProcessing(true);
    try {
      await onConfirm(draft, paymentMethod);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm recharge checkout"
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-[#131829] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Confirm Recharge
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel checkout"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Subscriber Header */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-3.5 dark:bg-[#0D1220]">
          <BrandBadge operator={draft.operator} size="md" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {draft.subscriberId}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {draft.operator.name} · {draft.circle}
            </p>
          </div>
          <span className="font-mono text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
            {draft.service}
          </span>
        </div>

        {/* Breakdown */}
        <dl className="mt-4 space-y-2.5 px-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500 dark:text-slate-400">Recharge Amount</dt>
            <dd className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              {formatDecimalCurrency(summary.amount)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-emerald-700 dark:text-emerald-400">
              Instant Commission ({summary.commissionRate}%)
            </dt>
            <dd className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              -{formatDecimalCurrency(summary.commissionAmount)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <dt className="font-bold text-slate-900 dark:text-white">
              Net Payable
            </dt>
            <dd className="font-mono text-lg font-bold tabular-nums text-[#1E1B4B] dark:text-emerald-400">
              {formatDecimalCurrency(summary.netPayable)}
            </dd>
          </div>
        </dl>

        {/* Payment Methods */}
        <div className="mt-5 space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Payment Method
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'wallet', label: 'Wallet', icon: Wallet },
                { id: 'upi', label: 'UPI', icon: Smartphone },
                { id: 'neft', label: 'Bank', icon: Landmark },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = paymentMethod === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#1E1B4B] bg-[#1E1B4B] text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1220] dark:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
          {paymentMethod === 'wallet' && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Wallet balance:{' '}
              <span className="font-mono font-semibold tabular-nums">
                {formatDecimalCurrency(retailer.walletBalance)}
              </span>
            </p>
          )}
        </div>

        {paymentMethod === 'wallet' && !summary.sufficientBalance && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            <span className="flex items-center gap-1.5 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Insufficient wallet balance
            </span>
            <button
              type="button"
              onClick={onAddMoneyShortcut}
              className="font-bold underline"
            >
              Add Money
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handlePayClick}
          disabled={!canPay || processing}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.99]"
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Processing Recharge...
            </>
          ) : (
            <>Pay {formatDecimalCurrency(summary.netPayable)} Now</>
          )}
        </button>
      </div>
    </div>
  );
}
