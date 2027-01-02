import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { CURRENCY_LIST } from '../constants';
import {
  CurrencyCode,
  DebtRecord,
  DebtType,
  ExchangeRates,
} from '../types';
import { convertToUSD, formatCurrency } from '../utils/currency';
import { getTodayISO } from '../utils/date';

interface DebtModalProps {
  open: boolean;
  editingDebt: DebtRecord | null;
  activeCurrency: CurrencyCode;
  rates: ExchangeRates;
  onClose: () => void;
  onSave: (
    data: Omit<DebtRecord, 'id' | 'createdAt' | 'isSettled' | 'settledAt'>,
    existingId?: string
  ) => void;
}

export function DebtModal({
  open,
  editingDebt,
  activeCurrency,
  rates,
  onClose,
  onSave,
}: DebtModalProps) {
  const [type, setType] = useState<DebtType>(DebtType.RECEIVABLE);
  const [personName, setPersonName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [entryCurrency, setEntryCurrency] = useState<CurrencyCode>(activeCurrency);
  const [date, setDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingDebt) {
      setType(editingDebt.type);
      setPersonName(editingDebt.personName);
      setAmountInput(String(editingDebt.originalAmount));
      setEntryCurrency(editingDebt.originalCurrency);
      setDate(editingDebt.date);
      setDueDate(editingDebt.dueDate ?? '');
      setNotes(editingDebt.notes ?? '');
    } else {
      setType(DebtType.RECEIVABLE);
      setPersonName('');
      setAmountInput('');
      setEntryCurrency(activeCurrency);
      setDate(getTodayISO());
      setDueDate('');
      setNotes('');
    }
  }, [open, editingDebt, activeCurrency]);

  if (!open) return null;

  const parsedAmount = Number(amountInput);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const amountUSDPreview = isValidAmount
    ? convertToUSD(parsedAmount, entryCurrency, rates)
    : 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = personName.trim();
    if (!trimmedName) {
      setError('يرجى إدخال اسم الشخص أو الجهة.');
      return;
    }
    if (!isValidAmount) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!date) {
      setError('يرجى تحديد تاريخ التسجيل.');
      return;
    }

    onSave(
      {
        personName: trimmedName,
        type,
        amountUSD: convertToUSD(parsedAmount, entryCurrency, rates),
        originalAmount: parsedAmount,
        originalCurrency: entryCurrency,
        date,
        dueDate: dueDate || undefined,
        notes: notes.trim() || undefined,
      },
      editingDebt?.id
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="debt-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingDebt ? 'تعديل سجل الدين' : 'تسجيل دين أو سلفة جديدة'}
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
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType(DebtType.RECEIVABLE)}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                type === DebtType.RECEIVABLE
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              لي عند الآخرين
            </button>
            <button
              type="button"
              onClick={() => setType(DebtType.PAYABLE)}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                type === DebtType.PAYABLE
                  ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              عليّ للآخرين
            </button>
          </div>

          <div>
            <label
              htmlFor="debt-person"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              اسم الشخص أو الجهة
            </label>
            <input
              id="debt-person"
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="مثال: أحمد محمد، شركة الاتصالات..."
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="debt-amount"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                المبلغ
              </label>
              <input
                id="debt-amount"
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
                htmlFor="debt-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                العملة
              </label>
              <select
                id="debt-currency"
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

          {isValidAmount && entryCurrency !== activeCurrency && (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              يعادل بالعملة المختارة حالياً:{' '}
              <strong
                dir="ltr"
                className="inline-block font-mono text-slate-700 dark:text-slate-200"
              >
                {formatCurrency(amountUSDPreview, activeCurrency, rates)}
              </strong>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="debt-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                تاريخ التسجيل
              </label>
              <input
                id="debt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="debt-due-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                تاريخ السداد المتوقع (اختياري)
              </label>
              <input
                id="debt-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="debt-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              سبب الدين أو ملاحظات (اختياري)
            </label>
            <textarea
              id="debt-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: سلفة سفر، مشاركة فاتورة..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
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
              {editingDebt ? 'حفظ التعديلات' : 'حفظ السجل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
