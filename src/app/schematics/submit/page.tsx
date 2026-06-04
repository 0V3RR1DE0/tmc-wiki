'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, X, Image as ImageIcon, FileBox, AlertCircle     } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MarkdownRenderer } from '@/components/wiki/MarkdownRenderer';

const GAME_VERSIONS = ['1.21.4', '1.21.1', '1.20.4', '1.19.4', '1.18.2', '1.16.5', 'Other'];

export default function SubmitSchematicPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const supabase = createClient();

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [gameVersion, setGameVersion] = useState('1.21.4');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [linkedWikiSlug, setLinkedWikiSlug] = useState('');
  
  // Arrays
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [contributors, setContributors] = useState<string[]>([]);
  const [contributorInput, setContributorInput] = useState('');

  // Files
  const [previewImage, setPreviewImage] = useState<File | null>(null);
  const [schematicFile, setSchematicFile] = useState<File | null>(null);

  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // File Input Refs
  const imageInputRef = useRef<HTMLInputElement>(null);
  const schematicInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/schematics/submit');
    }
  }, [user, authLoading, router]);

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!tags.includes(newTag)) setTags([...tags, newTag]);
      setTagInput('');
    }
  };

  const handleAddContributor = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && contributorInput.trim()) {
      e.preventDefault();
      const newContrib = contributorInput.trim().toLowerCase();
      if (!contributors.includes(newContrib)) setContributors([...contributors, newContrib]);
      setContributorInput('');
    }
  };

  const uploadFileToR2 = async (file: File, type: 'image' | 'schematic') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const { error } = await res.json();
      throw new Error(error || `Failed to upload ${type}`);
    }

    return await res.json(); // { path, size }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side Validation
    if (!title.trim() || !description.trim() || !gameVersion || !previewImage || !schematicFile) {
      setError('Please fill in all required fields, including the preview image and .litematica file.');
      return;
    }

    if (!schematicFile.name.endsWith('.litematica')) {
      setError('The schematic file must be a .litematica file.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Upload files to Cloudflare R2 via API Route
      const imageResult = await uploadFileToR2(previewImage, 'image');
      const schematicResult = await uploadFileToR2(schematicFile, 'schematic');

      // 2. Insert metadata into Supabase
      const { data, error: dbError } = await supabase
        .from('schematics')
        .insert({
          title,
          description,
          game_version: gameVersion,
          tags,
          contributors,
          youtube_url: youtubeUrl || null,
          wiki_slug: linkedWikiSlug || null, // Assuming you add this column, or link via page_id
          file_path: schematicResult.path,
          file_size_bytes: schematicResult.size,
          preview_image_path: imageResult.path,
          author_id: user?.id,
          status: 'pending_review',
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // 3. Redirect to the newly created schematic page
      router.push(`/schematics/${data.id}?submitted=true`);
      
    } catch (error) {
    const message = error instanceof Error ? error.message : 'Submission failed';
    // use message instead of error.message
    }
  };

  if (authLoading || !user) return null; // Or a loading spinner

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">Submit Schematic</h1>
        <p className="text-[var(--color-slate-grey-300)] mt-2">Upload your Litematica files for community review and archiving.</p>
      </div>

      {error && (
        <div className="p-4 rounded-[8px] bg-[var(--color-brown-red-900)]/50 border border-[var(--color-brown-red-700)] flex items-start gap-3 text-[var(--color-brown-red-200)] text-[14px]">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-10">
        
        {/* Top Section: Metadata & Files */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Col: Details */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Input 
              label="Schematic Title *" 
              value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Universal Tree Farm v2"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1.5 w-full">
                <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Game Version *</label>
                <select 
                  className="flex h-10 w-full rounded-[6px] border bg-[var(--color-vintage-grape-900)] px-3 py-2 text-[14px] text-[var(--color-dusty-lavender-50)] border-[var(--color-vintage-grape-700)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-muted-teal-500)] transition-ui"
                  value={gameVersion}
                  onChange={e => setGameVersion(e.target.value)}
                >
                  {GAME_VERSIONS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>

              <Input 
                label="Linked Wiki Article Slug (Optional)" 
                value={linkedWikiSlug} onChange={e => setLinkedWikiSlug(e.target.value)}
                placeholder="e.g. universal-tree-farm"
              />
            </div>

            {/* Tags & Contributors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <Input 
                  label="Tags (Press Enter to add)" 
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="e.g. wood, tnt-duping"
                />
                <div className="flex flex-wrap gap-2">
                  {tags.map(tag => (
                    <span key={tag} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--color-vintage-grape-800)] text-[12px] text-[var(--color-dusty-lavender-200)] border border-[var(--color-vintage-grape-700)]">
                      #{tag} <X size={12} className="cursor-pointer hover:text-[var(--color-brown-red-400)]" onClick={() => setTags(tags.filter(t => t !== tag))} />
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Input 
                  label="Contributors (Press Enter to add)" 
                  value={contributorInput}
                  onChange={e => setContributorInput(e.target.value)}
                  onKeyDown={handleAddContributor}
                  placeholder="e.g. ilmango"
                />
                <div className="flex flex-wrap gap-2">
                  {contributors.map(c => (
                    <span key={c} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[var(--color-slate-grey-900)] text-[12px] text-[var(--color-slate-grey-200)] border border-[var(--color-slate-grey-700)]">
                      @{c} <X size={12} className="cursor-pointer hover:text-[var(--color-brown-red-400)]" onClick={() => setContributors(contributors.filter(x => x !== c))} />
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <Input 
              label="YouTube Video URL (Optional)" 
              type="url"
              value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
            />
          </div>

          {/* Right Col: File Uploads */}
          <div className="flex flex-col gap-6">
            
            {/* Litematica Upload */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Schematic File (.litematica) *</label>
              <div 
                onClick={() => schematicInputRef.current?.click()}
                className={`border-2 border-dashed rounded-[8px] p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-ui group ${schematicFile ? 'border-[var(--color-muted-teal-500)] bg-[var(--color-muted-teal-900)]/30' : 'border-[var(--color-vintage-grape-700)] bg-[var(--color-vintage-grape-900)] hover:border-[var(--color-dusty-lavender-500)] hover:bg-[var(--color-vintage-grape-800)]'}`}
              >
                <input 
                  type="file" 
                  accept=".litematica" 
                  className="hidden" 
                  ref={schematicInputRef}
                  onChange={e => setSchematicFile(e.target.files?.[0] || null)}
                />
                <FileBox size={24} className={schematicFile ? 'text-[var(--color-muted-teal-400)] mb-2' : 'text-[var(--color-slate-grey-400)] mb-2 group-hover:text-[var(--color-dusty-lavender-300)] transition-ui'} />
                {schematicFile ? (
                  <span className="text-[14px] text-[var(--color-muted-teal-200)] font-mono truncate max-w-full">{schematicFile.name}</span>
                ) : (
                  <>
                    <span className="text-[14px] font-medium text-[var(--color-dusty-lavender-50)]">Select .litematica file</span>
                    <span className="text-[12px] text-[var(--color-slate-grey-400)] mt-1">Or drag and drop here</span>
                  </>
                )}
              </div>
            </div>

            {/* Preview Image Upload */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Preview Image *</label>
              <div 
                onClick={() => imageInputRef.current?.click()}
                className={`border-2 border-dashed rounded-[8px] p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-ui group ${previewImage ? 'border-[var(--color-muted-teal-500)] bg-[var(--color-muted-teal-900)]/30' : 'border-[var(--color-vintage-grape-700)] bg-[var(--color-vintage-grape-900)] hover:border-[var(--color-dusty-lavender-500)] hover:bg-[var(--color-vintage-grape-800)]'}`}
              >
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={imageInputRef}
                  onChange={e => setPreviewImage(e.target.files?.[0] || null)}
                />
                <ImageIcon size={24} className={previewImage ? 'text-[var(--color-muted-teal-400)] mb-2' : 'text-[var(--color-slate-grey-400)] mb-2 group-hover:text-[var(--color-dusty-lavender-300)] transition-ui'} />
                {previewImage ? (
                  <span className="text-[14px] text-[var(--color-muted-teal-200)] truncate max-w-full">{previewImage.name}</span>
                ) : (
                  <>
                    <span className="text-[14px] font-medium text-[var(--color-dusty-lavender-50)]">Select image</span>
                    <span className="text-[12px] text-[var(--color-slate-grey-400)] mt-1">Required for gallery view</span>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>

        <hr className="border-[var(--color-vintage-grape-700)]/40" />

        {/* Bottom Section: Split Pane Markdown Editor */}
        <div className="flex flex-col gap-4">
          <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Description (Markdown) *</label>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] overflow-hidden bg-[var(--color-vintage-grape-900)]/50 min-h-[500px]">
            
            {/* Left: Editor */}
            <textarea
              className="w-full h-full p-6 bg-transparent text-[14px] font-mono text-[var(--color-dusty-lavender-100)] focus:outline-none resize-y min-h-[300px]"
              placeholder="Explain how the schematic works, required materials, and coordinates..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              required
            />

            {/* Right: Live Preview */}
            <div className="w-full h-full p-6 bg-[var(--color-dusty-lavender-900)] border-t lg:border-t-0 lg:border-l border-[var(--color-vintage-grape-700)]/40 overflow-y-auto max-h-[700px]">
              {description ? (
                <MarkdownRenderer content={description} />
              ) : (
                <div className="flex items-center justify-center h-full text-[var(--color-slate-grey-500)] text-[14px] italic">
                  Live preview will appear here...
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-end gap-4 border-t border-[var(--color-vintage-grape-700)]/40 pt-6">
          <Button type="button" variant="ghost" onClick={() => router.back()} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" className="gap-2" disabled={isSubmitting}>
            {isSubmitting ? 'Uploading...' : 'Submit for Review'} <Upload size={16} />
          </Button>
        </div>

      </form>
    </div>
  );
}