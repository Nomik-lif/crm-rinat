// ============================================================
// CRM-4-Rinat — Database Types
// נוצר ידנית מ-schema-draft.md v0.6
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Gender            = 'female' | 'male' | 'other'
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show'
export type VoucherStatus     = 'active' | 'used' | 'expired' | 'cancelled'
export type PaymentMethod     = 'cash' | 'bit' | 'transfer' | 'credit' | 'voucher' | 'package'
export type TreatmentPayment  = PaymentMethod | 'pending'
export type AuditOperation    = 'INSERT' | 'UPDATE' | 'DELETE'
export type AuditMedium       = 'admin_ui' | 'app_text' | 'app_voice' | 'chatbot' | 'system'
export type AgentMedium       = 'app_text' | 'app_voice' | 'chatbot'
export type AgentType         = 'query' | 'data_entry' | 'voucher'
export type AgentActionResult = 'confirmed' | 'rejected' | 'pending' | 'error'
export type UserRole          = 'owner' | 'admin'

export interface Database {
  public: {
    Tables: {

      clients: {
        Row: {
          id:                 string
          created_at:         string
          updated_at:         string | null
          first_name:         string
          last_name:          string
          phone:              string | null
          email:              string | null
          gender:             Gender
          birth_daymonth:     string | null
          birth_year:         number | null
          address:            string | null
          referral_source:    string | null
          notes:              string | null
          special_price:      number | null
          related_client_ids: string[] | null
          is_active:          boolean
          is_deleted:         boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['clients']['Row'], 'id' | 'created_at'>> & {
          first_name: string
          last_name:  string
        }
        Update: Partial<Database['public']['Tables']['clients']['Row']>
      }

      treatment_types: {
        Row: {
          id:               string
          created_at:       string
          updated_at:       string | null
          name:             string
          description:      string | null
          default_price:    number | null
          duration_minutes: number | null
          is_active:        boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['treatment_types']['Row'], 'id' | 'created_at'>> & {
          name: string
        }
        Update: Partial<Database['public']['Tables']['treatment_types']['Row']>
      }

      treatments: {
        Row: {
          id:                string
          treatment_date:    string
          created_at:        string
          updated_at:        string | null
          client_id:         string
          treatment_type_id: string | null
          duration_minutes:  number | null
          price:             number | null
          payer_client_id:   string | null
          payer_name:        string | null
          payment_method:    TreatmentPayment | null
          voucher_id:        string | null
          package_id:        string | null
          receipt_id:        string | null
          summary:           string | null
          notes:             string | null
          is_deleted:        boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['treatments']['Row'], 'id' | 'created_at'>> & {
          treatment_date: string
          client_id:      string
        }
        Update: Partial<Database['public']['Tables']['treatments']['Row']>
      }

      appointments: {
        Row: {
          id:                string
          created_at:        string
          updated_at:        string | null
          client_id:         string
          treatment_type_id: string | null
          appointment_date:  string
          duration_minutes:  number | null
          status:            AppointmentStatus
          notes:             string | null
          is_deleted:        boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['appointments']['Row'], 'id' | 'created_at'>> & {
          client_id:        string
          appointment_date: string
        }
        Update: Partial<Database['public']['Tables']['appointments']['Row']>
      }

      vouchers: {
        Row: {
          id:              string
          created_at:      string
          updated_at:      string | null
          client_id:       string | null
          paidby_name:     string | null
          paidby_phone:    string | null
          amount_paid:     number | null
          valid_until:     string | null
          status:          VoucherStatus
          used_at:         string | null
          treatment_id:    string | null
          is_compensation: boolean
          notes:           string | null
          is_deleted:      boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['vouchers']['Row'], 'id' | 'created_at'>>
        Update: Partial<Database['public']['Tables']['vouchers']['Row']>
      }

      packages: {
        Row: {
          id:                string
          created_at:        string
          updated_at:        string | null
          client_id:         string
          treatment_type_id: string | null
          sessions_total:    number
          sessions_used:     number
          amount_paid:       number | null
          valid_until:       string | null
          notes:             string | null
          is_deleted:        boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['packages']['Row'], 'id' | 'created_at'>> & {
          client_id:      string
          sessions_total: number
        }
        Update: Partial<Database['public']['Tables']['packages']['Row']>
      }

      receipts: {
        Row: {
          id:             string
          created_at:     string
          updated_at:     string | null
          client_id:      string
          receipt_number: string
          receipt_date:   string
          amount:         number
          payment_method: PaymentMethod | null
          treatment_id:   string | null
          notes:          string | null
          file_url:       string | null
          is_deleted:     boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['receipts']['Row'], 'id' | 'created_at'>> & {
          client_id:      string
          receipt_number: string
          receipt_date:   string
          amount:         number
        }
        Update: Partial<Database['public']['Tables']['receipts']['Row']>
      }

      invoices: {
        Row: {
          id:             string
          created_at:     string
          updated_at:     string | null
          client_id:      string
          invoice_number: string
          invoice_date:   string
          amount:         number
          vat_amount:     number | null
          total_amount:   number | null
          notes:          string | null
          file_url:       string | null
          is_deleted:     boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['invoices']['Row'], 'id' | 'created_at'>> & {
          client_id:      string
          invoice_number: string
          invoice_date:   string
          amount:         number
        }
        Update: Partial<Database['public']['Tables']['invoices']['Row']>
      }

      expenses: {
        Row: {
          id:           string
          created_at:   string
          updated_at:   string | null
          expense_date: string
          amount:       number
          category:     string | null
          vendor:       string | null
          receipt_num:  string | null
          description:  string | null
          file_url:     string | null
          is_deleted:   boolean
        }
        Insert: Partial<Omit<Database['public']['Tables']['expenses']['Row'], 'id' | 'created_at'>> & {
          expense_date: string
          amount:       number
        }
        Update: Partial<Database['public']['Tables']['expenses']['Row']>
      }

      medical_questionnaire: {
        Row: {
          id:                  string
          created_at:          string
          updated_at:          string | null
          client_id:           string
          general_health:      string | null
          current_medications: string | null
          surgeries_history:   string | null
          chronic_conditions:  string | null
          is_pregnant:         boolean | null
          pain_areas:          string | null
          allergies:           string | null
          treatment_reason:    string | null
          previous_treatments: string | null
          contraindications:   string | null
          signature_date:      string | null
          notes:               string | null
        }
        Insert: Partial<Omit<Database['public']['Tables']['medical_questionnaire']['Row'], 'id' | 'created_at'>> & {
          client_id: string
        }
        Update: Partial<Database['public']['Tables']['medical_questionnaire']['Row']>
      }

      users: {
        Row: {
          id:         string
          created_at: string
          updated_at: string | null
          first_name: string | null
          last_name:  string | null
          phone:      string | null
          role:       UserRole
        }
        Insert: { id: string; role?: UserRole; first_name?: string; last_name?: string; phone?: string }
        Update: Partial<Database['public']['Tables']['users']['Row']>
      }

      contact_form_submissions: {
        Row: {
          id:         string
          created_at: string
          first_name: string
          last_name:  string
          phone:      string | null
          email:      string | null
          message:    string
          is_read:    boolean
          replied_at: string | null
        }
        Insert: Partial<Omit<Database['public']['Tables']['contact_form_submissions']['Row'], 'id' | 'created_at'>> & {
          first_name: string
          last_name:  string
          message:    string
        }
        Update: Partial<Database['public']['Tables']['contact_form_submissions']['Row']>
      }

      audit_log: {
        Row: {
          id:             string
          created_at:     string
          performed_by:   string | null
          medium:         AuditMedium | null
          is_agent:       boolean
          change_summary: string
          table_name:     string
          record_id:      string
          operation:      AuditOperation
          data_before:    Json | null
          data_after:     Json | null
        }
        Insert: Partial<Omit<Database['public']['Tables']['audit_log']['Row'], 'id' | 'created_at'>> & {
          change_summary: string
          table_name:     string
          record_id:      string
          operation:      AuditOperation
        }
        Update: never
      }

      agent_conversations: {
        Row: {
          id:            string
          created_at:    string
          user_id:       string | null
          medium:        AgentMedium
          agent_type:    AgentType
          input_text:    string | null
          response_text: string | null
          action_taken:  string | null
          action_params: Json | null
          action_result: AgentActionResult | null
          error_message: string | null
        }
        Insert: Partial<Omit<Database['public']['Tables']['agent_conversations']['Row'], 'id' | 'created_at'>> & {
          medium:     AgentMedium
          agent_type: AgentType
        }
        Update: never
      }

    }
    Views:     { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums:     { [_ in never]: never }
  }
}
