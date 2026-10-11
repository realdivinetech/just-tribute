# Administrator provisioning

There is **no public administrator registration** on this website. The sign-in
screen at `/admin/login` only lets people in who already have an account that
this family has explicitly authorised.

Authorisation is two separate steps, and both are required:

1. An **auth account** exists in Supabase Auth (this lets someone type an
   email and password).
2. A matching row exists in the **`admin_users`** table (this is what actually
   grants access).

Having only step 1 is not enough. If a signed-in user is not in
`admin_users`, the dashboard shows *"Not an authorised administrator"* and
shows nothing else.

---

## Provision the first administrator

### Step 1 — create the auth account

1. In Supabase, open **Authentication → Users**.
2. Click **Add user**.
3. Fill in:
   - **Email** — the administrator's real email address
   - **Password** — a strong, unique password. Generate one; do not invent it.
   - **Auto Confirm User** — turn this **on**
4. Click **Create user**.
5. Send the email and password to that person over a **private** channel
   (in person, or a one-to-one message — never a group chat).

### Step 2 — grant administrator access

1. Still in Supabase, open **SQL Editor**.
2. Open the file `supabase/promote_admin.sql` in this repository.
3. Replace `CHANGE_ME@example.com` with the email address from Step 1.
4. Paste and **Run**.

The script looks the user up by email, inserts them into `admin_users`, and
prints a confirmation row. If it prints nothing, the email does not match any
account — check for typos and confirm Step 1 completed.

### Step 3 — verify

Ask the administrator to:

1. Go to `/admin/login`.
2. Sign in.
3. Confirm they land on the **Tributes** screen and can see the empty list.

They should **not** see the "Not an authorised administrator" message.

---

## Provision additional administrators

Repeat the same two steps for each person.

For a family of this size, two or three administrators is usually enough —
enough cover if someone is unavailable during the December ceremony, without
so many that review quality drops.

Suggested roles:

- **One lead administrator** — final say on wording and ordering.
- **One or two reviewers** — read and approve tributes as they arrive.

Every administrator can do everything, including exporting the document.
Postgres has no per-administrator permissions in this setup, and adding them
would be unnecessary complexity for a family project.

---

## Remove someone's access

Access has to be revoked in **both** places.

### Immediately (blocks dashboard access)

In the SQL Editor, run:

```sql
delete from public.admin_users where user_id = (
  select id from auth.users where email = 'person@example.com'
);
```

They can still reach the sign-in screen, but the dashboard will refuse to show
anything. Do this first — it takes effect immediately.

### Afterwards (blocks sign-in entirely)

In **Authentication → Users**, find the user, open the menu, and choose
**Delete user**. Do this once you are sure they no longer need the account.

> If this person is leaving the family project rather than the family, also
> consider rotating the password of any other administrator who shared a
> device with them.

---

## Reset a forgotten password

1. Supabase → **Authentication → Users**.
2. Find the user, open the menu, choose **Reset password**.
3. A reset link is emailed. It points at the **Site URL** configured in
   `docs/SUPABASE_SETUP.md`, so make sure that is set to the real domain
   before sending one to a relative.

Alternatively the administrator can use **Forgot password** on the sign-in
screen themselves.

---

## Security reminders

- **Never** share the `service_role` key with an administrator. They do not
  need it and it would bypass every rule in this project.
- **Never** send a password in a group WhatsApp chat. If a password was
  shared in a group, treat it as compromised: reset it immediately.
- Use a **different password** for every administrator, and prefer a password
  manager.
- If an administrator's email account is compromised, their tribute dashboard
  is too. Encourage the family to protect those mailboxes with two-factor
  authentication.
- Review the `admin_users` table once before the ceremony to confirm exactly
  who still has access:

  ```sql
  select u.email, a.display_name, a.created_at
  from public.admin_users a
  join auth.users u on u.id = a.user_id
  order by a.created_at;
  ```

---

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| "Not an authorised administrator" after signing in | Step 2 was skipped, or the SQL ran against the wrong project. Re-run `promote_admin.sql`. |
| `promote_admin.sql` prints no row | The email does not match any auth user. Complete Step 1 first and check for typos. |
| "That email and password combination was not recognised" | Wrong password, or the auth account was never created. Reset the password. |
| User sees the dashboard but every list is empty | That is correct behaviour for a new project, not an error. |
