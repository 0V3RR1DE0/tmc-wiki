'use client'
import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <p className="font-mono text-[var(--color-brown-red-400)] text-sm">error</p>
      <h1 className="font-heading font-bold text-3xl text-[var(--color-dusty-lavender-50)]">
        Something went wrong
      </h1>
      <p className="text-[var(--color-slate-grey-400)] max-w-sm">
        An unexpected error occurred. Try refreshing the page.
      </p>
      <button
        onClick={reset}
        className="text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui text-sm"
      >
        Try again
      </button>
    </div>
  )
}