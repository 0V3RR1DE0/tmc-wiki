import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { CategoryTag } from '@/components/shared/CategoryTag';
import { MarkdownRenderer } from '@/components/wiki/MarkdownRenderer';
import { PendingBanner } from '@/components/wiki/PendingBanner';
import { Button } from '@/components/ui/Button';

const getUsername = (
  profiles: { username: string } | { username: string }[] | null | undefined
) => Array.isArray(profiles) ? profiles[0]?.username : profiles?.username;

// Mock content for demo if DB is empty
const MOCK_ARTICLE = `
## Overview
Quasi-connectivity is a property of Dispensers, Droppers, and Pistons that allows them to be activated by redstone power directed to the block above them.

### History
It was originally a bug introduced in Beta 1.7.3, but was intentionally kept by the developers because of its immense utility in complex redstone circuitry.

## Mechanics
When a block above a piston is powered, the piston itself is primed for activation. However, it will not actually extend until it receives a block update.

### Update Suppression
By intentionally overloading the game's block update queue, you can prevent the piston from realizing it should retract.

\`\`\`java
// Conceptual representation of piston update logic
public void neighborChanged(BlockState state, Level level, BlockPos pos...) {
    if (this.hasSignal(level, pos)) {
        level.scheduleTick(pos, this, 2);
    }
}
\`\`\`
`;

export default async function WikiArticlePage({
  params
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Fetch article
  let { data: page } = await supabase
    .from('wiki_pages')
    .select('*, profiles(username, role)')
    .eq('slug', slug)
    .single();

  // For demonstration, mock the data if not found in DB
  if (!page && slug === 'update-suppression') {
    page = {
      id: 'mock-1',
      slug: 'update-suppression',
      title: 'Update Suppression',
      category: 'Mechanics',
      content: MOCK_ARTICLE,
      status: 'published',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      profiles: { username: 'cubicmetre', role: 'editor' }
    } as any;
  }

  if (!page) notFound();

  // Extract h2 and h3 for simple server-side TOC generation
  const toc = (page.content.match(/^(#{2,3})\s+(.+)$/gm) ?? []).map((line: string) => {
    const level = line.startsWith('###') ? 3 : 2;
    const text = line.replace(/^#{2,3}\s+/, '');
    const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    return { level, text, id };
    });

  // Auto-detected terms mock
  const detectedTerms = ['Quasi-connectivity', 'Block update'];

  return (
    <div className="w-full flex flex-col lg:grid lg:grid-cols-[220px_1fr_200px] gap-8 items-start">
      
      {/* Left Sidebar: TOC */}
      <aside className="hidden lg:block sticky top-24 w-full pr-6 border-r border-[var(--color-vintage-grape-700)]/40 h-[calc(100vh-8rem)] overflow-y-auto hide-scrollbar">
        <h3 className="font-heading font-bold text-[16px] text-[var(--color-dusty-lavender-50)] mb-4">Contents</h3>
        <nav className="flex flex-col gap-2.5">
          {toc.map((item, i) => (
            <a 
              key={i} 
              href={`#${item.id}`}
              className={`text-[14px] text-[var(--color-slate-grey-400)] hover:text-[var(--color-muted-teal-300)] transition-ui line-clamp-2 ${item.level === 3 ? 'ml-3' : 'font-medium'}`}
            >
              {item.text}
            </a>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="w-full min-w-0 flex flex-col">
        {page.status === 'pending_review' && (
          <PendingBanner message="This page has unreviewed edits. Showing last approved version." />
        )}

        <header className="mb-8 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">
              {page.title}
            </h1>
            <Link href={`/wiki/${slug}/edit`} className="shrink-0 mt-1">
              <Button variant="secondary" size="sm" className="gap-2">
                <Pencil size={14} /> <span className="hidden sm:inline">Edit page</span>
              </Button>
            </Link>
          </div>
          
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-mono text-[var(--color-slate-grey-400)]">
            <CategoryTag category={page.category} />
            <span>By {getUsername(page.profiles) || 'System'}</span>
            <span>·</span>
            <span>Edited {format(new Date(page.updated_at), 'MMM d, yyyy')}</span>
            <span>·</span>
            <span className="text-[var(--color-honeydew-500)] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-honeydew-500)] block"></span> Published
            </span>
          </div>
        </header>

        <div className="w-full pb-10 border-b border-[var(--color-vintage-grape-700)]/40">
          <MarkdownRenderer content={page.content} glossaryTerms={detectedTerms} />
        </div>

        {/* Discussion Section (Stub) */}
        <section className="mt-10">
          <h2 className="text-2xl font-heading font-bold text-[var(--color-dusty-lavender-50)] mb-6">Discussion</h2>
          <div className="bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-6 text-center text-[var(--color-slate-grey-400)]">
            {/* Real CommentThread component goes here */}
            <p className="mb-4">Sign in to join the discussion.</p>
            <Link href="/auth/login"><Button variant="secondary" size="sm">Sign in</Button></Link>
          </div>
        </section>
      </div>

      {/* Right Sidebar */}
      <aside className="hidden lg:flex sticky top-24 w-full flex-col gap-8 pl-6 h-[calc(100vh-8rem)] overflow-y-auto hide-scrollbar">
        
        <div className="flex flex-col gap-3">
          <h3 className="font-heading font-bold text-[14px] text-[var(--color-slate-grey-300)] uppercase tracking-wider">Page Info</h3>
          <div className="flex flex-col gap-2 text-[13px] font-mono text-[var(--color-slate-grey-400)]">
            <div className="flex justify-between"><span>Created</span><span className="text-[var(--color-dusty-lavender-200)]">{format(new Date(page.created_at), 'MMM yyyy')}</span></div>
            <div className="flex justify-between"><span>Revisions</span><span className="text-[var(--color-dusty-lavender-200)]">12</span></div>
            <div className="flex justify-between"><span>Top Editor</span><span className="text-[var(--color-dusty-lavender-200)]">{getUsername(page.profiles)}</span></div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-heading font-bold text-[14px] text-[var(--color-slate-grey-300)] uppercase tracking-wider">Related Terms</h3>
          <div className="flex flex-wrap gap-2">
            {detectedTerms.map(term => (
              <Link href={`/glossary/${term.toLowerCase().replace(' ', '-')}`} key={term} className="px-2 py-1 bg-[var(--color-vintage-grape-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[4px] text-[12px] text-[var(--color-dusty-lavender-200)] hover:text-[var(--color-muted-teal-300)] hover:border-[var(--color-muted-teal-700)] transition-ui">
                {term}
              </Link>
            ))}
          </div>
        </div>

      </aside>

    </div>
  );
}