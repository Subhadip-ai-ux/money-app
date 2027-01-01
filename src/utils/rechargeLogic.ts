import type {
  PlanCategory,
  RechargePlan,
  Retailer,
  ServiceType,
  Transaction,
} from '../types';

export interface DetectionResult {
  operatorId: string;
  circle: string;
  detected: boolean;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface CheckoutSummary {
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  netPayable: number;
  sufficientBalance: boolean;
  remainingBalance: number;
}

export interface AdminKpis {
  totalVolume: number;
  activeRetailers: number;
  totalRetailers: number;
  totalCommissionPaid: number;
  successCount: number;
  pendingCount: number;
  failedCount: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDecimalCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function calculateCommission(
  amount: number,
  commissionRate: number
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (!Number.isFinite(commissionRate) || commissionRate <= 0) return 0;
  return roundMoney((amount * commissionRate) / 100);
}

export function calculateCheckoutSummary(
  amount: number,
  commissionRate: number,
  walletBalance: number
): CheckoutSummary {
  const safeAmount = Math.max(0, roundMoney(amount));
  const commissionAmount = calculateCommission(safeAmount, commissionRate);
  const netPayable = roundMoney(Math.max(0, safeAmount - commissionAmount));
  const safeBalance = roundMoney(Math.max(0, walletBalance));
  return {
    amount: safeAmount,
    commissionRate,
    commissionAmount,
    netPayable,
    sufficientBalance: safeBalance >= netPayable,
    remainingBalance: roundMoney(safeBalance - netPayable),
  };
}

export function detectOperatorAndCircle(
  service: ServiceType,
  rawInput: string
): DetectionResult {
  const clean = rawInput.trim().toUpperCase().replace(/\s+/g, '');

  if (service === 'dth') {
    if (/^10\d{8}$/.test(clean) || clean.startsWith('104')) {
      return { operatorId: 'tataplay', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (/^02\d{8,9}$/.test(clean) || clean.startsWith('02')) {
      return { operatorId: 'dishtv', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (/^30\d{8}$/.test(clean) || clean.startsWith('30')) {
      return { operatorId: 'airteldth', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (/^4\d{9,10}$/.test(clean)) {
      return { operatorId: 'sundirect', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (/^5\d{9,10}$/.test(clean) || clean.length >= 9) {
      return { operatorId: 'd2h', circle: 'All India (DTH / FASTag)', detected: true };
    }
    return { operatorId: 'tataplay', circle: 'All India (DTH / FASTag)', detected: false };
  }

  if (service === 'fastag') {
    if (clean.startsWith('MH') || clean.startsWith('GJ')) {
      return { operatorId: 'hdfc_fastag', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (clean.startsWith('DL') || clean.startsWith('KA') || clean.startsWith('TN')) {
      return { operatorId: 'icici_fastag', circle: 'All India (DTH / FASTag)', detected: true };
    }
    if (clean.length >= 6) {
      return { operatorId: 'paytm_fastag', circle: 'All India (DTH / FASTag)', detected: true };
    }
    return { operatorId: 'hdfc_fastag', circle: 'All India (DTH / FASTag)', detected: false };
  }

  // Mobile prepaid / postpaid prefix detection
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 4) {
    return { operatorId: 'jio', circle: 'Mumbai', detected: false };
  }

  const p4 = digits.slice(0, 4);
  const p2 = digits.slice(0, 2);

  let operatorId = 'jio';
  if (['9433', '9434', '9444', '9414'].includes(p4) || p2 === '94') {
    operatorId = 'bsnl';
  } else if (['9845', '9810', '9871', '9830', '9910'].includes(p4) && p4 !== '9830') {
    operatorId = 'airtel';
  } else if (p4 === '9830' || ['9820', '9819', '9867', '9764'].includes(p4)) {
    operatorId = p4 === '9820' ? 'jio' : 'vi';
  } else if (['6', '7'].includes(digits[0])) {
    operatorId = 'jio';
  } else if (digits[0] === '8') {
    operatorId = 'airtel';
  } else if (digits[0] === '9' && Number(digits[1]) >= 7) {
    operatorId = 'jio';
  } else {
    operatorId = 'vi';
  }

  let circle = 'Mumbai';
  if (['9810', '9871', '9910', '9911'].includes(p4)) circle = 'Delhi NCR';
  else if (['9845', '9900'].includes(p4)) circle = 'Karnataka';
  else if (['9830', '9831'].includes(p4)) circle = 'Kolkata';
  else if (['9433', '9434'].includes(p4)) circle = 'West Bengal';
  else if (['9825', '9824'].includes(p4)) circle = 'Gujarat';
  else if (['9764', '9822'].includes(p4)) circle = 'Maharashtra & Goa';
  else if (digits[0] === '7') circle = 'Tamil Nadu';
  else if (digits[0] === '6') circle = 'Telangana';

  return { operatorId, circle, detected: true };
}

export function validateRechargeInput(
  service: ServiceType,
  rawInput: string
): ValidationResult {
  const value = rawInput.trim();
  if (!value) {
    return { valid: false, error: 'Enter a valid subscriber number or ID.' };
  }

  if (service === 'prepaid' || service === 'postpaid') {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
      return {
        valid: false,
        error: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
      };
    }
    return { valid: true };
  }

  if (service === 'dth') {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 12) {
      return {
        valid: false,
        error: 'Enter an 8 to 12 digit DTH Subscriber ID or VC number.',
      };
    }
    return { valid: true };
  }

  // FASTag vehicle registration
  const vehicle = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{3,4}$/.test(vehicle)) {
    return {
      valid: false,
      error: 'Enter a valid vehicle number (e.g., MH12AB4829 or DL01CK9042).',
    };
  }
  return { valid: true };
}

export function filterPlans(
  plans: RechargePlan[],
  service: ServiceType,
  operatorId: string,
  category: PlanCategory | 'All',
  searchQuery = ''
): RechargePlan[] {
  const q = searchQuery.trim().toLowerCase();
  const servicePlans = plans.filter((p) => p.service === service);
  const operatorMatched = servicePlans.filter((p) => p.operatorId === operatorId);
  const baseList = operatorMatched.length > 0 ? operatorMatched : servicePlans;

  return baseList.filter((plan) => {
    const categoryMatch =
      service !== 'prepaid' || category === 'All' || plan.category === category;
    if (!categoryMatch) return false;
    if (!q) return true;
    const haystack = [
      String(plan.price),
      plan.data,
      plan.validity,
      plan.category,
      ...plan.perks,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function computeAdminKpis(
  transactions: Transaction[],
  retailers: Retailer[]
): AdminKpis {
  const totalVolume = roundMoney(
    transactions
      .filter((t) => t.status === 'success')
      .reduce((sum, t) => sum + t.amount, 0)
  );
  const totalCommissionPaid = roundMoney(
    transactions
      .filter((t) => t.status === 'success')
      .reduce((sum, t) => sum + t.commissionAmount, 0)
  );
  return {
    totalVolume,
    activeRetailers: retailers.filter((r) => r.status === 'active').length,
    totalRetailers: retailers.length,
    totalCommissionPaid,
    successCount: transactions.filter((t) => t.status === 'success').length,
    pendingCount: transactions.filter((t) => t.status === 'pending').length,
    failedCount: transactions.filter((t) => t.status === 'failed').length,
  };
}

export function generateId(prefix: string): string {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}${rand}`;
}

export function buildWhatsAppReceiptText(txn: Transaction): string {
  const dateStr = new Date(txn.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return [
    `*PayMint Digital Receipt*`,
    `Status: ${txn.status.toUpperCase()}`,
    `Transaction ID: ${txn.id}`,
    `Operator: ${txn.operatorName} (${txn.service.toUpperCase()})`,
    `Number / ID: ${txn.subscriberId}`,
    `Plan: ${txn.planLabel}`,
    `Amount Paid: ${formatDecimalCurrency(txn.amount)}`,
    txn.utr ? `Operator Ref: ${txn.utr}` : '',
    `Date: ${dateStr}`,
    `Retailer: ${txn.retailerName}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppShareUrl(txn: Transaction): string {
  return `https://wa.me/?text=${encodeURIComponent(buildWhatsAppReceiptText(txn))}`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
