import {
  ChevronDown,
  ChevronUp,
  Pencil,
  PiggyBank,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { CurrencyCode, ExchangeRates, SavingsGoal } from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDateAr } from '../utils/date';

interface SavingsGoalsViewProps {
  goals: SavingsGoal[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  onCreateGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (goal: SavingsGoal) => void;
  onOpenDeposit: (goal: SavingsGoal) => void;
  onDeleteDeposit: (goalId: string, contributionId: string) => void;
}

export function SavingsGoalsView({
  goals,
  currency,
  rates,
  onCreateGoal,
  onEditGoal,
  onDeleteGoal,
  onOpenDeposit,
  onDeleteDeposit,
}: SavingsGoalsViewProps) {
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  const totalSavedUSD = goals.reduce((sum, g) => sum + g.savedAmountUSD, 0);
  const totalTargetUSD = goals.reduce((sum, g) => sum + g.targetAmountUSD, 0);
  const completedCount = goals.filter(
    (g) => g.targetAmountUSD > 0 && g.savedAmountUSD >= g.targetAmountUSD
  ).length;
  const overallPct =
    totalTargetUSD > 0
      ? Math.min(100, Math.round((totalSavedUSD / totalTargetUSD) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            أهداف الادخار
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            أنشئ أهدافك المالية، أضف الدفعات وتابع نسبة الإنجاز خطوة بخطوة
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateGoal}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>هدف ادخار جديد</span>
        </button>
      </div>

      {/* 4-Column Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي المدخرات
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">
            <span dir="ltr" className="inline-block">
              {formatCurrency(totalSavedUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            موزعة على {goals.length} أهداف
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي المبالغ المستهدفة
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            <span dir="ltr" className="inline-block">
              {formatCurrency(totalTargetUSD, currency, rates)}
            </span>
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            المتبقي:{' '}
            <span dir="ltr" className="inline-block">
              {formatCurrency(
                Math.max(0, totalTargetUSD - totalSavedUSD),
                currency,
                rates
              )}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            نسبة الإنجاز الكلية
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {overallPct}%
          </p>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-700 dark:bg-teal-500 transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            الأهداف المكتملة
          </p>
          <p className="mt-2 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {completedCount} / {goals.length}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {goals.length === 0
              ? 'أضف أول هدف ادخار'
              : completedCount === goals.length
                ? 'تم تحقيق جميع الأهداف'
                : 'استمر في إضافة الدفعات'}
          </p>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-16 text-center">
          <PiggyBank className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-medium text-slate-800 dark:text-slate-200">
            لا توجد أهداف ادخار مضافة حتى الآن
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            حدّد مبلغاً مستهدفاً لصندوق الطوارئ أو شراء احتياجاتك المستقبلية،
            وتابع تقدمك مع كل دفعة ادخارية.
          </p>
          <button
            type="button"
            onClick={onCreateGoal}
            className="mt-5 inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء أول هدف ادخار</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const pct =
              goal.targetAmountUSD > 0
                ? Math.round((goal.savedAmountUSD / goal.targetAmountUSD) * 100)
                : 0;
            const clampedPct = Math.min(100, Math.max(0, pct));
            const remainingUSD = Math.max(
              0,
              goal.targetAmountUSD - goal.savedAmountUSD
            );
            const isCompleted =
              goal.targetAmountUSD > 0 &&
              goal.savedAmountUSD >= goal.targetAmountUSD;
            const isExpanded = expandedGoalId === goal.id;

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: goal.color || '#0F766E' }}
                    >
                      <Target className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span
                          className={`font-medium ${
                            isCompleted
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isCompleted ? 'مكتمل بنسبة 100%' : `${pct}% منجز`}
                        </span>
                        {goal.targetDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              الموعد المستهدف: {formatDateAr(goal.targetDate)}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{goal.contributions.length} دفعات</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditGoal(goal)}
                      aria-label={`تعديل هدف ${goal.title}`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal)}
                      aria-label={`حذف هدف ${goal.title}`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">حذف</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Amounts */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        المدخر:{' '}
                      </span>
                      <span
                        dir="ltr"
                        className="inline-block text-lg font-mono font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {formatCurrency(goal.savedAmountUSD, currency, rates)}
                      </span>
                    </div>
                    <div className="text-left">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        الهدف:{' '}
                      </span>
                      <span
                        dir="ltr"
                        className="inline-block text-sm font-mono font-medium text-slate-700 dark:text-slate-200"
                      >
                        {formatCurrency(goal.targetAmountUSD, currency, rates)}
                      </span>
                    </div>
                  </div>

                  <div
                    className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={clampedPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`نسبة إنجاز ${goal.title}`}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${clampedPct}%`,
                        backgroundColor: isCompleted
                          ? '#16A34A'
                          : goal.color || '#0F766E',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {isCompleted ? (
                        'تهانينا! وصلت إلى المبلغ المستهدف'
                      ) : (
                        <>
                          المتبقي للهدف:{' '}
                          <span dir="ltr" className="inline-block font-mono">
                            {formatCurrency(remainingUSD, currency, rates)}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {clampedPct}%
                    </span>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenDeposit(goal)}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة دفعة</span>
                  </button>

                  {goal.contributions.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGoalId(isExpanded ? null : goal.id)
                      }
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <span>سجل الدفعات ({goal.contributions.length})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {isExpanded && goal.contributions.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    {[...goal.contributions]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((dep) => (
                        <div
                          key={dep.id}
                          className="flex items-center justify-between gap-3 py-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                              {dep.note || 'دفعة ادخارية'}
                            </p>
                            <p className="text-slate-400 dark:text-slate-500 tabular-nums">
                              {formatDateAr(dep.date)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span
                              dir="ltr"
                              className="inline-block font-mono font-semibold text-emerald-700 dark:text-emerald-400"
                            >
                              +{formatCurrency(Math.abs(dep.amountUSD), currency, rates)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteDeposit(goal.id, dep.id)}
                              aria-label="حذف الدفعة"
                              title="حذف الدفعة"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
