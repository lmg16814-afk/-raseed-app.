import { Pencil, Plus, Repeat, Search, Trash2, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES, PAYMENT_METHOD_LABELS } from '../constants';
import {
  CurrencyCode,
  ExchangeRates,
  Transaction,
  TransactionType,
} from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDateAr, formatMonthKeyAr, getMonthKey } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface TransactionsViewProps {
  transactions: Transaction[];
  availableMonths: string[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onRepeatTransaction: (tx: Transaction) => void;
}

type TypeFilter = 'all' | TransactionType;
type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export function TransactionsView({
  transactions,
  availableMonths,
  currency,
  rates,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onRepeatTransaction,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter)
          return false;
        if (monthFilter !== 'all' && getMonthKey(tx.date) !== monthFilter)
          return false;
        if (query) {
          const catName =
            CATEGORIES.find((c) => c.id === tx.categoryId)?.nameAr ?? '';
          const haystack = `${tx.title} ${tx.notes ?? ''} ${catName}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') {
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
        }
        if (sortBy === 'date_asc') {
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        }
        if (sortBy === 'amount_desc') {
          return b.amountUSD - a.amountUSD;
        }
        return a.amountUSD - b.amountUSD;
      });
  }, [
    transactions,
    searchQuery,
    typeFilter,
    categoryFilter,
    monthFilter,
    sortBy,
  ]);

  const filteredTotalUSD = useMemo(() => {
    return filtered.reduce((acc, tx) => {
      return tx.type === TransactionType.INCOME
        ? acc + tx.amountUSD
        : acc - tx.amountUSD;
    }, 0);
  }, [filtered]);

  function handleResetFilters() {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setMonthFilter('all');
    setSortBy('date_desc');
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    monthFilter !== 'all';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            سجل المعاملات
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            بحث وتصفية وتعديل جميع المصاريف والإيرادات المسجلة
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm tabular-nums text-slate-600 dark:text-slate-300">
          <span>
            النتائج: <strong className="font-mono">{filtered.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            الصافي:{' '}
            <strong
              dir="ltr"
              className={`inline-block font-mono ${
                filteredTotalUSD >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {formatCurrency(filteredTotalUSD, currency, rates, {
                signed: true,
              })}
            </strong>
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالوصف، الفئة أو الملاحظات..."
              className="w-full h-10 pr-10 pl-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="md:col-span-3">
            <div className="grid grid-cols-3 gap-1 p-1 h-10 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter(TransactionType.EXPENSE)}
                className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === TransactionType.EXPENSE
                    ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                مصاريف
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter(TransactionType.INCOME)}
                className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === TransactionType.INCOME
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                دخل
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="تصفية حسب الفئة"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">كل الفئات</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="تصفية حسب الشهر"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">كل الأشهر</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthKeyAr(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-sort"
              className="text-xs text-slate-500 dark:text-slate-400"
            >
              ترتيب حسب:
            </label>
            <select
              id="tx-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="date_desc">الأحدث تاريخاً</option>
              <option value="date_asc">الأقدم تاريخاً</option>
              <option value="amount_desc">الأعلى مبلغاً</option>
              <option value="amount_asc">الأقل مبلغاً</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              إعادة ضبط التصفية
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Wallet className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              {transactions.length === 0
                ? 'لا توجد معاملات مسجلة حتى الآن'
                : 'لا توجد نتائج تطابق شروط البحث الحالية'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {transactions.length === 0
                ? 'أضف أول معاملة للبدء في تتبع مصاريفك.'
                : 'جرّب تعديل كلمات البحث أو إعادة ضبط التصفية.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  عرض جميع المعاملات
                </button>
              )}
              <button
                type="button"
                onClick={onAddTransaction}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة معاملة</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5 whitespace-nowrap">المعاملة</th>
                  <th className="py-3 px-4 whitespace-nowrap">الفئة</th>
                  <th className="py-3 px-4 whitespace-nowrap">طريقة الدفع</th>
                  <th className="py-3 px-4 whitespace-nowrap">التاريخ</th>
                  <th className="py-3 px-4 whitespace-nowrap text-left">
                    المبلغ
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap text-left">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((tx) => {
                  const category = CATEGORIES.find(
                    (c) => c.id === tx.categoryId
                  );
                  const isExpense = tx.type === TransactionType.EXPENSE;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-5 min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {tx.title}
                          </p>
                          {tx.isRecurring && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-[11px] font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap shrink-0">
                              <Repeat className="w-3 h-3 shrink-0" />
                              <span>متكررة شهرياً</span>
                            </span>
                          )}
                        </div>
                        {tx.notes && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                            {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                          <CategoryIcon
                            name={category?.iconName ?? 'more-horizontal'}
                            className="w-3.5 h-3.5 text-slate-400"
                          />
                          <span>{category?.nameAr ?? 'أخرى'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400 tabular-nums">
                        {formatDateAr(tx.date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-left tabular-nums">
                        <span
                          dir="ltr"
                          className={`inline-block font-mono font-semibold ${
                            isExpense
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isExpense ? '-' : '+'}
                          {formatCurrency(Math.abs(tx.amountUSD), currency, rates)}
                        </span>
                        {tx.originalCurrency !== currency && (
                          <span className="block text-[11px] font-mono text-slate-400 dark:text-slate-500">
                            أصل:{' '}
                            <span dir="ltr" className="inline-block">
                              {formatCurrency(
                                tx.originalAmount,
                                tx.originalCurrency,
                                rates,
                                { fromRawAmount: true }
                              )}
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-left">
                        <div className="inline-flex items-center gap-1.5">
                          {tx.isRecurring && (
                            <button
                              type="button"
                              onClick={() => onRepeatTransaction(tx)}
                              aria-label={`تكرار ${tx.title} للشهر الجديد`}
                              title="تكرار للشهر الجديد"
                              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/40 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap"
                            >
                              <Repeat className="w-3.5 h-3.5 shrink-0" />
                              <span>تكرار للشهر الجديد</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            aria-label={`تعديل ${tx.title}`}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx)}
                            aria-label={`حذف ${tx.title}`}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-red-200/80 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
