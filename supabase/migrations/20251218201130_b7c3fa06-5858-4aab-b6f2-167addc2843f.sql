-- Desabilitar o trigger que está criando transações automáticas incorretas
DROP TRIGGER IF EXISTS handle_transfer_transactions ON public.transactions;

-- Deletar as transações incorretas criadas automaticamente na conta do Alessandro
DELETE FROM public.transactions 
WHERE id IN (
  '5c831758-8cd8-4067-ae7e-7c8f4fcd2766',
  '7e1f5a27-1139-4fc2-82c7-38fa8d4bffe0',
  '81e740ef-b9d1-413a-896c-dd0e496dc92d',
  '9f37fa84-0082-49cf-ba5b-e0a51afce77e',
  'a88ba114-c25c-4af9-affb-dc36db742692',
  'd3690ca6-cd5c-40af-8ed5-7f733507fd2b',
  'fdc003f1-419a-4e1c-bf22-1ae6eff60d56',
  'db958b8f-f324-4afa-865f-1144f3cd10e9',
  '4858d29e-3d65-4281-b563-989ecbe2b004'
);