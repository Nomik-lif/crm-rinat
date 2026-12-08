type Outcome = { ok: true } | { ok: false; message: string }

type Steps<Body, Result extends Outcome> = {
  upload: (path: string, body: Body) => Promise<void>
  remove: (paths: string[]) => Promise<unknown>
  record: () => Promise<Result>
}

/**
 * Uploads the new files, then records them. They are removed again only when it is certain they were not
 * recorded: an upload failed, or the record was refused. If the answer to the record call is lost, it may
 * already point at these files, so they stay.
 */
export async function uploadThenRecord<Body, Result extends Outcome>(files: [string, Body][], steps: Steps<Body, Result>): Promise<Result> {
  const uploaded: string[] = []
  try {
    for (const [path, body] of files) {
      await steps.upload(path, body)
      uploaded.push(path)
    }
  } catch (error) {
    if (uploaded.length) await steps.remove(uploaded)
    throw error
  }
  const result = await steps.record()
  if (!result.ok) await steps.remove(uploaded)
  return result
}
