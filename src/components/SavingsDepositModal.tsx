import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { CURRENCY_LIST } from '../constants';
import { CurrencyCode, ExchangeRates, SavingsGoal } from '../types';
import { convertToUSD, formatCurrency } from '../utils/currency';
import { getTodayISO } from '../utils/date';

interface SavingsDepositModalProps {
  goal: SavingsGoal | null;
  activeCurrency: CurrencyCode;
  rates: ExchangeRates;
  onClose: () => void;
  onAddDeposit: (
    goalId: string,
    deposit: {
      amountUSD: number;
      originalAmount: number;
      originalCurrency: CurrencyCode;
      date: string;
      note?: string;
    }
  ) => void;
}

export function SavingsDepositModal({
  goal,
  activeCurrency,
  rates,
  onClose,
  onAddDeposit,
}: SavingsDepositModalProps) {
  const [amountInput, setAmountInput] = useState('');
  const [entryCurrency, setEntryCurrency] = useState<CurrencyCode>(activeCurrency);
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!goal) return;
    setAmountInput('');
    setEntryCurrency(activeCurrency);
    setDate(getTodayISO());
    setNote('');
    setError('');
  }, [goal, activeCurrency]);

  if (!goal) return null;

  const parsedAmount = Number(amountInput);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const depositUSD = isValidAmount
    ? convertToUSD(parsedAmount, entryCurrency, rates)
    : 0;

  const projectedSavedUSD = goal.savedAmountUSD + depositUSD;
  const projectedPct =
    goal.targetAmountUSD > 0
      ? Math.min(
          100,
          Math.round((projectedSavedUSD / goal.targetAmountUSD) * 100)
        )
      : 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!goal) return;
    if (!isValidAmount) {
      setError('يرجى إدخال مبلغ دفعة صحيح أكبر من صفر.');
      return;
    }
    if (!date) {
      setError('يرجى تحديد تاريخ الدفعة.');
      return;
    }

    onAddDeposit(goal.id, {
      amountUSD: depositUSD,
      originalAmount: parsedAmount,
      originalCurrency: entryCurrency,
      date,
      note: note.trim() || undefined,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="savings-deposit-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="savings-deposit-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate"
            >
              إضافة دفعة للهدف
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {goal.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1 text-xs tabular-nums">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>الرصيد المدخر حالياً</span>
              <span
                dir="ltr"
                className="inline-block font-mono font-semibold text-slate-900 dark:text-slate-100"
              >
                {formatCurrency(goal.savedAmountUSD, activeCurrency, rates)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>المتبقي للوصول للهدف</span>
              <span dir="ltr" className="inline-block font-mono">
                {formatCurrency(
                  Math.max(0, goal.targetAmountUSD - goal.savedAmountUSD),
                  activeCurrency,
                  rates
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="deposit-amount"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                مبلغ الدفعة
              </label>
              <input
                id="deposit-amount"
                type="number"
                step="any"
                min="0"
                dir="ltr"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="deposit-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                العملة
              </label>
              <select
                id="deposit-currency"
                value={entryCurrency}
                onChange={(e) => setEntryCurrency(e.target.value as CurrencyCode)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {CURRENCY_LIST.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.nameAr} ({cur.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isValidAmount && (
            <p className="text-xs text-teal-700 dark:text-teal-400 tabular-nums">
              سترتفع نسبة الإنجاز إلى{' '}
              <strong className="font-mono">{projectedPct}%</strong> (إجمالي{' '}
              <strong dir="ltr" className="inline-block font-mono">
                {formatCurrency(projectedSavedUSD, activeCurrency, rates)}
              </strong>
              )
            </p>
          )}

          <div>
            <label
              htmlFor="deposit-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              تاريخ الدفعة
            </label>
            <input
              id="deposit-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="deposit-note"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              ملاحظة (اختياري)
            </label>
            <input
              id="deposit-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: استقطاع من راتب هذا الشهر..."
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              تأكيد الإيداع
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
