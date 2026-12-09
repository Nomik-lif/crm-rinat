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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      agent_conversations: {
        Row: {
          action_params: Json | null
          action_result: string | null
          action_taken: string | null
          agent_type: string
          created_at: string
          error_message: string | null
          id: string
          input_text: string | null
          medium: string
          response_text: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_params?: Json | null
          action_result?: string | null
          action_taken?: string | null
          agent_type: string
          created_at?: string
          error_message?: string | null
          id?: string
          input_text?: string | null
          medium: string
          response_text?: string | null
          user_id?: string | null
        }
        Update: {
          action_params?: Json | null
          action_result?: string | null
          action_taken?: string | null
          agent_type?: string
          created_at?: string
          error_message?: string | null
          id?: string
          input_text?: string | null
          medium?: string
          response_text?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_date: string
          client_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          duration_minutes: number | null
          id: string
          notes: string | null
          status: string
          treatment_type_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          status?: string
          treatment_type_id?: string | null
          updated_at?: string | null
        }
        Update: {
          appointment_date?: string
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          status?: string
          treatment_type_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_treatment_type_id_fkey"
            columns: ["treatment_type_id"]
            isOneToOne: false
            referencedRelation: "treatment_types"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          change_summary: string
          created_at: string
          data_after: Json | null
          data_before: Json | null
          id: string
          is_agent: boolean
          medium: string | null
          operation: string
          performed_by: string | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          change_summary: string
          created_at?: string
          data_after?: Json | null
          data_before?: Json | null
          id?: string
          is_agent?: boolean
          medium?: string | null
          operation: string
          performed_by?: string | null
          record_id: string
          table_name: string
        }
        Update: {
          change_summary?: string
          created_at?: string
          data_after?: Json | null
          data_before?: Json | null
          id?: string
          is_agent?: boolean
          medium?: string | null
          operation?: string
          performed_by?: string | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          alternative_names: string[]
          import_source: string | null
          imported_at: string | null
          legacy_ref: string | null
          address: string | null
          allow_marketing: boolean
          birth_daymonth: string | null
          birth_year: number | null
          client_number: number
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          email: string | null
          first_name: string
          gender: string
          id: string
          is_active: boolean
          last_name: string
          marketing_consent_at: string | null
          marketing_revoked_at: string | null
          notes: string | null
          phone: string | null
          phone2: string | null
          photo_crop: Json | null
          photo_original_path: string | null
          photo_token: string | null
          referral_source: string | null
          related_client_ids: string[] | null
          special_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alternative_names?: string[]
          import_source?: string | null
          imported_at?: string | null
          legacy_ref?: string | null
          address?: string | null
          allow_marketing?: boolean
          birth_daymonth?: string | null
          birth_year?: number | null
          client_number?: never
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          email?: string | null
          first_name: string
          gender?: string
          id?: string
          is_active?: boolean
          last_name: string
          marketing_consent_at?: string | null
          marketing_revoked_at?: string | null
          notes?: string | null
          phone?: string | null
          phone2?: string | null
          photo_crop?: Json | null
          photo_original_path?: string | null
          photo_token?: string | null
          referral_source?: string | null
          related_client_ids?: string[] | null
          special_price?: number | null
          updated_at?: string | null
        }
        Update: {
          alternative_names?: string[]
          import_source?: string | null
          imported_at?: string | null
          legacy_ref?: string | null
          address?: string | null
          allow_marketing?: boolean
          birth_daymonth?: string | null
          birth_year?: number | null
          client_number?: never
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          email?: string | null
          first_name?: string
          gender?: string
          id?: string
          is_active?: boolean
          last_name?: string
          marketing_consent_at?: string | null
          marketing_revoked_at?: string | null
          notes?: string | null
          phone?: string | null
          phone2?: string | null
          photo_crop?: Json | null
          photo_original_path?: string | null
          photo_token?: string | null
          referral_source?: string | null
          related_client_ids?: string[] | null
          special_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      contact_form_submissions: {
        Row: {
          created_at: string
          email: string | null
          first_name: string
          id: string
          is_read: boolean
          last_name: string
          message: string
          phone: string | null
          replied_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          is_read?: boolean
          last_name: string
          message: string
          phone?: string | null
          replied_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          is_read?: boolean
          last_name?: string
          message?: string
          phone?: string | null
          replied_at?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          description: string | null
          expense_date: string
          file_url: string | null
          id: string
          receipt_num: string | null
          updated_at: string | null
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          description?: string | null
          expense_date: string
          file_url?: string | null
          id?: string
          receipt_num?: string | null
          updated_at?: string | null
          vendor?: string | null
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          description?: string | null
          expense_date?: string
          file_url?: string | null
          id?: string
          receipt_num?: string | null
          updated_at?: string | null
          vendor?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          client_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          file_url: string | null
          id: string
          invoice_date: string
          invoice_number: string
          notes: string | null
          total_amount: number | null
          updated_at: string | null
          vat_amount: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          file_url?: string | null
          id?: string
          invoice_date: string
          invoice_number: string
          notes?: string | null
          total_amount?: number | null
          updated_at?: string | null
          vat_amount?: number | null
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          file_url?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          total_amount?: number | null
          updated_at?: string | null
          vat_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_questionnaire: {
        Row: {
          allergies: string | null
          chronic_conditions: string | null
          client_id: string
          contraindications: string | null
          created_at: string
          current_medications: string | null
          general_health: string | null
          id: string
          is_pregnant: boolean | null
          notes: string | null
          pain_areas: string | null
          previous_treatments: string | null
          signature_date: string | null
          surgeries_history: string | null
          treatment_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          allergies?: string | null
          chronic_conditions?: string | null
          client_id: string
          contraindications?: string | null
          created_at?: string
          current_medications?: string | null
          general_health?: string | null
          id?: string
          is_pregnant?: boolean | null
          notes?: string | null
          pain_areas?: string | null
          previous_treatments?: string | null
          signature_date?: string | null
          surgeries_history?: string | null
          treatment_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          allergies?: string | null
          chronic_conditions?: string | null
          client_id?: string
          contraindications?: string | null
          created_at?: string
          current_medications?: string | null
          general_health?: string | null
          id?: string
          is_pregnant?: boolean | null
          notes?: string | null
          pain_areas?: string | null
          previous_treatments?: string | null
          signature_date?: string | null
          surgeries_history?: string | null
          treatment_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_questionnaire_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      package_sessions: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          package_id: string
          performed_by: string | null
          session_number: number
          treatment_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          package_id: string
          performed_by?: string | null
          session_number: number
          treatment_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          package_id?: string
          performed_by?: string | null
          session_number?: number
          treatment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "package_sessions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_sessions_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          amount_paid: number | null
          client_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          id: string
          notes: string | null
          sessions_total: number
          sessions_used: number
          treatment_type_id: string | null
          updated_at: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          id?: string
          notes?: string | null
          sessions_total: number
          sessions_used?: number
          treatment_type_id?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_paid?: number | null
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          id?: string
          notes?: string | null
          sessions_total?: number
          sessions_used?: number
          treatment_type_id?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_treatment_type_id_fkey"
            columns: ["treatment_type_id"]
            isOneToOne: false
            referencedRelation: "treatment_types"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_tokens: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          expires_at: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      receipts: {
        Row: {
          amount: number
          client_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          file_url: string | null
          id: string
          notes: string | null
          payment_method: string | null
          receipt_date: string
          receipt_number: string
          treatment_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          file_url?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          receipt_date: string
          receipt_number: string
          treatment_id?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          file_url?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          receipt_date?: string
          receipt_number?: string
          treatment_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_receipts_treatment"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_types: {
        Row: {
          created_at: string
          default_price: number | null
          description: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_price?: number | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          default_price?: number | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      treatments: {
        Row: {
          import_source: string | null
          imported_at: string | null
          legacy_ref: string | null
          client_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          duration_minutes: number | null
          id: string
          is_locked: boolean
          notes: string | null
          package_id: string | null
          payer_client_id: string | null
          payer_name: string | null
          payment_method: string | null
          price: number | null
          receipt_id: string | null
          summary: string | null
          treatment_date: string
          treatment_type_id: string | null
          updated_at: string | null
          voucher_id: string | null
        }
        ComputedFields: never
        Insert: {
          import_source?: string | null
          imported_at?: string | null
          legacy_ref?: string | null
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean
          notes?: string | null
          package_id?: string | null
          payer_client_id?: string | null
          payer_name?: string | null
          payment_method?: string | null
          price?: number | null
          receipt_id?: string | null
          summary?: string | null
          treatment_date: string
          treatment_type_id?: string | null
          updated_at?: string | null
          voucher_id?: string | null
        }
        Update: {
          import_source?: string | null
          imported_at?: string | null
          legacy_ref?: string | null
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean
          notes?: string | null
          package_id?: string | null
          payer_client_id?: string | null
          payer_name?: string | null
          payment_method?: string | null
          price?: number | null
          receipt_id?: string | null
          summary?: string | null
          treatment_date?: string
          treatment_type_id?: string | null
          updated_at?: string | null
          voucher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "treatments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_payer_client_id_fkey"
            columns: ["payer_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_treatment_type_id_fkey"
            columns: ["treatment_type_id"]
            isOneToOne: false
            referencedRelation: "treatment_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          role: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          phone?: string | null
          role?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      voucher_versions: {
        Row: {
          amount: number | null
          content: string | null
          created_at: string
          created_by: string | null
          expiry_date: string | null
          id: string
          jpg_url: string | null
          legacy_ref: string | null
          notes: string | null
          payer_client_id: string | null
          payer_name: string | null
          pdf_url: string | null
          receiver_client_id: string | null
          receiver_name: string | null
          treatment_type_id: string | null
          version: number
          voucher_id: string
          voucher_type: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          expiry_date?: string | null
          id?: string
          jpg_url?: string | null
          legacy_ref?: string | null
          notes?: string | null
          payer_client_id?: string | null
          payer_name?: string | null
          pdf_url?: string | null
          receiver_client_id?: string | null
          receiver_name?: string | null
          treatment_type_id?: string | null
          version: number
          voucher_id: string
          voucher_type?: string | null
        }
        Update: {
          amount?: number | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          expiry_date?: string | null
          id?: string
          jpg_url?: string | null
          legacy_ref?: string | null
          notes?: string | null
          payer_client_id?: string | null
          payer_name?: string | null
          pdf_url?: string | null
          receiver_client_id?: string | null
          receiver_name?: string | null
          treatment_type_id?: string | null
          version?: number
          voucher_id?: string
          voucher_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voucher_versions_payer_client_id_fkey"
            columns: ["payer_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voucher_versions_receiver_client_id_fkey"
            columns: ["receiver_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voucher_versions_treatment_type_id_fkey"
            columns: ["treatment_type_id"]
            isOneToOne: false
            referencedRelation: "treatment_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voucher_versions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      vouchers: {
        Row: {
          import_source: string | null
          imported_at: string | null
          created_at: string
          created_by: string | null
          date_ordered: string | null
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          duplicate_of: string | null
          id: string
          is_compensation: boolean
          last_synced_at: string | null
          legacy_ref: string | null
          redeemed_client_id: string | null
          source: string
          status: string
          treatment_id: string | null
          updated_at: string
          used_at: string | null
          voucher_number: string
        }
        ComputedFields: never
        Insert: {
          import_source?: string | null
          imported_at?: string | null
          created_at?: string
          created_by?: string | null
          date_ordered?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duplicate_of?: string | null
          id?: string
          is_compensation?: boolean
          last_synced_at?: string | null
          legacy_ref?: string | null
          redeemed_client_id?: string | null
          source?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          used_at?: string | null
          voucher_number: string
        }
        Update: {
          import_source?: string | null
          imported_at?: string | null
          created_at?: string
          created_by?: string | null
          date_ordered?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          duplicate_of?: string | null
          id?: string
          is_compensation?: boolean
          last_synced_at?: string | null
          legacy_ref?: string | null
          redeemed_client_id?: string | null
          source?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          used_at?: string | null
          voucher_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "vouchers_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "vouchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vouchers_redeemed_client_id_fkey"
            columns: ["redeemed_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vouchers_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_voucher: {
        Args: {
          p_client_id: string
          p_treatment_id: string
          p_used_at: string
          p_voucher_id: string
        }
        Returns: boolean
      }
      get_my_role: { Args: Record<PropertyKey, never>; Returns: string }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      next_voucher_number: { Args: Record<PropertyKey, never>; Returns: string }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
