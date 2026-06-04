import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { Calendar, Star } from 'lucide-react';

// Using Next 15 `Promise` for params
export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Fetch user data
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single();

  if (!profile) notFound();

  // Fetch contributions (Simplified parallel fetching for brevity)
  const [schematicsRes, wikiRes] = await Promise.all([
    supabase.from('schematics').select('id, title, preview_image_path').eq('author_id', profile.id).eq('status', 'published'),
    supabase.from('wiki_pages').select('id, title, slug').eq('author_id', profile.id)
  ]);

  const initials = (profile.display_name || profile.username).substring(0, 2).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-10">
      
      {/* Profile Header */}
      <div className="flex items-center gap-6 p-8 bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px]">
        <div className="w-24 h-24 rounded-full flex-shrink-0 bg-[var(--color-vintage-grape-800)] border border-[var(--color-vintage-grape-700)] flex items-center justify-center overflow-hidden text-2xl font-bold text-[var(--color-dusty-lavender-300)]">
          {profile.avatar_url ? <img src={`https://pub.url/${profile.avatar_url}`} alt={profile.username} className="w-full h-full object-cover" /> : initials}
        </div>
        
        <div className="flex flex-col flex-1 gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">
              {profile.display_name || profile.username}
            </h1>
            <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-[4px] bg-[var(--color-slate-grey-800)] text-[var(--color-slate-grey-200)] border border-[var(--color-slate-grey-700)]">
              {profile.role || 'Member'}
            </span>
            {profile.flair && (
              <span className="px-2.5 py-1 text-[12px] rounded-full border opacity-90" style={{ backgroundColor: `${profile.flair_color}20`, borderColor: profile.flair_color, color: profile.flair_color }}>
                {profile.flair}
              </span>
            )}
          </div>
          <p className="text-[15px] text-[var(--color-slate-grey-400)]">@{profile.username}</p>
          
          <div className="flex items-center gap-6 mt-2 text-[13px] text-[var(--color-slate-grey-300)]">
            <span className="flex items-center gap-1.5"><Star size={14} className="text-[var(--color-muted-teal-400)]"/> {profile.reputation || 0} Rep</span>
            <span className="flex items-center gap-1.5"><Calendar size={14}/> Joined {new Date(profile.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Contributions Overview (Native CSS-based tabs for purely server-side layout) */}
      <div className="flex flex-col gap-6">
        <h2 className="text-xl font-bold border-b border-[var(--color-vintage-grape-700)] pb-2">Published Schematics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {schematicsRes.data?.length ? schematicsRes.data.map((sch) => (
            <div key={sch.id} className="p-4 bg-[var(--color-vintage-grape-900)] rounded-[8px] border border-[var(--color-vintage-grape-800)]">
               <h3 className="font-medium text-[var(--color-dusty-lavender-200)]">{sch.title}</h3>
            </div>
          )) : <p className="text-[13px] text-[var(--color-slate-grey-500)]">No published schematics yet.</p>}
        </div>

        <h2 className="text-xl font-bold border-b border-[var(--color-vintage-grape-700)] pb-2 mt-4">Wiki Contributions</h2>
        <ul className="flex flex-col gap-2">
          {wikiRes.data?.length ? wikiRes.data.map((wiki) => (
            <li key={wiki.id} className="text-[14px]"><a href={`/wiki/${wiki.slug}`} className="text-[var(--color-muted-teal-400)] hover:underline">{wiki.title}</a></li>
          )) : <p className="text-[13px] text-[var(--color-slate-grey-500)]">No wiki contributions yet.</p>}
        </ul>
      </div>

    </div>
  );
}