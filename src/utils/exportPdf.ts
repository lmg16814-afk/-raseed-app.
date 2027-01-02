import { jsPDF } from 'jspdf';
import { CATEGORIES, CURRENCIES, PAYMENT_METHOD_LABELS } from '../constants';
import {
  CurrencyCode,
  ExchangeRates,
  Transaction,
  TransactionType,
} from '../types';
import { formatCurrency } from './currency';
import { formatDateAr, formatMonthKeyAr, getTodayISO } from './date';

interface ExportPdfParams {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  rates: ExchangeRates;
  totalIncomeUSD: number;
  totalExpenseUSD: number;
  netBalanceUSD: number;
}

const PAGE_W = 794; // A4 width at 96dpi
const PAGE_H = 1123; // A4 height at 96dpi
const SCALE = 2;
const MARGIN_X = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FONT_AR = '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
const FONT_NUM = '"IBM Plex Mono", "IBM Plex Sans Arabic", monospace';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(trimmed + ellipsis).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + ellipsis;
}

function createPageCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W * SCALE;
  canvas.height = PAGE_H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas context for PDF export.');
  }
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  pageIndex: number,
  totalPages: number
) {
  const yLine = PAGE_H - 46;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, yLine);
  ctx.lineTo(PAGE_W - MARGIN_X, yLine);
  ctx.stroke();

  ctx.font = `500 11px ${FONT_AR}`;
  ctx.fillStyle = '#64748B';
  ctx.textBaseline = 'middle';

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillText('رصيد — تقرير إدارة المصاريف الشخصية', PAGE_W - MARGIN_X, yLine + 20);

  ctx.textAlign = 'left';
  ctx.fillText(`صفحة ${pageIndex} من ${totalPages}`, MARGIN_X, yLine + 20);
}

function drawTableHeader(ctx: CanvasRenderingContext2D, y: number): number {
  const h = 34;
  roundRect(ctx, MARGIN_X, y, CONTENT_W, h, 6);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `600 12px ${FONT_AR}`;
  ctx.fillStyle = '#475569';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  const rightEdge = PAGE_W - MARGIN_X;
  const midY = y + h / 2;

  ctx.textAlign = 'right';
  ctx.fillText('المعاملة', rightEdge - 14, midY);
  ctx.fillText('الفئة', rightEdge - 285, midY);
  ctx.fillText('طريقة الدفع', rightEdge - 410, midY);
  ctx.fillText('التاريخ', rightEdge - 515, midY);

  ctx.textAlign = 'left';
  ctx.fillText('المبلغ', MARGIN_X + 14, midY);

  return y + h;
}

export async function exportReportPdf({
  transactions,
  selectedMonth,
  currency,
  rates,
  totalIncomeUSD,
  totalExpenseUSD,
  netBalanceUSD,
}: ExportPdfParams): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback fonts
    }
  }

  const sorted = [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );

  const periodLabel = formatMonthKeyAr(selectedMonth);
  const todayLabel = formatDateAr(getTodayISO());
  const currencyLabel = `${CURRENCIES[currency].nameAr} (${CURRENCIES[currency].symbol})`;

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
  let page = createPageCanvas();
  pages.push(page);
  let ctx = page.ctx;

  // Top emerald accent strip
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 0, PAGE_W, 8);

  // Header brand block (Right side in RTL)
  const rightEdge = PAGE_W - MARGIN_X;
  const headerTop = 34;

  roundRect(ctx, rightEdge - 44, headerTop, 44, 44, 10);
  ctx.fillStyle = '#0F766E';
  ctx.fill();

  // Simple path mark inside logo
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(rightEdge - 32, headerTop + 29);
  ctx.bezierCurveTo(
    rightEdge - 32,
    headerTop + 21,
    rightEdge - 25,
    headerTop + 22,
    rightEdge - 21,
    headerTop + 22
  );
  ctx.bezierCurveTo(
    rightEdge - 16,
    headerTop + 22,
    rightEdge - 12,
    headerTop + 19,
    rightEdge - 12,
    headerTop + 13
  );
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = `700 24px ${FONT_AR}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText('رصيد', rightEdge - 56, headerTop + 2);

  ctx.font = `400 12px ${FONT_AR}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('التقرير المالي الشهري — إدارة المصاريف الشخصية', rightEdge - 56, headerTop + 31);

  // Report meta (Left side)
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${FONT_AR}`;
  ctx.fillStyle = '#0F766E';
  ctx.fillText(`الفترة: ${periodLabel}`, MARGIN_X, headerTop + 4);

  ctx.font = `400 11px ${FONT_AR}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText(`تاريخ الإصدار: ${todayLabel}`, MARGIN_X, headerTop + 24);
  ctx.fillText(`العملة: ${currencyLabel}`, MARGIN_X, headerTop + 40);

  // Divider below header
  let y = 102;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PAGE_W - MARGIN_X, y);
  ctx.stroke();

  // 3 Summary KPI cards
  y += 20;
  const gap = 14;
  const cardW = (CONTENT_W - gap * 2) / 3;
  const cardH = 82;

  const kpis = [
    {
      label: 'إجمالي الدخل',
      value: formatCurrency(totalIncomeUSD, currency, rates),
      color: '#047857',
      bg: '#ECFDF5',
      border: '#A7F3D0',
      sub: `${sorted.filter((t) => t.type === TransactionType.INCOME).length} معاملات إيداع`,
    },
    {
      label: 'إجمالي المصاريف',
      value: formatCurrency(totalExpenseUSD, currency, rates),
      color: '#DC2626',
      bg: '#FEF2F2',
      border: '#FECACA',
      sub: `${sorted.filter((t) => t.type === TransactionType.EXPENSE).length} معاملات إنفاق`,
    },
    {
      label: 'الرصيد الصافي',
      value: formatCurrency(netBalanceUSD, currency, rates, { signed: true }),
      color: netBalanceUSD >= 0 ? '#0F766E' : '#DC2626',
      bg: '#F8FAFC',
      border: '#CBD5E1',
      sub: `${sorted.length} معاملة إجمالاً`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    // Draw right-to-left: idx 0 is rightmost
    const cardX = PAGE_W - MARGIN_X - cardW * (idx + 1) - gap * idx;
    roundRect(ctx, cardX, y, cardW, cardH, 10);
    ctx.fillStyle = kpi.bg;
    ctx.fill();
    ctx.strokeStyle = kpi.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = `600 12px ${FONT_AR}`;
    ctx.fillStyle = '#475569';
    ctx.fillText(kpi.label, cardX + cardW - 14, y + 13);

    // Force strict LTR so $ and +/- stay on the left of digits
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.font = `700 20px ${FONT_NUM}`;
    ctx.fillStyle = kpi.color;
    ctx.fillText(kpi.value, cardX + cardW - 14, y + 36);

    ctx.direction = 'rtl';
    ctx.font = `400 10.5px ${FONT_AR}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText(kpi.sub, cardX + cardW - 14, y + 62);
  });

  // Table section heading
  y += cardH + 26;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = `700 14px ${FONT_AR}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText(`جدول المعاملات (${periodLabel})`, rightEdge, y);

  y += 26;
  y = drawTableHeader(ctx, y);

  const rowH = 38;
  const maxBodyY = PAGE_H - 64;

  if (sorted.length === 0) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `400 13px ${FONT_AR}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText('لا توجد معاملات مسجلة في هذه الفترة.', PAGE_W / 2, y + 40);
  } else {
    sorted.forEach((tx, idx) => {
      if (y + rowH > maxBodyY) {
        page = createPageCanvas();
        pages.push(page);
        ctx = page.ctx;

        ctx.fillStyle = '#0F766E';
        ctx.fillRect(0, 0, PAGE_W, 6);

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.font = `600 13px ${FONT_AR}`;
        ctx.fillStyle = '#0F172A';
        ctx.fillText(`رصيد — تابع جدول المعاملات (${periodLabel})`, rightEdge, 24);

        y = drawTableHeader(ctx, 52);
      }

      if (idx % 2 === 1) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
      }

      const midY = y + rowH / 2;
      const isExpense = tx.type === TransactionType.EXPENSE;
      const catName = CATEGORIES.find((c) => c.id === tx.categoryId)?.nameAr ?? 'أخرى';
      const payLabel = PAYMENT_METHOD_LABELS[tx.paymentMethod] ?? '';

      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      // Title (+ recurring label if flagged)
      ctx.font = `500 12px ${FONT_AR}`;
      ctx.fillStyle = '#0F172A';
      const rawTitle = tx.isRecurring ? `${tx.title} (متكررة)` : tx.title;
      ctx.fillText(truncateText(ctx, rawTitle, 255), rightEdge - 14, midY);

      // Category
      ctx.font = `400 11.5px ${FONT_AR}`;
      ctx.fillStyle = '#475569';
      ctx.fillText(truncateText(ctx, catName, 115), rightEdge - 285, midY);

      // Payment method
      ctx.fillText(truncateText(ctx, payLabel, 95), rightEdge - 410, midY);

      // Date
      ctx.fillText(truncateText(ctx, formatDateAr(tx.date), 100), rightEdge - 515, midY);

      // Amount (strict LTR so +/- and $ are always on the left)
      const sign = isExpense ? '-' : '+';
      const formattedAmt = `${sign}${formatCurrency(Math.abs(tx.amountUSD), currency, rates)}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.font = `600 12px ${FONT_NUM}`;
      ctx.fillStyle = isExpense ? '#DC2626' : '#047857';
      ctx.fillText(formattedAmt, MARGIN_X + 14, midY);

      // Row hairline border
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y + rowH);
      ctx.lineTo(PAGE_W - MARGIN_X, y + rowH);
      ctx.stroke();

      y += rowH;
    });
  }

  // Stamp page numbers on every page
  pages.forEach((p, idx) => {
    drawFooter(p.ctx, idx + 1, pages.length);
  });

  // Assemble into A4 jsPDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pdfW = doc.internal.pageSize.getWidth();
  const pdfH = doc.internal.pageSize.getHeight();

  pages.forEach((p, idx) => {
    if (idx > 0) doc.addPage();
    const imgData = p.canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  });

  const safePeriod = selectedMonth === 'all' ? 'all' : selectedMonth;
  doc.save(`raseed-report-${safePeriod}.pdf`);
}
