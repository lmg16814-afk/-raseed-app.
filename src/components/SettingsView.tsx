import {
  ArrowLeftRight,
  Check,
  Download,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  CURRENCIES,
  CURRENCY_LIST,
  DEFAULT_EXCHANGE_RATES,
} from '../constants';
import {
  CurrencyCode,
  ExchangeRates,
  PinSettings,
  Transaction,
} from '../types';
import { convertFromUSD, convertToUSD, formatCurrency } from '../utils/currency';

interface SettingsViewProps {
  rates: ExchangeRates;
  transactions: Transaction[];
  pinSettings: PinSettings;
  onUpdateRates: (rates: ExchangeRates) => void;
  onUpdatePinSettings: (next: PinSettings) => void;
  onLockNow: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onRestoreSampleData: () => void;
  onClearAllData: () => void;
  statusMessage: string | null;
}

export function SettingsView({
  rates,
  transactions,
  pinSettings,
  onUpdateRates,
  onUpdatePinSettings,
  onLockNow,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onRestoreSampleData,
  onClearAllData,
  statusMessage,
}: SettingsViewProps) {
  const [lbpRate, setLbpRate] = useState(String(rates[CurrencyCode.LBP]));
  const [sarRate, setSarRate] = useState(String(rates[CurrencyCode.SAR]));
  const [eurRate, setEurRate] = useState(String(rates[CurrencyCode.EUR]));
  const [savedNotice, setSavedNotice] = useState(false);

  // Quick converter widget
  const [calcAmount, setCalcAmount] = useState('100');
  const [calcFrom, setCalcFrom] = useState<CurrencyCode>(CurrencyCode.USD);
  const [calcTo, setCalcTo] = useState<CurrencyCode>(CurrencyCode.LBP);

  // PIN Security state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [currentPinCheck, setCurrentPinCheck] = useState('');
  const [pinMode, setPinMode] = useState<'idle' | 'setup' | 'change' | 'disable'>('idle');
  const [pinError, setPinError] = useState('');
  const [pinFeedback, setPinFeedback] = useState('');

  useEffect(() => {
    setLbpRate(String(rates[CurrencyCode.LBP]));
    setSarRate(String(rates[CurrencyCode.SAR]));
    setEurRate(String(rates[CurrencyCode.EUR]));
  }, [rates]);

  function handleSaveRates(e: FormEvent) {
    e.preventDefault();
    const lbp = Number(lbpRate);
    const sar = Number(sarRate);
    const eur = Number(eurRate);
    if (
      Number.isNaN(lbp) ||
      lbp <= 0 ||
      Number.isNaN(sar) ||
      sar <= 0 ||
      Number.isNaN(eur) ||
      eur <= 0
    ) {
      return;
    }

    onUpdateRates({
      [CurrencyCode.USD]: 1,
      [CurrencyCode.LBP]: lbp,
      [CurrencyCode.SAR]: sar,
      [CurrencyCode.EUR]: eur,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  function handleResetDefaultRates() {
    onUpdateRates({ ...DEFAULT_EXCHANGE_RATES });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = '';
    }
  }

  const parsedCalc = Number(calcAmount);
  const convertedResultUSD =
    !Number.isNaN(parsedCalc) && parsedCalc >= 0
      ? convertToUSD(parsedCalc, calcFrom, rates)
      : 0;
  const convertedTargetAmount = convertFromUSD(
    convertedResultUSD,
    calcTo,
    rates
  );

  function resetPinForm() {
    setNewPin('');
    setConfirmPin('');
    setCurrentPinCheck('');
    setPinError('');
    setPinMode('idle');
  }

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    setPinError('');
    setPinFeedback('');

    if (pinMode === 'setup') {
      if (!/^\d{4}$/.test(newPin)) {
        setPinError('يجب أن يتكون الرمز السري من 4 أرقام بالضبط.');
        return;
      }
      if (newPin !== confirmPin) {
        setPinError('الرمز السري وتأكيده غير متطابقين.');
        return;
      }
      onUpdatePinSettings({ enabled: true, pin: newPin });
      resetPinForm();
      setPinFeedback('تم تفعيل رمز القفل السري بنجاح.');
      setTimeout(() => setPinFeedback(''), 3000);
      return;
    }

    if (pinMode === 'change') {
      if (currentPinCheck !== pinSettings.pin) {
        setPinError('الرمز السري الحالي غير صحيح.');
        return;
      }
      if (!/^\d{4}$/.test(newPin)) {
        setPinError('يجب أن يتكون الرمز الجديد من 4 أرقام بالضبط.');
        return;
      }
      if (newPin !== confirmPin) {
        setPinError('الرمز الجديد وتأكيده غير متطابقين.');
        return;
      }
      onUpdatePinSettings({ enabled: true, pin: newPin });
      resetPinForm();
      setPinFeedback('تم تغيير الرمز السري بنجاح.');
      setTimeout(() => setPinFeedback(''), 3000);
      return;
    }

    if (pinMode === 'disable') {
      if (currentPinCheck !== pinSettings.pin) {
        setPinError('الرمز السري غير صحيح، تعذّر التعطيل.');
        return;
      }
      onUpdatePinSettings({ enabled: false, pin: '' });
      resetPinForm();
      setPinFeedback('تم تعطيل قفل الرمز السري.');
      setTimeout(() => setPinFeedback(''), 3000);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          أسعار الصرف والبيانات
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          تخصيص أسعار صرف العملات مقابل الدولار وإدارة النسخ الاحتياطي للبيانات
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-4 py-3 text-sm text-teal-900 dark:text-teal-200"
        >
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Exchange Rates Form */}
        <form
          onSubmit={handleSaveRates}
          className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                أسعار الصرف المعتمدة
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تحديد قيمة كل عملة مقابل 1 دولار أمريكي ($)
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaultRates}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الافتراضي</span>
            </button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {CURRENCIES[CurrencyCode.LBP].nameAr}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  1 دولار أمريكي = ليرة لبنانية (ل.ل)
                </p>
              </div>
              <input
                type="number"
                step="any"
                min="1"
                dir="ltr"
                value={lbpRate}
                onChange={(e) => setLbpRate(e.target.value)}
                aria-label="سعر صرف الليرة اللبنانية مقابل الدولار"
                className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {CURRENCIES[CurrencyCode.SAR].nameAr}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  1 دولار أمريكي = ريال سعودي (ر.س)
                </p>
              </div>
              <input
                type="number"
                step="any"
                min="0.01"
                dir="ltr"
                value={sarRate}
                onChange={(e) => setSarRate(e.target.value)}
                aria-label="سعر صرف الريال السعودي مقابل الدولار"
                className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3 py-2">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {CURRENCIES[CurrencyCode.EUR].nameAr}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  1 دولار أمريكي = يورو (€)
                </p>
              </div>
              <input
                type="number"
                step="any"
                min="0.01"
                dir="ltr"
                value={eurRate}
                onChange={(e) => setEurRate(e.target.value)}
                aria-label="سعر صرف اليورو مقابل الدولار"
                className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                تم تحديث الأسعار
              </span>
            )}
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              حفظ أسعار الصرف
            </button>
          </div>
        </form>

        {/* Quick Currency Converter */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              محوّل العملات السريع
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              احسب التحويل الفوري وفق الأسعار المعتمدة
            </p>
          </div>

          <div>
            <label
              htmlFor="calc-amount"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              المبلغ
            </label>
            <input
              id="calc-amount"
              type="number"
              step="any"
              min="0"
              dir="ltr"
              value={calcAmount}
              onChange={(e) => setCalcAmount(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label
                htmlFor="calc-from"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                من
              </label>
              <select
                id="calc-from"
                value={calcFrom}
                onChange={(e) => setCalcFrom(e.target.value as CurrencyCode)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {CURRENCY_LIST.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.shortNameAr} ({cur.symbol})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                const prevFrom = calcFrom;
                setCalcFrom(calcTo);
                setCalcTo(prevFrom);
              }}
              aria-label="تبديل العملات"
              className="h-10 w-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div>
              <label
                htmlFor="calc-to"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                إلى
              </label>
              <select
                id="calc-to"
                value={calcTo}
                onChange={(e) => setCalcTo(e.target.value as CurrencyCode)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {CURRENCY_LIST.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.shortNameAr} ({cur.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              النتيجة المقابلة
            </p>
            <p className="mt-1 text-2xl font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
              <span dir="ltr" className="inline-block">
                {formatCurrency(convertedTargetAmount, calcTo, rates, {
                  fromRawAmount: true,
                })}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Data Export / Import / Reset */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          إدارة البيانات والنسخ الاحتياطي
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          يتم حفظ جميع معاملاتك وديونك وأهداف الادخار والميزانيات تلقائياً في ذاكرة المتصفح (LocalStorage) ({transactions.length} معاملة مسجلة حالياً). يمكنك حفظ نسخة احتياطية أو استعادتها عند تغيير الهاتف.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportJSON}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>حفظ نسخة احتياطية</span>
          </button>

          <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-sm font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4 shrink-0" />
            <span>استعادة نسخة</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>تصدير CSV (إكسل)</span>
          </button>

          <button
            type="button"
            onClick={onRestoreSampleData}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>استعادة البيانات التجريبية</span>
          </button>

          <button
            type="button"
            onClick={onClearAllData}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-red-200 dark:border-red-900/60 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>مسح كافة البيانات</span>
          </button>

          {typeof window !== 'undefined' &&
            window.location.protocol !== 'file:' && (
              <a
                href="/darbak.html"
                download="darbak.html"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>تحميل ملف HTML واحد للتشغيل المباشر</span>
              </a>
            )}
        </div>
      </div>

      {/* PIN Security Lock Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                pinSettings.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {pinSettings.enabled ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <LockKeyhole className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                قفل التطبيق برمز سري (PIN)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {pinSettings.enabled
                  ? 'الحماية مفعّلة · يُطلب رمز من 4 أرقام عند فتح التطبيق.'
                  : 'أضف رمز قفل من 4 أرقام لحماية بياناتك المالية عند فتح الصفحة.'}
              </p>
            </div>
          </div>

          {pinMode === 'idle' && (
            <div className="flex flex-wrap items-center gap-2.5">
              {pinSettings.enabled ? (
                <>
                  <button
                    type="button"
                    onClick={onLockNow}
                    className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                  >
                    <LockKeyhole className="w-3.5 h-3.5" />
                    <span>قفل التطبيق الآن</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPinError('');
                      setPinMode('change');
                    }}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    تغيير الرمز
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPinError('');
                      setPinMode('disable');
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                  >
                    <ShieldOff className="w-3.5 h-3.5" />
                    <span>تعطيل القفل</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPinError('');
                    setPinMode('setup');
                  }}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
                >
                  <LockKeyhole className="w-4 h-4" />
                  <span>تفعيل رمز القفل (4 أرقام)</span>
                </button>
              )}
            </div>
          )}
        </div>

        {pinFeedback && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {pinFeedback}
          </p>
        )}

        {pinMode !== 'idle' && (
          <form
            onSubmit={handlePinSubmit}
            className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4 max-w-md"
          >
            {(pinMode === 'change' || pinMode === 'disable') && (
              <div>
                <label
                  htmlFor="pin-current"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  الرمز السري الحالي (4 أرقام)
                </label>
                <input
                  id="pin-current"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  dir="ltr"
                  value={currentPinCheck}
                  onChange={(e) =>
                    setCurrentPinCheck(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="••••"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-mono tracking-[0.4em] text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            {(pinMode === 'setup' || pinMode === 'change') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pin-new"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {pinMode === 'change' ? 'الرمز الجديد' : 'الرمز السري (4 أرقام)'}
                  </label>
                  <input
                    id="pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    dir="ltr"
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="••••"
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-mono tracking-[0.4em] text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pin-confirm"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    تأكيد الرمز السري
                  </label>
                  <input
                    id="pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    dir="ltr"
                    value={confirmPin}
                    onChange={(e) =>
                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="••••"
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-mono tracking-[0.4em] text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
            )}

            {pinError && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {pinError}
              </p>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="submit"
                className={`h-9 px-4 rounded-lg text-xs font-medium text-white transition-colors whitespace-nowrap ${
                  pinMode === 'disable'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
                }`}
              >
                {pinMode === 'disable' ? 'تأكيد التعطيل' : 'حفظ الرمز السري'}
              </button>
              <button
                type="button"
                onClick={resetPinForm}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
