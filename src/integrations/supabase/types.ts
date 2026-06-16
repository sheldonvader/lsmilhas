export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      carry_over_adjustments: {
        Row: {
          account: string
          created_at: string | null
          id: string
          quantity: number
          updated_at: string | null
          user_id: string
          value: number
          year: number
        }
        Insert: {
          account: string
          created_at?: string | null
          id?: string
          quantity?: number
          updated_at?: string | null
          user_id: string
          value?: number
          year: number
        }
        Update: {
          account?: string
          created_at?: string | null
          id?: string
          quantity?: number
          updated_at?: string | null
          user_id?: string
          value?: number
          year?: number
        }
        Relationships: []
      }
      cartoes: {
        Row: {
          bandeira: string | null
          created_at: string
          final: string | null
          id: string
          nome: string
          observacoes: string | null
          updated_at: string
        }
        Insert: {
          bandeira?: string | null
          created_at?: string
          final?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          updated_at?: string
        }
        Update: {
          bandeira?: string | null
          created_at?: string
          final?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      clubes_milhas: {
        Row: {
          cartao_final: string | null
          cartao_nome: string | null
          created_at: string
          data_pagamento: string | null
          data_proximo_pagamento: string | null
          data_vencimento: string | null
          dia_vencimento: number
          id: string
          observacoes: string | null
          programa_milhas: string
          status_pagamento_mes: string
          updated_at: string
          usuario_id: string
          valor_clube: number
          verificado_site: boolean
        }
        Insert: {
          cartao_final?: string | null
          cartao_nome?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_proximo_pagamento?: string | null
          data_vencimento?: string | null
          dia_vencimento?: number
          id?: string
          observacoes?: string | null
          programa_milhas: string
          status_pagamento_mes?: string
          updated_at?: string
          usuario_id: string
          valor_clube?: number
          verificado_site?: boolean
        }
        Update: {
          cartao_final?: string | null
          cartao_nome?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_proximo_pagamento?: string | null
          data_vencimento?: string | null
          dia_vencimento?: number
          id?: string
          observacoes?: string | null
          programa_milhas?: string
          status_pagamento_mes?: string
          updated_at?: string
          usuario_id?: string
          valor_clube?: number
          verificado_site?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "clubes_milhas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      cpm_cia_research: {
        Row: {
          airline: string
          boarding_tax: number
          cabin_class: string | null
          cash_price: number
          cpm_company: number | null
          created_at: string
          departure_date: string | null
          destination: string | null
          id: string
          miles_price: number
          net_value: number | null
          notes: string | null
          origin: string | null
          passengers: number
          return_date: string | null
          search_date: string
          trip_type: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          airline: string
          boarding_tax?: number
          cabin_class?: string | null
          cash_price?: number
          cpm_company?: number | null
          created_at?: string
          departure_date?: string | null
          destination?: string | null
          id?: string
          miles_price?: number
          net_value?: number | null
          notes?: string | null
          origin?: string | null
          passengers?: number
          return_date?: string | null
          search_date?: string
          trip_type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          airline?: string
          boarding_tax?: number
          cabin_class?: string | null
          cash_price?: number
          cpm_company?: number | null
          created_at?: string
          departure_date?: string | null
          destination?: string | null
          id?: string
          miles_price?: number
          net_value?: number | null
          notes?: string | null
          origin?: string | null
          passengers?: number
          return_date?: string | null
          search_date?: string
          trip_type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      cpm_market_reference: {
        Row: {
          airline: string
          created_at: string
          id: string
          market_cpm: number
          notes: string | null
          ref_date: string
        }
        Insert: {
          airline: string
          created_at?: string
          id?: string
          market_cpm?: number
          notes?: string | null
          ref_date?: string
        }
        Update: {
          airline?: string
          created_at?: string
          id?: string
          market_cpm?: number
          notes?: string | null
          ref_date?: string
        }
        Relationships: []
      }
      flight_quotes: {
        Row: {
          adults: number
          cabin: string
          captured_at: string
          cash_total: number
          cpm: number
          depart_date: string
          destination: string
          id: string
          miles: number
          net_cash: number
          origin: string
          program: string
          taxes: number
          trip_type: string
        }
        Insert: {
          adults?: number
          cabin?: string
          captured_at?: string
          cash_total: number
          cpm: number
          depart_date: string
          destination: string
          id?: string
          miles: number
          net_cash: number
          origin: string
          program?: string
          taxes?: number
          trip_type?: string
        }
        Update: {
          adults?: number
          cabin?: string
          captured_at?: string
          cash_total?: number
          cpm?: number
          depart_date?: string
          destination?: string
          id?: string
          miles?: number
          net_cash?: number
          origin?: string
          program?: string
          taxes?: number
          trip_type?: string
        }
        Relationships: []
      }
      international_miles: {
        Row: {
          airline: string
          boarding_fee: number | null
          bonus_percentage: number | null
          card_used: string | null
          cost_cpm: number | null
          cost_reais: number | null
          cost_value: number | null
          created_at: string
          exit_cost: number | null
          final_paid_amount: number | null
          id: string
          individual_cpm: number | null
          installment_anticipation_discount: number
          installments_count: number | null
          is_installment_purchase: boolean
          net_profit: number | null
          origin: string | null
          original_purchase_amount: number | null
          passenger: string | null
          quantity_acquired: number | null
          quantity_used: number | null
          quantity_with_bonus: number | null
          sale_cpm: number | null
          sale_value: number | null
          seller_id: string | null
          source: string | null
          transaction_date: string
          transaction_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          airline: string
          boarding_fee?: number | null
          bonus_percentage?: number | null
          card_used?: string | null
          cost_cpm?: number | null
          cost_reais?: number | null
          cost_value?: number | null
          created_at?: string
          exit_cost?: number | null
          final_paid_amount?: number | null
          id?: string
          individual_cpm?: number | null
          installment_anticipation_discount?: number
          installments_count?: number | null
          is_installment_purchase?: boolean
          net_profit?: number | null
          origin?: string | null
          original_purchase_amount?: number | null
          passenger?: string | null
          quantity_acquired?: number | null
          quantity_used?: number | null
          quantity_with_bonus?: number | null
          sale_cpm?: number | null
          sale_value?: number | null
          seller_id?: string | null
          source?: string | null
          transaction_date: string
          transaction_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          airline?: string
          boarding_fee?: number | null
          bonus_percentage?: number | null
          card_used?: string | null
          cost_cpm?: number | null
          cost_reais?: number | null
          cost_value?: number | null
          created_at?: string
          exit_cost?: number | null
          final_paid_amount?: number | null
          id?: string
          individual_cpm?: number | null
          installment_anticipation_discount?: number
          installments_count?: number | null
          is_installment_purchase?: boolean
          net_profit?: number | null
          origin?: string | null
          original_purchase_amount?: number | null
          passenger?: string | null
          quantity_acquired?: number | null
          quantity_used?: number | null
          quantity_with_bonus?: number | null
          sale_cpm?: number | null
          sale_value?: number | null
          seller_id?: string | null
          source?: string | null
          transaction_date?: string
          transaction_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      livelo_extrato: {
        Row: {
          created_at: string
          data: string
          descricao: string
          id: string
          origem: string
          programa: string
          quantidade: number
          saldo_apos: number | null
          status: string
          tipo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data: string
          descricao: string
          id?: string
          origem?: string
          programa?: string
          quantidade: number
          saldo_apos?: number | null
          status?: string
          tipo: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          origem?: string
          programa?: string
          quantidade?: number
          saldo_apos?: number | null
          status?: string
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      rented_account_payments: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          notes: string | null
          payment_date: string | null
          payment_status: string
          reference_month: string | null
          rented_account_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          due_date: string
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_status?: string
          reference_month?: string | null
          rented_account_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_status?: string
          reference_month?: string | null
          rented_account_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rented_account_payments_rented_account_id_fkey"
            columns: ["rented_account_id"]
            isOneToOne: false
            referencedRelation: "rented_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      rented_accounts: {
        Row: {
          account_login: string | null
          contract_duration_months: number | null
          contract_end_date: string | null
          contract_start_date: string
          contract_status: string
          cpf: string | null
          created_at: string
          email: string | null
          id: string
          monthly_value: number
          notes: string | null
          payment_type: string
          person_id: string | null
          person_name: string
          phone: string | null
          pix_key: string | null
          pix_key_type: string | null
          program: string
          total_value: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          account_login?: string | null
          contract_duration_months?: number | null
          contract_end_date?: string | null
          contract_start_date: string
          contract_status?: string
          cpf?: string | null
          created_at?: string
          email?: string | null
          id?: string
          monthly_value?: number
          notes?: string | null
          payment_type?: string
          person_id?: string | null
          person_name: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          program: string
          total_value?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          account_login?: string | null
          contract_duration_months?: number | null
          contract_end_date?: string | null
          contract_start_date?: string
          contract_status?: string
          cpf?: string | null
          created_at?: string
          email?: string | null
          id?: string
          monthly_value?: number
          notes?: string | null
          payment_type?: string
          person_id?: string | null
          person_name?: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          program?: string
          total_value?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rented_accounts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "rented_people"
            referencedColumns: ["id"]
          },
        ]
      }
      rented_people: {
        Row: {
          created_at: string
          email: string | null
          id: string
          notes: string | null
          person_name: string
          phone: string | null
          pix_key: string | null
          pix_key_type: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          notes?: string | null
          person_name: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          notes?: string | null
          person_name?: string
          phone?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sellers: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      transacoes_milhas: {
        Row: {
          cpm: number
          created_at: string
          data: string
          descricao: string
          id: string
          programa: string
          quantidade_milhas: number
          tipo_transacao: string
          valor_total: number
        }
        Insert: {
          cpm?: number
          created_at?: string
          data: string
          descricao?: string
          id?: string
          programa?: string
          quantidade_milhas?: number
          tipo_transacao: string
          valor_total?: number
        }
        Update: {
          cpm?: number
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          programa?: string
          quantidade_milhas?: number
          tipo_transacao?: string
          valor_total?: number
        }
        Relationships: []
      }
      transactions: {
        Row: {
          account: string
          amount: number
          auto_generated: boolean
          base_quantity: number | null
          bonus: number | null
          card_used: string | null
          cpm: number
          cpm_custo: number | null
          created_at: string | null
          final_paid_amount: number | null
          id: string
          installment_anticipation_discount: number
          installments_count: number | null
          is_installment_purchase: boolean
          is_paid: boolean
          observation: string | null
          original_purchase_amount: number | null
          passenger: string | null
          pax: number | null
          quantity: number
          seller_id: string | null
          source_destination: string
          transaction_date: string
          transaction_type: string
          transfer_group_id: string | null
          txemb: number | null
          user_id: string | null
        }
        Insert: {
          account?: string
          amount: number
          auto_generated?: boolean
          base_quantity?: number | null
          bonus?: number | null
          card_used?: string | null
          cpm: number
          cpm_custo?: number | null
          created_at?: string | null
          final_paid_amount?: number | null
          id?: string
          installment_anticipation_discount?: number
          installments_count?: number | null
          is_installment_purchase?: boolean
          is_paid?: boolean
          observation?: string | null
          original_purchase_amount?: number | null
          passenger?: string | null
          pax?: number | null
          quantity: number
          seller_id?: string | null
          source_destination: string
          transaction_date: string
          transaction_type: string
          transfer_group_id?: string | null
          txemb?: number | null
          user_id?: string | null
        }
        Update: {
          account?: string
          amount?: number
          auto_generated?: boolean
          base_quantity?: number | null
          bonus?: number | null
          card_used?: string | null
          cpm?: number
          cpm_custo?: number | null
          created_at?: string | null
          final_paid_amount?: number | null
          id?: string
          installment_anticipation_discount?: number
          installments_count?: number | null
          is_installment_purchase?: boolean
          is_paid?: boolean
          observation?: string | null
          original_purchase_amount?: number | null
          passenger?: string | null
          pax?: number | null
          quantity?: number
          seller_id?: string | null
          source_destination?: string
          transaction_date?: string
          transaction_type?: string
          transfer_group_id?: string | null
          txemb?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_point_programs: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          program_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          program_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          program_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          address: string | null
          allaccor_clube_contratado: string | null
          allaccor_comentario: string | null
          allaccor_data_inicio: string | null
          allaccor_email_cadastrado: string | null
          allaccor_login: string | null
          allaccor_senha: string | null
          allaccor_telefone_cadastrado: string | null
          azul_clube_contratado: string | null
          azul_comentario: string | null
          azul_data_inicio: string | null
          azul_email_cadastrado: string | null
          azul_login: string | null
          azul_senha: string | null
          azul_telefone_cadastrado: string | null
          azul_verificado: boolean | null
          birth_date: string | null
          c6_clube_contratado: string | null
          c6_comentario: string | null
          c6_data_inicio: string | null
          c6_email_cadastrado: string | null
          c6_login: string | null
          c6_senha: string | null
          c6_telefone_cadastrado: string | null
          c6_verificado: boolean | null
          card_used: string | null
          comentario: string | null
          cpf: string | null
          created_at: string | null
          email: string | null
          esfera_clube_contratado: string | null
          esfera_comentario: string | null
          esfera_data_inicio: string | null
          esfera_email_cadastrado: string | null
          esfera_login: string | null
          esfera_senha: string | null
          esfera_telefone_cadastrado: string | null
          esfera_verificado: boolean | null
          father_name: string | null
          has_azul: boolean
          has_esfera: boolean
          has_latam: boolean
          has_livelo: boolean
          has_smiles: boolean
          id: string
          is_active: boolean
          latam_active: boolean
          latam_bonus_percent: number
          latam_clube_contratado: string | null
          latam_comentario: string | null
          latam_data_inicio: string | null
          latam_email_cadastrado: string | null
          latam_login: string | null
          latam_senha: string | null
          latam_telefone_cadastrado: string | null
          latam_verificado: boolean | null
          livelo_clube_contratado: string | null
          livelo_comentario: string | null
          livelo_data_inicio: string | null
          livelo_email_cadastrado: string | null
          livelo_login: string | null
          livelo_saldo_extrato: number | null
          livelo_senha: string | null
          livelo_sync_status: string | null
          livelo_telefone_cadastrado: string | null
          livelo_ultima_sincronizacao: string | null
          livelo_verificado: boolean | null
          mother_name: string | null
          nome_completo: string | null
          phone: string | null
          plan_start_date: string | null
          smiles_clube_contratado: string | null
          smiles_comentario: string | null
          smiles_data_inicio: string | null
          smiles_email_cadastrado: string | null
          smiles_login: string | null
          smiles_senha: string | null
          smiles_telefone_cadastrado: string | null
          smiles_verificado: boolean | null
          subscription_club: string | null
          uau_clube_contratado: string | null
          uau_comentario: string | null
          uau_data_inicio: string | null
          uau_email_cadastrado: string | null
          uau_login: string | null
          uau_senha: string | null
          uau_telefone_cadastrado: string | null
          uau_verificado: boolean | null
        }
        Insert: {
          address?: string | null
          allaccor_clube_contratado?: string | null
          allaccor_comentario?: string | null
          allaccor_data_inicio?: string | null
          allaccor_email_cadastrado?: string | null
          allaccor_login?: string | null
          allaccor_senha?: string | null
          allaccor_telefone_cadastrado?: string | null
          azul_clube_contratado?: string | null
          azul_comentario?: string | null
          azul_data_inicio?: string | null
          azul_email_cadastrado?: string | null
          azul_login?: string | null
          azul_senha?: string | null
          azul_telefone_cadastrado?: string | null
          azul_verificado?: boolean | null
          birth_date?: string | null
          c6_clube_contratado?: string | null
          c6_comentario?: string | null
          c6_data_inicio?: string | null
          c6_email_cadastrado?: string | null
          c6_login?: string | null
          c6_senha?: string | null
          c6_telefone_cadastrado?: string | null
          c6_verificado?: boolean | null
          card_used?: string | null
          comentario?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          esfera_clube_contratado?: string | null
          esfera_comentario?: string | null
          esfera_data_inicio?: string | null
          esfera_email_cadastrado?: string | null
          esfera_login?: string | null
          esfera_senha?: string | null
          esfera_telefone_cadastrado?: string | null
          esfera_verificado?: boolean | null
          father_name?: string | null
          has_azul?: boolean
          has_esfera?: boolean
          has_latam?: boolean
          has_livelo?: boolean
          has_smiles?: boolean
          id?: string
          is_active?: boolean
          latam_active?: boolean
          latam_bonus_percent?: number
          latam_clube_contratado?: string | null
          latam_comentario?: string | null
          latam_data_inicio?: string | null
          latam_email_cadastrado?: string | null
          latam_login?: string | null
          latam_senha?: string | null
          latam_telefone_cadastrado?: string | null
          latam_verificado?: boolean | null
          livelo_clube_contratado?: string | null
          livelo_comentario?: string | null
          livelo_data_inicio?: string | null
          livelo_email_cadastrado?: string | null
          livelo_login?: string | null
          livelo_saldo_extrato?: number | null
          livelo_senha?: string | null
          livelo_sync_status?: string | null
          livelo_telefone_cadastrado?: string | null
          livelo_ultima_sincronizacao?: string | null
          livelo_verificado?: boolean | null
          mother_name?: string | null
          nome_completo?: string | null
          phone?: string | null
          plan_start_date?: string | null
          smiles_clube_contratado?: string | null
          smiles_comentario?: string | null
          smiles_data_inicio?: string | null
          smiles_email_cadastrado?: string | null
          smiles_login?: string | null
          smiles_senha?: string | null
          smiles_telefone_cadastrado?: string | null
          smiles_verificado?: boolean | null
          subscription_club?: string | null
          uau_clube_contratado?: string | null
          uau_comentario?: string | null
          uau_data_inicio?: string | null
          uau_email_cadastrado?: string | null
          uau_login?: string | null
          uau_senha?: string | null
          uau_telefone_cadastrado?: string | null
          uau_verificado?: boolean | null
        }
        Update: {
          address?: string | null
          allaccor_clube_contratado?: string | null
          allaccor_comentario?: string | null
          allaccor_data_inicio?: string | null
          allaccor_email_cadastrado?: string | null
          allaccor_login?: string | null
          allaccor_senha?: string | null
          allaccor_telefone_cadastrado?: string | null
          azul_clube_contratado?: string | null
          azul_comentario?: string | null
          azul_data_inicio?: string | null
          azul_email_cadastrado?: string | null
          azul_login?: string | null
          azul_senha?: string | null
          azul_telefone_cadastrado?: string | null
          azul_verificado?: boolean | null
          birth_date?: string | null
          c6_clube_contratado?: string | null
          c6_comentario?: string | null
          c6_data_inicio?: string | null
          c6_email_cadastrado?: string | null
          c6_login?: string | null
          c6_senha?: string | null
          c6_telefone_cadastrado?: string | null
          c6_verificado?: boolean | null
          card_used?: string | null
          comentario?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          esfera_clube_contratado?: string | null
          esfera_comentario?: string | null
          esfera_data_inicio?: string | null
          esfera_email_cadastrado?: string | null
          esfera_login?: string | null
          esfera_senha?: string | null
          esfera_telefone_cadastrado?: string | null
          esfera_verificado?: boolean | null
          father_name?: string | null
          has_azul?: boolean
          has_esfera?: boolean
          has_latam?: boolean
          has_livelo?: boolean
          has_smiles?: boolean
          id?: string
          is_active?: boolean
          latam_active?: boolean
          latam_bonus_percent?: number
          latam_clube_contratado?: string | null
          latam_comentario?: string | null
          latam_data_inicio?: string | null
          latam_email_cadastrado?: string | null
          latam_login?: string | null
          latam_senha?: string | null
          latam_telefone_cadastrado?: string | null
          latam_verificado?: boolean | null
          livelo_clube_contratado?: string | null
          livelo_comentario?: string | null
          livelo_data_inicio?: string | null
          livelo_email_cadastrado?: string | null
          livelo_login?: string | null
          livelo_saldo_extrato?: number | null
          livelo_senha?: string | null
          livelo_sync_status?: string | null
          livelo_telefone_cadastrado?: string | null
          livelo_ultima_sincronizacao?: string | null
          livelo_verificado?: boolean | null
          mother_name?: string | null
          nome_completo?: string | null
          phone?: string | null
          plan_start_date?: string | null
          smiles_clube_contratado?: string | null
          smiles_comentario?: string | null
          smiles_data_inicio?: string | null
          smiles_email_cadastrado?: string | null
          smiles_login?: string | null
          smiles_senha?: string | null
          smiles_telefone_cadastrado?: string | null
          smiles_verificado?: boolean | null
          subscription_club?: string | null
          uau_clube_contratado?: string | null
          uau_comentario?: string | null
          uau_data_inicio?: string | null
          uau_email_cadastrado?: string | null
          uau_login?: string | null
          uau_senha?: string | null
          uau_telefone_cadastrado?: string | null
          uau_verificado?: boolean | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_general_dashboard: { Args: never; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
