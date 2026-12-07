import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
import type { ClientSummary } from './search'

export type ClientRow = Database['public']['Tables']['clients']['Row']

const PAGE = 1000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Every client in every state, read in pages because the API caps one response.
 * This is the one read that includes archived rows: filterClients hides them unless asked.
 */
export async function listClients(): Promise<ClientSummary[]> {
  const supabase = await createClient()
  const all: ClientSummary[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('clients')
      .select('id, client_number, first_name, last_name, phone, gender, is_active, deleted_at, alternative_names, import_source')
      .order('client_number')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    all.push(...data)
    if (data.length < PAGE) return all
  }
}

/** One client by id, archived or not, so an archived card can offer restore. */
export async function getClient(id: string): Promise<ClientRow | null> {
  if (!UUID.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase.from('clients').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data
}
