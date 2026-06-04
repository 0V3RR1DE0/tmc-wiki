// ============================================================
// TMC Archive — TypeScript types
// Matches Supabase schema v8
// Keep AuditAction in sync with audit_log.action check constraint in schema.sql
// ============================================================

export type UserRole = 'user' | 'trusted' | 'editor' | 'admin' | 'owner';

export type WikiPageStatus   = 'draft' | 'pending_review' | 'published' | 'archived';
export type RevisionStatus   = 'pending' | 'approved' | 'rejected';
export type SchematicStatus  = 'pending_review' | 'published' | 'rejected';
export type GlossaryStatus   = 'pending' | 'published';
export type FlagStatus       = 'open' | 'resolved' | 'dismissed';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type NominationStatus = 'voting' | 'passed' | 'rejected' | 'cancelled';

// Must stay in sync with the check constraint in audit_log table
export type AuditAction =
  | 'role_change'
  | 'revision_approved'
  | 'revision_rejected'
  | 'schematic_approved'
  | 'schematic_rejected'
  | 'flag_resolved'
  | 'flag_dismissed'
  | 'comment_deleted'
  | 'wiki_page_deleted'
  | 'schematic_deleted'
  | 'editor_application_approved'
  | 'editor_application_rejected'
  | 'admin_nomination_passed'
  | 'reputation_awarded';

// ── Lookup tables ─────────────────────────────────────────────

export interface Category {
  slug: string;
  label: string;
}

export interface GameVersion {
  version: string;
  label: string;
  sort_order: number;
}

// ── Core entities ─────────────────────────────────────────────

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;   // R2 path: avatars/{user_id}.{ext}
  role: UserRole;
  reputation: number;
  flair: string | null;        // max 30 chars
  flair_color: string | null;  // hex color e.g. '#7c6b94'
  created_at: string;
}

export interface WikiPage {
  id: string;
  slug: string;
  title: string;
  category: string | null;     // FK → categories.slug
  content: string;
  status: WikiPageStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'username' | 'role'>;
}

export interface WikiRevision {
  id: string;
  page_id: string;
  content: string;
  edit_summary: string | null;
  author_id: string | null;
  status: RevisionStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'username'>;
}

export interface Schematic {
  id: string;
  title: string;
  description: string | null;
  file_path: string;                 // R2: schematics/{user_id}/{uuid}.litematica
  file_size_bytes: number | null;    // bigint → number. Safe up to ~9×10¹⁵ (2⁵³).
  preview_image_path: string | null; // R2: images/{user_id}/{uuid}.{ext}
  video_url: string | null;
  game_version: string | null;       // FK → game_versions.version
  page_id: string | null;
  author_id: string | null;
  tags: string[];
  download_count: number;
  status: SchematicStatus;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'username'>;
  contributors?: Pick<Profile, 'id' | 'username'>[];
}

export interface SchematicContributor {
  schematic_id: string;
  profile_id: string;
  profiles?: Pick<Profile, 'username' | 'avatar_url'>;
}

// DB row — matches exactly what Supabase returns
export interface Comment {
  id: string;
  entity_type: 'wiki_page' | 'schematic' | 'glossary_term';
  entity_id: string;
  parent_id: string | null;
  depth: number;             // 0 = top level, max 3. Set by DB trigger on insert.
  author_id: string | null;
  content: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'username' | 'avatar_url' | 'role' | 'flair' | 'flair_color'>;
}

// Client-side tree node — built after fetching, never returned directly by Supabase
export interface CommentNode extends Comment {
  replies: CommentNode[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  aliases: string[];
  author_id: string | null;
  status: GlossaryStatus;
  created_at: string;
  updated_at: string;
  // Resolved client-side from glossary_term_relations junction table
  related_terms?: GlossaryTerm[];
}

export interface GlossaryTermRelation {
  from_id: string;  // always < to_id (canonical ordering enforced by DB)
  to_id: string;
}

export interface Flag {
  id: string;
  entity_type: 'wiki_page' | 'schematic' | 'glossary_term' | 'comment';
  entity_id: string;
  flagged_by: string | null;
  reason: string | null;
  status: FlagStatus;
  created_at: string;
  profiles?: Pick<Profile, 'username'>;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: AuditAction;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  profiles?: Pick<Profile, 'username'>;
}

// ── Governance ────────────────────────────────────────────────

export interface EditorApplication {
  id: string;
  applicant_id: string;
  reason: string;
  status: ApplicationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'reputation'>;
}

export interface AdminNomination {
  id: string;
  nominee_id: string;
  nominated_by: string | null;
  reason: string;
  status: NominationStatus;
  created_at: string;
  profiles?: Pick<Profile, 'username'>;
  votes?: AdminNominationVote[];
}

export interface AdminNominationVote {
  nomination_id: string;
  voter_id: string;
  vote: 'approve' | 'reject';
  voted_at: string;
  profiles?: Pick<Profile, 'username'>;
}

// ── Insert utility types ──────────────────────────────────────
// Use for Supabase insert calls — auto-generated fields omitted.

export type NewWikiPage = Omit<WikiPage,
  'id' | 'created_at' | 'updated_at' | 'profiles'
>;

// status, reviewed_by omitted — set by DB trigger/editor flow only
export type NewWikiRevision = Omit<WikiRevision,
  'id' | 'created_at' | 'updated_at' | 'reviewed_at' | 'reviewed_by' | 'status' | 'profiles'
>;

export type NewSchematic = Omit<Schematic,
  'id' | 'created_at' | 'updated_at' | 'download_count' | 'profiles' | 'contributors'
>;

// author_id omitted — enforced server-side via insert policy (auth.uid())
export type NewComment = Omit<Comment,
  'id' | 'created_at' | 'updated_at' | 'depth' | 'is_deleted' | 'author_id' | 'profiles'
>;

export type NewGlossaryTerm = Omit<GlossaryTerm,
  'id' | 'created_at' | 'updated_at' | 'related_terms'
>;

export type NewEditorApplication = Pick<EditorApplication, 'reason'>;