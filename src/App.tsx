import {
  HandCoins,
  LayoutDashboard,
  ListOrdered,
  LockKeyhole,
  Menu,
  Moon,
  PieChart,
  PiggyBank,
  Plus,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from './components/BrandLogo';
import { BudgetsView } from './components/BudgetsView';
import { ConfirmModal } from './components/ConfirmModal';
import { CurrencySelector } from './components/CurrencySelector';
import { DebtModal } from './components/DebtModal';
import { DebtsView } from './components/DebtsView';
import { OverviewView } from './components/OverviewView';
import { PinLockScreen } from './components/PinLockScreen';
import { SavingsDepositModal } from './components/SavingsDepositModal';
import { SavingsGoalModal } from './components/SavingsGoalModal';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import {
  CATEGORIES,
  CURRENCIES,
  DEFAULT_BUDGETS_USD,
  DEFAULT_EXCHANGE_RATES,
  PAYMENT_METHOD_LABELS,
  SAMPLE_DEBTS,
  SAMPLE_SAVINGS_GOALS,
  SAMPLE_TRANSACTIONS,
} from './constants';
import {
  CategoryBudgets,
  CurrencyCode,
  DebtRecord,
  ExchangeRates,
  NavSection,
  PinSettings,
  SavingsGoal,
  Transaction,
  TransactionType,
} from './types';
import { convertFromUSD } from './utils/currency';
import {
  formatMonthKeyAr,
  getMonthKey,
  getNextMonthDateISO,
  getTodayISO,
} from './utils/date';

const STORAGE_KEYS = {
  TRANSACTIONS: 'darbak_transactions_v1',
  CURRENCY: 'darbak_currency_v1',
  RATES: 'darbak_rates_v1',
  BUDGETS: 'darbak_budgets_v1',
  SAVINGS_GOALS: 'darbak_savings_goals_v1',
  DEBTS: 'darbak_debts_v1',
  PIN: 'darbak_pin_v1',
  THEME: 'darbak_theme_v1',
  SELECTED_MONTH: 'darbak_selected_month_v1',
  MONTHLY_LIMIT: 'darbak_monthly_limit_v1',
};

const LEGACY_KEYS: Record<string, string> = {
  [STORAGE_KEYS.TRANSACTIONS]: 'raseed_transactions_v1',
  [STORAGE_KEYS.CURRENCY]: 'raseed_currency_v1',
  [STORAGE_KEYS.RATES]: 'raseed_rates_v1',
  [STORAGE_KEYS.BUDGETS]: 'raseed_budgets_v1',
  [STORAGE_KEYS.THEME]: 'raseed_theme_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw =
      localStorage.getItem(key) ??
      (LEGACY_KEYS[key] ? localStorage.getItem(LEGACY_KEYS[key]) : null);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = readStorage<Transaction[]>(
      STORAGE_KEYS.TRANSACTIONS,
      SAMPLE_TRANSACTIONS
    );
    return Array.isArray(saved) ? saved : SAMPLE_TRANSACTIONS;
  });
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const saved = readStorage<CurrencyCode>(
      STORAGE_KEYS.CURRENCY,
      CurrencyCode.USD
    );
    return CURRENCIES[saved] ? saved : CurrencyCode.USD;
  });
  const [rates, setRates] = useState<ExchangeRates>(() =>
    readStorage<ExchangeRates>(STORAGE_KEYS.RATES, DEFAULT_EXCHANGE_RATES)
  );
  const [budgetsUSD, setBudgetsUSD] = useState<CategoryBudgets>(() =>
    readStorage<CategoryBudgets>(STORAGE_KEYS.BUDGETS, DEFAULT_BUDGETS_USD)
  );
  const [monthlyLimitUSD, setMonthlyLimitUSD] = useState<number>(() => {
    const defaultTotal = Object.values(DEFAULT_BUDGETS_USD).reduce(
      (sum, v) => sum + v,
      0
    );
    const saved = readStorage<number>(STORAGE_KEYS.MONTHLY_LIMIT, defaultTotal);
    return typeof saved === 'number' && Number.isFinite(saved) && saved >= 0
      ? saved
      : defaultTotal;
  });
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() => {
    const saved = readStorage<SavingsGoal[]>(
      STORAGE_KEYS.SAVINGS_GOALS,
      SAMPLE_SAVINGS_GOALS
    );
    return Array.isArray(saved) ? saved : SAMPLE_SAVINGS_GOALS;
  });
  const [debts, setDebts] = useState<DebtRecord[]>(() => {
    const saved = readStorage<DebtRecord[]>(STORAGE_KEYS.DEBTS, SAMPLE_DEBTS);
    return Array.isArray(saved) ? saved : SAMPLE_DEBTS;
  });
  const [pinSettings, setPinSettings] = useState<PinSettings>(() => {
    const saved = readStorage<PinSettings>(STORAGE_KEYS.PIN, {
      enabled: false,
      pin: '',
    });
    if (
      saved &&
      typeof saved.enabled === 'boolean' &&
      typeof saved.pin === 'string' &&
      (!saved.enabled || /^\d{4}$/.test(saved.pin))
    ) {
      return saved;
    }
    return { enabled: false, pin: '' };
  });
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const saved = readStorage<PinSettings>(STORAGE_KEYS.PIN, {
      enabled: false,
      pin: '',
    });
    return Boolean(saved?.enabled && /^\d{4}$/.test(saved?.pin ?? ''));
  });
  const [isDark, setIsDark] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.THEME, false)
  );

  const [activeSection, setActiveSection] = useState<NavSection>(
    NavSection.OVERVIEW
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.SELECTED_MONTH, '2026-11')
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<SavingsGoal | null>(null);
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtRecord | null>(null);
  const [debtToDelete, setDebtToDelete] = useState<DebtRecord | null>(null);
  const [confirmResetModal, setConfirmResetModal] = useState<
    'sample' | 'clear' | null
  >(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(isDark));
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.TRANSACTIONS,
        JSON.stringify(transactions)
      );
    } catch {
      // ignore storage errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(currency));
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RATES, JSON.stringify(rates));
    } catch {
      // ignore storage errors
    }
  }, [rates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgetsUSD));
    } catch {
      // ignore storage errors
    }
  }, [budgetsUSD]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.MONTHLY_LIMIT,
        JSON.stringify(monthlyLimitUSD)
      );
    } catch {
      // ignore storage errors
    }
  }, [monthlyLimitUSD]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SELECTED_MONTH,
        JSON.stringify(selectedMonth)
      );
    } catch {
      // ignore storage errors
    }
  }, [selectedMonth]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SAVINGS_GOALS,
        JSON.stringify(savingsGoals)
      );
    } catch {
      // ignore storage errors
    }
  }, [savingsGoals]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify(debts));
    } catch {
      // ignore storage errors
    }
  }, [debts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PIN, JSON.stringify(pinSettings));
    } catch {
      // ignore storage errors
    }
  }, [pinSettings]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    transactions.forEach((tx) => {
      months.add(getMonthKey(tx.date));
    });
    const list = Array.from(months).sort().reverse();
    return list.length > 0 ? list : ['2026-11'];
  }, [transactions]);

  useEffect(() => {
    if (
      selectedMonth !== 'all' &&
      !availableMonths.includes(selectedMonth) &&
      availableMonths.length > 0
    ) {
      setSelectedMonth(availableMonths[0]);
    }
  }, [availableMonths, selectedMonth]);

  function showNotice(msg: string) {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }

  function handleSaveTransaction(
    data: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === existingId ? { ...tx, ...data } : tx))
      );
    } else {
      const newTx: Transaction = {
        ...data,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      setTransactions((prev) => [newTx, ...prev]);
      const txMonth = getMonthKey(data.date);
      if (selectedMonth !== 'all' && txMonth !== selectedMonth) {
        setSelectedMonth(txMonth);
      }
    }
    setEditingTx(null);
  }

  function handleOpenAdd() {
    setEditingTx(null);
    setTxModalOpen(true);
  }

  function handleOpenEdit(tx: Transaction) {
    setEditingTx(tx);
    setTxModalOpen(true);
  }

  function handleConfirmDelete() {
    if (!txToDelete) return;
    setTransactions((prev) => prev.filter((tx) => tx.id !== txToDelete.id));
    setTxToDelete(null);
  }

  function handleRepeatTransaction(tx: Transaction) {
    const nextDate = getNextMonthDateISO(tx.date);
    const repeatedTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: nextDate,
      isRecurring: true,
      createdAt: Date.now(),
    };
    setTransactions((prev) => [repeatedTx, ...prev]);
    showNotice(
      `تم تكرار "${tx.title}" لشهر ${formatMonthKeyAr(getMonthKey(nextDate))} بنجاح.`
    );
  }

  function handleUpdateBudget(categoryId: string, newBudgetUSD: number) {
    setBudgetsUSD((prev) => ({
      ...prev,
      [categoryId]: newBudgetUSD,
    }));
  }

  function handleSaveGoal(
    data: {
      title: string;
      targetAmountUSD: number;
      targetDate?: string;
      color: string;
    },
    existingId?: string
  ) {
    if (existingId) {
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === existingId ? { ...g, ...data } : g))
      );
    } else {
      const newGoal: SavingsGoal = {
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        targetAmountUSD: data.targetAmountUSD,
        savedAmountUSD: 0,
        targetDate: data.targetDate,
        color: data.color,
        contributions: [],
        createdAt: Date.now(),
      };
      setSavingsGoals((prev) => [newGoal, ...prev]);
    }
    setEditingGoal(null);
  }

  function handleConfirmDeleteGoal() {
    if (!goalToDelete) return;
    setSavingsGoals((prev) => prev.filter((g) => g.id !== goalToDelete.id));
    setGoalToDelete(null);
  }

  function handleAddDeposit(
    goalId: string,
    deposit: {
      amountUSD: number;
      originalAmount: number;
      originalCurrency: CurrencyCode;
      date: string;
      note?: string;
    }
  ) {
    const newContribution = {
      ...deposit,
      id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              savedAmountUSD: g.savedAmountUSD + deposit.amountUSD,
              contributions: [newContribution, ...g.contributions],
            }
          : g
      )
    );
  }

  function handleDeleteDeposit(goalId: string, contributionId: string) {
    setSavingsGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const nextContributions = g.contributions.filter(
          (c) => c.id !== contributionId
        );
        const nextSaved = nextContributions.reduce(
          (sum, c) => sum + c.amountUSD,
          0
        );
        return {
          ...g,
          savedAmountUSD: nextSaved,
          contributions: nextContributions,
        };
      })
    );
  }

  function handleSaveDebt(
    data: Omit<DebtRecord, 'id' | 'createdAt' | 'isSettled' | 'settledAt'>,
    existingId?: string
  ) {
    if (existingId) {
      setDebts((prev) =>
        prev.map((d) => (d.id === existingId ? { ...d, ...data } : d))
      );
    } else {
      const newDebt: DebtRecord = {
        ...data,
        id: `debt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isSettled: false,
        createdAt: Date.now(),
      };
      setDebts((prev) => [newDebt, ...prev]);
    }
    setEditingDebt(null);
  }

  function handleToggleDebtSettled(debtId: string) {
    setDebts((prev) =>
      prev.map((d) =>
        d.id === debtId
          ? {
              ...d,
              isSettled: !d.isSettled,
              settledAt: !d.isSettled ? getTodayISO() : undefined,
            }
          : d
      )
    );
  }

  function handleConfirmDeleteDebt() {
    if (!debtToDelete) return;
    setDebts((prev) => prev.filter((d) => d.id !== debtToDelete.id));
    setDebtToDelete(null);
  }

  function handleExportCSV() {
    const headers = [
      'التاريخ',
      'الوصف',
      'النوع',
      'الفئة',
      'طريقة الدفع',
      `المبلغ (${CURRENCIES[currency].symbol})`,
      'المبلغ ($)',
      'العملة الأصلية',
      'ملاحظات',
    ];

    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = transactions.map((tx) => {
      const cat = CATEGORIES.find((c) => c.id === tx.categoryId)?.nameAr ?? '';
      const typeLabel =
        tx.type === TransactionType.EXPENSE ? 'مصروف' : 'دخل';
      const converted = convertFromUSD(tx.amountUSD, currency, rates).toFixed(
        CURRENCIES[currency].decimals
      );
      return [
        tx.date,
        tx.title,
        typeLabel,
        cat,
        PAYMENT_METHOD_LABELS[tx.paymentMethod],
        converted,
        tx.amountUSD.toFixed(2),
        `${tx.originalAmount} ${tx.originalCurrency}`,
        tx.notes ?? '',
      ]
        .map(escapeCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `darbak-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('تم تصدير ملف CSV بنجاح.');
  }

  function handleExportJSON() {
    const payload = {
      app: 'darbak',
      version: 2,
      exportedAt: new Date().toISOString(),
      currency,
      rates,
      budgetsUSD,
      monthlyLimitUSD,
      savingsGoals,
      debts,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `darbak-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('تم حفظ النسخة الاحتياطية على جهازك بنجاح.');
  }

  function handleImportJSON(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') {
          showNotice('تنسيق الملف غير صالح لاستعادة البيانات.');
          return;
        }
        let restoredAny = false;
        if (Array.isArray(parsed.transactions)) {
          setTransactions(parsed.transactions);
          restoredAny = true;
        }
        if (Array.isArray(parsed.debts)) {
          setDebts(parsed.debts);
          restoredAny = true;
        }
        if (Array.isArray(parsed.savingsGoals)) {
          setSavingsGoals(parsed.savingsGoals);
          restoredAny = true;
        }
        if (parsed.budgetsUSD && typeof parsed.budgetsUSD === 'object') {
          setBudgetsUSD(parsed.budgetsUSD);
          restoredAny = true;
        }
        if (
          typeof parsed.monthlyLimitUSD === 'number' &&
          Number.isFinite(parsed.monthlyLimitUSD) &&
          parsed.monthlyLimitUSD >= 0
        ) {
          setMonthlyLimitUSD(parsed.monthlyLimitUSD);
          restoredAny = true;
        }
        if (parsed.rates && typeof parsed.rates === 'object') {
          setRates(parsed.rates);
          restoredAny = true;
        }
        if (parsed.currency && CURRENCIES[parsed.currency as CurrencyCode]) {
          setCurrency(parsed.currency as CurrencyCode);
        }

        if (restoredAny) {
          showNotice('تمت استعادة النسخة الاحتياطية وجميع البيانات بنجاح.');
        } else {
          showNotice('لم يتم العثور على بيانات صالحة داخل الملف.');
        }
      } catch {
        showNotice('تعذّر قراءة الملف؛ يرجى التأكد من سلامة ملف JSON.');
      }
    };
    reader.readAsText(file);
  }

  function handleConfirmResetAction() {
    if (confirmResetModal === 'sample') {
      setTransactions(SAMPLE_TRANSACTIONS);
      setBudgetsUSD(DEFAULT_BUDGETS_USD);
      setSavingsGoals(SAMPLE_SAVINGS_GOALS);
      setDebts(SAMPLE_DEBTS);
      setSelectedMonth('2026-11');
      showNotice('تمت استعادة البيانات التجريبية الافتراضية.');
    } else if (confirmResetModal === 'clear') {
      setTransactions([]);
      setSavingsGoals([]);
      setDebts([]);
      showNotice('تم مسح جميع المعاملات وأهداف الادخار والديون بنجاح.');
    }
    setConfirmResetModal(null);
  }

  const navItems = [
    {
      id: NavSection.OVERVIEW,
      label: 'الرئيسية',
      icon: LayoutDashboard,
    },
    {
      id: NavSection.TRANSACTIONS,
      label: 'سجل المعاملات',
      icon: ListOrdered,
    },
    {
      id: NavSection.BUDGETS,
      label: 'الميزانيات',
      icon: PieChart,
    },
    {
      id: NavSection.SAVINGS,
      label: 'أهداف الادخار',
      icon: PiggyBank,
    },
    {
      id: NavSection.DEBTS,
      label: 'الديون والسلف',
      icon: HandCoins,
    },
    {
      id: NavSection.SETTINGS,
      label: 'أسعار الصرف والإعدادات',
      icon: Settings,
    },
  ];

  const activeNavTitle =
    navItems.find((n) => n.id === activeSection)?.label ?? 'الرئيسية';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* RTL Sidebar (Right side in RTL) */}
      <aside
        className={`fixed lg:static inset-y-0 right-0 z-50 w-64 shrink-0 border-l border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1422] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
            <BrandLogo showSubtitle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 h-10 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-teal-700 dark:text-teal-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="px-2 py-1 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-medium text-slate-700 dark:text-slate-300">
              العملة النشطة: {CURRENCIES[currency].nameAr}
            </p>
            <p dir="ltr" className="font-mono tabular-nums text-right">
              {currency === CurrencyCode.USD
                ? '1 USD = $1.00'
                : `$1 = ${new Intl.NumberFormat('en-US', {
                    maximumFractionDigits: 2,
                  }).format(rates[currency])} ${CURRENCIES[currency].symbol}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-full flex items-center justify-between px-3.5 h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span>{isDark ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-3 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0E1422]/95 backdrop-blur-sm flex items-center justify-between gap-2 sm:gap-3 lg:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex lg:hidden items-center shrink-0">
              <BrandLogo />
            </div>
            <div className="flex items-center gap-2 text-sm shrink-0">
              <span className="hidden lg:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                دربك
              </span>
              <span
                aria-hidden="true"
                className="hidden lg:inline text-slate-300 dark:text-slate-700"
              >
                /
              </span>
              <h1 className="text-[15px] sm:text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                {activeNavTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-3 shrink-0">
            {pinSettings.enabled && (
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                aria-label="قفل التطبيق"
                title="قفل التطبيق برمز PIN"
                className="h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <LockKeyhole className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي الفخم'}
              title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="h-9 w-9 sm:h-10 sm:w-auto sm:px-3.5 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 shrink-0" />
              )}
              <span className="hidden md:inline text-xs font-medium">
                {isDark ? 'نهاري' : 'ليلي'}
              </span>
            </button>

            <CurrencySelector
              value={currency}
              rates={rates}
              onChange={setCurrency}
            />

            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-2.5 sm:px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">إضافة معاملة</span>
              <span className="sm:hidden">إضافة</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeSection === NavSection.OVERVIEW && (
            <OverviewView
              transactions={transactions}
              debts={debts}
              savingsGoals={savingsGoals}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              currency={currency}
              rates={rates}
              monthlyLimitUSD={monthlyLimitUSD}
              onUpdateMonthlyLimit={(limitUSD) => {
                setMonthlyLimitUSD(limitUSD);
                showNotice('تم تحديث حد الإنفاق الشهري بنجاح.');
              }}
              onSelectMonth={setSelectedMonth}
              onAddTransaction={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={(tx) => setTxToDelete(tx)}
              onRepeatTransaction={handleRepeatTransaction}
              onNavigateToTransactions={() =>
                setActiveSection(NavSection.TRANSACTIONS)
              }
              onQuickAddDebt={(data) => {
                handleSaveDebt(data);
                showNotice('تم تسجيل الدين بنجاح.');
              }}
              onToggleDebtSettled={(debtId) => {
                handleToggleDebtSettled(debtId);
                showNotice('تم تسجيل السداد وتحديث قائمة الديون.');
              }}
              onNavigateToDebts={() => setActiveSection(NavSection.DEBTS)}
              onCreateSavingsGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onOpenSavingsDeposit={(goal) => setDepositGoalId(goal.id)}
              onNavigateToSavings={() => setActiveSection(NavSection.SAVINGS)}
            />
          )}

          {activeSection === NavSection.TRANSACTIONS && (
            <TransactionsView
              transactions={transactions}
              availableMonths={availableMonths}
              currency={currency}
              rates={rates}
              onAddTransaction={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={(tx) => setTxToDelete(tx)}
              onRepeatTransaction={handleRepeatTransaction}
            />
          )}

          {activeSection === NavSection.BUDGETS && (
            <BudgetsView
              transactions={transactions}
              budgetsUSD={budgetsUSD}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              currency={currency}
              rates={rates}
              onSelectMonth={setSelectedMonth}
              onUpdateBudget={handleUpdateBudget}
            />
          )}

          {activeSection === NavSection.SAVINGS && (
            <SavingsGoalsView
              goals={savingsGoals}
              currency={currency}
              rates={rates}
              onCreateGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onEditGoal={(goal) => {
                setEditingGoal(goal);
                setGoalModalOpen(true);
              }}
              onDeleteGoal={(goal) => setGoalToDelete(goal)}
              onOpenDeposit={(goal) => setDepositGoalId(goal.id)}
              onDeleteDeposit={handleDeleteDeposit}
            />
          )}

          {activeSection === NavSection.DEBTS && (
            <DebtsView
              debts={debts}
              currency={currency}
              rates={rates}
              onAddDebt={() => {
                setEditingDebt(null);
                setDebtModalOpen(true);
              }}
              onEditDebt={(debt) => {
                setEditingDebt(debt);
                setDebtModalOpen(true);
              }}
              onDeleteDebt={(debt) => setDebtToDelete(debt)}
              onToggleSettled={handleToggleDebtSettled}
            />
          )}

          {activeSection === NavSection.SETTINGS && (
            <SettingsView
              rates={rates}
              transactions={transactions}
              pinSettings={pinSettings}
              onUpdateRates={setRates}
              onUpdatePinSettings={setPinSettings}
              onLockNow={() => setIsLocked(true)}
              onExportCSV={handleExportCSV}
              onExportJSON={handleExportJSON}
              onImportJSON={handleImportJSON}
              onRestoreSampleData={() => setConfirmResetModal('sample')}
              onClearAllData={() => setConfirmResetModal('clear')}
              statusMessage={statusMessage}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        activeCurrency={currency}
        rates={rates}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {/* Create / Edit Savings Goal Modal */}
      <SavingsGoalModal
        open={goalModalOpen}
        editingGoal={editingGoal}
        activeCurrency={currency}
        rates={rates}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
      />

      {/* Add Savings Deposit Modal */}
      <SavingsDepositModal
        goal={savingsGoals.find((g) => g.id === depositGoalId) ?? null}
        activeCurrency={currency}
        rates={rates}
        onClose={() => setDepositGoalId(null)}
        onAddDeposit={handleAddDeposit}
      />

      {/* Add / Edit Debt Modal */}
      <DebtModal
        open={debtModalOpen}
        editingDebt={editingDebt}
        activeCurrency={currency}
        rates={rates}
        onClose={() => {
          setDebtModalOpen(false);
          setEditingDebt(null);
        }}
        onSave={handleSaveDebt}
      />

      {/* Confirm Delete Transaction Modal */}
      <ConfirmModal
        open={txToDelete !== null}
        title="حذف المعاملة"
        message={
          txToDelete
            ? `هل أنت متأكد من حذف "${txToDelete.title}"؟ لا يمكن التراجع عن هذا الإجراء.`
            : ''
        }
        confirmLabel="نعم، احذف المعاملة"
        onConfirm={handleConfirmDelete}
        onCancel={() => setTxToDelete(null)}
      />

      {/* Confirm Delete Savings Goal Modal */}
      <ConfirmModal
        open={goalToDelete !== null}
        title="حذف هدف الادخار"
        message={
          goalToDelete
            ? `هل أنت متأكد من حذف هدف "${goalToDelete.title}" وجميع دفعاته المسجلة؟`
            : ''
        }
        confirmLabel="نعم، احذف الهدف"
        onConfirm={handleConfirmDeleteGoal}
        onCancel={() => setGoalToDelete(null)}
      />

      {/* Confirm Delete Debt Modal */}
      <ConfirmModal
        open={debtToDelete !== null}
        title="حذف سجل الدين"
        message={
          debtToDelete
            ? `هل أنت متأكد من حذف سجل "${debtToDelete.personName}"؟`
            : ''
        }
        confirmLabel="نعم، احذف السجل"
        onConfirm={handleConfirmDeleteDebt}
        onCancel={() => setDebtToDelete(null)}
      />

      {/* Confirm Reset / Clear Data Modal */}
      <ConfirmModal
        open={confirmResetModal !== null}
        title={
          confirmResetModal === 'clear'
            ? 'مسح كافة البيانات'
            : 'استعادة البيانات التجريبية'
        }
        message={
          confirmResetModal === 'clear'
            ? 'سيتم حذف جميع المعاملات وأهداف الادخار وسجلات الديون من المتصفح نهائياً. يُنصح بتصدير نسخة احتياطية قبل المتابعة.'
            : 'سيتم استبدال السجل الحالي بمجموعة المعاملات وأهداف الادخار والديون التجريبية الافتراضية.'
        }
        confirmLabel={
          confirmResetModal === 'clear' ? 'مسح الكل' : 'استعادة البيانات'
        }
        destructive={confirmResetModal === 'clear'}
        onConfirm={handleConfirmResetAction}
        onCancel={() => setConfirmResetModal(null)}
      />

      {/* 4-Digit PIN Lock Overlay */}
      {isLocked && pinSettings.enabled && (
        <PinLockScreen
          expectedPin={pinSettings.pin}
          onUnlock={() => setIsLocked(false)}
        />
      )}
      {/* Subtle Toast Notice on Overview/Transactions/etc. */}
      {statusMessage && activeSection !== NavSection.SETTINGS && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-sm font-medium text-emerald-800 dark:text-emerald-300 shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}
