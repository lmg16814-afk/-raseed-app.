const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export function formatMonthKeyAr(monthKey: string): string {
  if (monthKey === 'all') return 'كل الأشهر';
  const [year, month] = monthKey.split('-');
  const monthIdx = Number(month) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return monthKey;
  return `${ARABIC_MONTHS[monthIdx]} ${year}`;
}

export function formatMonthShortAr(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const monthIdx = Number(month) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return monthKey;
  return `${ARABIC_MONTHS[monthIdx]} ${year.slice(-2)}`;
}

export function formatDateAr(dateStr: string): string {
  const [year, month, day] = dateStr.split('-');
  const monthIdx = Number(month) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${Number(day)} ${ARABIC_MONTHS[monthIdx]} ${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getPreviousMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (Number.isNaN(year) || Number.isNaN(month) || month < 1 || month > 12) {
    return monthKey;
  }
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

export function getNextMonthDateISO(dateStr: string): string {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12
  ) {
    return getTodayISO();
  }
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const daysInNextMonth = new Date(nextYear, nextMonth, 0).getDate();
  const clampedDay = Math.min(Math.max(1, day), daysInNextMonth);
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(
    clampedDay
  ).padStart(2, '0')}`;
}

