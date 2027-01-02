export enum CurrencyCode {
  USD = 'USD',
  LBP = 'LBP',
  SAR = 'SAR',
  EUR = 'EUR',
}

export enum TransactionType {
  EXPENSE = 'expense',
  INCOME = 'income',
}

export enum PaymentMethod {
  CARD = 'card',
  CASH = 'cash',
  BANK_TRANSFER = 'bank_transfer',
  E_WALLET = 'e_wallet',
}

export enum NavSection {
  OVERVIEW = 'overview',
  TRANSACTIONS = 'transactions',
  BUDGETS = 'budgets',
  SAVINGS = 'savings',
  DEBTS = 'debts',
  SETTINGS = 'settings',
}

export interface CurrencyConfig {
  code: CurrencyCode;
  nameAr: string;
  shortNameAr: string;
  symbol: string;
  decimals: number;
  defaultRatePerUSD: number;
}

export type ExchangeRates = Record<CurrencyCode, number>;

export interface CategoryConfig {
  id: string;
  nameAr: string;
  type: TransactionType;
  color: string;
  iconName:
    | 'utensils'
    | 'home'
    | 'car'
    | 'shopping-bag'
    | 'heart-pulse'
    | 'film'
    | 'graduation-cap'
    | 'zap'
    | 'briefcase'
    | 'laptop'
    | 'trending-up'
    | 'gift'
    | 'more-horizontal';
}

export interface Transaction {
  id: string;
  title: string;
  type: TransactionType;
  categoryId: string;
  amountUSD: number;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  isRecurring?: boolean;
  createdAt: number;
}

export type CategoryBudgets = Record<string, number>; // categoryId -> monthly budget in USD

export interface SavingsContribution {
  id: string;
  amountUSD: number;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmountUSD: number;
  savedAmountUSD: number;
  targetDate?: string;
  color: string;
  contributions: SavingsContribution[];
  createdAt: number;
}

export enum DebtType {
  RECEIVABLE = 'receivable', // لي عند الآخرين
  PAYABLE = 'payable',       // عليّ للآخرين
}

export interface DebtRecord {
  id: string;
  personName: string;
  type: DebtType;
  amountUSD: number;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  notes?: string;
  isSettled: boolean;
  settledAt?: string;
  createdAt: number;
}

export interface PinSettings {
  enabled: boolean;
  pin: string; // 4-digit numeric string
}
