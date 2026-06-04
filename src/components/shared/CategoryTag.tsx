export function CategoryTag({ category }: { category: string | null }) {
  if (!category) return null;

  // Mapping specific categories to subtle tints from the palette
  const getTagStyle = (cat: string) => {
    const normalized = cat.toLowerCase();
    switch (normalized) {
      case 'farms': return 'bg-[var(--color-honeydew-900)] text-[var(--color-honeydew-200)] border-[var(--color-honeydew-800)]';
      case 'redstone': return 'bg-[var(--color-brown-red-950)] text-[var(--color-brown-red-200)] border-[var(--color-brown-red-800)]';
      case 'mechanics': return 'bg-[var(--color-slate-grey-900)] text-[var(--color-slate-grey-200)] border-[var(--color-slate-grey-700)]';
      case 'transportation': return 'bg-[var(--color-muted-teal-900)] text-[var(--color-muted-teal-200)] border-[var(--color-muted-teal-800)]';
      default: return 'bg-[var(--color-vintage-grape-900)] text-[var(--color-vintage-grape-200)] border-[var(--color-vintage-grape-700)]';
    }
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-[6px] border text-[12px] font-medium leading-none ${getTagStyle(category)}`}>
      {category}
    </span>
  );
}