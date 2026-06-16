CREATE OR REPLACE FUNCTION public.get_general_dashboard()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
WITH ubal AS (
  SELECT user_id, account,
         SUM(CASE WHEN transaction_type = 'income' THEN quantity ELSE -quantity END) AS q
  FROM transactions
  GROUP BY user_id, account
),
upax AS (
  SELECT user_id, SUM(COALESCE(pax, 0)) AS pax
  FROM transactions
  WHERE transaction_type = 'expense' AND account = 'latam'
    AND transaction_date >= (current_date - INTERVAL '12 months')
  GROUP BY user_id
),
uprofit_t AS (
  SELECT user_id, SUM(amount - quantity * COALESCE(cpm_custo, 0) / 1000) AS p
  FROM transactions
  WHERE transaction_type = 'expense' AND account IN ('latam','smiles','azul')
  GROUP BY user_id
),
uprofit_i AS (
  SELECT user_id, SUM(COALESCE(net_profit, 0)) AS p
  FROM international_miles
  WHERE transaction_type = 'exit'
  GROUP BY user_id
)
SELECT json_build_object(
  'active_accounts', (SELECT count(*) FROM users WHERE is_active IS NOT FALSE),
  'inactive_accounts', (SELECT count(*) FROM users WHERE is_active = FALSE),
  'latam_balance', (SELECT COALESCE(sum(q),0) FROM ubal WHERE account='latam'),
  'smiles_balance', (SELECT COALESCE(sum(q),0) FROM ubal WHERE account='smiles'),
  'azul_balance', (SELECT COALESCE(sum(q),0) FROM ubal WHERE account='azul'),
  'livelo_balance', (SELECT COALESCE(sum(q),0) FROM ubal WHERE account='livelo'),
  'total_profit',
    (SELECT COALESCE(sum(amount - quantity * COALESCE(cpm_custo,0)/1000),0)
       FROM transactions WHERE transaction_type='expense' AND account IN ('latam','smiles','azul'))
    + (SELECT COALESCE(sum(net_profit),0) FROM international_miles WHERE transaction_type='exit'),
  'month_profit',
    (SELECT COALESCE(sum(amount - quantity * COALESCE(cpm_custo,0)/1000),0)
       FROM transactions WHERE transaction_type='expense' AND account IN ('latam','smiles','azul')
         AND transaction_date >= date_trunc('month', current_date))
    + (SELECT COALESCE(sum(net_profit),0) FROM international_miles
         WHERE transaction_type='exit' AND transaction_date >= date_trunc('month', current_date)),
  'month_revenue',
    (SELECT COALESCE(sum(amount),0) FROM transactions
       WHERE transaction_type='expense' AND transaction_date >= date_trunc('month', current_date))
    + (SELECT COALESCE(sum(sale_value),0) FROM international_miles
         WHERE transaction_type='exit' AND transaction_date >= date_trunc('month', current_date)),
  'avg_cpm',
    (SELECT COALESCE(avg(cpm),0) FROM transactions
       WHERE transaction_type='expense' AND account IN ('latam','smiles','azul')
         AND cpm > 0 AND transaction_date >= (current_date - INTERVAL '30 days')),
  'top_accounts', (
    SELECT COALESCE(json_agg(t), '[]'::json) FROM (
      SELECT
        u.nome_completo AS name,
        COALESCE((SELECT q FROM ubal WHERE ubal.user_id=u.id AND ubal.account='latam'),0) AS latam,
        COALESCE((SELECT q FROM ubal WHERE ubal.user_id=u.id AND ubal.account='smiles'),0) AS smiles,
        COALESCE((SELECT q FROM ubal WHERE ubal.user_id=u.id AND ubal.account='livelo'),0) AS livelo,
        COALESCE((SELECT pax FROM upax WHERE upax.user_id=u.id),0) AS pax_latam,
        COALESCE((SELECT p FROM uprofit_t WHERE uprofit_t.user_id=u.id),0)
          + COALESCE((SELECT p FROM uprofit_i WHERE uprofit_i.user_id=u.id),0) AS profit
      FROM users u
      WHERE u.is_active IS NOT FALSE AND u.has_latam = TRUE
      ORDER BY latam DESC
      LIMIT 10
    ) t
  ),
  'last_movements', (
    SELECT COALESCE(json_agg(m), '[]'::json) FROM (
      SELECT * FROM (
        SELECT
          t.transaction_date AS date,
          COALESCE(u.nome_completo, '—') AS user_name,
          t.account AS program,
          t.transaction_type AS type,
          t.quantity AS quantity,
          t.amount AS amount,
          t.created_at AS created_at
        FROM transactions t LEFT JOIN users u ON u.id = t.user_id
        UNION ALL
        SELECT
          i.transaction_date,
          COALESCE(u.nome_completo, '—'),
          i.airline,
          CASE WHEN i.transaction_type='exit' THEN 'expense' ELSE 'income' END,
          CASE WHEN i.transaction_type='exit' THEN i.quantity_used
               ELSE COALESCE(i.quantity_with_bonus, i.quantity_acquired) END,
          CASE WHEN i.transaction_type='exit' THEN i.sale_value ELSE i.cost_reais END,
          i.created_at
        FROM international_miles i LEFT JOIN users u ON u.id = i.user_id
      ) all_tx
      ORDER BY date DESC, created_at DESC
      LIMIT 5
    ) m
  ),
  'alerts', (
    SELECT COALESCE(json_agg(a), '[]'::json) FROM (
      SELECT kind, message FROM (
        SELECT 'clube' AS kind, 1 AS priority,
               'Clube ' || c.programa_milhas || ' de ' || COALESCE(u.nome_completo,'—') ||
               ' vence em ' || to_char(c.data_proximo_pagamento, 'DD/MM') AS message
        FROM clubes_milhas c LEFT JOIN users u ON u.id = c.usuario_id
        WHERE c.data_proximo_pagamento IS NOT NULL
          AND c.data_proximo_pagamento BETWEEN current_date AND current_date + 7
          AND COALESCE(c.status_pagamento_mes,'') <> 'pago'
        UNION ALL
        SELECT 'saldo_zero', 2,
               'Conta ' || COALESCE(u.nome_completo,'—') || ' com saldo LATAM zerado'
        FROM users u
        WHERE u.is_active IS NOT FALSE AND u.has_latam = TRUE
          AND COALESCE((SELECT q FROM ubal WHERE ubal.user_id=u.id AND ubal.account='latam'),0) <= 0
        UNION ALL
        SELECT 'parado', 3,
               'Conta ' || COALESCE(u.nome_completo,'—') || ' sem movimentação há mais de 60 dias'
        FROM users u
        WHERE u.is_active IS NOT FALSE
          AND COALESCE((SELECT max(transaction_date) FROM transactions WHERE transactions.user_id=u.id), DATE '1900-01-01')
              < current_date - 60
        ORDER BY priority
        LIMIT 5
      ) ranked
    ) a
  )
);
$$;

GRANT EXECUTE ON FUNCTION public.get_general_dashboard() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_general_dashboard() TO service_role;