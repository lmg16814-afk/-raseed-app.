import { Delete, LockKeyhole } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface PinLockScreenProps {
  expectedPin: string;
  onUnlock: () => void;
}

export function PinLockScreen({ expectedPin, onUnlock }: PinLockScreenProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState('');

  const handleDigit = useCallback(
    (digit: string) => {
      setError('');
      setEntered((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          if (next === expectedPin) {
            setTimeout(() => onUnlock(), 80);
          } else {
            setTimeout(() => {
              setError('الرمز السري غير صحيح، حاول مرة أخرى.');
              setEntered('');
            }, 140);
          }
        }
        return next;
      });
    },
    [expectedPin, onUnlock]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setEntered((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-lock-heading"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422] p-7 shadow-xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo />
          <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center mt-2">
            <LockKeyhole className="w-5 h-5" />
          </div>
          <div>
            <h1
              id="pin-lock-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              التطبيق محمي برمز سري
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              أدخل رمز القفل المكوّن من 4 أرقام للمتابعة
            </p>
          </div>
        </div>

        {/* 4-Digit Indicator */}
        <div
          className="flex items-center justify-center gap-3"
          dir="ltr"
          aria-label="حالة إدخال الرمز السري"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-colors ${
                  error
                    ? 'border-red-400 dark:border-red-700 bg-red-50/60 dark:bg-red-950/30'
                    : filled
                      ? 'border-teal-600 dark:border-teal-500 bg-teal-50/70 dark:bg-teal-950/50'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full transition-transform duration-150 ${
                    filled
                      ? 'bg-teal-700 dark:bg-teal-400 scale-100'
                      : 'bg-slate-300 dark:bg-slate-700 scale-75'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {error && (
          <p
            role="alert"
            className="text-center text-xs font-medium text-red-600 dark:text-red-400"
          >
            {error}
          </p>
        )}

        {/* Numeric Keypad */}
        <div className="space-y-2.5" dir="ltr">
          {keypadRows.map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-3 gap-2.5">
              {row.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 transition-all"
                >
                  {digit}
                </button>
              ))}
            </div>
          ))}

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEntered('');
                setError('');
              }}
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors"
            >
              مسح
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 transition-all"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="حذف رقم"
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
