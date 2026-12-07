'use server'

import { listClients } from '@/lib/clients/queries'
import { findSimilar, type ClientSummary } from '@/lib/clients/search'
import { consentDates, parseClientForm, type ClientFormValues } from '@/lib/clients/validation'
import { createClient } from '@/lib/supabase/server'

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; message: string; errors?: Record<string, string> }

const failed: ActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const invalid = 'יש לתקן את השדות המסומנים'

async function session() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

// No revalidatePath here: on Cloudflare the re-render it triggers fails with a 500 after the write
// has succeeded. The browser calls router.refresh() instead.
const done = (id: string): ActionResult => ({ ok: true, id })

export async function createClientRecord(values: ClientFormValues): Promise<ActionResult> {
  const parsed = parseClientForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  const { data, error } = await supabase
    .from('clients')
    .insert({ ...parsed.data, ...consentDates(false, parsed.data.allow_marketing ?? false, new Date()) })
    .select('id')
    .single()
  return error ? failed : done(data.id)
}

export async function updateClientRecord(id: string, values: ClientFormValues): Promise<ActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed

  const { data: current } = await supabase
    .from('clients')
    .select('allow_marketing, import_source')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle()
  if (!current) return { ok: false, message: 'הלקוחה לא נמצאה או שהועברה לארכיון' }

  // Validated after the read: an imported record has relaxed requirements
  const parsed = parseClientForm(values, { imported: current.import_source !== null })
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }

  const consent = consentDates(current.allow_marketing, parsed.data.allow_marketing ?? false, new Date())
  const { data, error } = await supabase
    .from('clients')
    .update({ ...parsed.data, ...consent })
    .eq('id', id)
    .is('deleted_at', null)
    .select('id')
  return error || !data.length ? failed : done(id)
}

export async function findSimilarClients(
  input: { first_name: string; last_name: string; phone: string },
  excludeId?: string
): Promise<ClientSummary[]> {
  const { user } = await session()
  return user ? findSimilar(await listClients(), input, excludeId) : []
}

/** Soft delete only: the row stays and records who archived it and why. */
export async function archiveClient(id: string, reason: string): Promise<ActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const { data, error } = await supabase
    .from('clients')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user.id, deletion_reason: reason.trim() || null })
    .eq('id', id)
    .is('deleted_at', null)
    .select('id')
  return error || !data.length ? failed : done(id)
}

/** Clears the soft-delete fields; the active/inactive setting is left as it was. */
export async function restoreClient(id: string): Promise<ActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const { data, error } = await supabase
    .from('clients')
    .update({ deleted_at: null, deleted_by: null, deletion_reason: null })
    .eq('id', id)
    .not('deleted_at', 'is', null)
    .select('id')
  return error || !data.length ? failed : done(id)
}
