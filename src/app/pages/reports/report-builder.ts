/** Totals for the chosen dates. */
export interface ReportSummary {
  orderCount: number;
  sales: number;
  discounts: number;
  profit: number;
  averageOrder: number;
}

/** One day in the report. */
export interface DailyRow {
  date: string;
  orders: number;
  sales: number;
  profit: number;
}

/** Sales per payment method (cash, card...). */
export interface PaymentRow {
  method: string;
  orders: number;
  amount: number;
}

/** A best-selling item. */
export interface TopItem {
  name: string;
  quantity: number;
  revenue: number;
}

export interface Report {
  summary: ReportSummary;
  daily: DailyRow[];
  payments: PaymentRow[];
  topItems: TopItem[];
}

/** A report with no orders in it. */
export function emptyReport(): Report {
  return {
    summary: { orderCount: 0, sales: 0, discounts: 0, profit: 0, averageOrder: 0 },
    daily: [],
    payments: [],
    topItems: [],
  };
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Turns a date into "YYYY-MM-DD" using the computer's LOCAL date (what the cashier sees on the clock).
 * Text in this format can be compared and sorted in the correct date order.
 */
export function toDateKey(value: string | Date): string {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Builds the sales report for the orders that fall between two dates (both included).
 *
 * Note: when an item is returned, the server lowers the original order's total and profit,
 * so these figures are already net of returns.
 *
 * @param orders      Every order from the server.
 * @param phones      Every phone (used to show item names).
 * @param accessories Every accessory (used to show item names).
 * @param from        First day, "YYYY-MM-DD".
 * @param to          Last day, "YYYY-MM-DD".
 */
export function buildReport(
  orders: any[],
  phones: any[],
  accessories: any[],
  from: string,
  to: string,
): Report {
  const selected = (orders || []).filter((order) => {
    const day = toDateKey(order.orderDate);
    return day >= from && day <= to;
  });

  if (selected.length === 0) return emptyReport();

  // ----- totals -----
  const sales = selected.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const discounts = selected.reduce((sum, o) => sum + (o.discountAmount || 0), 0);
  const profit = selected.reduce((sum, o) => sum + (o.totalProfit || 0), 0);

  // ----- one row per day -----
  const days = new Map<string, DailyRow>();
  for (const order of selected) {
    const key = toDateKey(order.orderDate);
    const row = days.get(key) || { date: key, orders: 0, sales: 0, profit: 0 };
    row.orders += 1;
    row.sales += order.totalAmount || 0;
    row.profit += order.totalProfit || 0;
    days.set(key, row);
  }

  // ----- one row per payment method -----
  const methods = new Map<string, PaymentRow>();
  for (const order of selected) {
    const key = order.paymentMethod || 'UNKNOWN';
    const row = methods.get(key) || { method: key, orders: 0, amount: 0 };
    row.orders += 1;
    row.amount += order.totalAmount || 0;
    methods.set(key, row);
  }

  // ----- best-selling items -----
  const phoneNames = new Map<number, string>();
  (phones || []).forEach((p) => phoneNames.set(p.phoneId, `${p.brand} ${p.model}`));
  const accessoryNames = new Map<number, string>();
  (accessories || []).forEach((a) => accessoryNames.set(a.accessoryId, `${a.brand} ${a.itemName}`));

  const items = new Map<string, TopItem>();
  for (const order of selected) {
    for (const line of order.orderDetails || []) {
      const isPhone = line.phoneId != null;
      if (!isPhone && line.accessoryId == null) continue;

      const key = isPhone ? `P${line.phoneId}` : `A${line.accessoryId}`;
      const name = isPhone
        ? phoneNames.get(line.phoneId) || `Phone #${line.phoneId}`
        : accessoryNames.get(line.accessoryId) || `Accessory #${line.accessoryId}`;

      const item = items.get(key) || { name, quantity: 0, revenue: 0 };
      item.quantity += line.orderQty || 0;
      item.revenue += (line.orderQty || 0) * (line.unitPrice || 0);
      items.set(key, item);
    }
  }

  return {
    summary: {
      orderCount: selected.length,
      sales: round2(sales),
      discounts: round2(discounts),
      profit: round2(profit),
      averageOrder: round2(sales / selected.length),
    },
    daily: [...days.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ ...r, sales: round2(r.sales), profit: round2(r.profit) })),
    payments: [...methods.values()]
      .sort((a, b) => b.amount - a.amount)
      .map((r) => ({ ...r, amount: round2(r.amount) })),
    topItems: [...items.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
      .map((r) => ({ ...r, revenue: round2(r.revenue) })),
  };
}

/** Total refunded in a period. */
export interface RefundSummary {
  count: number;
  amount: number;
}

/**
 * Adds up the returns that were processed between two dates (both included).
 * These refunds are ALREADY deducted from the sales figures; they are shown for information.
 *
 * @param returns Every return from the server (return history).
 * @param from    First day, "YYYY-MM-DD".
 * @param to      Last day, "YYYY-MM-DD".
 */
export function sumRefunds(returns: any[], from: string, to: string): RefundSummary {
  const selected = (returns || []).filter((entry) => {
    const day = toDateKey(entry.returnDate);
    return day >= from && day <= to;
  });

  return {
    count: selected.length,
    amount: round2(selected.reduce((sum, entry) => sum + (entry.refundAmount || 0), 0)),
  };
}
