# Backup and data safety

The tributes are the one thing in this project that genuinely cannot be
rebuilt. Everything else — the code, the styling, the document template — can
be recreated from scratch. A tribute written by someone who has since passed
away cannot.

Treat the database as the family's record of the ceremony, and take a backup
before anything important happens.

---

## What to back up

| Data | Where it lives | How to back it up |
| --- | --- | --- |
| Tribute text, names, ordering, decisions | `tributes` table | CSV export or pg_dump |
| The family announcement and cover wording | `programme_config` table | CSV export |
| History of generated documents | `export_logs` table | CSV export |
| Who has administrator access | `admin_users` table | CSV export |
| Submitted photographs | `tribute-photos` bucket | Download the folder |
| The approved portrait | `memorial-assets` bucket | Download the file |
| Login accounts | Supabase Auth | Included in a pg_dump |

The exported `.docx` you already gave the publisher counts as a backup too —
keep a copy of it somewhere the family controls.

---

## Backup 1 — CSV export (the quick, no-tools method)

Use this if you are not comfortable with a terminal. It takes about two
minutes.

1. In Supabase, open **Table Editor**.
2. Click the `tributes` table.
3. Click the **…** menu and choose **Download as CSV**.
4. Save it somewhere safe — a family cloud folder, plus a copy on a USB stick.
5. Repeat for `programme_config` and `admin_users`.

Do this:

- After each review session, if tributes are arriving steadily
- **The day before** the burial ceremony
- Again **on the morning** of 17 December 2026

> CSV keeps every word of every tribute, but it does **not** include the
> uploaded photographs. Download those separately — see Backup 4.

---

## Backup 2 — pg_dump (the complete method)

This captures everything in the database, including the data CSV export skips.

Install the Postgres client tools, then from a terminal:

```bash
pg_dump "postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres" \
  --no-owner --no-privileges \
  -f tributes-backup-$(date +%Y%m%d).sql
```

The password and project reference are on your Supabase **Project Settings →
API** page (the database password you set when creating the project).

For a plain data-only copy that is easy to inspect:

```bash
pg_dump "postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres" \
  --data-only --table=public.tributes \
  -f tributes-data-$(date +%Y%m%d).sql
```

**Do not commit this file to a public repository.** It contains real people's
names and private words.

---

## Backup 3 — Supabase automatic backups

Supabase keeps automatic backups on paid plans. On the free plan there is no
automatic backup, which is exactly why the CSV method above matters.

If the family is willing to pay for a month, the **Pro** plan's daily backups
are the least effort. Take them for the few weeks around the ceremony, then
downgrade again.

Check what your plan includes under **Project Settings → Backups**.

---

## Backup 4 — photographs

Photographs live in Storage, not in the database, so no amount of `pg_dump`
will capture them.

### One at a time

1. Sign in to `/admin`.
2. Open each tribute that has a photograph.
3. Click **Open full size**.
4. Save the image.

### All at once (Supabase dashboard)

1. Open **Storage**.
2. Open the `tribute-photos` bucket.
3. Select the files, then **Download**.

Photographs are not required for the printed programme — the text is what gets
typeset. Do not let a difficult photo download delay a text backup.

---

## Backup 5 — the code

If you used the Vercel or Netlify option, your code is already in a Git
repository. Make sure that repository is **private**, and that at least one
family member other than the developer has access to it, so the project can be
maintained if the original person is unavailable.

The migration files in `supabase/migrations/` are the definitive description of
the database. If the database were ever lost, those three files plus a CSV of
the tributes would rebuild everything.

---

## Recommended schedule

| When | What |
| --- | --- |
| Each week while tributes are arriving | CSV of `tributes` |
| Day before the ceremony | CSV of all four tables + photographs |
| Morning of 17 December 2026 | Final CSV, plus the finished `.docx` |
| A week after the ceremony | Full CSV + `pg_dump` + photographs, into permanent family storage |

---

## Where to keep the copies

Follow the old three-copy rule, scaled down for a family:

1. **The live Supabase project** — the working copy.
2. **A cloud folder** the family controls (Google Drive, Dropbox, OneDrive).
   Make sure at least two family members can open it.
3. **An offline copy** — a USB stick in a drawer, or a folder on a
   household computer that is not always online.

The most common failure is not a database crash. It is a single person holding
the only copy on a personal laptop. Make sure more than one named person can
reach the backup folder.

---

## Restoring

If tributes are ever missing, work in this order:

1. Check the most recent CSV first — it is the easiest to read.
2. Check Supabase **Database → Backups** for a point-in-time restore, if your
   plan has them.
3. As a last resort, reload `supabase/migrations/0001_schema.sql` to rebuild
   the tables, then re-enter the tributes from the CSV by hand.

To import a CSV back into a rebuilt table, the Supabase **Table Editor**
has a **Import data from CSV** option on each table.

---

## Deleting data you no longer want to keep

Under Nigerian data protection principles and simple family courtesy, people
who submitted a tribute can ask for it to be withdrawn.

To withdraw one:

1. Sign in to `/admin`.
2. Open the tribute.
3. Choose **Archive**.

Archiving keeps the record out of the review lists without destroying it, so
you can still honour a withdrawal request and later explain what happened.

To withdraw a photograph permanently, delete the file from the
`tribute-photos` bucket as well.
