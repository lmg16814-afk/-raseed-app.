import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  CURRENCIES,
  CURRENCY_LIST,
  SAVINGS_GOAL_COLORS,
} from '../constants';
import { CurrencyCode, ExchangeRates, SavingsGoal } from '../types';
import { convertFromUSD, convertToUSD, formatCurrency } from '../utils/currency';

interface SavingsGoalModalProps {
  open: boolean;
  editingGoal: SavingsGoal | null;
  activeCurrency: CurrencyCode;
  rates: ExchangeRates;
  onClose: () => void;
  onSave: (
    data: {
      title: string;
      targetAmountUSD: number;
      targetDate?: string;
      color: string;
    },
    existingId?: string
  ) => void;
}

export function SavingsGoalModal({
  open,
  editingGoal,
  activeCurrency,
  rates,
  onClose,
  onSave,
}: SavingsGoalModalProps) {
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [entryCurrency, setEntryCurrency] = useState<CurrencyCode>(activeCurrency);
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState(SAVINGS_GOAL_COLORS[0].value);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingGoal) {
      setTitle(editingGoal.title);
      const converted = convertFromUSD(
        editingGoal.targetAmountUSD,
        activeCurrency,
        rates
      );
      setTargetInput(
        converted.toFixed(CURRENCIES[activeCurrency].decimals)
      );
      setEntryCurrency(activeCurrency);
      setTargetDate(editingGoal.targetDate ?? '');
      setColor(editingGoal.color || SAVINGS_GOAL_COLORS[0].value);
    } else {
      setTitle('');
      setTargetInput('');
      setEntryCurrency(activeCurrency);
      setTargetDate('');
      setColor(SAVINGS_GOAL_COLORS[0].value);
    }
  }, [open, editingGoal, activeCurrency, rates]);

  if (!open) return null;

  const parsedTarget = Number(targetInput);
  const isValidTarget = !Number.isNaN(parsedTarget) && parsedTarget > 0;
  const targetUSDPreview = isValidTarget
    ? convertToUSD(parsedTarget, entryCurrency, rates)
    : 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('يرجى إدخال اسم هدف الادخار.');
      return;
    }
    if (!isValidTarget) {
      setError('يرجى إدخال المبلغ المستهدف بشكل صحيح.');
      return;
    }

    onSave(
      {
        title: trimmed,
        targetAmountUSD: convertToUSD(parsedTarget, entryCurrency, rates),
        targetDate: targetDate || undefined,
        color,
      },
      editingGoal?.id
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="savings-goal-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="savings-goal-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingGoal ? 'تعديل هدف الادخار' : 'إنشاء هدف ادخار جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="goal-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              اسم الهدف
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: صندوق الطوارئ، سيارة جديدة، رحلة..."
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="goal-target"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                المبلغ المستهدف
              </label>
              <input
                id="goal-target"
                type="number"
                step="any"
                min="0"
                dir="ltr"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="goal-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                عملة الإدخال
              </label>
              <select
                id="goal-currency"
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

          {isValidTarget && entryCurrency !== activeCurrency && (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              يعادل بالعملة المختارة:{' '}
              <strong
                dir="ltr"
                className="inline-block font-mono text-slate-700 dark:text-slate-200"
              >
                {formatCurrency(targetUSDPreview, activeCurrency, rates)}
              </strong>
            </p>
          )}

          <div>
            <label
              htmlFor="goal-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              التاريخ المستهدف (اختياري)
            </label>
            <input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
              لون شريط التقدم
            </span>
            <div className="flex items-center gap-3">
              {SAVINGS_GOAL_COLORS.map((item) => {
                const selected = color === item.value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setColor(item.value)}
                    aria-label={item.label}
                    title={item.label}
                    className={`w-8 h-8 rounded-lg transition-transform ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: item.value }}
                  />
                );
              })}
            </div>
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
              {editingGoal ? 'حفظ التعديلات' : 'إنشاء الهدف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
