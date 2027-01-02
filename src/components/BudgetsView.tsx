import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, CURRENCIES } from '../constants';
import {
  CategoryBudgets,
  CurrencyCode,
  ExchangeRates,
  Transaction,
  TransactionType,
} from '../types';
import {
  convertFromUSD,
  convertToUSD,
  formatCurrency,
} from '../utils/currency';
import { formatMonthKeyAr, getMonthKey } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgetsUSD: CategoryBudgets;
  selectedMonth: string;
  availableMonths: string[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  onSelectMonth: (month: string) => void;
  onUpdateBudget: (categoryId: string, newBudgetUSD: number) => void;
}

export function BudgetsView({
  transactions,
  budgetsUSD,
  selectedMonth,
  availableMonths,
  currency,
  rates,
  onSelectMonth,
  onUpdateBudget,
}: BudgetsViewProps) {
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState('');

  const targetMonth =
    selectedMonth === 'all' ? availableMonths[0] ?? '2026-11' : selectedMonth;

  const monthExpenses = transactions.filter(
    (tx) =>
      tx.type === TransactionType.EXPENSE &&
      getMonthKey(tx.date) === targetMonth
  );

  const expenseCategories = CATEGORIES.filter(
    (c) => c.type === TransactionType.EXPENSE
  );

  const spentByCategory = new Map<string, number>();
  monthExpenses.forEach((tx) => {
    spentByCategory.set(
      tx.categoryId,
      (spentByCategory.get(tx.categoryId) ?? 0) + tx.amountUSD
    );
  });

  const totalBudgetUSD = expenseCategories.reduce(
    (sum, cat) => sum + (budgetsUSD[cat.id] ?? 0),
    0
  );
  const totalSpentUSD = monthExpenses.reduce((sum, tx) => sum + tx.amountUSD, 0);
  const overallPercent =
    totalBudgetUSD > 0 ? Math.round((totalSpentUSD / totalBudgetUSD) * 100) : 0;

  function startEdit(catId: string) {
    const currentUSD = budgetsUSD[catId] ?? 0;
    const displayVal = convertFromUSD(currentUSD, currency, rates);
    const decimals = CURRENCIES[currency].decimals;
    setBudgetInput(displayVal.toFixed(decimals));
    setEditingCatId(catId);
  }

  function saveEdit(catId: string) {
    const val = Number(budgetInput);
    if (!Number.isNaN(val) && val >= 0) {
      const usdVal = convertToUSD(val, currency, rates);
      onUpdateBudget(catId, usdVal);
    }
    setEditingCatId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            الميزانيات الشهرية
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            تحديد سقف الإنفاق الشهري لكل فئة ومراقبة الالتزام بالخطة المالية
          </p>
        </div>

        <select
          aria-label="اختيار شهر الميزانية"
          value={targetMonth}
          onChange={(e) => onSelectMonth(e.target.value)}
          className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          {availableMonths.map((month) => (
            <option key={month} value={month}>
              {formatMonthKeyAr(month)}
            </option>
          ))}
        </select>
      </div>

      {/* Overall Monthly Budget Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              إجمالي الميزانية المخططة ({formatMonthKeyAr(targetMonth)})
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5 tabular-nums">
              <span
                dir="ltr"
                className="inline-block text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100"
              >
                {formatCurrency(totalSpentUSD, currency, rates)}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                من أصل{' '}
                <strong
                  dir="ltr"
                  className="inline-block font-mono text-slate-700 dark:text-slate-200"
                >
                  {formatCurrency(totalBudgetUSD, currency, rates)}
                </strong>
              </span>
            </div>
          </div>

          <div className="text-left tabular-nums">
            <span
              className={`text-sm font-semibold ${
                overallPercent > 100
                  ? 'text-red-600 dark:text-red-400'
                  : overallPercent >= 80
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {overallPercent}% مستخدم ·{' '}
              {overallPercent > 100
                ? 'تجاوز الحد الإجمالي'
                : overallPercent >= 80
                  ? 'اقترب من الحد'
                  : 'ضمن الميزانية'}
            </span>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              overallPercent > 100
                ? 'bg-red-600 dark:bg-red-500'
                : overallPercent >= 80
                  ? 'bg-amber-500'
                  : 'bg-teal-700 dark:bg-teal-500'
            }`}
            style={{ width: `${Math.min(100, overallPercent)}%` }}
          />
        </div>
      </div>

      {/* Category Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {expenseCategories.map((cat) => {
          const limitUSD = budgetsUSD[cat.id] ?? 0;
          const spentUSD = spentByCategory.get(cat.id) ?? 0;
          const pct = limitUSD > 0 ? Math.round((spentUSD / limitUSD) * 100) : 0;
          const remainingUSD = limitUSD - spentUSD;
          const isEditing = editingCatId === cat.id;

          const statusLabel =
            limitUSD === 0
              ? 'بدون حد محدد'
              : pct > 100
                ? 'تجاوز الميزانية'
                : pct >= 75
                  ? 'اقترب من الحد'
                  : 'ضمن الحد';

          const statusColor =
            limitUSD === 0
              ? 'text-slate-500 dark:text-slate-400'
              : pct > 100
                ? 'text-red-600 dark:text-red-400'
                : pct >= 75
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400';

          const barColor =
            pct > 100
              ? 'bg-red-600 dark:bg-red-500'
              : pct >= 75
                ? 'bg-amber-500'
                : 'bg-teal-700 dark:bg-teal-500';

          return (
            <div
              key={cat.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {cat.nameAr}
                    </h3>
                    <p className={`text-xs font-medium mt-0.5 ${statusColor}`}>
                      {statusLabel}
                      {limitUSD > 0 ? ` · ${pct}%` : ''}
                    </p>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(cat.id)}
                    aria-label={`تعديل ميزانية ${cat.nameAr}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    dir="ltr"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    aria-label={`السقف الشهري لـ ${cat.nameAr}`}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => saveEdit(cat.id)}
                    aria-label="حفظ"
                    className="h-9 w-9 flex items-center justify-center rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition-colors shrink-0"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCatId(null)}
                    aria-label="إلغاء"
                    className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{
                        width: `${limitUSD > 0 ? Math.min(100, pct) : 0}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      المصروف:{' '}
                      <strong
                        dir="ltr"
                        className="inline-block font-mono text-slate-900 dark:text-slate-100"
                      >
                        {formatCurrency(spentUSD, currency, rates)}
                      </strong>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      السقف:{' '}
                      <strong
                        dir="ltr"
                        className="inline-block font-mono text-slate-700 dark:text-slate-200"
                      >
                        {formatCurrency(limitUSD, currency, rates)}
                      </strong>
                    </span>
                  </div>
                  {limitUSD > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {remainingUSD >= 0 ? 'المتبقي: ' : 'الزيادة: '}
                      <span
                        dir="ltr"
                        className={`inline-block font-mono font-medium ${
                          remainingUSD >= 0
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {formatCurrency(Math.abs(remainingUSD), currency, rates)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
