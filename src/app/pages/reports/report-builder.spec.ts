import { buildReport, emptyReport, sumRefunds, toDateKey } from './report-builder';

describe('buildReport', () => {
  const phones = [{ phoneId: 1, brand: 'Apple', model: 'iPhone 15' }];
  const accessories = [{ accessoryId: 2, brand: 'Anker', itemName: 'Charger' }];

  const orders = [
    {
      orderId: 1, orderDate: new Date(2026, 9, 5, 10, 0).toISOString(), totalAmount: 1000, discountAmount: 50,
      totalProfit: 200, paymentMethod: 'CASH',
      orderDetails: [{ phoneId: 1, orderQty: 1, unitPrice: 900 }, { accessoryId: 2, orderQty: 2, unitPrice: 50 }],
    },
    {
      orderId: 2, orderDate: new Date(2026, 9, 5, 15, 0).toISOString(), totalAmount: 500, discountAmount: 0,
      totalProfit: 100, paymentMethod: 'CARD',
      orderDetails: [{ accessoryId: 2, orderQty: 5, unitPrice: 100 }],
    },
    {
      orderId: 3, orderDate: new Date(2026, 9, 6, 9, 0).toISOString(), totalAmount: 300, discountAmount: 0,
      totalProfit: 30, paymentMethod: 'CASH', orderDetails: [],
    },
    {
      // outside the chosen dates
      orderId: 4, orderDate: new Date(2026, 8, 30, 9, 0).toISOString(), totalAmount: 9999, discountAmount: 0,
      totalProfit: 999, paymentMethod: 'CASH', orderDetails: [],
    },
  ];

  it('totals only the orders inside the chosen dates', () => {
    const report = buildReport(orders, phones, accessories, '2026-10-01', '2026-10-31');

    expect(report.summary.orderCount).toBe(3);
    expect(report.summary.sales).toBe(1800);
    expect(report.summary.discounts).toBe(50);
    expect(report.summary.profit).toBe(330);
    expect(report.summary.averageOrder).toBe(600);
  });

  it('groups the orders per day in date order', () => {
    const report = buildReport(orders, phones, accessories, '2026-10-01', '2026-10-31');

    expect(report.daily).toEqual([
      { date: '2026-10-05', orders: 2, sales: 1500, profit: 300 },
      { date: '2026-10-06', orders: 1, sales: 300, profit: 30 },
    ]);
  });

  it('splits the sales by payment method, biggest first', () => {
    const report = buildReport(orders, phones, accessories, '2026-10-01', '2026-10-31');

    expect(report.payments).toEqual([
      { method: 'CASH', orders: 2, amount: 1300 },
      { method: 'CARD', orders: 1, amount: 500 },
    ]);
  });

  it('lists the best-selling items with their names', () => {
    const report = buildReport(orders, phones, accessories, '2026-10-01', '2026-10-31');

    expect(report.topItems[0]).toEqual({ name: 'Anker Charger', quantity: 7, revenue: 600 });
    expect(report.topItems[1]).toEqual({ name: 'Apple iPhone 15', quantity: 1, revenue: 900 });
  });

  it('returns an empty report when no order falls in the dates', () => {
    expect(buildReport(orders, phones, accessories, '2027-01-01', '2027-01-31')).toEqual(emptyReport());
  });

  it('adds up the refunds processed inside the chosen dates', () => {
    const returns = [
      { returnDate: '2026-10-05T10:00:00', refundAmount: 1500 },
      { returnDate: '2026-10-20T09:30:00', refundAmount: 250.5 },
      { returnDate: '2026-09-30T09:30:00', refundAmount: 99999 },
    ];

    expect(sumRefunds(returns, '2026-10-01', '2026-10-31')).toEqual({ count: 2, amount: 1750.5 });
    expect(sumRefunds([], '2026-10-01', '2026-10-31')).toEqual({ count: 0, amount: 0 });
  });

  it('turns a date into a sortable YYYY-MM-DD key', () => {
    expect(toDateKey(new Date(2026, 0, 9, 23, 59))).toBe('2026-01-09');
  });
});
