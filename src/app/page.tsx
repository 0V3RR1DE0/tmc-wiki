import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { CategoryTag } from '@/components/shared/CategoryTag';
import { Button } from '@/components/ui/Button';
import { formatDistanceToNow } from 'date-fns';
import { Footer } from '@/components/layout/';

const getUsername = (
  profiles: { username: string } | { username: string }[] | null | undefined
) => Array.isArray(profiles) ? profiles[0]?.username : profiles?.username;

export default async function HomePage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Fetch recent published wiki pages
  const { data: recentPages } = await supabase
    .from('wiki_pages')
    .select('id, slug, title, category, updated_at, profiles(username)')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
    .limit(4);

  // Fetch recent published schematics
  const { data: recentSchematics } = await supabase
    .from('schematics')
    .select('id, title, game_version, tags, download_count, profiles(username)')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(4);

  // Fetch recently added glossary terms
  const { data: recentTerms } = await supabase
    .from('glossary_terms')
    .select('id, term')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(8);

  // Fallback realistic dummy data if tables are empty
  const pages = recentPages?.length ? recentPages : [
    { id: '1', slug: 'villager-trading-hall', title: 'Villager Trading Hall', category: 'Farms', updated_at: new Date().toISOString(), profiles: { username: 'docm77' } },
    { id: '2', slug: 'iron-golem-farm', title: 'Iron Golem Farm (1.21)', category: 'Farms', updated_at: new Date().toISOString(), profiles: { username: 'ilmango' } },
    { id: '3', slug: 'update-suppression', title: 'Update Suppression', category: 'Mechanics', updated_at: new Date().toISOString(), profiles: { username: 'cubicmetre' } },
    { id: '4', slug: 'piston-bolt', title: 'Piston Bolt Network', category: 'Transportation', updated_at: new Date().toISOString(), profiles: { username: 'gnembon' } },
  ];

  return (
    <div className="flex flex-col gap-16 pb-12">
      
      {/* Hero Section */}
      <section className="pt-16 pb-8 text-center max-w-3xl mx-auto flex flex-col items-center gap-6">
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-[var(--color-dusty-lavender-50)] tracking-tight">
          TMC Archive
        </h1>
        <p className="text-lg text-[var(--color-slate-grey-300)] leading-relaxed">
          A technical Minecraft knowledge base. <br className="hidden md:block"/>
          Community-maintained, editor-reviewed.
        </p>
        <div className="flex items-center gap-4 mt-2">
          <Link href="/wiki">
            <Button variant="primary" className="gap-2">
              Browse Wiki <ArrowRight size={16} />
            </Button>
          </Link>
          <Link href="/schematics/upload">
            <Button variant="secondary">
              Upload Schematic
            </Button>
          </Link>
        </div>
      </section>

      {/* Recent Wiki Pages */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-heading font-bold text-[var(--color-dusty-lavender-50)]">Recent Updates</h2>
          <Link href="/wiki" className="text-[14px] text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        
        <div className="flex overflow-x-auto gap-4 pb-4 snap-x hide-scrollbar">
          {pages.map((page) => (
            <Link href={`/wiki/${page.slug}`} key={page.id} className="min-w-[280px] w-[280px] snap-start bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-5 hover:bg-[var(--color-vintage-grape-800)] hover:border-[var(--color-dusty-lavender-500)] transition-ui flex flex-col gap-3 group">
              <div className="flex items-start justify-between">
                <CategoryTag category={page.category} />
              </div>
              <h3 className="font-heading font-bold text-[16px] text-[var(--color-dusty-lavender-50)] group-hover:text-[var(--color-muted-teal-300)] transition-ui line-clamp-2">
                {page.title}
              </h3>
              <div className="mt-auto pt-4 flex items-center justify-between text-[13px] text-[var(--color-slate-grey-400)] font-mono">
                <span>{getUsername(page.profiles) || 'unknown'}</span>
                <span>{formatDistanceToNow(new Date(page.updated_at))} ago</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Schematics */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-heading font-bold text-[var(--color-dusty-lavender-50)]">New Schematics</h2>
          <Link href="/schematics" className="text-[14px] text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui flex items-center gap-1">
            Browse library <ArrowRight size={14} />
          </Link>
        </div>
        
        <div className="flex overflow-x-auto gap-4 pb-4 snap-x hide-scrollbar">
          {/* Mapping over schematics (using dummy fallback if empty for demonstration) */}
          {(recentSchematics?.length ? recentSchematics : [
            { id: '1', title: 'Raid Farm V4', game_version: '1.21.1', tags: ['farm', 'emerald'], download_count: 342, profiles: { username: 'ianxofour' } },
            { id: '2', title: 'Universal Tree Farm', game_version: '1.20.4', tags: ['wood', 'tnt'], download_count: 1205, profiles: { username: 'dustydude' } },
            { id: '3', title: 'Wither Skeleton Farm', game_version: '1.21.1', tags: ['nether', 'farm'], download_count: 89, profiles: { username: 'stromne' } }
          ]).map((schem) => (
            <Link href={`/schematics/${schem.id}`} key={schem.id} className="min-w-[280px] w-[280px] snap-start bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-5 hover:bg-[var(--color-vintage-grape-800)] hover:border-[var(--color-dusty-lavender-500)] transition-ui flex flex-col gap-3 group">
              <div className="flex justify-between items-start">
                <h3 className="font-heading font-bold text-[16px] text-[var(--color-dusty-lavender-50)] group-hover:text-[var(--color-muted-teal-300)] transition-ui line-clamp-2">
                  {schem.title}
                </h3>
                <span className="font-mono text-[11px] bg-[var(--color-slate-grey-900)] border border-[var(--color-slate-grey-700)] px-2 py-0.5 rounded-[4px] text-[var(--color-slate-grey-300)] shrink-0">
                  {schem.game_version}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {schem.tags.slice(0, 3).map((tag: string) => (
                  <span key={tag} className="text-[12px] text-[var(--color-slate-grey-400)] bg-[var(--color-vintage-grape-900)] px-1.5 py-0.5 rounded-[4px]">
                    #{tag}
                  </span>
                ))}
              </div>
              <div className="mt-auto pt-4 flex items-center justify-between text-[13px] text-[var(--color-slate-grey-400)] font-mono">
                <span>{getUsername(schem.profiles) || 'unknown'}</span>
                <span className="flex items-center gap-1"><Download size={12} /> {schem.download_count}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Glossary Spotlight */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[16px] font-heading font-bold text-[var(--color-slate-grey-300)]">Recently added terms</h2>
        <div className="flex flex-wrap gap-3">
          {(recentTerms?.length ? recentTerms : [
            { id: '1', term: 'Quasi-connectivity' },
            { id: '2', term: 'Lazy Chunks' },
            { id: '3', term: 'Update Suppression' },
            { id: '4', term: 'Zero-tick' },
            { id: '5', term: 'Block Event Delay' },
            { id: '6', term: 'Sub-chunk' },
          ]).map((item) => (
            <Link href={`/glossary/${item.term.toLowerCase()}`} key={item.id} className="px-3 py-1.5 bg-[var(--color-vintage-grape-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[6px] text-[14px] text-[var(--color-dusty-lavender-200)] hover:text-[var(--color-muted-teal-300)] hover:border-[var(--color-muted-teal-700)] transition-ui">
              {item.term}
            </Link>
          ))}

        </div>
      </section>

    </div>
  );
}