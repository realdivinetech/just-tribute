# Deployment

This is a static site. After `npm run build` the `dist/` folder contains
everything the browser needs, and it can be hosted anywhere that serves static
files over HTTPS.

**HTTPS is required.** Supabase Auth and Storage both refuse to work from an
insecure origin, so a site served over plain HTTP will let people load the
homepage but will fail the moment someone signs in or uploads a photograph.

---

## Before you publish

Work through this list first. Each item has caused real problems for family
websites before.

- [ ] All three migrations have been run (`docs/SUPABASE_SETUP.md`).
- [ ] At least one administrator is provisioned
      (`docs/ADMIN_PROVISIONING.md`).
- [ ] `.env` contains the real project URL and anon key, **not** the
      placeholders.
- [ ] `npm run build` completes with no errors.
- [ ] You have opened `npm run preview` and tested the **submission form**
      end to end, including the photograph upload.
- [ ] You have signed in at `/admin/login` and confirmed you can see the test
      tribute you just submitted.
- [ ] You have generated a Word document from **Programme export** and opened
      it to confirm the layout looks right.
- [ ] **Authentication → Site URL** in Supabase has been set to the final
      domain.

---

## Build

```bash
npm run build
```

This typechecks, then writes the production bundle into `dist/`. Preview it
locally before uploading:

```bash
npm run preview
```

Open the printed URL (usually `http://localhost:4173`) and test again.

---

## Option A — Vercel (recommended)

Vercel handles HTTPS, custom domains and deployment previews for free.

1. Push the project to a private GitHub repository.
2. At <https://vercel.com>, **Add New → Project** and import that repository.
3. Vercel detects Vite automatically. The settings are already correct:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
4. Under **Environment Variables**, add exactly:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy.
6. Back in Supabase, set **Authentication → Site URL** to the Vercel URL, and
   add it to **Redirect URLs**.
7. If you want a custom domain, add it under **Domains** in Vercel, then update
   the Supabase Site URL to match.

Keep the GitHub repository **private**. It contains no secrets, but a private
repo means one fewer thing to worry about.

---

## Option B — Netlify

1. Drag the `dist/` folder onto <https://app.netlify.com/drop> for a quick
   test, or connect a Git repository for automatic deploys.
2. Build command: `npm run build`. Publish directory: `dist`.
3. Add the same two environment variables.
4. Add a `_redirects` file to `public/` so unknown paths do not 404:

   ```
   /*    /index.html   200
   ```

   This keeps the router working if someone deep-links to `/admin/tributes`.
5. Update the Supabase Site URL to the Netlify domain.

> Vercel and Cloudflare Pages apply SPA fallbacks automatically. Netlify does
> not, which is why the `_redirects` file is needed there.

---

## Option C — Cloudflare Pages

1. Create the project, point it at your repository.
2. Build command `npm run build`, output `dist`.
3. Add the environment variables.
4. Save. Cloudflare handles the SPA fallback for you.
5. Update the Supabase Site URL.

---

## Sharing the link

Once live, share the link only with people who should be submitting tributes:

- Family members
- Close friends
- Church members and community groups
- Colleagues, if the family wishes

**An unlisted link is not security.** Anyone who receives the link can submit
a tribute, and anyone who forwards it can pass it on. That is fine for what
this site is, but it is worth saying out loud:

- Do not post the link publicly on social media or a broadcast channel.
- Prefer sending it one-to-one, or to a closed group you admin.
- If it does leak, nothing is exposed except the announcement — the database
  is protected by Row Level Security, not by the link being secret.

---

## After the ceremony

The site can stay up indefinitely; hosting a static site costs nothing on the
tiers above. Two things to decide:

- **Keep it up** as a quiet family keepsake. Nothing will change on its own.
- **Take it down** by deleting the deployment. Export everything first —
  see `docs/BACKUP.md`.

If you take it down but want to keep the data, keep the Supabase project alive
and merely export it. The free tier holds far more tributes than a family will
ever write.

---

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Site loads, submissions fail with a network error | The environment variables are missing or are the `.env.example` placeholders. Re-add them and redeploy. |
| Sign-in redirects back to the login screen | **Site URL** in Supabase does not match the deployed domain. |
| Photograph upload fails | Usually an HTTPS problem, or the image is over 5MB. Check the browser console for the exact storage error. |
| White screen on a hard refresh at `/admin/...` | Missing SPA fallback. Add `_redirects` (Netlify) or confirm the framework preset. |
| Build fails on `tsc` | A type error was introduced. Run `npm run typecheck` locally and fix it before deploying. |
