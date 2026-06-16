import { Transaction } from "@/types";
import { supabase } from "@/integrations/supabase/client";

/**
 * Calculate the CLOSING balance of all previous years using chronological replay.
 * This gives the correct CPM of the remaining balance (not the annual average).
 */
export function calculateClosingBalance(
  allTransactions: Transaction[],
  account: string,
  beforeYear: number,
  useBaseQtyForExits: boolean = false // milhas (latam/smiles/azul) use base_quantity for exits
): { points: number; value: number; cpm: number } {
  const txs = allTransactions
    .filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return t.account === account && year < beforeYear;
    })
    .sort((a, b) => {
      if (a.transaction_date !== b.transaction_date) return a.transaction_date.localeCompare(b.transaction_date);
      if (a.transaction_type === 'income' && b.transaction_type === 'expense') return -1;
      if (a.transaction_type === 'expense' && b.transaction_type === 'income') return 1;
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

  let saldoQtd = 0;
  let saldoValor = 0;

  for (const tx of txs) {
    if (tx.transaction_type === 'income') {
      saldoQtd += tx.quantity;
      saldoValor += tx.amount;
    } else {
      const qtyUsed = useBaseQtyForExits ? (tx.base_quantity || tx.quantity) : tx.quantity;
      const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
      const valorSaida = qtyUsed * precoMedio;
      saldoQtd -= qtyUsed;
      saldoValor -= valorSaida;
      if (saldoQtd < 0) saldoQtd = 0;
      if (saldoValor < 0) saldoValor = 0;
    }
  }

  const cpm = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;
  return { points: saldoQtd, value: saldoValor, cpm };
}

/**
 * Load manual carry-over adjustment from DB (if exists).
 */
export async function loadCarryOverAdjustment(
  userId: string,
  account: string,
  year: number
): Promise<{ quantity: number; value: number } | null> {
  const { data, error } = await supabase
    .from('carry_over_adjustments')
    .select('quantity, value')
    .eq('user_id', userId)
    .eq('account', account)
    .eq('year', year)
    .maybeSingle();

  if (error || !data) return null;
  return { quantity: Number(data.quantity), value: Number(data.value) };
}

/**
 * Save manual carry-over adjustment to DB.
 */
export async function saveCarryOverAdjustment(
  userId: string,
  account: string,
  year: number,
  quantity: number,
  value: number
): Promise<boolean> {
  const { error } = await supabase
    .from('carry_over_adjustments')
    .upsert(
      { user_id: userId, account, year, quantity, value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,account,year' }
    );

  return !error;
}

/**
 * Delete manual carry-over adjustment from DB.
 */
export async function deleteCarryOverAdjustment(
  userId: string,
  account: string,
  year: number
): Promise<boolean> {
  const { error } = await supabase
    .from('carry_over_adjustments')
    .delete()
    .eq('user_id', userId)
    .eq('account', account)
    .eq('year', year);

  return !error;
}

/**
 * Get effective carry-over: manual override if exists, otherwise calculated.
 */
export function getEffectiveCarryOver(
  calculated: { points: number; value: number; cpm: number },
  manual: { quantity: number; value: number } | null
): { points: number; value: number; cpm: number; isManual: boolean } {
  if (manual) {
    const cpm = manual.quantity > 0 ? (manual.value / manual.quantity) * 1000 : 0;
    return { points: manual.quantity, value: manual.value, cpm, isManual: true };
  }
  return { ...calculated, isManual: false };
}
