import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
import type { ExportTreatment } from './export'
import type { TreatmentListRow } from './list'
import type { TypeOption } from './rules'

export type TreatmentRow = Database['public']['Tables']['treatments']['Row']
export type TreatmentWithType = TreatmentRow & { treatment_types: { name: string } | null }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Every treatment type, active or not, ordered by name. */
export async function listTreatmentTypes(): Promise<TypeOption[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('treatment_types')
    .select('id, name, default_price, duration_minutes, is_active')
    .order('name')
  if (error) throw new Error(error.message)
  return data
}

const PAGE = 1000

type ListJoin = TreatmentRow & {
  treatment_types: { name: string } | null
  clients: { first_name: string; last_name: string; alternative_names: string[]; phone: string | null; phone2: string | null; client_number: number; deleted_at: string | null; photo_token: string | null } | null
}

/** Every treatment of every client with client and type names, read in pages because the API caps one response. */
export async function listAllTreatments(): Promise<TreatmentListRow[]> {
  const supabase = await createClient()
  const all: TreatmentListRow[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('treatments')
      .select('*, treatment_types(name), clients!treatments_client_id_fkey(first_name, last_name, alternative_names, phone, phone2, client_number, deleted_at, photo_token)')
      .order('treatment_date', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const t of data as ListJoin[]) {
      all.push({
        id: t.id, client_id: t.client_id, treatment_date: t.treatment_date, price: t.price,
        payment_method: t.payment_method, notes: t.notes, deleted_at: t.deleted_at,
        treatment_type_id: t.treatment_type_id, type_name: t.treatment_types?.name ?? null,
        client_first_name: t.clients?.first_name ?? '', client_last_name: t.clients?.last_name ?? '',
        client_alternative_names: t.clients?.alternative_names ?? [],
        client_phone: t.clients?.phone ?? null, client_phone2: t.clients?.phone2 ?? null,
        imported: t.import_source !== null, client_number: t.clients?.client_number ?? 0,
        client_deleted_at: t.clients?.deleted_at ?? null,
        client_photo_token: t.clients?.photo_token ?? null,
      })
    }
    if (data.length < PAGE) return all
  }
}

// Archived rows are readable by owners only (see the migration's policies).

/** A client's treatments, newest first. Includes archived ones: the history hides them unless asked. */
export async function listTreatments(clientId: string): Promise<TreatmentWithType[]> {
  if (!UUID.test(clientId)) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('treatments')
    .select('*, treatment_types(name)')
    .eq('client_id', clientId)
    .order('treatment_date', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

/** One treatment of this client, archived or not; null for a malformed id or another client's treatment. */
export async function getTreatment(clientId: string, id: string): Promise<TreatmentRow | null> {
  if (!UUID.test(clientId) || !UUID.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('treatments')
    .select('*')
    .eq('client_id', clientId)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

type ExportJoin = TreatmentRow & {
  treatment_types: { name: string } | null
  clients: { first_name: string; last_name: string; phone: string | null; client_number: number } | null
  vouchers: { voucher_number: string } | null
}

/** Every treatment that is not archived, with what the Excel export needs. Read in pages, newest first. */
export async function listExportTreatments(): Promise<ExportTreatment[]> {
  const supabase = await createClient()
  const all: ExportTreatment[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('treatments')
      .select('*, treatment_types(name), clients!treatments_client_id_fkey(first_name, last_name, phone, client_number), vouchers!treatments_voucher_id_fkey(voucher_number)')
      .is('deleted_at', null)
      .order('treatment_date', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const t of data as unknown as ExportJoin[]) {
      all.push({
        client_number: t.clients?.client_number ?? null, first_name: t.clients?.first_name ?? '', last_name: t.clients?.last_name ?? '',
        phone: t.clients?.phone ?? null, treatment_date: t.treatment_date, type_name: t.treatment_types?.name ?? null,
        duration_minutes: t.duration_minutes, price: t.price, payment_method: t.payment_method, payer_name: t.payer_name,
        voucher_number: t.vouchers?.voucher_number ?? null, notes: t.notes, deleted_at: t.deleted_at,
      })
    }
    if (data.length < PAGE) return all
  }
}
