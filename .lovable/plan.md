# Plano: Controle de desconto por antecipação de parcelas

## 1. Banco de dados (migration)

Adicionar colunas opcionais nas tabelas de entrada:

**`transactions`** (entradas de pontos/milhas nacionais):
- `is_installment_purchase` boolean default false
- `card_used` text null (Nubank, LATAM Pass, Outro)
- `installments_count` integer null
- `original_purchase_amount` numeric null
- `installment_anticipation_discount` numeric default 0
- `final_paid_amount` numeric null

**`international_miles`**: mesmas colunas (entradas internacionais também podem ser parceladas).

Compatibilidade: todos os campos nullable/default — transações antigas seguem inalteradas.

## 2. Formulário de entrada — TransactionForm.tsx e InternationalMilesForm.tsx

Adicionar bloco "Compra parcelada" (colapsável) visível apenas quando `transaction_type === 'income'/'entry'`:

- Checkbox **Compra parcelada?**
- Quando marcado, mostra:
  - Select **Cartão**: Nubank / LATAM Pass / Outro
  - Select **Parcelas**: 1, 2, 3, 6, 10, 12
  - Input moeda **Valor original da compra**
  - Input moeda **Desconto por antecipação**
  - Campo readonly **Valor final pago** = original − desconto

**Regra de CPM** (nacional + internacional):
- Se `is_installment_purchase` e `final_paid_amount > 0` → usar `final_paid_amount` como custo no cálculo de CPM (sobrescreve `amount`/`cost_reais` para o cálculo)
- Caso contrário, manter cálculo atual
- O `amount` salvo no banco passa a ser o `final_paid_amount` (custo real) para manter compatibilidade com saldos, lucro e CPM mensal já existentes
- `original_purchase_amount` fica apenas para auditoria/relatório

## 3. Detalhe da transação

No painel/lista de transações (UserTransactions, MilhasMovimentacoes, LiveloMovimentacoes), quando a entrada tiver `is_installment_purchase`:
- Exibir linha extra ou tooltip com: Valor original, Desconto, Valor final, Parcelas, Cartão

## 4. Relatórios — DashboardFinanceiro.tsx

Novo card "Economia com antecipação":
- Total do mês selecionado
- Total do ano
- Breakdown por cartão (Nubank / LATAM Pass / Outro)
- Quantidade de compras antecipadas

Soma de `installment_anticipation_discount` filtrada pelo período/escopo já usado no dashboard.

## 5. Restrições

- Não alterar fluxo de lucro/faturamento — desconto não é receita
- Manter dark mode e padrão visual atuais
- Transações sem os novos campos seguem o cálculo atual

## Detalhes técnicos

- 1 migration adicionando 6 colunas em `transactions` e 6 em `international_miles`
- `src/types/index.ts`: estender `Transaction` e `InternationalMilesEntry`
- `TransactionForm.tsx`: novos state + bloco UI + ajuste no submit (usar final_paid_amount como amount quando aplicável; recalcular cpm)
- `InternationalMilesForm.tsx`: mesmo padrão (usar final_paid_amount como cost_reais)
- `DashboardFinanceiro.tsx`: novo card de KPI de economia
- `UserTransactions.tsx` (e similares): exibir detalhes de parcelamento

Aprove para eu rodar a migration e implementar.