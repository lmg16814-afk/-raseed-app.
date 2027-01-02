import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  Lightbulb,
  MessageCircle,
  Pencil,
  PiggyBank,
  Plus,
  Repeat,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { CATEGORIES, CURRENCIES, PAYMENT_METHOD_LABELS } from '../constants';
import {
  CurrencyCode,
  DebtRecord,
  DebtType,
  ExchangeRates,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types';
import {
  convertFromUSD,
  convertToUSD,
  formatCurrency,
} from '../utils/currency';
import {
  formatDateAr,
  formatMonthKeyAr,
  getMonthKey,
  getPreviousMonthKey,
  getTodayISO,
} from '../utils/date';
import { exportReportPdf } from '../utils/exportPdf';
import { CategoryIcon } from './CategoryIcon';
import { CashflowBarChart, CategoryDonutChart } from './OverviewCharts';

interface OverviewViewProps {
  transactions: Transaction[];
  debts: DebtRecord[];
  savingsGoals: SavingsGoal[];
  selectedMonth: string;
  availableMonths: string[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  monthlyLimitUSD: number;
  onUpdateMonthlyLimit: (limitUSD: number) => void;
  onSelectMonth: (month: string) => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onRepeatTransaction: (tx: Transaction) => void;
  onNavigateToTransactions: () => void;
  onQuickAddDebt: (
    data: Omit<DebtRecord, 'id' | 'createdAt' | 'isSettled' | 'settledAt'>
  ) => void;
  onToggleDebtSettled: (debtId: string) => void;
  onNavigateToDebts: () => void;
  onCreateSavingsGoal: () => void;
  onOpenSavingsDeposit: (goal: SavingsGoal) => void;
  onNavigateToSavings: () => void;
}

export function OverviewView({
  transactions,
  debts,
  savingsGoals,
  selectedMonth,
  availableMonths,
  currency,
  rates,
  monthlyLimitUSD,
  onUpdateMonthlyLimit,
  onSelectMonth,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onRepeatTransaction,
  onNavigateToTransactions,
  onQuickAddDebt,
  onToggleDebtSettled,
  onNavigateToDebts,
  onCreateSavingsGoal,
  onOpenSavingsDeposit,
  onNavigateToSavings,
}: OverviewViewProps) {
  const [copiedReport, setCopiedReport] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [recentFilter, setRecentFilter] = useState<
    'all' | TransactionType.INCOME | TransactionType.EXPENSE
  >('all');
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState('');

  // Quick-add debt form state
  const [showQuickDebtForm, setShowQuickDebtForm] = useState(false);
  const [quickDebtType, setQuickDebtType] = useState<DebtType>(
    DebtType.RECEIVABLE
  );
  const [quickDebtPerson, setQuickDebtPerson] = useState('');
  const [quickDebtAmount, setQuickDebtAmount] = useState('');
  const [quickDebtNote, setQuickDebtNote] = useState('');
  const [quickDebtError, setQuickDebtError] = useState('');

  const activeReceivables = debts.filter(
    (d) => !d.isSettled && d.type === DebtType.RECEIVABLE
  );
  const activePayables = debts.filter(
    (d) => !d.isSettled && d.type === DebtType.PAYABLE
  );
  const totalReceivableUSD = activeReceivables.reduce(
    (sum, d) => sum + d.amountUSD,
    0
  );
  const totalPayableUSD = activePayables.reduce(
    (sum, d) => sum + d.amountUSD,
    0
  );

  function handleQuickDebtSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = quickDebtPerson.trim();
    const parsedAmount = parseFloat(quickDebtAmount);
    if (!trimmedName) {
      setQuickDebtError('يرجى إدخال اسم الشخص.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setQuickDebtError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    onQuickAddDebt({
      personName: trimmedName,
      type: quickDebtType,
      amountUSD: convertToUSD(parsedAmount, currency, rates),
      originalAmount: parsedAmount,
      originalCurrency: currency,
      date: getTodayISO(),
      notes: quickDebtNote.trim() || undefined,
    });
    setQuickDebtPerson('');
    setQuickDebtAmount('');
    setQuickDebtNote('');
    setQuickDebtError('');
    setShowQuickDebtForm(false);
  }

  const periodTransactions =
    selectedMonth === 'all'
      ? transactions
      : transactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);

  const incomeTx = periodTransactions.filter(
    (tx) => tx.type === TransactionType.INCOME
  );
  const expenseTx = periodTransactions.filter(
    (tx) => tx.type === TransactionType.EXPENSE
  );

  const totalIncomeUSD = incomeTx.reduce((sum, tx) => sum + tx.amountUSD, 0);
  const totalExpenseUSD = expenseTx.reduce((sum, tx) => sum + tx.amountUSD, 0);
  const netBalanceUSD = totalIncomeUSD - totalExpenseUSD;

  const savingsRate =
    totalIncomeUSD > 0
      ? Math.round(((totalIncomeUSD - totalExpenseUSD) / totalIncomeUSD) * 100)
      : 0;

  const filteredRecentBase =
    recentFilter === 'all'
      ? periodTransactions
      : periodTransactions.filter((tx) => tx.type === recentFilter);

  const recentTransactions = [...filteredRecentBase]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, 6);

  // Smart month-over-month comparison logic
  const comparisonMonthKey =
    selectedMonth === 'all' ? availableMonths[0] ?? '2026-11' : selectedMonth;
  const prevMonthKey = getPreviousMonthKey(comparisonMonthKey);

  const currentMonthExpenses = transactions.filter(
    (tx) =>
      tx.type === TransactionType.EXPENSE &&
      getMonthKey(tx.date) === comparisonMonthKey
  );
  const prevMonthExpenses = transactions.filter(
    (tx) =>
      tx.type === TransactionType.EXPENSE &&
      getMonthKey(tx.date) === prevMonthKey
  );

  const currMonthTotalUSD = currentMonthExpenses.reduce(
    (sum, tx) => sum + tx.amountUSD,
    0
  );
  const prevMonthTotalUSD = prevMonthExpenses.reduce(
    (sum, tx) => sum + tx.amountUSD,
    0
  );

  const diffUSD = currMonthTotalUSD - prevMonthTotalUSD;
  const pctChange =
    prevMonthTotalUSD > 0
      ? Math.round((diffUSD / prevMonthTotalUSD) * 100)
      : null;

  // Monthly budget limit metrics (always compares single month expenses to monthly limit)
  const budgetPct =
    monthlyLimitUSD > 0
      ? Math.round((currMonthTotalUSD / monthlyLimitUSD) * 100)
      : 0;
  const budgetRemainingUSD = monthlyLimitUSD - currMonthTotalUSD;
  const budgetBarColor =
    budgetPct > 95
      ? 'bg-red-600 dark:bg-red-500'
      : budgetPct >= 75
        ? 'bg-orange-500 dark:bg-orange-400'
        : 'bg-emerald-600 dark:bg-emerald-500';
  const budgetTextColor =
    monthlyLimitUSD === 0
      ? 'text-slate-500 dark:text-slate-400'
      : budgetPct > 95
        ? 'text-red-600 dark:text-red-400'
        : budgetPct >= 75
          ? 'text-orange-600 dark:text-orange-400'
          : 'text-emerald-700 dark:text-emerald-400';

  function handleStartEditLimit() {
    const converted = convertFromUSD(monthlyLimitUSD, currency, rates);
    const decimals = CURRENCIES[currency].decimals;
    setLimitInput(
      monthlyLimitUSD > 0
        ? converted.toFixed(decimals === 0 ? 0 : 2).replace(/\.00$/, '')
        : ''
    );
    setIsEditingLimit(true);
  }

  function handleSaveLimit() {
    const parsed = parseFloat(limitInput);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const usdValue = convertToUSD(parsed, currency, rates);
    onUpdateMonthlyLimit(usdValue);
    setIsEditingLimit(false);
  }

  // Top expense category in comparison month
  const currByCategory = new Map<string, number>();
  currentMonthExpenses.forEach((tx) => {
    currByCategory.set(
      tx.categoryId,
      (currByCategory.get(tx.categoryId) ?? 0) + tx.amountUSD
    );
  });
  const topCatEntry = Array.from(currByCategory.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];
  const topCatName = topCatEntry
    ? CATEGORIES.find((c) => c.id === topCatEntry[0])?.nameAr ?? 'أخرى'
    : null;
  const topCatPrevUSD = topCatEntry
    ? prevMonthExpenses
        .filter((tx) => tx.categoryId === topCatEntry[0])
        .reduce((sum, tx) => sum + tx.amountUSD, 0)
    : 0;

  let insightHeadline: ReactNode = '';
  let insightAdvice: ReactNode = '';
  let insightTone: 'positive' | 'warning' | 'neutral' = 'neutral';

  if (currMonthTotalUSD === 0 && prevMonthTotalUSD === 0) {
    insightHeadline = `لا توجد مصاريف مسجلة في ${formatMonthKeyAr(
      comparisonMonthKey
    )} أو ${formatMonthKeyAr(prevMonthKey)}.`;
    insightAdvice =
      'سجّل مصاريفك اليومية ليتمكن التطبيق من مقارنة إنفاقك الشهري واقتراح نصائح ادخارية مخصصة لك.';
    insightTone = 'neutral';
  } else if (prevMonthTotalUSD === 0) {
    insightHeadline = (
      <>
        بلغت مصاريفك في {formatMonthKeyAr(comparisonMonthKey)}{' '}
        <span dir="ltr" className="inline-block font-mono tabular-nums">
          {formatCurrency(currMonthTotalUSD, currency, rates)}
        </span>
        .
      </>
    );
    insightAdvice = topCatName
      ? `لا تتوفر بيانات مسجلة لشهر ${formatMonthKeyAr(
          prevMonthKey
        )} للمقارنة. تستحوذ فئة "${topCatName}" على النصيب الأكبر من إنفاقك هذا الشهر؛ خصص لها سقفاً شهرياً للحفاظ على معدل ادخار متوازن.`
      : 'استمر في تسجيل معاملاتك لبدء مقارنة أدائك المالي بين الأشهر.';
    insightTone = 'neutral';
  } else if (pctChange !== null && pctChange < -2) {
    insightHeadline = (
      <>
        انخفضت مصاريفك بنسبة {Math.abs(pctChange)}% عن شهر{' '}
        {formatMonthKeyAr(prevMonthKey)} (وفّرْت{' '}
        <span dir="ltr" className="inline-block font-mono tabular-nums">
          {formatCurrency(Math.abs(diffUSD), currency, rates)}
        </span>
        ).
      </>
    );
    insightAdvice =
      'أداء مالي ممتاز! يُنصح بتحويل جزء من هذا الفائض مباشرةً إلى أحد أهداف الادخار لتعزيز رصيدك الاحتياطي.';
    insightTone = 'positive';
  } else if (pctChange !== null && pctChange > 2) {
    insightHeadline = (
      <>
        ارتفعت مصاريفك بنسبة {pctChange}% مقارنة بشهر{' '}
        {formatMonthKeyAr(prevMonthKey)} (زيادة بمقدار{' '}
        <span dir="ltr" className="inline-block font-mono tabular-nums">
          {formatCurrency(diffUSD, currency, rates)}
        </span>
        ).
      </>
    );
    if (topCatName && topCatEntry && topCatEntry[1] > topCatPrevUSD) {
      insightAdvice = (
        <>
          الارتفاع تركز في فئة "{topCatName}" بمقدار{' '}
          <span dir="ltr" className="inline-block font-mono tabular-nums">
            {formatCurrency(topCatEntry[1] - topCatPrevUSD, currency, rates)}
          </span>{' '}
          إضافية؛ راجع مصاريف هذه الفئة وخفّض النفقات غير الضرورية خلال الأيام
          المتبقية.
        </>
      );
    } else {
      insightAdvice =
        'راجع بنود الصرف المتكررة هذا الشهر وحدد سقفاً واضحاً في قسم الميزانيات لضبط التدفق المالي.';
    }
    insightTone = 'warning';
  } else {
    insightHeadline = `مصاريفك في ${formatMonthKeyAr(
      comparisonMonthKey
    )} مستقرة تقريباً مقارنة بشهر ${formatMonthKeyAr(prevMonthKey)}.`;
    insightAdvice = topCatName
      ? `استقرار الإنفاق مؤشر جيد؛ وتُعد فئة "${topCatName}" أكبر بنود الصرف لديك حالياً. جرّب اقتطاع نسبة ثابتة من دخلك لأهداف الادخار.`
      : 'حافظ على هذا التوازن المالي مع تخصيص فائض الدخل الشهري للادخار.';
    insightTone = 'positive';
  }

  function buildReportText() {
    const periodLabel = formatMonthKeyAr(selectedMonth);
    const currencyInfo = CURRENCIES[currency];
    const lrm = '\u200E';

    const periodCatTotals = new Map<string, number>();
    expenseTx.forEach((tx) => {
      periodCatTotals.set(
        tx.categoryId,
        (periodCatTotals.get(tx.categoryId) ?? 0) + tx.amountUSD
      );
    });
    const topCategories = Array.from(periodCatTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([catId, amount]) => {
        const name = CATEGORIES.find((c) => c.id === catId)?.nameAr ?? 'أخرى';
        return `- ${name}: ${lrm}${formatCurrency(amount, currency, rates)}`;
      });

    const lines = [
      `*ملخص التقرير المالي — دربك*`,
      `الفترة: ${periodLabel}`,
      `العملة: ${currencyInfo.nameAr} (${currencyInfo.symbol})`,
      ``,
      `• إجمالي الدخل: ${lrm}${formatCurrency(totalIncomeUSD, currency, rates)}`,
      `• إجمالي المصاريف: ${lrm}${formatCurrency(totalExpenseUSD, currency, rates)}`,
      `• الرصيد الصافي: ${lrm}${formatCurrency(netBalanceUSD, currency, rates, {
        signed: true,
      })}`,
      `• معدل الادخار: ${savingsRate}%`,
    ];

    if (topCategories.length > 0) {
      lines.push(``, `*أعلى فئات الإنفاق:*`, ...topCategories);
    }

    lines.push(``, `عدد المعاملات: ${periodTransactions.length}`);
    return lines.join('\n');
  }

  const reportText = buildReportText();
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(reportText)}`;

  async function handleCopyReport() {
    try {
      await navigator.clipboard.writeText(reportText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = reportText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  }

  async function handleExportPdf() {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportReportPdf({
        transactions: periodTransactions,
        selectedMonth,
        currency,
        rates,
        totalIncomeUSD,
        totalExpenseUSD,
        netBalanceUSD,
      });
    } finally {
      setIsExportingPdf(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            الملخص المالي
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            متابعة الدخل والمصاريف وتوزيع الإنفاق للفترة المحددة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyReport}
            className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              copiedReport
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {copiedReport ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>تم نسخ التقرير</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>نسخ ملخص التقرير</span>
              </>
            )}
          </button>

          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="مشاركة ملخص التقرير عبر واتساب"
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>مشاركة واتساب</span>
          </a>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            aria-label="تصدير التقرير بصيغة PDF"
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-sm font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-950/70 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>{isExportingPdf ? 'جارٍ التصدير...' : 'تصدير PDF'}</span>
          </button>

          <label htmlFor="overview-month-filter" className="sr-only">
            تصفية حسب الشهر
          </label>
          <select
            id="overview-month-filter"
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="all">كل الأشهر</option>
            {availableMonths.map((month) => (
              <option key={month} value={month}>
                {formatMonthKeyAr(month)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            الرصيد الصافي
          </p>
          <p
            className={`mt-2 text-2xl font-mono font-semibold tabular-nums ${
              netBalanceUSD >= 0
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            <span dir="ltr" className="inline-block">
              {formatCurrency(netBalanceUSD, currency, rates, { signed: true })}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatMonthKeyAr(selectedMonth)} · {periodTransactions.length} معاملة
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي الدخل
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            <span dir="ltr" className="inline-block">
              {formatCurrency(totalIncomeUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {incomeTx.length} عمليات إيداع
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي المصاريف
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
            <span dir="ltr" className="inline-block">
              {formatCurrency(totalExpenseUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {expenseTx.length} عمليات إنفاق
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            معدل الادخار
          </p>
          <p
            className={`mt-2 text-2xl font-mono font-semibold tabular-nums ${
              savingsRate >= 20
                ? 'text-teal-700 dark:text-teal-400'
                : savingsRate >= 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-red-600 dark:text-red-400'
            }`}
          >
            {savingsRate}%
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {totalIncomeUSD === 0
              ? 'لا يوجد دخل مسجل'
              : savingsRate >= 20
                ? 'أداء ادخاري جيد'
                : savingsRate >= 0
                  ? 'نسبة ادخار متوسطة'
                  : 'الإنفاق يتجاوز الدخل'}
          </p>
        </div>
      </div>

      {/* Monthly Spending Limit Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                حد الإنفاق الشهري
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                · {formatMonthKeyAr(comparisonMonthKey)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {monthlyLimitUSD === 0
                ? 'لم يتم تحديد حد أقصى بعد؛ اضغط على تعديل لضبط سقف مصاريفك الشهرية.'
                : budgetPct > 95
                  ? 'تنبيه: تجاوزت النسبة الآمنة للإنفاق الشهري (أكثر من 95%).'
                  : budgetPct >= 75
                    ? 'اقتربت من الحد الأقصى للمصاريف الشهرية (بين 75% و95%).'
                    : 'مصاريفك ضمن النطاق الآمن (أقل من 75% من الحد الشهري).'}
            </p>
          </div>

          {isEditingLimit ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveLimit();
              }}
              className="flex items-center gap-1.5 shrink-0"
            >
              <div dir="ltr" className="relative flex items-center">
                <span className="pointer-events-none absolute left-2.5 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  {CURRENCIES[currency].symbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  dir="ltr"
                  autoFocus
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setIsEditingLimit(false);
                  }}
                  placeholder="0"
                  aria-label="الحد الأقصى للمصاريف الشهرية"
                  className="w-32 sm:w-36 h-8 pr-2.5 pl-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <button
                type="submit"
                aria-label="حفظ حد الإنفاق الشهري"
                title="حفظ"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors shrink-0"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditingLimit(false)}
                aria-label="إلغاء تعديل حد الإنفاق الشهري"
                title="إلغاء"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={handleStartEditLimit}
              aria-label="تعديل حد الإنفاق الشهري"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>تعديل</span>
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          <div
            className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.min(100, budgetPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="نسبة المصاريف الحالية من الحد الشهري"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                monthlyLimitUSD > 0 ? budgetBarColor : 'bg-slate-300 dark:bg-slate-700'
              }`}
              style={{
                width: `${
                  monthlyLimitUSD > 0 ? Math.min(100, Math.max(0, budgetPct)) : 0
                }%`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm tabular-nums">
            <div className="flex flex-wrap items-baseline gap-1.5 text-slate-600 dark:text-slate-300">
              <span>المصروف:</span>
              <span
                dir="ltr"
                className="inline-block font-mono font-semibold text-slate-900 dark:text-slate-100"
              >
                {formatCurrency(currMonthTotalUSD, currency, rates)}
              </span>
              <span className="text-slate-400 dark:text-slate-500">من</span>
              {monthlyLimitUSD > 0 ? (
                <span
                  dir="ltr"
                  className="inline-block font-mono font-medium text-slate-700 dark:text-slate-200"
                >
                  {formatCurrency(monthlyLimitUSD, currency, rates)}
                </span>
              ) : (
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  غير محدد
                </span>
              )}
            </div>

            {monthlyLimitUSD > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {budgetRemainingUSD >= 0 ? 'المتبقي: ' : 'الزيادة: '}
                  <span
                    dir="ltr"
                    className={`inline-block font-mono font-medium ${
                      budgetRemainingUSD >= 0
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatCurrency(Math.abs(budgetRemainingUSD), currency, rates)}
                  </span>
                </span>
                <span
                  dir="ltr"
                  className={`inline-block font-mono font-semibold text-sm ${budgetTextColor}`}
                >
                  {budgetPct}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Smart Analysis & Advice Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                insightTone === 'positive'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                  : insightTone === 'warning'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                    : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
              }`}
            >
              {insightTone === 'positive' ? (
                <TrendingDown className="w-5 h-5" />
              ) : insightTone === 'warning' ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <Lightbulb className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  تحليل ونصيحة ذكية
                </h3>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  · مقارنة {formatMonthKeyAr(comparisonMonthKey)} مع{' '}
                  {formatMonthKeyAr(prevMonthKey)}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {insightHeadline}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {insightAdvice}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 lg:border-r lg:border-slate-200 lg:dark:border-slate-800 lg:pr-6 shrink-0 tabular-nums">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMonthKeyAr(comparisonMonthKey)}
              </p>
              <p className="mt-1 text-base font-mono font-semibold text-slate-900 dark:text-slate-100">
                <span dir="ltr" className="inline-block">
                  {formatCurrency(currMonthTotalUSD, currency, rates)}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMonthKeyAr(prevMonthKey)}
              </p>
              <p className="mt-1 text-base font-mono font-medium text-slate-600 dark:text-slate-300">
                <span dir="ltr" className="inline-block">
                  {formatCurrency(prevMonthTotalUSD, currency, rates)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              التدفق المالي الشهري
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              مقارنة الدخل والمصاريف خلال آخر 6 أشهر
            </p>
          </div>
          <CashflowBarChart
            transactions={transactions}
            currency={currency}
            rates={rates}
          />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              توزيع المصاريف حسب الفئة
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              نسبة كل فئة من إجمالي الإنفاق ({formatMonthKeyAr(selectedMonth)})
            </p>
          </div>
          <CategoryDonutChart
            expenses={expenseTx}
            currency={currency}
            rates={rates}
          />
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              أحدث المعاملات
            </h3>
            <div
              role="group"
              aria-label="تصفية سريعة لأحدث المعاملات"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => setRecentFilter('all')}
                aria-pressed={recentFilter === 'all'}
                className={`h-7 px-2.5 sm:px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  recentFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setRecentFilter(TransactionType.INCOME)}
                aria-pressed={recentFilter === TransactionType.INCOME}
                className={`h-7 px-2.5 sm:px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  recentFilter === TransactionType.INCOME
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                الدخل فقط
              </button>
              <button
                type="button"
                onClick={() => setRecentFilter(TransactionType.EXPENSE)}
                aria-pressed={recentFilter === TransactionType.EXPENSE}
                className={`h-7 px-2.5 sm:px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  recentFilter === TransactionType.EXPENSE
                    ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                المصاريف فقط
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToTransactions}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span>عرض السجل الكامل</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Wallet className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              {recentFilter === TransactionType.INCOME
                ? 'لا توجد معاملات دخل مسجلة في هذه الفترة'
                : recentFilter === TransactionType.EXPENSE
                  ? 'لا توجد مصاريف مسجلة في هذه الفترة'
                  : 'لا توجد معاملات مسجلة في هذه الفترة'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {recentFilter !== 'all' && periodTransactions.length > 0
                ? 'جرّب التبديل إلى "الكل" لعرض جميع المعاملات.'
                : 'ابدأ بتسجيل أول مصروف أو دخل لمتابعة ميزانيتك.'}
            </p>
            {recentFilter !== 'all' && periodTransactions.length > 0 ? (
              <button
                type="button"
                onClick={() => setRecentFilter('all')}
                className="mt-4 inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span>عرض الكل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddTransaction}
                className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة معاملة</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => {
              const category = CATEGORIES.find((c) => c.id === tx.categoryId);
              const isExpense = tx.type === TransactionType.EXPENSE;
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      <CategoryIcon
                        name={category?.iconName ?? 'more-horizontal'}
                        className="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {tx.title}
                        </p>
                        {tx.isRecurring && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-[11px] font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap shrink-0">
                            <Repeat className="w-3 h-3 shrink-0" />
                            <span>متكررة شهرياً</span>
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{category?.nameAr ?? 'أخرى'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDateAr(tx.date)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-left">
                      <p
                        dir="ltr"
                        className={`text-sm font-mono font-semibold tabular-nums ${
                          isExpense
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {isExpense ? '-' : '+'}
                        {formatCurrency(Math.abs(tx.amountUSD), currency, rates)}
                      </p>
                      {tx.originalCurrency !== currency && (
                        <p
                          dir="ltr"
                          className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums"
                        >
                          {formatCurrency(
                            tx.originalAmount,
                            tx.originalCurrency,
                            rates,
                            { fromRawAmount: true }
                          )}
                        </p>
                      )}
                    </div>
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
                          <span className="hidden sm:inline">تكرار</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`تعديل ${tx.title}`}
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx)}
                        aria-label={`حذف ${tx.title}`}
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-red-200/80 dark:border-red-900/50 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">حذف</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Debts & Receivables Quick Section */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              الديون والمستحقات (لي / عليّ)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              متابعة سريعة للمبالغ التي لك عند الناس والمبالغ التي عليك
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowQuickDebtForm((prev) => !prev);
                setQuickDebtError('');
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              {showQuickDebtForm ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>إغلاق</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة دين</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNavigateToDebts}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showQuickDebtForm && (
          <form
            onSubmit={handleQuickDebtSubmit}
            className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2 max-w-xs">
              <button
                type="button"
                onClick={() => setQuickDebtType(DebtType.RECEIVABLE)}
                className={`h-9 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  quickDebtType === DebtType.RECEIVABLE
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                لي عند الناس
              </button>
              <button
                type="button"
                onClick={() => setQuickDebtType(DebtType.PAYABLE)}
                className={`h-9 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  quickDebtType === DebtType.PAYABLE
                    ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                عليّ للناس
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={quickDebtPerson}
                  onChange={(e) => setQuickDebtPerson(e.target.value)}
                  placeholder="اسم الشخص"
                  aria-label="اسم الشخص"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="sm:col-span-3">
                <div dir="ltr" className="relative flex items-center">
                  <span className="pointer-events-none absolute left-2.5 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                    {CURRENCIES[currency].symbol}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    dir="ltr"
                    value={quickDebtAmount}
                    onChange={(e) => setQuickDebtAmount(e.target.value)}
                    placeholder="0.00"
                    aria-label="المبلغ"
                    className="w-full h-9 pr-3 pl-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-left text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={quickDebtNote}
                  onChange={(e) => setQuickDebtNote(e.target.value)}
                  placeholder="ملاحظة (اختياري)"
                  aria-label="ملاحظة"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full h-9 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  حفظ
                </button>
              </div>
            </div>
            {quickDebtError && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {quickDebtError}
              </p>
            )}
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Receivable Column (Green) */}
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/15 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-emerald-200/70 dark:border-emerald-900/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                <h4 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  مبالغ لي عند الناس
                </h4>
              </div>
              <span
                dir="ltr"
                className="inline-block text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400"
              >
                {formatCurrency(totalReceivableUSD, currency, rates)}
              </span>
            </div>

            {activeReceivables.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لا توجد مبالغ قائمة لك عند الآخرين حالياً.
              </p>
            ) : (
              <div className="divide-y divide-emerald-200/50 dark:divide-emerald-900/30">
                {activeReceivables.map((debt) => (
                  <div
                    key={debt.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {debt.personName}
                      </p>
                      {debt.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {debt.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        dir="ltr"
                        className="inline-block text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400"
                      >
                        {formatCurrency(debt.amountUSD, currency, rates)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleDebtSettled(debt.id)}
                        aria-label={`تسجيل سداد ${debt.personName}`}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-emerald-300/80 dark:border-emerald-800 bg-white dark:bg-slate-900 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>تم السداد</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payable Column (Red) */}
          <div className="rounded-xl border border-red-200/80 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/15 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-red-200/70 dark:border-red-900/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-red-400 shrink-0" />
                <h4 className="text-sm font-semibold text-red-700 dark:text-red-300">
                  مبالغ عليّ للناس
                </h4>
              </div>
              <span
                dir="ltr"
                className="inline-block text-sm font-mono font-semibold tabular-nums text-red-600 dark:text-red-400"
              >
                {formatCurrency(totalPayableUSD, currency, rates)}
              </span>
            </div>

            {activePayables.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لا توجد التزامات قائمة عليك للآخرين حالياً.
              </p>
            ) : (
              <div className="divide-y divide-red-200/50 dark:divide-red-900/30">
                {activePayables.map((debt) => (
                  <div
                    key={debt.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {debt.personName}
                      </p>
                      {debt.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {debt.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        dir="ltr"
                        className="inline-block text-sm font-mono font-semibold tabular-nums text-red-600 dark:text-red-400"
                      >
                        {formatCurrency(debt.amountUSD, currency, rates)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleDebtSettled(debt.id)}
                        aria-label={`تسجيل سداد ${debt.personName}`}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-red-300/80 dark:border-red-800 bg-white dark:bg-slate-900 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>تم السداد</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Savings Goals Quick Section */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              أهداف الادخار
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              أنشئ أهدافك المالية وأضف دفعاتك لمتابعة النسبة المتبقية
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCreateSavingsGoal}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>هدف جديد</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToSavings}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {savingsGoals.length === 0 ? (
          <div className="py-8 text-center">
            <PiggyBank className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
              لا توجد أهداف ادخار بعد
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              ابدأ بإنشاء هدف مثل «شراء سيارة» أو «صندوق طوارئ».
            </p>
            <button
              type="button"
              onClick={onCreateSavingsGoal}
              className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-medium text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء هدف ادخار</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {savingsGoals.map((goal) => {
              const rawPct =
                goal.targetAmountUSD > 0
                  ? Math.round((goal.savedAmountUSD / goal.targetAmountUSD) * 100)
                  : 0;
              const achievedPct = Math.min(100, Math.max(0, rawPct));
              const remainingPct = Math.max(0, 100 - achievedPct);
              const remainingUSD = Math.max(
                0,
                goal.targetAmountUSD - goal.savedAmountUSD
              );
              const isCompleted = achievedPct >= 100;

              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: isCompleted
                            ? '#059669'
                            : goal.color || '#0F766E',
                        }}
                      />
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h4>
                    </div>
                    <span
                      dir="ltr"
                      className={`inline-block text-xs font-mono font-semibold shrink-0 ${
                        isCompleted
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {achievedPct}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div
                      className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                      role="progressbar"
                      aria-valuenow={achievedPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`نسبة إنجاز هدف ${goal.title}`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${achievedPct}%`,
                          backgroundColor: isCompleted
                            ? '#059669'
                            : goal.color || '#0F766E',
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span
                        dir="ltr"
                        className="inline-block font-mono font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {formatCurrency(goal.savedAmountUSD, currency, rates)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        من{' '}
                        <span
                          dir="ltr"
                          className="inline-block font-mono text-slate-700 dark:text-slate-200"
                        >
                          {formatCurrency(goal.targetAmountUSD, currency, rates)}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {isCompleted ? (
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          اكتمل الهدف بالكامل (0% متبقٍ)
                        </span>
                      ) : (
                        <>
                          المتبقي:{' '}
                          <span
                            dir="ltr"
                            className="inline-block font-mono font-medium text-slate-700 dark:text-slate-200"
                          >
                            {formatCurrency(remainingUSD, currency, rates)}
                          </span>{' '}
                          ({remainingPct}%)
                        </>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenSavingsDeposit(goal)}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-teal-200 dark:border-teal-900/60 bg-white dark:bg-slate-900 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة مبلغ مدخر</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
