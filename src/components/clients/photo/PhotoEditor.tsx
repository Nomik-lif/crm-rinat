'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { setClientPhoto } from '@/lib/actions/client-photos'
import { cropPixels, PHOTO, type CropArea, type Rotation } from '@/lib/photos/geometry'
import { fileProblem, googleImagesUrl } from '@/lib/photos/input'
import { largePath, newToken, originalPath, PHOTO_BUCKET, thumbPath, type PhotoRef } from '@/lib/photos/paths'
import { loadWorking, release, toJpeg } from '@/lib/photos/render'
import { uploadThenRecord } from '@/lib/photos/save'
import { createClient } from '@/lib/supabase/client'

type Props = {
  clientId: string
  firstName: string
  lastName: string
  /** Set when cropping the stored picture again; the uncropped file is then kept. */
  recrop: { ref: PhotoRef; crop: CropArea } | null
  onClose: () => void
}

const unreadable = 'לא הצלחנו לקרוא את התמונה. נסי תמונה אחרת'
const notSaved = 'שמירת התמונה לא הצליחה. נסי שוב בעוד רגע.'
const secondary = 'rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50'

/** Add a picture (file, camera, drag, paste, or one copied from a Google search), then crop and save it. */
export default function PhotoEditor({ clientId, firstName, lastName, recrop, onClose }: Props) {
  const router = useRouter()
  const [source, setSource] = useState<Blob | null>(null)
  const [rotation, setRotation] = useState<Rotation>(recrop?.crop.rotation ?? 0)
  const [view, setView] = useState<{ canvas: HTMLCanvasElement; url: string; rotation: Rotation } | null>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function choose(file: File | null) {
    const problem = fileProblem(file)
    setMessage(problem)
    if (!problem) setSource(file)
  }

  // Cropping again starts from the stored uncropped file
  const storedPath = recrop?.ref.originalPath
  useEffect(() => {
    if (!storedPath) return
    let stale = false
    createClient().storage.from(PHOTO_BUCKET).download(storedPath).then(({ data }) => {
      if (stale) return
      if (data) setSource(data)
      else setMessage('לא הצלחנו לטעון את התמונה השמורה. נסי שוב')
    })
    return () => { stale = true }
  }, [storedPath])

  useEffect(() => {
    if (!source) return
    let stale = false
    let url: string | null = null
    setArea(null)
    loadWorking(source, rotation)
      .then(async (canvas) => {
        const blob = await toJpeg(canvas, null, PHOTO.working)
        if (stale) return release(canvas)
        url = URL.createObjectURL(blob)
        setPosition({ x: 0, y: 0 })
        setZoom(1)
        setView({ canvas, url, rotation })
      })
      .catch((error) => {
        console.error(error)
        if (stale) return
        setSource(null)
        setView(null)
        setMessage(unreadable)
      })
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [source, rotation])

  // Phones run out of canvas memory unless replaced canvases are released
  useEffect(() => () => { if (view) release(view.canvas) }, [view])

  // Paste works while no picture is chosen yet
  useEffect(() => {
    if (source || recrop) return
    const paste = (event: ClipboardEvent) => {
      event.preventDefault()
      choose(event.clipboardData?.files[0] ?? null)
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [source, recrop])

  const ready = view !== null && view.rotation === rotation && area !== null
  const small = ready && cropPixels({ ...area, rotation }, view.canvas.width, view.canvas.height).side < PHOTO.warnBelow

  async function save() {
    if (!source || !view || !area || !ready) return
    setSaving(true)
    setMessage(null)
    const bucket = createClient().storage.from(PHOTO_BUCKET)
    try {
      const token = newToken()
      const crop: CropArea = { x: area.x, y: area.y, width: area.width, height: area.height, rotation }
      const region = cropPixels(crop, view.canvas.width, view.canvas.height)
      const ref: PhotoRef = { originalPath: recrop?.ref.originalPath ?? originalPath(clientId, token), token }
      const files: [string, Blob][] = [
        [thumbPath(clientId, token), await toJpeg(view.canvas, region, PHOTO.thumb)],
        [largePath(clientId, token), await toJpeg(view.canvas, region, PHOTO.large)],
      ]
      if (!recrop) {
        const whole = await loadWorking(source, 0)
        files.push([ref.originalPath, await toJpeg(whole, null, PHOTO.original)])
        release(whole)
      }

      const result = await uploadThenRecord(files, {
        upload: async (path, blob) => {
          const { error } = await bucket.upload(path, blob, { contentType: 'image/jpeg' })
          if (error) throw error
        },
        remove: (paths) => bucket.remove(paths),
        record: () => setClientPhoto(clientId, ref, crop),
      })
      if (!result.ok) {
        setMessage(result.message)
        return
      }
      onClose()
      router.push(`/admin/clients/${clientId}?toast=photo_saved`)
    } catch (error) {
      console.error(error)
      setMessage(notSaved)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="תמונת פרופיל"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
      // A file dropped beside the box must not make the browser leave the page
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (!source && !recrop) choose(e.dataTransfer.files[0] ?? null)
      }}
    >
      <div className="max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-2xl bg-white p-5">
        <h2 className="text-lg font-bold text-gray-900">{recrop ? 'חיתוך מחדש' : 'תמונת פרופיל'}</h2>

        {!source && !recrop && (
          <div className="space-y-3">
            <label className="block cursor-pointer rounded-xl border-2 border-dashed border-gray-300 p-8 text-center text-sm text-gray-600 hover:bg-gray-50">
              <span className="font-medium text-blue-700">בחירת תמונה</span>
              <span className="mt-1 block">או גרירה לכאן, או הדבקה (Ctrl+V)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  choose(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </label>
            <a href={googleImagesUrl(firstName, lastName)} target="_blank" rel="noopener noreferrer" className={`block text-center ${secondary}`}>
              🔍 חיפוש בגוגל
            </a>
            <p className="text-xs text-gray-500">בגוגל: קליק ימני על התמונה, ״העתקת תמונה״, ואז הדבקה כאן.</p>
          </div>
        )}

        {recrop && !view && !message && <div className="h-72 animate-pulse rounded-xl bg-gray-100" />}
        {source && !view && !recrop && <div className="h-72 animate-pulse rounded-xl bg-gray-100" />}

        {view && (
          <div className="space-y-3">
            <div dir="ltr" className="relative h-72 overflow-hidden rounded-xl bg-gray-900">
              <Cropper
                key={view.url}
                image={view.url}
                crop={position}
                zoom={zoom}
                maxZoom={6}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setPosition}
                onZoomChange={setZoom}
                onCropComplete={(percentages) => setArea(percentages)}
                initialCroppedAreaPercentages={recrop && view.rotation === recrop.crop.rotation ? recrop.crop : undefined}
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={6}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="הגדלה"
                className="flex-1"
              />
              <button type="button" onClick={() => setRotation(((rotation + 90) % 360) as Rotation)} disabled={saving} className={secondary}>
                סיבוב ↻
              </button>
            </div>
            {small && <p className="text-sm text-amber-700">האזור שנבחר קטן, והתמונה עלולה להיראות מטושטשת.</p>}
          </div>
        )}

        {message && <p role="alert" className="text-sm text-red-600">{message}</p>}

        <div className="flex gap-2">
          {view && (
            <button type="button" onClick={save} disabled={!ready || saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
              {saving ? 'שומרת...' : 'שמירה'}
            </button>
          )}
          <button type="button" onClick={onClose} disabled={saving} className={secondary}>ביטול</button>
        </div>
      </div>
    </div>
  )
}
