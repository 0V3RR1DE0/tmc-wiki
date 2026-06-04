tmc-wiki
├── .env.local
├── .env.local.example
├── .gitignore
├── .markdownlintignore
├── LICENSE
├── LICENSE-CONTENT
├── README.md
├── eslint.config.mjs
├── middleware.ts
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.mjs
├── public
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src
│   ├── app
│   │   ├── api
│   │   │   └── upload
│   │   │       └── route.ts
│   │   ├── auth
│   │   │   ├── callback
│   │   │   │   └── route.ts
│   │   │   ├── login
│   │   │   │   └── page.tsx
│   │   │   ├── register
│   │   │   │   └── page.tsx
│   │   │   ├── reset-password
│   │   │   │   └── page.tsx
│   │   │   └── update-password
│   │   │       └── page.tsx
│   │   ├── error.tsx
│   │   ├── faq
│   │   │   └── page.tsx
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   ├── page.tsx
│   │   ├── profile
│   │   │   └── [username]
│   │   │       └── page.tsx
│   │   ├── schematics
│   │   │   └── submit
│   │   │       └── page.tsx
│   │   ├── settings
│   │   │   └── page.tsx
│   │   └── wiki
│   │       ├── [slug]
│   │       │   └── page.tsx
│   │       └── page.tsx
│   ├── components
│   │   ├── layout
│   │   │   ├── Footer.tsx
│   │   │   ├── Navbar.tsx
│   │   │   └── index.ts
│   │   ├── shared
│   │   │   ├── CategoryTag.tsx
│   │   │   ├── CommentThread.tsx
│   │   │   └── RoleBadge.tsx
│   │   ├── ui
│   │   │   ├── Button.tsx
│   │   │   └── Input.tsx
│   │   └── wiki
│   │       ├── MarkdownRenderer.tsx
│   │       └── PendingBanner.tsx
│   ├── lib
│   │   ├── hooks
│   │   │   └── useAuth.ts
│   │   ├── r2.ts
│   │   └── utils.ts
│   ├── types
│   │   └── index.ts
│   └── utils
│       └── supabase
│           ├── client.ts
│           ├── middleware.ts
│           └── server.ts
├── supabase
│   └── schema.sql
├── tmc-wiki_structure.md
└── tsconfig.json
