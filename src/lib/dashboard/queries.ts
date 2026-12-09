import { createClient } from '@/lib/supabase/server'
import { listAllTreatments } from '@/lib/treatments/queries'
import type { DashClient, DashTreatment } from './summary'
import { isTestClient } from './summary'

const PAGE = 1000

/** Clients (real and archived) with a flag saying whether a medical questionnaire exists. Read in pages. */
export async function loadDashClients(): Promise<DashClient[]> {
  const supabase = await createClient()
  const clients: Omit<DashClient, 'has_questionnaire'>[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('clients')
      .select('id, first_name, last_name, phone, phone2, birth_daymonth, deleted_at, created_at, import_source')
      .order('client_number')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    clients.push(...data)
    if (data.length < PAGE) break
  }

  const withQuestionnaire = new Set<string>()
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('medical_questionnaire').select('client_id').range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const q of data) withQuestionnaire.add(q.client_id)
    if (data.length < PAGE) break
  }
  return clients.map((c) => ({ ...c, has_questionnaire: withQuestionnaire.has(c.id) }))
}

/** Every treatment, each marked when it belongs to a test client (they stay out of all numbers). */
export async function loadDashTreatments(clients: DashClient[]): Promise<DashTreatment[]> {
  const testIds = new Set(clients.filter(isTestClient).map((c) => c.id))
  const rows = await listAllTreatments()
  return rows.map((t) => ({
    id: t.id, client_id: t.client_id, client_name: `${t.client_first_name} ${t.client_last_name}`.trim(), notes: t.notes,
    treatment_date: t.treatment_date, price: t.price, payment_method: t.payment_method,
    treatment_type_id: t.treatment_type_id, deleted_at: t.deleted_at, client_is_test: testIds.has(t.client_id),
    imported: t.imported,
  }))
}
