# Supabase setup

This project stores everything in Supabase: tributes in PostgreSQL, the
administrator login in Supabase Auth, and optional photographs in Supabase
Storage.

**Migrations are never applied automatically.** You run them yourself, in
order, after reading them. That is deliberate — the family should understand
what is being created in its own database before it exists.

---

## 1. Create the project

1. Go to <https://supabase.com> and sign in.
2. **New project**.
3. Choose a name such as `mama-aderonke-tributes`.
4. Pick a region physically close to the family (for example **EU West** for a
   UK-based family, or **US East** otherwise).
5. Set a strong database password and store it in a password manager. You do
   not need it for day-to-day use.
6. Wait for the project to finish provisioning.

---

## 2. Run the migrations

Open **SQL Editor** in the Supabase dashboard. Create one query per file, paste
the whole file, and press **Run**. Run them **strictly in this order**:

### `supabase/migrations/0001_schema.sql`

Creates:

- the `tributes` table and its indexes
- the `programme_config` table (single row, holds the announcement)
- the `export_logs` table
- the `admin_users` table
- two triggers: one preserves the originally submitted text when an
  administrator edits a tribute, one stamps who reviewed it and when

### `supabase/migrations/0002_rls.sql`

Enables Row Level Security on every table and writes the policies:

- anonymous visitors get **no** access to `tributes` at all
- authenticated **administrators only** can read, insert, update and delete
- the public announcement row is readable by everyone, writable by
  administrators only
- `admin_users` is only readable by administrators

It also creates the `is_admin()` helper used by the policies.

### `supabase/migrations/0003_submit_and_storage.sql`

Creates:

- the `submit_tribute(...)` function — the **only** way an anonymous visitor
  can store a tribute. It validates every field, rejects a filled honeypot,
  rejects a duplicate within ten minutes, and returns a unique reference number.
- the two storage buckets, with their policies and size/MIME limits

Each migration is idempotent where practical (`create or replace`,
`on conflict ... do nothing`, `drop policy if exists`), so re-running one is
safe.

### Verify

After running all three, check in the **Table Editor** that you can see:

| Table | Rows |
| --- | --- |
| `tributes` | 0 |
| `programme_config` | 1 |
| `export_logs` | 0 |
| `admin_users` | 0 |

And in **Storage** that both buckets exist:

| Bucket | Visibility |
| --- | --- |
| `tribute-photos` | Private |
| `memorial-assets` | Public |

---

## 3. Get your keys

Open **Project Settings → API** and copy:

- **Project URL** — looks like `https://abcdefgh.supabase.co`
- **anon / public** key

Then, in this project's folder:

```bash
cp .env.example .env
```

Open `.env` and paste the two values:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Restart the dev server. The banner at the top of the homepage should disappear.

> **Never** put the `service_role` key in `.env`, in the code, or in the
> deployed website. It bypasses every security rule in this project. The app
> does not need it and never reads it.

---

## 4. Auth settings

Open **Authentication → Sign In / Up**.

- **Confirm email** — turn **off**. Administrators are invited manually by
  you, so email confirmation only adds a step.
- **Secure email change** — leave on.
- **Site URL** — set to your real domain once deployed, e.g.
  `https://tributes.example.com`. This is where password-reset links point.
- **Redirect URLs** — add your domain plus `http://localhost:5173` while you
  are developing.

---

## 5. Test the public submission path

Before sharing the link with anyone, confirm that an anonymous visitor really
can submit and really cannot read anything back.

**Can submit** — open the site in a private/incognito window, submit a test
tribute, and confirm you receive a reference number such as `TRB-261011-A3F9K`.

**Cannot read** — in the same incognito window, open the browser console and
run:

```js
const { createClient } = supabaseJs; // or paste this into your own test page
```

An easier check without any console work: look at the **Table Editor** as the
signed-out visitor. Supabase's own editor uses your dashboard session, so that
is not a valid test. Instead, temporarily set the tribute to `approved` and
confirm the public homepage still shows **no** list of tributes — this project
ships no public gallery, by design.

The authoritative guarantee is the policy itself. In `0002_rls.sql` there is
**no** `select` policy for `anon` on `tributes`, which in Postgres means
anonymous `select` returns zero rows rather than erroring.

---

## 6. Recommended project settings

Under **Database → Settings**, confirm:

- **SSL** is enabled (it is by default).
- Under **Auth → Rate Limits**, the defaults are fine for a family site.

Under **Project Settings → General**, consider setting a project icon and a
name the family will recognise, so dashboard emails are not confusing.

---

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Could not find the function public.submit_tribute` | Migration `0003` was not run, or was run against a different schema. Re-run it in this project. |
| Submission returns `CONSENT_REQUIRED` | The consent checkbox was not ticked. Client-side validation should prevent this; if you see it, the form state was cleared. |
| Submission returns `DUPLICATE_SUBMISSION` | The same text from the same name was sent within ten minutes. Wait, or change the wording. |
| Homepage announcement is blank | The `programme_config` row is missing. Re-run `0001_schema.sql`, or insert the row manually — see below. |
| Portrait does not appear | The `memorial-assets` bucket is private, or the path is wrong. Re-upload through **Announcement** in the admin dashboard. |

Re-seed the announcement row if it was deleted:

```sql
insert into public.programme_config (id) values (1) on conflict (id) do nothing;
```
