import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <p className="font-mono text-[var(--color-slate-grey-400)] text-sm">404</p>
      <h1 className="font-heading font-bold text-3xl text-[var(--color-dusty-lavender-50)]">
        Page not found
      </h1>
      <p className="text-[var(--color-slate-grey-400)] max-w-sm">
        This page doesn&apos;t exist or may have been moved.
      </p>
      <Link href="/" className="text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui text-sm">
        ← Back to home
      </Link>
    </div>
  )
}