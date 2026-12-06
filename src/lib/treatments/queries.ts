import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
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
