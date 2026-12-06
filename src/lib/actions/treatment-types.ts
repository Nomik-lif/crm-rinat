'use server'

import type { ActionResult } from '@/lib/actions/clients'
import { createClient } from '@/lib/supabase/server'
import { parseTypeForm, type TypeFormValues } from '@/lib/treatments/validation'

const failed: ActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const DUPLICATE = '23505'

/** Adds a treatment type, or updates it when an id is given. Types are switched off, never deleted. */
export async function saveTreatmentType(values: TypeFormValues, id?: string): Promise<ActionResult> {
  const parsed = parseTypeForm(values)
  if (!parsed.ok) return { ok: false, message: 'יש לתקן את השדות המסומנים', errors: parsed.errors }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return failed

  const { data, error } = id
    ? await supabase.from('treatment_types').update(parsed.data).eq('id', id).select('id')
    : await supabase.from('treatment_types').insert(parsed.data).select('id')

  if (error?.code === DUPLICATE) return { ok: false, message: 'כבר קיים סוג טיפול בשם הזה' }
  return error || !data.length ? failed : { ok: true, id: data[0].id }
}
