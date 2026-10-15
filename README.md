# Tributes for Mama Lydia Aderonke Abike Ojo (Née Ariyibi)

A private, family-owned web application for collecting tributes for the burial
ceremony of **Mama Lydia Aderonke Abike Ojo (Née Ariyibi)** on **17–18 December 2026**.

This replaces collecting tributes through scattered WhatsApp messages and
manually copying them into a document. Family, friends, colleagues, church
members and well-wishers submit a tribute through a simple form. Designated
family administrators review them, arrange the order, and export one
professionally formatted Word document for the burial programme publisher.

> This is a personal family tool. It is not a commercial product, a public
> memorial service, or a platform for resale.

---

## What it does

| Area | Capability |
| --- | --- |
| **Public site** | Memorial homepage with the family announcement, and a tribute submission form. No account required. |
| **Submissions** | Name, relationship, organisation, title, full text, optional photograph, and consent. Saved with a unique reference number. |
| **Privacy** | Submissions are private until a family administrator approves them. There is no public tribute gallery. |
| **Administration** | Secure `/admin` dashboard to review, search, edit, approve, reject, archive, note, and order tributes. |
| **Export** | One editable `.docx` for the publisher, a `.pdf` for proofreading, and a `.txt` backup — with a preview and a recorded export history. |
| **Settings** | The family can update the announcement and the cover wording at any time. |

### Explicitly not included

Public user accounts, comments, likes, social features, payments, e-commerce,
advertising, subscriptions, multi-tenant features, and commercial analytics.
Nothing was built that the burial programme does not need.

---

## Technology

- **React 19**, **TypeScript**, **Vite**
- **Tailwind CSS 4**
- **Supabase** — PostgreSQL, Auth, and Storage
- **docx** for Word export, **jspdf** for PDF export

---

## Project structure

```
.
├── index.html
├── vite.config.ts
├── src/
│   ├── main.tsx                  App entry
│   ├── App.tsx                   Routes
│   ├── index.css                 Tailwind theme (ivory / cream / gold / burgundy)
│   ├── components/
│   │   └── SiteLayout.tsx        Public header, footer
│   ├── lib/
│   │   ├── supabase.ts           Client, buckets, limits
│   │   ├── types.ts              Row types
│   │   ├── validation.ts         Submission rules + friendly errors
│   │   ├── format.ts             Dates, paragraphs, ordering
│   │   ├── download.ts           Blob download helpers
│   │   ├── programme.ts          Export options + document model
│   │   └── useProgrammeConfig.ts Public announcement hook
│   ├── export/
│   │   ├── docx.ts               Word generator (cover + tributes + page numbers)
│   │   ├── pdf.ts                PDF generator
│   │   ├── txt.ts                Plain-text backup
│   │   ├── preview.ts            On-screen preview model + page estimate
│   │   ├── image.ts              Portrait normalisation for docx
│   │   └── run.ts                Download + export logging
│   └── pages/
│       ├── HomePage.tsx
│       ├── SubmitTributePage.tsx
│       ├── ConfirmationPage.tsx
│       ├── NotFoundPage.tsx
│       └── admin/
│           ├── AdminAuth.tsx
│           ├── AdminLoginPage.tsx
│           ├── AdminLayout.tsx
│           ├── RequireAdmin.tsx
│           ├── AdminTributesPage.tsx
│           ├── AdminTributeDetailPage.tsx
│           ├── AdminProgrammePage.tsx
│           └── AdminSettingsPage.tsx
├── supabase/
│   ├── migrations/
│   │   ├── 0001_schema.sql               Tables, triggers, enums
│   │   ├── 0002_rls.sql                  Row Level Security policies
│   │   └── 0003_submit_and_storage.sql   Public submission RPC + buckets
│   └── promote_admin.sql                 Run once to grant admin access
├── scripts/
│   ├── verify-docx.mjs               Checks the Word document output
│   ├── verify-exports.mjs            Checks the PDF and plain-text output
│   ├── verify-migrations.mjs         Parses the SQL migrations
│   └── verify-migrations.worker.mjs  Helper for the migration check
└── docs/
    ├── SUPABASE_SETUP.md
    ├── ADMIN_PROVISIONING.md
    ├── DEPLOYMENT.md
    └── BACKUP.md
```

---

## Quick start

```bash
npm install
cp .env.example .env      # then paste your Supabase keys
npm run dev
```

The site runs at `http://localhost:5173` and the admin dashboard at
`http://localhost:5173/admin/login`.

Until `.env` is filled in, the public pages still render (using the default
announcement) but submissions are disabled and the admin screen explains what
to configure.

---

## Setup guides

Read these in order the first time:

1. **[docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)** — create the project,
   run the migrations in the correct order, set the keys in `.env`.
2. **[docs/ADMIN_PROVISIONING.md](docs/ADMIN_PROVISIONING.md)** — create the
   first administrator account safely. There is **no public registration**.
3. **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — publish the site and share
   the link with the family.
4. **[docs/BACKUP.md](docs/BACKUP.md)** — export the collected tributes
   regularly so nothing is ever lost.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Typecheck and build the production bundle into `dist/` |
| `npm run typecheck` | TypeScript check only, no build |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run verify:exports` | Check the Word, PDF and plain-text output (44 assertions) |
| `npm run verify:migrations` | Parse every SQL migration with a real Postgres parser |
| `npm run verify` | Build, then run the migration and export checks |

`npm run verify` writes sample documents into `dist/` — open
`dist/tributes-sample.docx` and `dist/smoke-test.pdf` to confirm the layout by
eye as well as by assertion.

The migration check parses each file with `libpg_query`, the same parser
Postgres itself uses. It catches syntax errors before you paste a migration
into the Supabase SQL editor. It cannot catch a mistake in a policy's logic, so
still read each migration once before running it.

---

## Security notes

- Anonymous visitors **cannot read, edit or delete** any tribute. Row Level
  Security is enabled on every table and the public submission path is a single
  validated `SECURITY DEFINER` function.
- The `service_role` key is never used in the browser. Only the `anon` key is
  exposed, and it is limited by policy.
- Administrator access is granted only by adding a row to `admin_users`. There
  is no public sign-up.
- Uploads are restricted by MIME type and file size, and photographs are stored
  in a private bucket readable only by administrators.
- The exported programme contains contributor names, titles, relationships and
  tribute text only. Telephone numbers and email addresses are never collected
  and never exported.
- An unlisted link is **not** security. Share the link only with people you
  trust, and read `docs/DEPLOYMENT.md` before publishing.

---

## What the family still needs to supply

This build deliberately does **not** invent personal information. The following
are left for the family to fill in through the admin dashboard:

- The family-approved portrait (optional)
- The final wording of the family announcement
- The burial venue and full programme details, if you wish to add them later
