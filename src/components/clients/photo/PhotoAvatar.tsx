'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { removeClientPhoto } from '@/lib/actions/client-photos'
import type { CropArea } from '@/lib/photos/geometry'
import { largePath, thumbPath, type PhotoRef } from '@/lib/photos/paths'
import { usePhotoUrls } from '@/lib/photos/usePhotoUrls'
import PhotoCircle from './PhotoCircle'
import PhotoEditor from './PhotoEditor'

type Props = {
  clientId: string
  firstName: string
  lastName: string
  photo: { ref: PhotoRef; crop: CropArea } | null
  /** An archived client's picture can be viewed, not changed. */
  readOnly: boolean
}

type Open = 'view' | 'add' | 'recrop' | 'remove' | null

const secondary = 'rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50'

/** The picture circle on the client card: add one, or view it enlarged and re-crop, replace or remove it. */
export default function PhotoAvatar({ clientId, firstName, lastName, photo, readOnly }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState<Open>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const thumb = photo ? thumbPath(clientId, photo.ref.token) : null
  const large = photo ? largePath(clientId, photo.ref.token) : null
  const thumbUrls = usePhotoUrls(thumb ? [thumb] : [])
  // Asked for only when viewing, so the link is fresh
  const largeUrls = usePhotoUrls(large && open === 'view' ? [large] : [])
  const clickable = photo !== null || !readOnly
  const label = photo ? 'תמונת פרופיל — להגדלה' : readOnly ? 'אין תמונת פרופיל' : 'הוספת תמונת פרופיל'

  function remove() {
    setMessage(null)
    startTransition(async () => {
      try {
        const result = await removeClientPhoto(clientId)
        if (!result.ok) {
          setMessage(result.message)
          return
        }
        setOpen(null)
        router.push(`/admin/clients/${clientId}?toast=photo_removed`)
      } catch (error) {
        console.error(error)
        setMessage('אין תקשורת עם השרת. נסי שוב.')
      }
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMessage(null)
          setOpen(photo ? 'view' : 'add')
        }}
        disabled={!clickable}
        title={label}
        aria-label={label}
        className="rounded-full disabled:cursor-default"
      >
        <PhotoCircle url={thumb ? thumbUrls[thumb] : undefined} className="h-14 w-14" />
      </button>

      {photo && (open === 'view' || open === 'remove') && (
        <div role="dialog" aria-modal="true" aria-label="תמונת פרופיל" className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-full space-y-4 overflow-y-auto rounded-2xl bg-white p-4">
            <div className="flex aspect-square w-[min(500px,85vw,65vh)] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
              {large && largeUrls[large] && (
                // eslint-disable-next-line @next/next/no-img-element -- private, short-lived link
                <img src={largeUrls[large]} alt={`${firstName} ${lastName}`} className="max-h-full max-w-full" />
              )}
            </div>
            {open === 'remove' ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-700">להסיר את התמונה? היא תימחק לצמיתות ולא ניתן לשחזר אותה.</p>
                {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={remove} disabled={pending} className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50">
                    {pending ? 'רגע...' : 'אישור'}
                  </button>
                  <button type="button" onClick={() => setOpen('view')} disabled={pending} className={secondary}>ביטול</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {!readOnly && (
                  <>
                    <button type="button" onClick={() => setOpen('recrop')} className={secondary}>חיתוך מחדש</button>
                    <button type="button" onClick={() => setOpen('add')} className={secondary}>החלפה</button>
                    <button type="button" onClick={() => setOpen('remove')} className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600">הסרה</button>
                  </>
                )}
                <button type="button" onClick={() => setOpen(null)} className={secondary}>סגירה</button>
              </div>
            )}
          </div>
        </div>
      )}

      {!readOnly && (open === 'add' || (open === 'recrop' && photo)) && (
        <PhotoEditor
          clientId={clientId}
          firstName={firstName}
          lastName={lastName}
          recrop={open === 'recrop' ? photo : null}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}
