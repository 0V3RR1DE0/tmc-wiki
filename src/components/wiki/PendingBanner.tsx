import { Info } from 'lucide-react';

export function PendingBanner({ message }: { message: string }) {
  return (
    <div className="w-full flex items-center gap-3 px-4 py-3 rounded-[8px] bg-[var(--color-slate-grey-900)] border border-[var(--color-slate-grey-700)] text-[var(--color-slate-grey-100)] mb-6">
      <Info size={16} className="text-[var(--color-slate-grey-400)] shrink-0" />
      <p className="text-[14px] font-medium m-0">{message}</p>
    </div>
  );
}