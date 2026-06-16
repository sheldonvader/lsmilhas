export interface User {
  id: string;
  nome_completo: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  birth_date: string | null;
  plan_start_date: string | null;
  subscription_club: string | null;
  card_used: string | null;
  cpf: string | null;
  mother_name: string | null;
  father_name: string | null;
  // Campos do programa Livelo
  livelo_login: string | null;
  livelo_senha: string | null;
  livelo_data_inicio: string | null;
  livelo_clube_contratado: string | null;
  livelo_email_cadastrado: string | null;
  livelo_telefone_cadastrado: string | null;
  // Campos do programa Esfera
  esfera_login: string | null;
  esfera_senha: string | null;
  esfera_data_inicio: string | null;
  esfera_clube_contratado: string | null;
  esfera_email_cadastrado: string | null;
  esfera_telefone_cadastrado: string | null;
  // Campos do programa LATAM
  latam_login: string | null;
  latam_senha: string | null;
  latam_data_inicio: string | null;
  latam_clube_contratado: string | null;
  latam_email_cadastrado: string | null;
  latam_telefone_cadastrado: string | null;
  // Campos do programa Smiles
  smiles_login: string | null;
  smiles_senha: string | null;
  smiles_data_inicio: string | null;
  smiles_clube_contratado: string | null;
  smiles_email_cadastrado: string | null;
  smiles_telefone_cadastrado: string | null;
  // Campos do programa Azul
  azul_login: string | null;
  azul_senha: string | null;
  azul_data_inicio: string | null;
  azul_clube_contratado: string | null;
  azul_email_cadastrado: string | null;
  azul_telefone_cadastrado: string | null;
  // Campo de comentário/anotações
  comentario: string | null;
  // Campos do programa All Accor (apenas para Sheldon)
  allaccor_login: string | null;
  allaccor_senha: string | null;
  allaccor_data_inicio: string | null;
  allaccor_clube_contratado: string | null;
  allaccor_email_cadastrado: string | null;
  allaccor_telefone_cadastrado: string | null;
  // Campos de verificação de contas
  latam_verificado: boolean | null;
  smiles_verificado: boolean | null;
  azul_verificado: boolean | null;
  livelo_verificado: boolean | null;
  esfera_verificado: boolean | null;
  // Campos de comentários por programa
  livelo_comentario: string | null;
  esfera_comentario: string | null;
  latam_comentario: string | null;
  smiles_comentario: string | null;
  azul_comentario: string | null;
  allaccor_comentario: string | null;
  // Status da conta
  is_active: boolean;
  // LATAM bonus configuration
  latam_bonus_percent?: number | null;
  latam_active?: boolean | null;
  // Programas que o usuário possui
  has_livelo?: boolean | null;
  has_esfera?: boolean | null;
  has_latam?: boolean | null;
  has_smiles?: boolean | null;
  has_azul?: boolean | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  transaction_date: string;
  source_destination: string;
  amount: number;
  quantity: number;
  base_quantity?: number; // Quantidade base antes do bonus
  cpm: number;
  transaction_type: 'income' | 'expense';
  account: string;
  created_at: string;
  bonus?: number;
  txemb?: number; // Taxa de embarque
  pax?: number; // Número de passageiros
  cpm_custo?: number; // CPM de custo
  observation?: string; // Campo de observação
  seller_id?: string; // ID do vendedor
  selected?: boolean; // For UI selection
  // Compra parcelada com antecipação (entradas)
  is_installment_purchase?: boolean;
  card_used?: string | null;
  installments_count?: number | null;
  original_purchase_amount?: number | null;
  installment_anticipation_discount?: number | null;
  final_paid_amount?: number | null;
}

export interface UserWithTransactions extends User {
  transactions: Transaction[];
}

// International Miles interfaces
export interface InternationalMilesEntry {
  id: string;
  user_id: string;
  airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar';
  transaction_type: 'entry';
  transaction_date: string;
  source: string;
  cost_reais: number;
  quantity_acquired: number;
  bonus_percentage: number;
  quantity_with_bonus: number;
  individual_cpm: number;
  created_at: string;
  updated_at: string;
  is_installment_purchase?: boolean;
  card_used?: string | null;
  installments_count?: number | null;
  original_purchase_amount?: number | null;
  installment_anticipation_discount?: number | null;
  final_paid_amount?: number | null;
}

export interface InternationalMilesExit {
  id: string;
  user_id: string;
  airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar';
  transaction_type: 'exit';
  transaction_date: string;
  origin: string;
  sale_value: number;
  cost_value: number;
  quantity_used: number;
  sale_cpm: number;
  cost_cpm: number;
  exit_cost: number;
  boarding_fee: number;
  passenger: string;
  net_profit: number;
  created_at: string;
  updated_at: string;
}

export type InternationalMiles = InternationalMilesEntry | InternationalMilesExit;