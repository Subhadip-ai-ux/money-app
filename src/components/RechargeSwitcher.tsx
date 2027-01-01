import { useState } from 'react';
import {
  Smartphone,
  ReceiptText,
  Tv,
  Car,
  UserRound,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import type { Operator, RecentContact, ServiceType } from '../types';
import { TELECOM_CIRCLES } from '../data/seed';
import { BrandBadge } from './BrandBadge';

interface RechargeSwitcherProps {
  service: ServiceType;
  subscriberId: string;
  operatorId: string;
  circle: string;
  detected: boolean;
  validationError?: string;
  operators: Operator[];
  contacts: RecentContact[];
  onServiceChange: (service: ServiceType) => void;
  onSubscriberChange: (value: string) => void;
  onOperatorChange: (operatorId: string) => void;
  onCircleChange: (circle: string) => void;
  onSelectContact: (contact: RecentContact) => void;
}

const SERVICE_TABS: { id: ServiceType; label: string; icon: typeof Smartphone }[] = [
  { id: 'prepaid', label: 'Prepaid', icon: Smartphone },
  { id: 'postpaid', label: 'Postpaid', icon: ReceiptText },
  { id: 'dth', label: 'DTH', icon: Tv },
  { id: 'fastag', label: 'FASTag', icon: Car },
];

const PLACEHOLDERS: Record<ServiceType, string> = {
  prepaid: 'Enter 10-digit mobile number',
  postpaid: 'Enter 10-digit postpaid number',
  dth: 'Enter DTH Subscriber ID / VC no.',
  fastag: 'Enter Vehicle No. (e.g. MH12AB4829)',
};

const LABELS: Record<ServiceType, string> = {
  prepaid: 'Mobile Number',
  postpaid: 'Postpaid Mobile Number',
  dth: 'DTH Subscriber ID',
  fastag: 'Vehicle Registration Number',
};

export function RechargeSwitcher({
  service,
  subscriberId,
  operatorId,
  circle,
  detected,
  validationError,
  operators,
  contacts,
  onServiceChange,
  onSubscriberChange,
  onOperatorChange,
  onCircleChange,
  onSelectContact,
}: RechargeSwitcherProps) {
  const [contactsOpen, setContactsOpen] = useState(false);

  const availableOperators = operators.filter((op) =>
    op.services.includes(service)
  );
  const activeOperator =
    availableOperators.find((o) => o.id === operatorId) || availableOperators[0];
  const filteredContacts = contacts.filter((c) => c.service === service);

  const handleSelectContact = (c: RecentContact) => {
    onSelectContact(c);
    setContactsOpen(false);
  };

  return (
    <section
      aria-label="Recharge Form"
      className="rounded-3xl bg-white p-5 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] dark:bg-[#131829] dark:shadow-none dark:ring-1 dark:ring-slate-800/90 sm:p-6"
    >
      {/* Floating Segmented Control */}
      <div
        role="tablist"
        aria-label="Recharge Service Type"
        className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
      >
        {SERVICE_TABS.map(({ id, label, icon: Icon }) => {
          const active = service === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onServiceChange(id);
                setContactsOpen(false);
              }}
              className={`inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] whitespace-nowrap sm:min-h-[42px] sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-[13px] ${
                active
                  ? 'bg-[#1E1B4B] text-white shadow-sm dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Smart Input Box */}
      <div className="relative mt-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="subscriber-id-input"
            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {LABELS[service]}
          </label>
          {detected && !validationError && subscriberId.trim().length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Auto-detected
            </span>
          )}
        </div>

        <div
          className={`flex items-center gap-3 rounded-2xl border bg-[#F8FAFC] px-3.5 py-2.5 transition-colors dark:bg-[#0D1220] ${
            validationError
              ? 'border-rose-400 ring-2 ring-rose-500/15 dark:border-rose-500'
              : 'border-slate-200 focus-within:border-[#1E1B4B] focus-within:ring-2 focus-within:ring-[#1E1B4B]/10 dark:border-slate-700/80 dark:focus-within:border-emerald-400 dark:focus-within:ring-emerald-400/15'
          }`}
        >
          <BrandBadge operator={activeOperator} size="md" />
          <input
            id="subscriber-id-input"
            type="text"
            inputMode={service === 'fastag' ? 'text' : 'numeric'}
            value={subscriberId}
            onChange={(e) => {
              const raw = e.target.value;
              if (service === 'fastag') {
                onSubscriberChange(raw.toUpperCase().slice(0, 14));
              } else {
                const digits = raw.replace(/\D/g, '').slice(0, service === 'dth' ? 12 : 10);
                onSubscriberChange(digits);
              }
            }}
            placeholder={PLACEHOLDERS[service]}
            autoComplete="off"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'subscriber-id-error' : undefined}
            className="min-w-0 flex-1 bg-transparent font-mono text-base font-semibold tracking-wide text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
          />

          <button
            type="button"
            onClick={() => setContactsOpen((prev) => !prev)}
            aria-label="Pick from recent contacts"
            aria-expanded={contactsOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {validationError && (
          <p
            id="subscriber-id-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {validationError}
          </p>
        )}

        {/* Recent Contact Picker Popover */}
        {contactsOpen && (
          <div
            role="listbox"
            aria-label="Recent contacts"
            className="animate-fade-in absolute right-0 left-0 top-full z-30 mt-2 max-h-60 overflow-y-auto rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200 dark:bg-[#161C30] dark:ring-slate-700"
          >
            <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Recent {service === 'dth' ? 'DTH IDs' : service === 'fastag' ? 'Vehicles' : 'Contacts'}
            </p>
            {filteredContacts.length === 0 ? (
              <p className="px-2.5 py-3 text-xs text-slate-500 dark:text-slate-400">
                No recent entries for this service yet.
              </p>
            ) : (
              filteredContacts.map((c) => {
                const op = operators.find((o) => o.id === c.operatorId);
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={c.subscriberId === subscriberId}
                    onClick={() => handleSelectContact(c)}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <BrandBadge operator={op} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {c.name}
                      </p>
                      <p className="truncate font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {c.subscriberId} · {op?.shortName}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Operator & Circle Selectors */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative">
          <label
            htmlFor="operator-select"
            className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            Operator · Commission{' '}
            <span className="ml-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {activeOperator?.commissionRate ?? 0}%
            </span>
          </label>
          <div className="relative">
            <select
              id="operator-select"
              value={activeOperator?.id || ''}
              onChange={(e) => onOperatorChange(e.target.value)}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 pr-9 text-sm font-medium text-slate-900 transition-colors focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700/80 dark:bg-[#0D1220] dark:text-white dark:focus:border-emerald-400"
            >
              {availableOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.commissionRate}% margin)
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="relative">
          <label
            htmlFor="circle-select"
            className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            Circle / Region
          </label>
          <div className="relative">
            <select
              id="circle-select"
              value={circle}
              onChange={(e) => onCircleChange(e.target.value)}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 pr-9 text-sm font-medium text-slate-900 transition-colors focus:border-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#1E1B4B]/10 dark:border-slate-700/80 dark:bg-[#0D1220] dark:text-white dark:focus:border-emerald-400"
            >
              {TELECOM_CIRCLES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Quick Operator Badge Row */}
      <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        {availableOperators.map((op) => {
          const isSelected = op.id === activeOperator?.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onOperatorChange(op.id)}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1B4B] whitespace-nowrap ${
                isSelected
                  ? 'bg-[#1E1B4B] text-white dark:bg-emerald-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: isSelected ? '#FFFFFF' : op.color }}
                aria-hidden="true"
              />
              {op.shortName}
            </button>
          );
        })}
      </div>
    </section>
  );
}
