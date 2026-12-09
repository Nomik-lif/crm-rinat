'use client'

import { useState } from 'react'
import { largePath, thumbPath } from '@/lib/photos/paths'
import { usePhotoUrls } from '@/lib/photos/usePhotoUrls'
import PhotoCircle from './PhotoCircle'

type Props = {
  clientId: string
  /** Null when the client has no picture: a silhouette that does nothing */
  token: string | null | undefined
  name: string
  className?: string
}

/** A thumbnail that opens the larger picture. Viewing only; changing it is done on the client card. */
export function PhotoButton({ clientId, token, name, className = 'h-10 w-10', thumbUrl }: Props & { thumbUrl: string | undefined }) {
  const [open, setOpen] = useState(false)
  const large = token ? largePath(clientId, token) : null
  // Asked for only when viewing, so the link is fresh
  const largeUrls = usePhotoUrls(large && open ? [large] : [])

  if (!token) return <PhotoCircle url={undefined} className={className} />

  const label = `תמונת פרופיל של ${name} — להגדלה`
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title={label} aria-label={label} className="shrink-0 rounded-full">
        <PhotoCircle url={thumbUrl} className={className} />
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="תמונת פרופיל" className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-full space-y-4 overflow-y-auto rounded-2xl bg-white p-4">
            <div className="flex aspect-square w-[min(500px,85vw,65vh)] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
              {large && largeUrls[large] && (
                // eslint-disable-next-line @next/next/no-img-element -- private, short-lived link
                <img src={largeUrls[large]} alt={name} className="max-h-full max-w-full" />
              )}
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-normal text-gray-700 hover:bg-gray-50">
              סגירה
            </button>
          </div>
        </div>
      )}
    </>
  )
}

/** For a card with one or two pictures: fetches its own thumbnail. Lists fetch all links at once instead. */
export default function ClientPhoto(props: Props) {
  const thumb = props.token ? thumbPath(props.clientId, props.token) : null
  const urls = usePhotoUrls(thumb ? [thumb] : [])
  return <PhotoButton {...props} thumbUrl={thumb ? urls[thumb] : undefined} />
}
