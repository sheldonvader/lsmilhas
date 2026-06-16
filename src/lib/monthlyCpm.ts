import { Transaction } from "@/types";

export interface MonthlyBalance {
  month: string;
  openingQty: number;
  openingValue: number;
  entriesQty: number;
  entriesValue: number;
  totalQty: number;
  totalValue: number;
  cpm: number;
  exitsQty: number;
  closingQty: number;
  closingValue: number;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function getMonthName(monthStr: string): string {
  const monthNum = parseInt(monthStr.split('-')[1]) - 1;
  return MONTH_NAMES[monthNum] || '';
}

/**
 * Calculate monthly CPM for Transaction-based accounts (national miles + points).
 * Income quantity uses transaction.quantity (post-bonus for national miles).
 * Exit quantity uses base_quantity || quantity.
 */
export function calculateMonthlyCpm(
  yearTransactions: Transaction[],
  account: string,
  selectedYear: number,
  carryOver: { points: number; value: number }
): Map<string, MonthlyBalance> {
  const acctTransactions = yearTransactions.filter(t => t.account === account);
  const months = new Map<string, MonthlyBalance>();

  for (let m = 0; m < 12; m++) {
    const monthStr = `${selectedYear}-${String(m + 1).padStart(2, '0')}`;

    const monthIncome = acctTransactions.filter(t => {
      const date = new Date(t.transaction_date + 'T00:00:00');
      return t.transaction_type === 'income' && date.getMonth() === m;
    });

    const monthExpense = acctTransactions.filter(t => {
      const date = new Date(t.transaction_date + 'T00:00:00');
      return t.transaction_type === 'expense' && date.getMonth() === m;
    });

    let openingQty: number;
    let openingValue: number;

    if (m === 0) {
      openingQty = Math.max(0, carryOver.points);
      openingValue = carryOver.points > 0 ? carryOver.value : 0;
    } else {
      const prevMonthStr = `${selectedYear}-${String(m).padStart(2, '0')}`;
      const prevMonth = months.get(prevMonthStr);
      openingQty = prevMonth ? Math.max(0, prevMonth.closingQty) : 0;
      openingValue = prevMonth ? Math.max(0, prevMonth.closingValue) : 0;
    }

    const entriesQty = monthIncome.reduce((sum, t) => sum + t.quantity, 0);
    const entriesValue = monthIncome.reduce((sum, t) => sum + t.amount, 0);

    const totalQty = openingQty + entriesQty;
    const totalValue = openingValue + entriesValue;

    const cpm = totalQty > 0 ? (totalValue / totalQty) * 1000 : 0;

    const exitsQty = monthExpense.reduce((sum, t) => sum + (t.base_quantity || t.quantity), 0);

    const closingQty = totalQty - exitsQty;
    const closingValue = totalQty > 0 ? totalValue * (Math.max(0, closingQty) / totalQty) : 0;

    months.set(monthStr, {
      month: monthStr,
      openingQty,
      openingValue,
      entriesQty,
      entriesValue,
      totalQty,
      totalValue,
      cpm,
      exitsQty,
      closingQty,
      closingValue
    });
  }

  return months;
}

/**
 * Get the monthly CPM for a specific transaction date.
 */
export function getMonthlyCpmForDate(
  monthlyData: Map<string, MonthlyBalance>,
  transactionDate: string
): number {
  const date = new Date(transactionDate + 'T00:00:00');
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;
  return monthlyData.get(monthStr)?.cpm || 0;
}

/**
 * Calculate monthly CPM for international miles.
 * Entry quantity uses quantity_acquired * (1 + bonus_percentage/100).
 * Entry value uses cost_reais.
 * Exit quantity uses quantity_used.
 */
export function calculateMonthlyCpmInternational(
  yearTransactions: any[],
  airline: string,
  selectedYear: number,
  carryOver: { qty: number; value: number }
): Map<string, MonthlyBalance> {
  const airlineTransactions = yearTransactions.filter((t: any) => t.airline === airline);
  const months = new Map<string, MonthlyBalance>();

  for (let m = 0; m < 12; m++) {
    const monthStr = `${selectedYear}-${String(m + 1).padStart(2, '0')}`;

    const monthEntries = airlineTransactions.filter((t: any) => {
      const date = new Date(t.transaction_date + 'T00:00:00');
      return t.transaction_type === 'entry' && date.getMonth() === m;
    });

    const monthExits = airlineTransactions.filter((t: any) => {
      const date = new Date(t.transaction_date + 'T00:00:00');
      return t.transaction_type === 'exit' && date.getMonth() === m;
    });

    let openingQty: number;
    let openingValue: number;

    if (m === 0) {
      openingQty = Math.max(0, carryOver.qty);
      openingValue = carryOver.qty > 0 ? carryOver.value : 0;
    } else {
      const prevMonthStr = `${selectedYear}-${String(m).padStart(2, '0')}`;
      const prevMonth = months.get(prevMonthStr);
      openingQty = prevMonth ? Math.max(0, prevMonth.closingQty) : 0;
      openingValue = prevMonth ? Math.max(0, prevMonth.closingValue) : 0;
    }

    const entriesQty = monthEntries.reduce((sum: number, t: any) => {
      return sum + (t.quantity_acquired * (1 + (t.bonus_percentage || 0) / 100));
    }, 0);
    const entriesValue = monthEntries.reduce((sum: number, t: any) => sum + (t.cost_reais || 0), 0);

    const totalQty = openingQty + entriesQty;
    const totalValue = openingValue + entriesValue;

    const cpm = totalQty > 0 ? (totalValue / (totalQty / 1000)) : 0;

    const exitsQty = monthExits.reduce((sum: number, t: any) => sum + (t.quantity_used || 0), 0);

    const closingQty = totalQty - exitsQty;
    const closingValue = totalQty > 0 ? totalValue * (Math.max(0, closingQty) / totalQty) : 0;

    months.set(monthStr, {
      month: monthStr,
      openingQty,
      openingValue,
      entriesQty,
      entriesValue,
      totalQty,
      totalValue,
      cpm,
      exitsQty,
      closingQty,
      closingValue
    });
  }

  return months;
}
