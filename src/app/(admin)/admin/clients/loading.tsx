export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse space-y-3" aria-label="טוען">
      <div className="h-8 w-32 rounded bg-gray-200" />
      <div className="h-10 rounded-lg bg-gray-200" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-12 rounded-lg bg-gray-200" />
      ))}
    </div>
  )
}
