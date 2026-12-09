import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
import type { ExportClient } from './export'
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
      .select('id, client_number, first_name, last_name, phone, phone2, gender, deleted_at, alternative_names, import_source, photo_token')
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

/** Full details of every client that is not archived, for the export file. Test clients (XXX_) are left out. */
export async function listExportClients(): Promise<ExportClient[]> {
  const supabase = await createClient()
  const all: ExportClient[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .is('deleted_at', null)
      .order('client_number')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    all.push(...data.filter((c) => !c.first_name.startsWith('XXX_')))
    if (data.length < PAGE) return all
  }
}

/** Client id to the date of the latest treatment that is not archived, for sorting the list by recency. */
export async function lastTreatmentDates(): Promise<Record<string, string>> {
  const supabase = await createClient()
  const latest: Record<string, string> = {}
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('treatments')
      .select('client_id, treatment_date')
      .is('deleted_at', null)
      .order('treatment_date', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    // Newest first, so the first one seen for a client is the latest
    for (const t of data) latest[t.client_id] = latest[t.client_id] ?? t.treatment_date
    if (data.length < PAGE) return latest
  }
}
