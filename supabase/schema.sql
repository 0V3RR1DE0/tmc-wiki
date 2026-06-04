-- ============================================================
-- BOOTSTRAPPING: After first deploy, promote your account to owner:
--   UPDATE public.profiles SET role = 'owner' WHERE username = 'your-username';
-- ============================================================


-- ── SHARED HELPERS ───────────────────────────────────────────
-- Defined first — referenced by everything below

create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','owner')
  );
$$ language sql security definer stable;

create or replace function public.is_editor_or_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('editor','admin','owner')
  );
$$ language sql security definer stable;

create or replace function public.current_user_role()
returns text as $$
  select role from public.profiles where id = auth.uid();
$$ language sql security definer stable;

create or replace function public.current_user_reputation()
returns int as $$
  select reputation from public.profiles where id = auth.uid();
$$ language sql security definer stable;


-- ── 1. PROFILES ─────────────────────────────────────────────
create table public.profiles (
  id           uuid references auth.users on delete cascade primary key,
  username     text unique not null
                 constraint profiles_username_length
                 check (char_length(username) between 3 and 20),
  display_name text
                 constraint profiles_display_name_length
                 check (display_name is null or char_length(display_name) <= 50),
  avatar_url   text
                 constraint profiles_avatar_url_format
                 check (avatar_url is null or avatar_url ~ '^avatars/[0-9a-f-]+\.[a-z]+$'),
  role         text not null default 'user'
                 constraint profiles_role_check
                 check (role in ('user','trusted','editor','admin','owner')),
  reputation   int not null default 0
                 constraint profiles_reputation_non_negative
                 check (reputation >= 0),
  flair        text
                 constraint profiles_flair_length
                 check (flair is null or char_length(flair) <= 30),
  flair_color  text
                 constraint profiles_flair_color_format
                 check (flair_color is null or flair_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at   timestamptz default now()
);

-- Auto-create profile on signup.
-- Handles NULL email (emailless OAuth), sanitises username, bounded collision loop.
create or replace function public.handle_new_user()
returns trigger as $$
declare
  base_username  text;
  final_username text;
  suffix         text;
  attempt        int := 0;
begin
  base_username := coalesce(
    new.raw_user_meta_data->>'username',
    case when new.email is not null then split_part(new.email, '@', 1) else null end
  );

  if base_username is null or char_length(base_username) = 0 then
    base_username := 'user';
  end if;

  base_username := substr(lower(regexp_replace(base_username, '[^a-z0-9]', '-', 'g')), 1, 16);

  if char_length(base_username) < 3 then
    base_username := rpad(base_username, 3, '0');
  end if;

  final_username := base_username;

  while exists (select 1 from public.profiles where username = final_username) loop
    attempt := attempt + 1;
    if attempt > 10 then
      raise exception 'Could not generate unique username for base: %', base_username;
    end if;
    suffix         := substr(md5(random()::text), 1, 4);
    final_username := base_username || '-' || suffix;
  end loop;

  insert into public.profiles (id, username)
  values (new.id, final_username);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Reputation management — the ONLY way to change reputation
create or replace function public.award_reputation(target_id uuid, delta int)
returns void as $$
begin
  if not public.is_editor_or_admin() then
    raise exception 'Only editors or admins can award reputation';
  end if;
  update public.profiles
  set reputation = greatest(0, reputation + delta)
  where id = target_id;
  perform public.log_action(
    'reputation_awarded', 'profile', target_id,
    jsonb_build_object('delta', delta)
  );
end;
$$ language plpgsql security definer;

-- Flair moderation — editors/admins can clear abusive flair
create or replace function public.clear_user_flair(target_id uuid)
returns void as $$
begin
  if not public.is_editor_or_admin() then
    raise exception 'Only editors or admins can clear user flair';
  end if;
  update public.profiles
  set flair = null, flair_color = null
  where id = target_id;
end;
$$ language plpgsql security definer;


-- ── 2. AUDIT LOG ─────────────────────────────────────────────
-- Defined early so all RPCs below can write to it.
-- Intentionally NO update or delete policies — append-only by design.
create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles on delete set null,
  action      text not null
                constraint audit_log_action_check
                check (action in (
                  'role_change',
                  'revision_approved','revision_rejected',
                  'schematic_approved','schematic_rejected',
                  'flag_resolved','flag_dismissed',
                  'comment_deleted',
                  'wiki_page_deleted','schematic_deleted',
                  'editor_application_approved','editor_application_rejected',
                  'admin_nomination_passed',
                  'reputation_awarded'
                )),
  entity_type text,
  entity_id   uuid,
  metadata    jsonb,
  created_at  timestamptz default now()
);

create or replace function public.log_action(
  p_action      text,
  p_entity_type text default null,
  p_entity_id   uuid default null,
  p_metadata    jsonb default null,
  p_actor_id    uuid default null
)
returns void as $$
  insert into public.audit_log (actor_id, action, entity_type, entity_id, metadata)
  values (coalesce(p_actor_id, auth.uid()), p_action, p_entity_type, p_entity_id, p_metadata);
$$ language sql security definer;

-- Role change RPC — the ONLY way to change a user's role
create or replace function public.set_user_role(target_id uuid, new_role text)
returns void as $$
declare
  actor_role text;
begin
  select role into actor_role from public.profiles where id = auth.uid();

  if actor_role not in ('admin','owner') then
    raise exception 'Only admins or the owner can change roles';
  end if;

  if new_role not in ('user','trusted','editor','admin','owner') then
    raise exception 'Invalid role: %', new_role;
  end if;

  if (select role from public.profiles where id = target_id) = 'owner' then
    raise exception 'The owner role cannot be changed';
  end if;

  -- Only owner can grant admin or owner role
  if new_role in ('admin','owner') and actor_role != 'owner' then
    raise exception 'Only the owner can grant admin or owner role';
  end if;

  if target_id = auth.uid() then
    raise exception 'Cannot change your own role';
  end if;

  if new_role not in ('admin','owner') and (
    select count(*) from public.profiles
    where role in ('admin','owner') and id != target_id
  ) = 0 then
    raise exception 'Cannot remove the last admin';
  end if;

  update public.profiles set role = new_role where id = target_id;
  perform public.log_action(
    'role_change', 'profile', target_id,
    jsonb_build_object('new_role', new_role)
  );
end;
$$ language plpgsql security definer;


-- ── 3. CATEGORIES ────────────────────────────────────────────
create table public.categories (
  slug  text primary key,
  label text not null
);

insert into public.categories (slug, label) values
  ('farms',         'Farms'),
  ('redstone',      'Redstone'),
  ('mechanics',     'Mechanics'),
  ('modules',       'Modules'),
  ('game-mechanics','Game Mechanics'),
  ('transportation','Transportation'),
  ('other',         'Other');


-- ── 4. GAME VERSIONS ─────────────────────────────────────────
create table public.game_versions (
  version    text primary key,
  label      text not null,
  sort_order int not null default 0
);

insert into public.game_versions (version, label, sort_order) values
  ('1.21.4', '1.21.4 (Latest)', 1),
  ('1.21.1', '1.21.1',         2),
  ('1.20.4', '1.20.4',         3),
  ('1.20.1', '1.20.1',         4),
  ('1.19.4', '1.19.4',         5),
  ('other',  'Other',          99);


-- ── 5. WIKI PAGES ────────────────────────────────────────────
create table public.wiki_pages (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null
               constraint wiki_pages_slug_format
               check (slug ~ '^[a-z0-9-]+$'),
  title      text not null
               constraint wiki_pages_title_length
               check (char_length(title) between 1 and 300),
  category   text references public.categories(slug) on update cascade on delete set null,
  content    text not null default '',
  status     text not null default 'draft'
               constraint wiki_pages_status_check
               check (status in ('draft','pending_review','published','archived')),
  author_id  uuid references public.profiles on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.wiki_pages add column search_vector tsvector;

create or replace function public.wiki_pages_search_vector()
returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')),    'A') ||
    setweight(to_tsvector('english', coalesce(new.category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.content, '')),  'C');
  return new;
end;
$$ language plpgsql;

create trigger wiki_pages_search_vector_update
  before insert or update on public.wiki_pages
  for each row execute procedure public.wiki_pages_search_vector();

create trigger wiki_pages_updated_at
  before update on public.wiki_pages
  for each row execute procedure public.touch_updated_at();


-- ── 6. WIKI REVISIONS ────────────────────────────────────────
create table public.wiki_revisions (
  id           uuid primary key default gen_random_uuid(),
  page_id      uuid references public.wiki_pages on delete cascade not null,
  content      text not null,
  edit_summary text,
  author_id    uuid references public.profiles on delete set null,
  status       text not null default 'pending'
                 constraint wiki_revisions_status_check
                 check (status in ('pending','approved','rejected')),
  reviewed_by  uuid references public.profiles on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create trigger wiki_revisions_updated_at
  before update on public.wiki_revisions
  for each row execute procedure public.touch_updated_at();

create or replace function public.guard_revision_status()
returns trigger as $$
begin
  if old.status = 'approved' and new.status != 'approved' then
    raise exception 'Cannot change status of an already-approved revision';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger wiki_revisions_guard_status
  before update on public.wiki_revisions
  for each row execute procedure public.guard_revision_status();

create or replace function public.guard_revision_structure()
returns trigger as $$
begin
  if old.page_id != new.page_id or
     old.author_id is distinct from new.author_id
  then
    raise exception 'Cannot change structural fields of a revision after creation';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger wiki_revisions_guard_structure
  before update on public.wiki_revisions
  for each row execute procedure public.guard_revision_structure();

-- NOTE: 'on_revision_approved' fires before 'wiki_revisions_guard_status'
-- due to Postgres alphabetical BEFORE trigger ordering. Do not rename without checking.
create or replace function public.apply_approved_revision()
returns trigger as $$
begin
  update public.wiki_pages
  set content    = new.content,
      -- Preserve 'archived' status — approving a revision does not republish archived pages
      status     = case when status = 'archived' then 'archived' else 'published' end,
      updated_at = now()
  where id = new.page_id;

  new.reviewed_at = now();
  return new;
end;
$$ language plpgsql security definer;

-- BEFORE trigger so NEW.reviewed_at is actually saved to the row
create trigger on_revision_approved
  before insert or update on public.wiki_revisions
  for each row
  when (new.status = 'approved' and coalesce(old.status, '') != 'approved')
  execute procedure public.apply_approved_revision();


-- ── 7. SCHEMATICS ────────────────────────────────────────────
create table public.schematics (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null
                       constraint schematics_title_length
                       check (char_length(title) between 1 and 300),
  description        text
                       constraint schematics_description_length
                       check (description is null or char_length(description) <= 5000),
  file_path          text not null
                       constraint schematics_file_path_format
                       check (file_path ~ '^schematics/[0-9a-f-]+/[0-9a-f-]+\.litematica$'),
  file_size_bytes    bigint,
  preview_image_path text
                       constraint schematics_preview_image_format
                       check (preview_image_path is null
                              or preview_image_path ~ '^images/[0-9a-f-]+/[0-9a-f-]+\.[a-z]+$'),
  video_url          text
                       constraint schematics_video_url_format
                       check (video_url is null
                              or video_url ~ '^https://(www\.)?(youtube\.com|youtu\.be|vimeo\.com)/'),
  game_version       text references public.game_versions(version) on update cascade on delete set null,
  page_id            uuid references public.wiki_pages on delete set null,
  author_id          uuid references public.profiles on delete set null,
  tags               text[] default '{}',
  download_count     int not null default 0,
  status             text not null default 'pending_review'
                       constraint schematics_status_check
                       check (status in ('pending_review','published','rejected')),
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

alter table public.schematics add column search_vector tsvector;

create or replace function public.schematics_search_vector()
returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')),        'A') ||
    setweight(to_tsvector('english', coalesce(new.description, '')),  'B') ||
    setweight(to_tsvector('english', array_to_string(new.tags, ' ')), 'C');
  return new;
end;
$$ language plpgsql;

create trigger schematics_search_vector_update
  before insert or update on public.schematics
  for each row execute procedure public.schematics_search_vector();

create trigger schematics_updated_at
  before update on public.schematics
  for each row execute procedure public.touch_updated_at();

create or replace function public.guard_schematic_status()
returns trigger as $$
begin
  if old.status != new.status and not public.is_editor_or_admin() then
    raise exception 'Only editors or admins can change schematic status';
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger schematics_guard_status
  before update on public.schematics
  for each row execute procedure public.guard_schematic_status();


-- ── 8. SCHEMATIC CONTRIBUTORS ────────────────────────────────
create table public.schematic_contributors (
  schematic_id uuid references public.schematics on delete cascade,
  profile_id   uuid references public.profiles on delete cascade,
  primary key (schematic_id, profile_id)
);

create index on public.schematic_contributors(profile_id);


-- ── 9. COMMENTS ──────────────────────────────────────────────
create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null
                constraint comments_entity_type_check
                check (entity_type in ('wiki_page','schematic','glossary_term')),
  entity_id   uuid not null,
  parent_id   uuid references public.comments on delete cascade,
  depth       int not null default 0
                constraint comments_max_depth check (depth <= 3),
  author_id   uuid references public.profiles on delete set null,
  content     text not null
                constraint comments_content_length
                check (char_length(content) between 1 and 10000),
  is_deleted  bool not null default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  constraint comments_depth_requires_parent
    check (depth = 0 or parent_id is not null)
);

create trigger comments_updated_at
  before update on public.comments
  for each row execute procedure public.touch_updated_at();

create or replace function public.set_comment_depth()
returns trigger as $$
declare
  parent_depth       int;
  parent_entity_id   uuid;
  parent_entity_type text;
begin
  if new.parent_id is not null then
    select depth, entity_id, entity_type
      into parent_depth, parent_entity_id, parent_entity_type
    from public.comments
    where id = new.parent_id;

    if parent_entity_id != new.entity_id or parent_entity_type != new.entity_type then
      raise exception 'Parent comment belongs to a different entity';
    end if;

    new.depth := parent_depth + 1;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger comments_set_depth
  before insert on public.comments
  for each row execute procedure public.set_comment_depth();

create or replace function public.guard_comment_structure()
returns trigger as $$
begin
  if old.entity_type != new.entity_type
    or old.entity_id   != new.entity_id
    or old.parent_id   is distinct from new.parent_id
    or old.depth       != new.depth
  then
    raise exception 'Cannot change structural fields of a comment after creation';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger comments_guard_structure
  before update on public.comments
  for each row execute procedure public.guard_comment_structure();


-- ── 10. GLOSSARY TERMS ───────────────────────────────────────
create table public.glossary_terms (
  id            uuid primary key default gen_random_uuid(),
  term          text unique not null
                  constraint glossary_term_length
                  check (char_length(term) between 1 and 200),
  definition    text not null,
  aliases       text[] default '{}',
  author_id     uuid references public.profiles on delete set null,
  status        text not null default 'pending'
                  constraint glossary_terms_status_check
                  check (status in ('pending','published')),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now(),
  search_vector tsvector
);

create trigger glossary_terms_updated_at
  before update on public.glossary_terms
  for each row execute procedure public.touch_updated_at();

create or replace function public.glossary_terms_search_vector()
returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.term, '')),                'A') ||
    setweight(to_tsvector('english', coalesce(new.definition, '')),          'B') ||
    setweight(to_tsvector('english', array_to_string(new.aliases, ' ')),     'C');
  return new;
end;
$$ language plpgsql;

create trigger glossary_terms_search_vector_update
  before insert or update on public.glossary_terms
  for each row execute procedure public.glossary_terms_search_vector();


-- ── 11. GLOSSARY TERM RELATIONS ──────────────────────────────
-- from_id < to_id enforces canonical ordering for undirected pairs.
-- Always insert via upsert_glossary_relation() RPC, never directly.
create table public.glossary_term_relations (
  from_id uuid references public.glossary_terms on delete cascade,
  to_id   uuid references public.glossary_terms on delete cascade,
  primary key (from_id, to_id),
  constraint glossary_relations_canonical check (from_id < to_id)
);

create or replace function public.upsert_glossary_relation(a uuid, b uuid)
returns void as $$
begin
  if not public.is_editor_or_admin() then
    raise exception 'Only editors or admins can manage glossary relations';
  end if;
  insert into public.glossary_term_relations (from_id, to_id)
  values (least(a, b), greatest(a, b))
  on conflict do nothing;
end;
$$ language plpgsql security definer;


-- ── 12. FLAGS ────────────────────────────────────────────────
create table public.flags (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null
                constraint flags_entity_type_check
                check (entity_type in ('wiki_page','schematic','glossary_term','comment')),
  entity_id   uuid not null,
  flagged_by  uuid references public.profiles on delete set null,
  reason      text,
  status      text not null default 'open'
                constraint flags_status_check
                check (status in ('open','resolved','dismissed')),
  created_at  timestamptz default now()
);

create unique index flags_unique_per_user
  on public.flags(entity_type, entity_id, flagged_by)
  where flagged_by is not null;


-- ── 13. EDITOR APPLICATIONS ──────────────────────────────────
create table public.editor_applications (
  id           uuid primary key default gen_random_uuid(),
  applicant_id uuid references public.profiles on delete cascade not null,
  reason       text not null
                 constraint editor_application_reason_length
                 check (char_length(reason) between 50 and 2000),
  status       text not null default 'pending'
                 constraint editor_application_status_check
                 check (status in ('pending','approved','rejected')),
  reviewed_by  uuid references public.profiles on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz default now()
);

-- One active application per user at a time
create unique index editor_applications_one_pending_per_user
  on public.editor_applications(applicant_id)
  where status = 'pending';

-- RPC to approve or reject — the only way to change application status
create or replace function public.review_editor_application(app_id uuid, decision text)
returns void as $$
declare
  app_applicant_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review editor applications';
  end if;
  if decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;

  update public.editor_applications
  set status      = decision,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = app_id and status = 'pending'
  returning applicant_id into app_applicant_id;

  if app_applicant_id is null then
    raise exception 'Application not found or already reviewed';
  end if;

  if decision = 'approved' then
    perform public.set_user_role(app_applicant_id, 'editor');
  end if;

  perform public.log_action(
    case decision
      when 'approved' then 'editor_application_approved'::text
      else 'editor_application_rejected'::text
    end,
    'editor_application', app_id,
    jsonb_build_object('applicant_id', app_applicant_id)
  );
end;
$$ language plpgsql security definer;


-- ── 14. ADMIN NOMINATIONS ────────────────────────────────────
-- Current rule: passes only when ALL current admins/owners approve.
-- A single reject vote causes immediate rejection.
-- Note: inactive admins can block nominations indefinitely.
-- Consider a time-boxed quorum if this becomes a problem in practice.
create table public.admin_nominations (
  id           uuid primary key default gen_random_uuid(),
  nominee_id   uuid references public.profiles on delete cascade not null,
  nominated_by uuid references public.profiles on delete set null,
  reason       text not null
                 constraint admin_nominations_reason_length
                 check (char_length(reason) between 10 and 2000),
  status       text not null default 'voting'
                 constraint admin_nominations_status_check
                 check (status in ('voting','passed','rejected','cancelled')),
  created_at   timestamptz default now()
);

-- One active nomination per nominee at a time
create unique index admin_nominations_one_active_per_nominee
  on public.admin_nominations(nominee_id)
  where status = 'voting';

-- Intentionally no UPDATE or DELETE policies on votes — immutable by design
create table public.admin_nomination_votes (
  nomination_id uuid references public.admin_nominations on delete cascade,
  voter_id      uuid references public.profiles on delete cascade,
  vote          text not null
                  constraint nomination_vote_check
                  check (vote in ('approve','reject')),
  voted_at      timestamptz default now(),
  primary key (nomination_id, voter_id)
);

-- Tally votes and resolve the nomination.
-- Called after each vote is cast.
-- Passes when ALL current admins/owners approve. Rejects immediately on any reject vote.
-- Uses direct UPDATE to bypass set_user_role's owner-only guard for admin promotion.
create or replace function public.tally_nomination(nom_id uuid)
returns void as $$
declare
  approve_votes  int;
  reject_votes   int;
  total_admins   int;
  new_status     text;
  nominee        uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can tally nominations';
  end if;

  select
    count(*) filter (where vote = 'approve'),
    count(*) filter (where vote = 'reject')
  into approve_votes, reject_votes
  from public.admin_nomination_votes
  where nomination_id = nom_id;

  select count(*) into total_admins
  from public.profiles
  where role in ('admin','owner');

  if reject_votes > 0 then
    new_status := 'rejected';
  elsif approve_votes >= total_admins then
    new_status := 'passed';
  else
    return; -- Still waiting on more votes
  end if;

  -- Only act on open nominations (guards against concurrent calls)
  update public.admin_nominations
  set status = new_status
  where id = nom_id
    and status = 'voting'
  returning nominee_id into nominee;

  if nominee is null then
    return; -- Already resolved by a concurrent call
  end if;

  if new_status = 'passed' then
    -- Direct UPDATE bypasses set_user_role's owner-only guard.
    -- tally_nomination is security definer so this is trusted.
    update public.profiles set role = 'admin' where id = nominee;
    perform public.log_action(
      'admin_nomination_passed', 'profile', nominee,
      jsonb_build_object('nomination_id', nom_id)
    );
  end if;
end;
$$ language plpgsql security definer;


-- ============================================================
-- INDEXES
-- ============================================================

create index on public.wiki_pages(author_id);
create index on public.wiki_pages(status);
create index on public.wiki_pages(category);
create index on public.wiki_pages using gin(search_vector);

create index on public.wiki_revisions(page_id, status);
create index on public.wiki_revisions(author_id);

create index on public.schematics(author_id);
create index on public.schematics(page_id);
create index on public.schematics(status);
create index on public.schematics(game_version);
create index on public.schematics using gin(tags);
create index on public.schematics using gin(search_vector);

create index on public.comments(entity_type, entity_id);
create index on public.comments(author_id);
create index on public.comments(parent_id);

create index on public.flags(entity_type, entity_id);
create index on public.flags(status);
create index on public.flags(flagged_by);

create index on public.glossary_terms(status);
create index on public.glossary_terms using gin(search_vector);

create index on public.audit_log(actor_id);
create index on public.audit_log(entity_type, entity_id);
create index on public.audit_log(created_at);

create index on public.editor_applications(applicant_id);
create index on public.editor_applications(status);

create index on public.admin_nominations(nominee_id);
create index on public.admin_nominations(status);


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles                enable row level security;
alter table public.categories              enable row level security;
alter table public.game_versions           enable row level security;
alter table public.wiki_pages              enable row level security;
alter table public.wiki_revisions          enable row level security;
alter table public.schematics              enable row level security;
alter table public.schematic_contributors  enable row level security;
alter table public.comments                enable row level security;
alter table public.glossary_terms          enable row level security;
alter table public.glossary_term_relations enable row level security;
alter table public.flags                   enable row level security;
alter table public.audit_log               enable row level security;
alter table public.editor_applications     enable row level security;
alter table public.admin_nominations       enable row level security;
alter table public.admin_nomination_votes  enable row level security;


-- ── PROFILES ─────────────────────────────────────────────────
create policy "profiles_public_read"
  on public.profiles for select using (true);

create policy "profiles_self_update"
  on public.profiles for update
  using  (auth.uid() = id)
  with check (
    auth.uid() = id
    and role       = public.current_user_role()
    and reputation = public.current_user_reputation()
  );


-- ── CATEGORIES ───────────────────────────────────────────────
create policy "categories_public_read"
  on public.categories for select using (true);

create policy "categories_admin_insert"
  on public.categories for insert with check (public.is_admin());

create policy "categories_admin_update"
  on public.categories for update using (public.is_admin());

create policy "categories_admin_delete"
  on public.categories for delete using (public.is_admin());


-- ── GAME VERSIONS ────────────────────────────────────────────
create policy "game_versions_public_read"
  on public.game_versions for select using (true);

create policy "game_versions_admin_insert"
  on public.game_versions for insert with check (public.is_admin());

create policy "game_versions_admin_update"
  on public.game_versions for update using (public.is_admin());

create policy "game_versions_admin_delete"
  on public.game_versions for delete using (public.is_admin());


-- ── WIKI PAGES ───────────────────────────────────────────────
create policy "wiki_pages_read"
  on public.wiki_pages for select
  using (
    status in ('published','archived')
    or auth.uid() = author_id
    or public.is_editor_or_admin()
  );

create policy "wiki_pages_insert"
  on public.wiki_pages for insert
  with check (
    auth.role() = 'authenticated'
    and author_id = auth.uid()
    and status in ('draft','pending_review')
  );

create policy "wiki_pages_update"
  on public.wiki_pages for update
  using (
    (auth.uid() = author_id and status != 'published')
    or public.is_editor_or_admin()
  )
  with check (
    (auth.uid() = author_id and status != 'published')
    or public.is_editor_or_admin()
  );

create policy "wiki_pages_delete"
  on public.wiki_pages for delete using (public.is_admin());


-- ── WIKI REVISIONS ───────────────────────────────────────────
create policy "revisions_read"
  on public.wiki_revisions for select
  using (
    status = 'approved'
    or auth.uid() = author_id
    or public.is_editor_or_admin()
  );

create policy "revisions_insert"
  on public.wiki_revisions for insert
  with check (
    auth.role() = 'authenticated'
    and author_id = auth.uid()
    and status = 'pending'
  );

create policy "revisions_review"
  on public.wiki_revisions for update
  using (public.is_editor_or_admin());

create policy "revisions_delete"
  on public.wiki_revisions for delete using (public.is_admin());


-- ── SCHEMATICS ───────────────────────────────────────────────
create policy "schematics_read"
  on public.schematics for select
  using (
    status = 'published'
    or auth.uid() = author_id
    or public.is_editor_or_admin()
  );

create policy "schematics_insert"
  on public.schematics for insert
  with check (
    auth.role() = 'authenticated'
    and author_id = auth.uid()
    and status = 'pending_review'
  );

create policy "schematics_update"
  on public.schematics for update
  using (auth.uid() = author_id or public.is_editor_or_admin());

create policy "schematics_delete"
  on public.schematics for delete using (public.is_admin());


-- ── SCHEMATIC CONTRIBUTORS ───────────────────────────────────
create policy "schematic_contributors_read"
  on public.schematic_contributors for select using (true);

create policy "schematic_contributors_insert"
  on public.schematic_contributors for insert
  with check (
    auth.role() = 'authenticated'
    and exists (
      select 1 from public.schematics
      where id = schematic_id and author_id = auth.uid()
    )
  );

create policy "schematic_contributors_update"
  on public.schematic_contributors for update
  using (public.is_editor_or_admin());

create policy "schematic_contributors_delete"
  on public.schematic_contributors for delete
  using (
    exists (
      select 1 from public.schematics
      where id = schematic_id and author_id = auth.uid()
    )
    or public.is_editor_or_admin()
  );


-- ── COMMENTS ─────────────────────────────────────────────────
create policy "comments_read"
  on public.comments for select
  using (
    is_deleted = false
    or auth.uid() = author_id
    or public.is_editor_or_admin()
  );

create policy "comments_insert"
  on public.comments for insert
  with check (
    auth.role() = 'authenticated'
    and author_id = auth.uid()
  );

create policy "comments_update"
  on public.comments for update
  using (auth.uid() = author_id or public.is_editor_or_admin());

create policy "comments_delete"
  on public.comments for delete using (public.is_admin());


-- ── GLOSSARY TERMS ───────────────────────────────────────────
create policy "glossary_read"
  on public.glossary_terms for select
  using (
    status = 'published'
    or auth.uid() = author_id
    or public.is_editor_or_admin()
  );

create policy "glossary_insert"
  on public.glossary_terms for insert
  with check (
    auth.role() = 'authenticated'
    and author_id = auth.uid()
    and status = 'pending'
  );

create policy "glossary_update"
  on public.glossary_terms for update
  using (auth.uid() = author_id or public.is_editor_or_admin());

create policy "glossary_delete"
  on public.glossary_terms for delete using (public.is_admin());


-- ── GLOSSARY TERM RELATIONS ──────────────────────────────────
create policy "glossary_relations_read"
  on public.glossary_term_relations for select using (true);

create policy "glossary_relations_insert"
  on public.glossary_term_relations for insert
  with check (public.is_editor_or_admin());

create policy "glossary_relations_update"
  on public.glossary_term_relations for update
  using (public.is_editor_or_admin());

create policy "glossary_relations_delete"
  on public.glossary_term_relations for delete
  using (public.is_editor_or_admin());


-- ── FLAGS ────────────────────────────────────────────────────
create policy "flags_editor_read"
  on public.flags for select using (public.is_editor_or_admin());

create policy "flags_insert"
  on public.flags for insert
  with check (
    auth.role() = 'authenticated'
    and flagged_by = auth.uid()
  );

create policy "flags_update"
  on public.flags for update using (public.is_editor_or_admin());

create policy "flags_delete"
  on public.flags for delete using (public.is_admin());


-- ── AUDIT LOG ────────────────────────────────────────────────
create policy "audit_log_admin_read"
  on public.audit_log for select using (public.is_admin());


-- ── EDITOR APPLICATIONS ──────────────────────────────────────
create policy "editor_applications_read"
  on public.editor_applications for select
  using (auth.uid() = applicant_id or public.is_admin());

create policy "editor_applications_insert"
  on public.editor_applications for insert
  with check (
    auth.role() = 'authenticated'
    and applicant_id = auth.uid()
    and status = 'pending'
    and (select role from public.profiles where id = auth.uid())
        not in ('editor','admin','owner')
  );

-- status is locked to its current value — changes only happen via review_editor_application() RPC.
-- security definer RPCs bypass RLS entirely so they don't need this policy;
-- this policy only governs direct table access by admins, and the WITH CHECK prevents bypass.
create policy "editor_applications_admin_edit"
  on public.editor_applications for update
  using (public.is_admin())
  with check (
    status = (select ea.status from public.editor_applications ea where ea.id = editor_applications.id)
  );


-- ── ADMIN NOMINATIONS ────────────────────────────────────────
create policy "admin_nominations_read"
  on public.admin_nominations for select using (public.is_admin());

create policy "admin_nominations_insert"
  on public.admin_nominations for insert
  with check (
    public.is_admin()
    and status = 'voting'
    and nominated_by = auth.uid()
  );

-- Admins may only cancel a voting nomination directly.
-- Status transitions to passed/rejected happen only via tally_nomination() RPC.
create policy "admin_nominations_update"
  on public.admin_nominations for update
  using (public.is_admin())
  with check (
    status = 'cancelled'
    or status = (select an.status from public.admin_nominations an where an.id = admin_nominations.id)
  );

-- Votes are immutable — no UPDATE or DELETE policies by design
create policy "admin_nomination_votes_read"
  on public.admin_nomination_votes for select using (public.is_admin());

create policy "admin_nomination_votes_insert"
  on public.admin_nomination_votes for insert
  with check (
    public.is_admin()
    and voter_id = auth.uid()
    and exists (
      select 1 from public.admin_nominations
      where id = nomination_id and status = 'voting'
    )
  );


-- ============================================================
-- DOWNLOAD COUNTER RPC
-- auth.uid() IS NOT NULL is the canonical Supabase auth check.
-- Usage: supabase.rpc('increment_download_count', { schematic_id: id })
-- ============================================================

create or replace function public.increment_download_count(schematic_id uuid)
returns void as $$
  update public.schematics
  set download_count = download_count + 1
  where id = schematic_id
    and status = 'published'
    and auth.uid() is not null;
$$ language sql security definer;