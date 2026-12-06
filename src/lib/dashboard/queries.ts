import { createClient } from '@/lib/supabase/server'
import type { DashClient, DashTreatment } from './summary'
import { isTestClient } from './summary'

const PAGE = 1000

/** How many months of treatments the income chart needs (this month and the 5 before it, with margin). */
const TREATMENT_WINDOW_DAYS = 200

/** Clients (real and archived) with a flag saying whether a medical questionnaire exists. Read in pages. */
export async function loadDashClients(): Promise<DashClient[]> {
  const supabase = await createClient()
  const clients: Omit<DashClient, 'has_questionnaire'>[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('clients')
      .select('id, first_name, last_name, phone, birth_daymonth, is_active, deleted_at')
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

/** Recent treatments, each marked when it belongs to a test client. */
export async function loadDashTreatments(clients: DashClient[], now: Date): Promise<DashTreatment[]> {
  const supabase = await createClient()
  const testIds = new Set(clients.filter(isTestClient).map((c) => c.id))
  const since = new Date(now.getTime() - TREATMENT_WINDOW_DAYS * 86_400_000).toISOString()
  const out: DashTreatment[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('treatments')
      .select('client_id, treatment_date, price, payment_method, treatment_type_id, deleted_at')
      .gte('treatment_date', since)
      .order('treatment_date')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const t of data) {
      out.push({
        treatment_date: t.treatment_date, price: t.price, payment_method: t.payment_method,
        treatment_type_id: t.treatment_type_id, deleted_at: t.deleted_at, client_is_test: testIds.has(t.client_id),
      })
    }
    if (data.length < PAGE) return out
  }
}
