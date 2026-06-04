import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { CategoryTag } from '@/components/shared/CategoryTag';
import { formatDistanceToNow } from 'date-fns';

const CATEGORIES = ['All', 'Farms', 'Redstone', 'Mechanics', 'Modules', 'Game Mechanics', 'Transportation'];

const getUsername = (
  profiles: { username: string } | { username: string }[] | null | undefined
) => Array.isArray(profiles) ? profiles[0]?.username : profiles?.username;

export default async function WikiIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>
}) {
  const { cat: activeCat = 'All' } = await searchParams
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  let query = supabase
    .from('wiki_pages')
    .select('id, slug, title, content, category, updated_at, profiles(username)')
    .eq('status', 'published')
    .order('updated_at', { ascending: false });

  if (activeCat !== 'All') {
    query = query.eq('category', activeCat);
  }

  const { data: pages } = await query;

  // Fallback data for empty state demonstration
  const displayPages = pages?.length ? pages : [
    { id: '1', slug: 'villager-trading-hall', title: 'Villager Trading Hall', content: 'A comprehensive guide to designing efficient villager trading modules...', category: 'Farms', updated_at: new Date().toISOString(), profiles: { username: 'docm77' } },
    { id: '2', slug: 'update-suppression', title: 'Update Suppression', content: 'Exploiting stack overflows in the JVM to prevent block updates from processing...', category: 'Mechanics', updated_at: new Date().toISOString(), profiles: { username: 'cubicmetre' } },
    { id: '3', slug: 'piston-bolt', title: 'Piston Bolt Network', content: 'Instant transportation using glitched minecarts and perfectly timed pistons...', category: 'Transportation', updated_at: new Date().toISOString(), profiles: { username: 'gnembon' } },
  ];

  return (
    <div className="flex flex-col gap-8 w-full">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">Wiki</h1>
        <p className="text-[var(--color-slate-grey-300)]">Browse community-maintained technical documentation.</p>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap gap-2 pb-2">
        {CATEGORIES.map((cat) => {
          const isActive = activeCat === cat;
          return (
            <Link 
              key={cat} 
              href={cat === 'All' ? '/wiki' : `/wiki?cat=${encodeURIComponent(cat)}`}
              className={`px-4 py-1.5 rounded-full text-[14px] font-medium transition-ui border ${
                isActive 
                  ? 'bg-[var(--color-muted-teal-900)] text-[var(--color-muted-teal-200)] border-[var(--color-muted-teal-700)]' 
                  : 'bg-[var(--color-dusty-lavender-900)] text-[var(--color-dusty-lavender-300)] border-[var(--color-vintage-grape-700)] hover:border-[var(--color-dusty-lavender-500)]'
              }`}
            >
              {cat}
            </Link>
          );
        })}
      </div>

      {/* Article Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayPages.map((page) => (
          <Link href={`/wiki/${page.slug}`} key={page.id} className="bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-5 hover:bg-[var(--color-vintage-grape-800)] hover:border-[var(--color-dusty-lavender-500)] transition-ui flex flex-col gap-3 group h-full">
            <div className="flex items-start justify-between">
              <CategoryTag category={page.category} />
            </div>
            <h2 className="font-heading font-bold text-[18px] text-[var(--color-dusty-lavender-50)] group-hover:text-[var(--color-muted-teal-300)] transition-ui">
              {page.title}
            </h2>
            <p className="text-[14px] text-[var(--color-slate-grey-300)] line-clamp-3">
              {(page.content ?? '').substring(0, 150)}...
            </p>
            <div className="mt-auto pt-4 flex items-center justify-between text-[13px] text-[var(--color-slate-grey-400)] font-mono">
              <span>{getUsername(page.profiles) || 'unknown'}</span>
              <span>{formatDistanceToNow(new Date(page.updated_at))} ago</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}