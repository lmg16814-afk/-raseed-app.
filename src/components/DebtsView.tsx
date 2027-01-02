import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  HandCoins,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CurrencyCode,
  DebtRecord,
  DebtType,
  ExchangeRates,
} from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDateAr } from '../utils/date';

interface DebtsViewProps {
  debts: DebtRecord[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  onAddDebt: () => void;
  onEditDebt: (debt: DebtRecord) => void;
  onDeleteDebt: (debt: DebtRecord) => void;
  onToggleSettled: (debtId: string) => void;
}

type DebtFilter = 'all' | 'receivable' | 'payable' | 'settled';

export function DebtsView({
  debts,
  currency,
  rates,
  onAddDebt,
  onEditDebt,
  onDeleteDebt,
  onToggleSettled,
}: DebtsViewProps) {
  const [filter, setFilter] = useState<DebtFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeReceivableUSD = debts
    .filter((d) => !d.isSettled && d.type === DebtType.RECEIVABLE)
    .reduce((sum, d) => sum + d.amountUSD, 0);

  const activePayableUSD = debts
    .filter((d) => !d.isSettled && d.type === DebtType.PAYABLE)
    .reduce((sum, d) => sum + d.amountUSD, 0);

  const netDebtPositionUSD = activeReceivableUSD - activePayableUSD;
  const settledCount = debts.filter((d) => d.isSettled).length;

  const filteredDebts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return debts
      .filter((d) => {
        if (filter === 'receivable' && (d.isSettled || d.type !== DebtType.RECEIVABLE)) {
          return false;
        }
        if (filter === 'payable' && (d.isSettled || d.type !== DebtType.PAYABLE)) {
          return false;
        }
        if (filter === 'settled' && !d.isSettled) {
          return false;
        }
        if (q) {
          const text = `${d.personName} ${d.notes ?? ''}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isSettled !== b.isSettled) return a.isSettled ? 1 : -1;
        return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      });
  }, [debts, filter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            الديون والسلف
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            تنظيم المبالغ المستحقة لك عند الآخرين والالتزامات التي عليك وتوثيق السداد
          </p>
        </div>

        <button
          type="button"
          onClick={onAddDebt}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>تسجيل دين / سلفة</span>
        </button>
      </div>

      {/* 4-Column Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            لي عند الآخرين (قائم)
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            <span dir="ltr" className="inline-block">
              {formatCurrency(activeReceivableUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {
              debts.filter(
                (d) => !d.isSettled && d.type === DebtType.RECEIVABLE
              ).length
            }{' '}
            ذمم نشطة
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            عليّ للآخرين (قائم)
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
            <span dir="ltr" className="inline-block">
              {formatCurrency(activePayableUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {
              debts.filter((d) => !d.isSettled && d.type === DebtType.PAYABLE)
                .length
            }{' '}
            التزامات نشطة
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            صافي موقف الديون
          </p>
          <p
            className={`mt-2 text-2xl font-mono font-semibold tabular-nums ${
              netDebtPositionUSD >= 0
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            <span dir="ltr" className="inline-block">
              {formatCurrency(netDebtPositionUSD, currency, rates, {
                signed: true,
              })}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {netDebtPositionUSD > 0
              ? 'صافي مستحق لصالحك'
              : netDebtPositionUSD < 0
                ? 'صافي مستحق عليك'
                : 'لا توجد التزامات صافية'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            السجلات المسددة
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {settledCount} / {debts.length}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            سجلات تم إغلاقها وسدادها
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم الشخص أو الملاحظة..."
            className="w-full h-10 pr-10 pl-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'receivable', label: 'لي عند الآخرين' },
              { id: 'payable', label: 'عليّ للآخرين' },
              { id: 'settled', label: 'تم سدادها' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Debts List */}
      {filteredDebts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-16 text-center">
          <HandCoins className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-medium text-slate-800 dark:text-slate-200">
            {debts.length === 0
              ? 'لا توجد ديون أو سلف مسجلة'
              : 'لا توجد سجلات تطابق التصفية الحالية'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {debts.length === 0
              ? 'سجّل المبالغ التي أقرضتها أو اقترضتها لمتابعة مواعيد السداد بوضوح.'
              : 'جرّب تغيير التصفية أو مسح عبارة البحث.'}
          </p>
          <button
            type="button"
            onClick={onAddDebt}
            className="mt-5 inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل دين / سلفة</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredDebts.map((debt) => {
            const isReceivable = debt.type === DebtType.RECEIVABLE;
            return (
              <div
                key={debt.id}
                className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 transition-opacity ${
                  debt.isSettled ? 'opacity-75' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        debt.isSettled
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          : isReceivable
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            : 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                      }`}
                    >
                      {debt.isSettled ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isReceivable ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3
                        className={`text-base font-semibold truncate ${
                          debt.isSettled
                            ? 'line-through text-slate-500 dark:text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {debt.personName}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`font-medium ${
                            debt.isSettled
                              ? 'text-slate-500 dark:text-slate-400'
                              : isReceivable
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {isReceivable ? 'لي عنده' : 'عليّ له'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          تاريخ: {formatDateAr(debt.date)}
                        </span>
                        {debt.dueDate && !debt.isSettled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              الاستحقاق: {formatDateAr(debt.dueDate)}
                            </span>
                          </>
                        )}
                        {debt.isSettled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              مسدد{' '}
                              {debt.settledAt
                                ? `(${formatDateAr(debt.settledAt)})`
                                : ''}
                            </span>
                          </>
                        )}
                      </div>
                      {debt.notes && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {debt.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-left shrink-0 tabular-nums">
                    <p
                      dir="ltr"
                      className={`text-lg font-mono font-semibold ${
                        debt.isSettled
                          ? 'text-slate-500 dark:text-slate-400'
                          : isReceivable
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatCurrency(debt.amountUSD, currency, rates)}
                    </p>
                    {debt.originalCurrency !== currency && (
                      <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                        أصل:{' '}
                        <span dir="ltr" className="inline-block">
                          {formatCurrency(
                            debt.originalAmount,
                            debt.originalCurrency,
                            rates,
                            { fromRawAmount: true }
                          )}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onToggleSettled(debt.id)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      debt.isSettled
                        ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white'
                    }`}
                  >
                    {debt.isSettled ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة فتح الدين</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تم السداد</span>
                      </>
                    )}
                  </button>

                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditDebt(debt)}
                      aria-label={`تعديل سجل ${debt.personName}`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDebt(debt)}
                      aria-label={`حذف سجل ${debt.personName}`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-red-200/80 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
