import { Check, ChevronDown, Coins } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CURRENCIES, CURRENCY_LIST } from '../constants';
import { CurrencyCode, ExchangeRates } from '../types';

interface CurrencySelectorProps {
  value: CurrencyCode;
  rates: ExchangeRates;
  onChange: (currency: CurrencyCode) => void;
}

export function CurrencySelector({
  value,
  rates,
  onChange,
}: CurrencySelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const current = CURRENCIES[value];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="تغيير عملة العرض"
        className="flex items-center gap-1.5 sm:gap-2.5 h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        <Coins className="hidden sm:block w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
        <span className="hidden sm:inline text-sm font-medium">{current.shortNameAr}</span>
        <span className="text-xs sm:text-xs font-mono font-semibold text-slate-700 sm:text-slate-500 dark:text-slate-200 sm:dark:text-slate-400 tabular-nums">
          <span className="hidden sm:inline">(</span>
          {current.symbol}
          <span className="hidden sm:inline">)</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 transition-transform duration-150 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="اختر العملة"
          className="absolute left-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50"
        >
          <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              عملة العرض والتحويل
            </p>
          </div>
          <div className="py-1">
            {CURRENCY_LIST.map((currency) => {
              const isSelected = currency.code === value;
              const rate = rates[currency.code] ?? currency.defaultRatePerUSD;
              return (
                <button
                  key={currency.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(currency.code);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-right transition-colors duration-150 ${
                    isSelected
                      ? 'bg-teal-50/70 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex flex-col items-start min-w-0">
                    <span className="text-sm font-medium whitespace-nowrap">
                      {currency.nameAr}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums font-mono">
                      {currency.code === CurrencyCode.USD ? (
                        <>
                          العملة الأساسية (
                          <span dir="ltr" className="inline-block">
                            $1
                          </span>
                          )
                        </>
                      ) : (
                        <span dir="ltr" className="inline-block">
                          $1 ={' '}
                          {new Intl.NumberFormat('en-US', {
                            maximumFractionDigits: 2,
                          }).format(rate)}{' '}
                          {currency.symbol}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-mono font-semibold text-slate-600 dark:text-slate-300">
                      {currency.symbol}
                    </span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
