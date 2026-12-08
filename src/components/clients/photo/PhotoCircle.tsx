/** A round thumbnail, or a grey silhouette when there is no picture (yet). */
export default function PhotoCircle({ url, className }: { url: string | undefined; className: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${url ? '' : 'border border-dashed border-gray-300 bg-white text-gray-300'} ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- private, short-lived link; no server image processing
        <img src={url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" fill="currentColor" aria-hidden="true">
          <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z" />
        </svg>
      )}
    </span>
  )
}
