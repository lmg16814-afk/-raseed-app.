import { CURRENCIES } from '../constants';
import { CurrencyCode, ExchangeRates } from '../types';

export function convertFromUSD(
  amountUSD: number,
  targetCurrency: CurrencyCode,
  rates: ExchangeRates
): number {
  const rate = rates[targetCurrency] || CURRENCIES[targetCurrency].defaultRatePerUSD;
  return amountUSD * rate;
}

export function convertToUSD(
  amount: number,
  sourceCurrency: CurrencyCode,
  rates: ExchangeRates
): number {
  const rate = rates[sourceCurrency] || CURRENCIES[sourceCurrency].defaultRatePerUSD;
  if (rate === 0) return amount;
  return amount / rate;
}

export function formatCurrency(
  amountUSD: number,
  currency: CurrencyCode,
  rates: ExchangeRates,
  options?: { signed?: boolean; fromRawAmount?: boolean }
): string {
  const config = CURRENCIES[currency];
  const value = options?.fromRawAmount
    ? amountUSD
    : convertFromUSD(amountUSD, currency, rates);

  const absValue = Math.abs(value);
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  }).format(absValue);

  const signPrefix =
    value < 0 ? '-' : options?.signed && value > 0 ? '+' : '';

  if (currency === CurrencyCode.USD || currency === CurrencyCode.EUR) {
    return `${signPrefix}${config.symbol}${formattedNumber}`;
  }

  return `${signPrefix}${formattedNumber} ${config.symbol}`;
}

export function formatCompactCurrency(
  amountUSD: number,
  currency: CurrencyCode,
  rates: ExchangeRates
): string {
  const config = CURRENCIES[currency];
  const value = convertFromUSD(amountUSD, currency, rates);
  const abs = Math.abs(value);

  const signPrefix = value < 0 ? '-' : '';
  const absFormatted =
    abs >= 1_000_000
      ? `${(abs / 1_000_000).toFixed(1)}M`
      : abs >= 1_000
        ? `${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}K`
        : abs.toFixed(config.decimals === 0 ? 0 : 0);

  if (currency === CurrencyCode.USD || currency === CurrencyCode.EUR) {
    return `${signPrefix}${config.symbol}${absFormatted}`;
  }
  return `${signPrefix}${absFormatted} ${config.symbol}`;
}
