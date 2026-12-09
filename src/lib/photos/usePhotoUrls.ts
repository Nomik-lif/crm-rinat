'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PHOTO_BUCKET } from './paths'

const HOUR = 60 * 60

/**
 * Short-lived viewing links for private pictures, one request for the whole list. Made in the browser,
 * so the server does no work per picture.
 */
export function usePhotoUrls(paths: string[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const key = paths.join('|')

  useEffect(() => {
    if (!key) return
    let stale = false
    createClient().storage.from(PHOTO_BUCKET).createSignedUrls(key.split('|'), HOUR).then(({ data, error }) => {
      if (error) console.error(error)
      if (stale || !data) return
      const next: Record<string, string> = {}
      for (const item of data) if (item.path && item.signedUrl) next[item.path] = item.signedUrl
      setUrls(next)
    })
    return () => { stale = true }
  }, [key])

  return urls
}
