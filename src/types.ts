export type ServiceType = 'prepaid' | 'postpaid' | 'dth' | 'fastag';

export type PlanCategory =
  | 'Popular'
  | 'Unlimited 5G'
  | 'Data Booster'
  | 'Cricket Pack'
  | 'Annual';

export type AppTab = 'home' | 'history' | 'commission' | 'profile';

export type TransactionStatus = 'success' | 'pending' | 'failed';

export type LedgerEntryType = 'recharge' | 'commission' | 'add_money' | 'refund' | 'admin_adjust';

export type PaymentMethod = 'wallet' | 'upi' | 'neft';

export interface Operator {
  id: string;
  name: string;
  shortName: string;
  services: ServiceType[];
  commissionRate: number; // percentage e.g. 2.5 means 2.5%
  color: string;
  accentBg: string;
  textColor: string;
  monogram: string;
}

export interface RechargePlan {
  id: string;
  operatorId: string;
  service: ServiceType;
  category: PlanCategory;
  price: number;
  validity: string;
  validityDays: number;
  data: string;
  calls: string;
  sms: string;
  perks: string[];
  tag?: string;
}

export interface QuickRepeatItem {
  id: string;
  label: string;
  subscriberId: string;
  service: ServiceType;
  operatorId: string;
  circle: string;
  lastAmount: number;
  daysLeft: number;
  totalDays: number;
}

export interface RecentContact {
  id: string;
  name: string;
  subscriberId: string;
  service: ServiceType;
  operatorId: string;
  circle: string;
}

export interface Retailer {
  id: string;
  name: string;
  shopName: string;
  phone: string;
  email: string;
  walletBalance: number;
  commissionEarnedToday: number;
  commissionEarnedMonth: number;
  status: 'active' | 'blocked';
  joinedAt: string;
  city: string;
}

export interface Transaction {
  id: string;
  retailerId: string;
  retailerName: string;
  service: ServiceType;
  operatorId: string;
  operatorName: string;
  subscriberId: string;
  circle: string;
  planLabel: string;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  netPayable: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  createdAt: string;
  utr?: string;
}

export interface WalletLedgerEntry {
  id: string;
  retailerId: string;
  type: LedgerEntryType;
  direction: 'credit' | 'debit';
  amount: number;
  balanceAfter: number;
  title: string;
  subtitle: string;
  referenceId: string;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export interface DailyCommissionPoint {
  day: string;
  amount: number;
  volume: number;
}
