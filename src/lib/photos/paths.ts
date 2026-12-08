import type { CropArea } from './geometry'

/** Where one client's picture is stored: the uncropped file, and the token naming the two cropped ones. */
export type PhotoRef = { originalPath: string; token: string }

/** The private storage folder created by the client_photos migration. */
export const PHOTO_BUCKET = 'client-photos'

const TOKEN = /^[0-9a-f]{3,32}$/

/** A new name for every save, so an old copy is never shown from the browser's memory. */
export function newToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const originalPath = (clientId: string, token: string) => `${clientId}/${token}-original.jpg`
export const thumbPath = (clientId: string, token: string) => `${clientId}/${token}-thumb.jpg`
export const largePath = (clientId: string, token: string) => `${clientId}/${token}-large.jpg`

/** Guards what the browser sends: only plain file names inside this client's own folder. */
export function isPathFor(clientId: string, ref: PhotoRef): boolean {
  const [folder, file, ...rest] = ref.originalPath.split('/')
  const match = /^([0-9a-f]+)-original\.jpg$/.exec(file ?? '')
  return folder === clientId && rest.length === 0 && match !== null && TOKEN.test(match[1]) && TOKEN.test(ref.token)
}

const filesOf = (clientId: string, ref: PhotoRef) => [thumbPath(clientId, ref.token), largePath(clientId, ref.token), ref.originalPath]

/** Files of the previous picture that the next one no longer uses; old versions are not kept. */
export function filesToRemove(clientId: string, previous: PhotoRef | null, next: PhotoRef | null): string[] {
  if (!previous) return []
  const kept = next ? filesOf(clientId, next) : []
  return filesOf(clientId, previous).filter((path) => !kept.includes(path))
}

const wholePicture: CropArea = { x: 0, y: 0, width: 100, height: 100, rotation: 0 }

function isCrop(value: unknown): value is CropArea {
  if (typeof value !== 'object' || value === null) return false
  const crop = value as Record<string, unknown>
  return ['x', 'y', 'width', 'height', 'rotation'].every((key) => typeof crop[key] === 'number')
}

/** The picture recorded on a client row, or null when there is none. */
export function photoOf(row: { photo_original_path: string | null; photo_token: string | null; photo_crop: unknown }): { ref: PhotoRef; crop: CropArea } | null {
  if (!row.photo_original_path || !row.photo_token) return null
  return { ref: { originalPath: row.photo_original_path, token: row.photo_token }, crop: isCrop(row.photo_crop) ? row.photo_crop : wholePicture }
}
