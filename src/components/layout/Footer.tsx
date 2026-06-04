'use client';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full border-t border-[var(--color-vintage-grape-700)]/40 mt-auto bg-[var(--color-dusty-lavender-950)] py-8">
      <div className="max-w-6xl mx-auto px-4 flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-[var(--color-slate-grey-400)] font-medium">
          <Link href="/about" className="hover:text-[var(--color-dusty-lavender-300)] transition-ui">About</Link>
          <Link href="/faq" className="hover:text-[var(--color-dusty-lavender-300)] transition-ui">FAQ</Link>
          <Link href="/rules" className="hover:text-[var(--color-dusty-lavender-300)] transition-ui">Rules</Link>
          <Link href="/submit-guide" className="hover:text-[var(--color-dusty-lavender-300)] transition-ui">Submit Guide</Link>
          <a href="https://github.com/0v3rr1de0/tmc-wiki" target="_blank" rel="noreferrer" className="hover:text-[var(--color-dusty-lavender-300)] transition-ui">GitHub</a>
        </div>
        <p className="text-[12px] text-[var(--color-slate-grey-600)] text-center max-w-lg">
          TMC Archive is an open-source project. Code licensed under AGPL-3.0. Content licensed under CC BY-SA 4.0 unless otherwise noted.
        </p>
      </div>
    </footer>
  );
}