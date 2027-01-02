import { Repeat, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  CATEGORIES,
  CURRENCIES,
  CURRENCY_LIST,
  PAYMENT_METHOD_LABELS,
} from '../constants';
import {
  CurrencyCode,
  ExchangeRates,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';
import { convertToUSD, formatCurrency } from '../utils/currency';
import { getTodayISO } from '../utils/date';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  activeCurrency: CurrencyCode;
  rates: ExchangeRates;
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  activeCurrency,
  rates,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [entryCurrency, setEntryCurrency] = useState<CurrencyCode>(activeCurrency);
  const [categoryId, setCategoryId] = useState('food');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.CARD
  );
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmountInput(String(editingTransaction.originalAmount));
      setEntryCurrency(editingTransaction.originalCurrency);
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes ?? '');
      setIsRecurring(Boolean(editingTransaction.isRecurring));
    } else {
      setType(TransactionType.EXPENSE);
      setTitle('');
      setAmountInput('');
      setEntryCurrency(activeCurrency);
      setCategoryId('food');
      setDate(getTodayISO());
      setPaymentMethod(PaymentMethod.CARD);
      setNotes('');
      setIsRecurring(false);
    }
  }, [open, editingTransaction, activeCurrency]);

  if (!open) return null;

  const filteredCategories = CATEGORIES.filter((cat) => cat.type === type);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const firstCat = CATEGORIES.find((c) => c.type === nextType);
    if (firstCat) {
      setCategoryId(firstCat.id);
    }
  }

  const parsedAmount = Number(amountInput);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const previewUSD = isValidAmount
    ? convertToUSD(parsedAmount, entryCurrency, rates)
    : 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('يرجى إدخال وصف المعاملة.');
      return;
    }
    if (!isValidAmount) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!date) {
      setError('يرجى تحديد تاريخ المعاملة.');
      return;
    }

    const amountUSD = convertToUSD(parsedAmount, entryCurrency, rates);

    onSave(
      {
        title: trimmedTitle,
        type,
        categoryId,
        amountUSD,
        originalAmount: parsedAmount,
        originalCurrency: entryCurrency,
        date,
        paymentMethod,
        notes: notes.trim() || undefined,
        isRecurring,
      },
      editingTransaction?.id
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="transaction-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction ? 'تعديل المعاملة' : 'إضافة معاملة جديدة'}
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
              onClick={() => handleTypeChange(TransactionType.EXPENSE)}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                type === TransactionType.EXPENSE
                  ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              مصروف
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange(TransactionType.INCOME)}
              className={`h-9 rounded-md text-sm font-medium transition-colors ${
                type === TransactionType.INCOME
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              دخل
            </button>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              وصف المعاملة
            </label>
            <input
              id="tx-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === TransactionType.EXPENSE
                  ? 'مثال: مشتريات السوبرماركت، فاتورة الكهرباء...'
                  : 'مثال: راتب شهري، مشروع مستقل...'
              }
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                المبلغ
              </label>
              <input
                id="tx-amount"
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
                htmlFor="tx-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                عملة الإدخال
              </label>
              <select
                id="tx-currency"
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

          {isValidAmount && entryCurrency !== CurrencyCode.USD && (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              يعادل تقريباً{' '}
              <span
                dir="ltr"
                className="inline-block font-mono font-semibold text-slate-700 dark:text-slate-200"
              >
                {formatCurrency(previewUSD, CurrencyCode.USD, rates)}
              </span>
              {activeCurrency !== entryCurrency &&
                activeCurrency !== CurrencyCode.USD && (
                  <>
                    {' '}
                    ·{' '}
                    <span
                      dir="ltr"
                      className="inline-block font-mono font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {formatCurrency(previewUSD, activeCurrency, rates)}
                    </span>
                  </>
                )}
            </p>
          )}

          {isValidAmount &&
            entryCurrency === CurrencyCode.USD &&
            activeCurrency !== CurrencyCode.USD && (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                بالعملة المختارة حالياً ({CURRENCIES[activeCurrency].shortNameAr}):{' '}
                <span
                  dir="ltr"
                  className="inline-block font-mono font-semibold text-slate-700 dark:text-slate-200"
                >
                  {formatCurrency(previewUSD, activeCurrency, rates)}
                </span>
              </p>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                الفئة
              </label>
              <select
                id="tx-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                التاريخ
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-payment"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              طريقة الدفع
            </label>
            <select
              id="tx-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tx-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل أو مرجع إضافي..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
            />
          </div>

          <label
            htmlFor="tx-recurring"
            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors select-none ${
              isRecurring
                ? 'border-teal-300 dark:border-teal-700 bg-teal-50/60 dark:bg-teal-950/40'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40 hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
            }`}
          >
            <input
              id="tx-recurring"
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="w-4 h-4 rounded accent-teal-700 shrink-0 cursor-pointer"
            />
            <Repeat
              className={`w-4 h-4 shrink-0 ${
                isRecurring
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              معاملة شهرية متكررة (مثل راتب أو إيجار)
            </span>
          </label>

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
              className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              {editingTransaction ? 'حفظ التعديلات' : 'إضافة المعاملة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
