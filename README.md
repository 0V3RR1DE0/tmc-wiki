# TMC Archive

A technical Minecraft knowledge base. Community-maintained, editor-reviewed.

Wiki articles, schematic library, and glossary for the technical Minecraft community — built as a proper alternative to scattered Discord pins and YouTube descriptions.

## Stack

- **Frontend** — Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Database** — Supabase (PostgreSQL with Row Level Security)
- **Auth** — Supabase Auth (email, GitHub, GitLab OAuth, TOTP 2FA)
- **File storage** — Cloudflare R2 (schematics, images, avatars)
- **Hosting** — Vercel

## Features

- Wiki with full edit history and editor review workflow
- Schematic library with `.litematica` file downloads
- Threaded discussion on every wiki page, schematic, and glossary term
- Glossary with auto-linking in wiki articles
- Role system: user → trusted → editor → admin
- TOTP authenticator app 2FA
- GitHub and GitLab OAuth login
- PWA support (planned)
- Push notifications (planned)

## Getting started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- A [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket

### Setup

1. Clone the repo and install dependencies:

```bash
git clone https://github.com/yourusername/tmc-wiki.git
cd tmc-wiki
npm install
```

2. Copy the example env file and fill in your values:

```bash
cp .env.local.example .env.local
```

3. Run the database schema against your Supabase project:
   - Go to Supabase dashboard → SQL Editor → New query
   - Paste the contents of `supabase_schema_v2.sql` and run it

4. Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

See `.env.local.example` for all required variables.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Supabase anon/publishable key |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET_NAME` | R2 bucket name (default: `tmc-archive`) |
| `R2_ENDPOINT` | R2 S3-compatible endpoint URL |

## Project structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── wiki/             # Wiki pages + editor + history
│   ├── schematics/       # Schematic library + submission
│   ├── glossary/         # Glossary terms
│   ├── auth/             # Login + register
│   ├── admin/            # Editor review queue
│   └── api/              # API routes (file uploads)
├── components/
│   ├── layout/           # Navbar, Footer
│   ├── wiki/             # MarkdownRenderer, RevisionDiff, PendingBanner
│   ├── schematics/       # SchematicCard
│   ├── shared/           # CommentThread, RoleBadge, CategoryTag
│   └── ui/               # Button, Input, Badge
├── lib/
│   ├── hooks/            # useAuth
│   └── r2.ts             # Cloudflare R2 client
├── types/                # TypeScript interfaces
└── utils/supabase/       # Supabase client (browser, server, middleware)
```

## Database

The full schema is in `supabase/schema.sql`. Tables:

- `profiles` — extends Supabase auth, stores role and reputation
- `wiki_pages` — articles with slug, content, status
- `wiki_revisions` — full edit history with approval workflow
- `schematics` — file metadata, tags, game version
- `comments` — threaded discussion for all content types
- `glossary_terms` — definitions with aliases and related terms
- `flags` — community moderation queue

Row Level Security is enabled on all tables. Editors and admins have elevated read/write access via helper functions `is_editor_or_admin()` and `is_admin()`.

## Contributing

Contributions welcome. Please open an issue before submitting large changes.

This project was built with AI assistance and is independently maintained and audited by the project owner.

## License

This project uses two licenses:

**Code** — [GNU Affero General Public License v3.0](./LICENSE)
The source code is licensed under AGPL-3.0. Any modified version of this software that is run publicly must also be open sourced under the same license.

**Content** — [Creative Commons Attribution-ShareAlike 4.0 International](./LICENSE-CONTENT)
All wiki articles, glossary definitions, and community-contributed content is licensed under CC BY-SA 4.0 — the same license used by Wikipedia. You are free to share and adapt the content as long as you provide attribution and distribute your contributions under the same license.

`SPDX-License-Identifier: AGPL-3.0-only`