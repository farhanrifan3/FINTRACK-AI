import { todayISO } from "./format";
import type { Category, Transaction, TxType } from "./types";

export type AnalyticsPeriod = "Harian" | "Mingguan" | "Bulanan" | "Tahunan";

export type DateRange = { start: string; end: string };

export const PERIODS: AnalyticsPeriod[] = [
  "Harian",
  "Mingguan",
  "Bulanan",
  "Tahunan",
];

const isoLocal = (date: Date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

export const parseDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
};

const shiftDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const currentPeriod = () => todayISO().slice(0, 7);

export const inMonth = (date: string, period: string) =>
  Boolean(date) && date.slice(0, 7) === period;

export const monthLabel = (period: string) => {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
};

export function periodRange(
  period: AnalyticsPeriod,
  reference = new Date(),
): DateRange {
  const today = isoLocal(reference);
  if (period === "Harian") return { start: today, end: today };

  if (period === "Mingguan") {
    return { start: isoLocal(shiftDays(reference, -6)), end: today };
  }

  if (period === "Bulanan") {
    return {
      start: isoLocal(new Date(reference.getFullYear(), reference.getMonth(), 1)),
      end: isoLocal(new Date(reference.getFullYear(), reference.getMonth() + 1, 0)),
    };
  }

  return {
    start: `${reference.getFullYear()}-01-01`,
    end: `${reference.getFullYear()}-12-31`,
  };
}

export function previousPeriodRange(
  period: AnalyticsPeriod,
  reference = new Date(),
): DateRange {
  if (period === "Harian") {
    const yesterday = shiftDays(reference, -1);
    return { start: isoLocal(yesterday), end: isoLocal(yesterday) };
  }

  if (period === "Mingguan") {
    return {
      start: isoLocal(shiftDays(reference, -13)),
      end: isoLocal(shiftDays(reference, -7)),
    };
  }

  if (period === "Bulanan") {
    const first = new Date(reference.getFullYear(), reference.getMonth() - 1, 1);
    const last = new Date(reference.getFullYear(), reference.getMonth(), 0);
    return { start: isoLocal(first), end: isoLocal(last) };
  }

  return {
    start: `${reference.getFullYear() - 1}-01-01`,
    end: `${reference.getFullYear() - 1}-12-31`,
  };
}

export function filterRange(transactions: Transaction[], range: DateRange) {
  return transactions.filter(
    (tx) => tx.date >= range.start && tx.date <= range.end,
  );
}

/**
 * Rentang sebelumnya dengan panjang hari yang sama, tepat sebelum `range`.
 * Dipakai saat pengguna memilih tanggal kustom di halaman analitik.
 */
export function previousRange(range: DateRange): DateRange {
  const start = parseDate(range.start);
  const end = parseDate(range.end);
  const length = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  const previousEnd = shiftDays(start, -1);
  const previousStart = shiftDays(previousEnd, -(length - 1));
  return { start: isoLocal(previousStart), end: isoLocal(previousEnd) };
}

export function filterPeriod(
  transactions: Transaction[],
  period: AnalyticsPeriod,
) {
  return filterRange(transactions, periodRange(period));
}

export function filterMonth(transactions: Transaction[], period: string) {
  return transactions.filter((tx) => inMonth(tx.date, period));
}

export type Totals = {
  income: number;
  expense: number;
  net: number;
  count: number;
};

export function totals(transactions: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += tx.amount;
    else if (tx.type === "expense") expense += tx.amount;
  }
  return {
    income,
    expense,
    net: income - expense,
    count: transactions.length,
  };
}

export function percentChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : current > 0 ? 100 : -100;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function formatPercent(value: number) {
  const rounded = Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${value >= 0 ? "+" : ""}${rounded.toLocaleString("id-ID")}%`;
}

export type CategorySlice = {
  name: string;
  value: number;
  color: string;
  count: number;
};

const FALLBACK_COLORS = [
  "#7A1F2B",
  "#5B8DEF",
  "#E6A23C",
  "#237A65",
  "#9B83D5",
  "#E27A9A",
  "#C2703D",
  "#9AA7B7",
];

export function categoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
): CategorySlice[] {
  const map = new Map<string, CategorySlice>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category || "Lainnya";
    const existing = map.get(key);
    if (existing) {
      existing.value += tx.amount;
      existing.count += 1;
    } else {
      const category = categories.find((item) => item.name === key);
      map.set(key, {
        name: key,
        value: tx.amount,
        count: 1,
        color:
          category?.color ??
          FALLBACK_COLORS[map.size % FALLBACK_COLORS.length],
      });
    }
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export type DailyPoint = {
  day: string;
  date: string;
  income: number;
  expense: number;
};

export function dailySeries(
  transactions: Transaction[],
  days = 7,
  reference = new Date(),
): DailyPoint[] {
  const points: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = shiftDays(reference, -i);
    const key = isoLocal(date);
    points.push({
      date: key,
      day: date.toLocaleDateString("id-ID", { weekday: "short" }),
      income: 0,
      expense: 0,
    });
  }
  const index = new Map(points.map((point) => [point.date, point]));
  for (const tx of transactions) {
    const point = index.get(tx.date);
    if (!point) continue;
    if (tx.type === "income") point.income += tx.amount;
    if (tx.type === "expense") point.expense += tx.amount;
  }
  return points;
}

export type MonthlyPoint = {
  key: string;
  m: string;
  income: number;
  expense: number;
  net: number;
};

export function monthlySeries(
  transactions: Transaction[],
  months = 6,
  reference = new Date(),
): MonthlyPoint[] {
  const points: MonthlyPoint[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(reference.getFullYear(), reference.getMonth() - i, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    points.push({
      key,
      m: date.toLocaleDateString("id-ID", { month: "short" }),
      income: 0,
      expense: 0,
      net: 0,
    });
  }
  const index = new Map(points.map((point) => [point.key, point]));
  for (const tx of transactions) {
    const point = index.get(tx.date.slice(0, 7));
    if (!point) continue;
    if (tx.type === "income") point.income += tx.amount;
    if (tx.type === "expense") point.expense += tx.amount;
  }
  for (const point of points) point.net = point.income - point.expense;
  return points;
}

export function budgetUsage(
  budget: { category_id: string; period: string },
  transactions: Transaction[],
) {
  return transactions
    .filter(
      (tx) =>
        tx.type === "expense" &&
        tx.category_id === budget.category_id &&
        inMonth(tx.date, budget.period),
    )
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function topTitles(transactions: Transaction[], limit = 5) {
  const map = new Map<string, { name: string; count: number; value: number }>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = tx.title || "Transaksi";
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      existing.value += tx.amount;
    } else {
      map.set(key, { name: key, count: 1, value: tx.amount });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || b.value - a.value)
    .slice(0, limit);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sourceLabel(source: string) {
  if (source === "Chat") return "AI Chat";
  if (source === "Nota") return "OCR Nota";
  return source || "Manual";
}

export function typeLabel(type: TxType) {
  if (type === "income") return "Pemasukan";
  if (type === "expense") return "Pengeluaran";
  return "Transfer";
}
