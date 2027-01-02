import { useState } from 'react';
import { CATEGORIES } from '../constants';
import {
  CurrencyCode,
  ExchangeRates,
  Transaction,
  TransactionType,
} from '../types';
import { formatCompactCurrency, formatCurrency } from '../utils/currency';
import { formatMonthShortAr, getMonthKey } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface CashflowBarChartProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  rates: ExchangeRates;
}

export function CashflowBarChart({
  transactions,
  currency,
  rates,
}: CashflowBarChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const monthMap = new Map<string, { income: number; expense: number }>();
  transactions.forEach((tx) => {
    const key = getMonthKey(tx.date);
    const current = monthMap.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === TransactionType.INCOME) {
      current.income += tx.amountUSD;
    } else {
      current.expense += tx.amountUSD;
    }
    monthMap.set(key, current);
  });

  const sortedMonths = Array.from(monthMap.keys()).sort().slice(-6);
  const data = sortedMonths.map((monthKey) => ({
    monthKey,
    label: formatMonthShortAr(monthKey),
    income: monthMap.get(monthKey)?.income ?? 0,
    expense: monthMap.get(monthKey)?.expense ?? 0,
  }));

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        لا توجد بيانات كافية لعرض التدفق المالي.
      </div>
    );
  }

  const maxUSD = Math.max(
    100,
    ...data.flatMap((d) => [d.income, d.expense])
  );

  const activeDatum =
    data.find((d) => d.monthKey === hoveredMonth) ?? data[data.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-700 dark:bg-teal-500 inline-block" />
            الدخل
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600 inline-block" />
            المصاريف
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {activeDatum.label}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            دخل:{' '}
            <strong
              dir="ltr"
              className="inline-block font-mono text-teal-700 dark:text-teal-400"
            >
              {formatCurrency(activeDatum.income, currency, rates)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            مصاريف:{' '}
            <strong
              dir="ltr"
              className="inline-block font-mono text-slate-800 dark:text-slate-200"
            >
              {formatCurrency(activeDatum.expense, currency, rates)}
            </strong>
          </span>
        </div>
      </div>

      <div className="relative h-60 flex gap-3 items-end pt-4">
        <div
          dir="ltr"
          className="flex flex-col justify-between h-full text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 pb-6 shrink-0 text-left"
        >
          <span>{formatCompactCurrency(maxUSD, currency, rates)}</span>
          <span>{formatCompactCurrency(maxUSD * 0.5, currency, rates)}</span>
          <span>0</span>
        </div>

        <div className="flex-1 h-full flex flex-col justify-end relative">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none">
            <div className="border-b border-dashed border-slate-200 dark:border-slate-800 w-full" />
            <div className="border-b border-dashed border-slate-200 dark:border-slate-800 w-full" />
            <div className="border-b border-slate-200 dark:border-slate-800 w-full" />
          </div>

          <div className="relative z-10 flex items-end justify-around gap-2 sm:gap-4 h-full pt-1">
            {data.map((item) => {
              const incomePct = Math.max(
                item.income > 0 ? 4 : 0,
                Math.round((item.income / maxUSD) * 100)
              );
              const expensePct = Math.max(
                item.expense > 0 ? 4 : 0,
                Math.round((item.expense / maxUSD) * 100)
              );
              const isActive = activeDatum.monthKey === item.monthKey;

              return (
                <button
                  key={item.monthKey}
                  type="button"
                  onMouseEnter={() => setHoveredMonth(item.monthKey)}
                  onFocus={() => setHoveredMonth(item.monthKey)}
                  onClick={() => setHoveredMonth(item.monthKey)}
                  className="group flex-1 h-full flex flex-col items-center justify-end focus:outline-none"
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1.5 pb-1">
                    <div
                      style={{ height: `${incomePct}%` }}
                      className={`w-3.5 sm:w-5 rounded-t transition-opacity duration-150 ${
                        isActive
                          ? 'bg-teal-700 dark:bg-teal-500 opacity-100'
                          : 'bg-teal-700/80 dark:bg-teal-500/75 group-hover:opacity-100'
                      }`}
                    />
                    <div
                      style={{ height: `${expensePct}%` }}
                      className={`w-3.5 sm:w-5 rounded-t transition-opacity duration-150 ${
                        isActive
                          ? 'bg-slate-500 dark:bg-slate-400 opacity-100'
                          : 'bg-slate-400/75 dark:bg-slate-600/80 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                  <span
                    className={`h-6 flex items-center text-[11px] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'font-semibold text-slate-900 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CategoryDonutChartProps {
  expenses: Transaction[];
  currency: CurrencyCode;
  rates: ExchangeRates;
}

export function CategoryDonutChart({
  expenses,
  currency,
  rates,
}: CategoryDonutChartProps) {
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);

  const totalsByCategory = new Map<string, number>();
  let totalExpenseUSD = 0;

  expenses.forEach((tx) => {
    totalExpenseUSD += tx.amountUSD;
    totalsByCategory.set(
      tx.categoryId,
      (totalsByCategory.get(tx.categoryId) ?? 0) + tx.amountUSD
    );
  });

  const ranked = Array.from(totalsByCategory.entries())
    .map(([catId, amountUSD]) => {
      const cat = CATEGORIES.find((c) => c.id === catId);
      return {
        id: catId,
        nameAr: cat?.nameAr ?? 'أخرى',
        color: cat?.color ?? '#64748B',
        iconName: cat?.iconName ?? 'more-horizontal',
        amountUSD,
        share: totalExpenseUSD > 0 ? (amountUSD / totalExpenseUSD) * 100 : 0,
      };
    })
    .sort((a, b) => b.amountUSD - a.amountUSD);

  if (ranked.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        لا توجد مصاريف مسجلة في هذه الفترة.
      </div>
    );
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeShare = 0;

  const focusedItem = ranked.find((item) => item.id === hoveredCatId) ?? null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      <div className="md:col-span-5 flex justify-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg
            viewBox="0 0 160 160"
            className="w-full h-full -rotate-90"
            aria-label="توزيع المصاريف حسب الفئة"
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth="18"
              className="text-slate-100 dark:text-slate-800"
            />
            {ranked.map((item) => {
              const dashLength = (item.share / 100) * circumference;
              const dashOffset = -(cumulativeShare / 100) * circumference;
              cumulativeShare += item.share;
              const isDimmed =
                hoveredCatId !== null && hoveredCatId !== item.id;

              return (
                <circle
                  key={item.id}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke={item.color}
                  strokeWidth={hoveredCatId === item.id ? 21 : 18}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-opacity duration-150 cursor-pointer"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setHoveredCatId(item.id)}
                  onMouseLeave={() => setHoveredCatId(null)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
              {focusedItem ? focusedItem.nameAr : 'إجمالي المصاريف'}
            </span>
            <span
              dir="ltr"
              className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
            >
              {formatCompactCurrency(
                focusedItem ? focusedItem.amountUSD : totalExpenseUSD,
                currency,
                rates
              )}
            </span>
            {focusedItem && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {focusedItem.share.toFixed(1)}%
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="md:col-span-7 space-y-2.5">
        {ranked.slice(0, 6).map((item) => {
          const isHighlighted = hoveredCatId === item.id;
          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredCatId(item.id)}
              onMouseLeave={() => setHoveredCatId(null)}
              className={`flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg transition-colors cursor-default ${
                isHighlighted ? 'bg-slate-100/80 dark:bg-slate-800/70' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <CategoryIcon
                  name={item.iconName}
                  className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0"
                />
                <span className="text-sm text-slate-700 dark:text-slate-200 truncate">
                  {item.nameAr}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {item.share.toFixed(0)}%
                </span>
                <span
                  dir="ltr"
                  className="inline-block text-sm font-mono font-medium text-slate-900 dark:text-slate-100"
                >
                  {formatCurrency(item.amountUSD, currency, rates)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
