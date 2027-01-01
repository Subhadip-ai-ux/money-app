import {
  Shield,
  Moon,
  Sun,
  Database,
  RefreshCw,
  ChevronRight,
  Store,
  Mail,
  Phone,
} from 'lucide-react';
import type { FirebaseSyncStatus } from '../lib/firebase';
import type { Retailer } from '../types';
import { formatCurrency } from '../utils/rechargeLogic';
import retailerAvatarImg from '../assets/images/retailer_profile_avatar_1797858975695.jpg';

interface ProfileViewProps {
  retailer: Retailer;
  darkMode: boolean;
  firebaseStatus: FirebaseSyncStatus;
  checkingFirebase: boolean;
  onToggleDarkMode: () => void;
  onOpenAdmin: () => void;
  onRecheckFirebase: () => void;
}

const AVATAR_SRC = retailerAvatarImg;

export function ProfileView({
  retailer,
  darkMode,
  firebaseStatus,
  checkingFirebase,
  onToggleDarkMode,
  onOpenAdmin,
  onRecheckFirebase,
}: ProfileViewProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Retailer Profile
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Account details, appearance, cloud sync, and admin access
        </p>
      </div>

      {/* Retailer Card */}
      <section className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:flex-row sm:items-center">
        <img
          src={AVATAR_SRC}
          alt={retailer.name}
          referrerPolicy="no-referrer"
          className="h-20 w-20 shrink-0 rounded-full object-cover ring-2 ring-emerald-500/30"
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {retailer.name}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              {retailer.shopName}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              +91 {retailer.phone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {retailer.email}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ID <span className="font-mono font-semibold tabular-nums">{retailer.id}</span> ·{' '}
            Monthly Commission{' '}
            <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatCurrency(retailer.commissionEarnedMonth)}
            </span>
          </p>
        </div>
      </section>

      {/* Settings List */}
      <section className="divide-y divide-slate-100 rounded-3xl bg-white shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)] dark:divide-slate-800/80 dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90">
        {/* Theme Toggle */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {darkMode ? (
                <Moon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {darkMode ? 'Dark mode enabled' : 'Light mode enabled'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={onToggleDarkMode}
            className={`inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] ${
              darkMode ? 'bg-emerald-500' : 'bg-slate-200'
            }`}
          >
            <span className="sr-only">Toggle dark mode</span>
            <span
              className={`h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                darkMode ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Firebase Sync Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Database className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Firebase Cloud ·{' '}
                <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  {firebaseStatus.projectId}
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {firebaseStatus.message}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecheckFirebase}
            disabled={checkingFirebase}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingFirebase ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Check Sync
          </button>
        </div>

        {/* Subtle Admin Login Trigger */}
        <button
          type="button"
          onClick={onOpenAdmin}
          className="flex min-h-[72px] w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E1B4B] dark:hover:bg-slate-800/40 rounded-b-3xl"
        >
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E1B4B]/8 text-[#1E1B4B] dark:bg-indigo-500/20 dark:text-indigo-200">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Admin Login
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage operator commissions, retailers, and live transactions
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
