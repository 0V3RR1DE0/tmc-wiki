import { UserRole } from '@/types';

export function RoleBadge({ role }: { role: UserRole }) {
  if (role === 'user') return null;

  const styles: Record<string, string> = {
    trusted: 'bg-[var(--color-slate-grey-800)] text-[var(--color-slate-grey-200)] border-[var(--color-slate-grey-600)]',
    editor: 'bg-[var(--color-dusty-lavender-800)] text-[var(--color-dusty-lavender-200)] border-[var(--color-dusty-lavender-600)]',
    admin: 'bg-[var(--color-brown-red-900)] text-[var(--color-brown-red-200)] border-[var(--color-brown-red-700)]',
    owner: 'bg-[var(--color-muted-teal-900)] text-[var(--color-muted-teal-200)] border-[var(--color-muted-teal-700)]',
  };

  return (
    <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded-[6px] border text-[10px] uppercase tracking-wider font-mono ${styles[role]}`}>
      {role}
    </span>
  );
}