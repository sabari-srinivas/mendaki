# Setup — MENDAKI × TCS AI Immersion Registration

A mobile-first registration app with a **Supabase** backend.

- **Mentors** submit their group anonymously → data lands in one central database.
- **Facilitators** sign in to view everyone and export to Excel/CSV/JSON.

All of this runs on the Supabase **free tier**.

---

## 1. Create a Supabase project

1. Go to <https://supabase.com> → sign in → **New project**.
2. Pick a name, a strong database password (you won't need it again for this app), and a region close to your event.
3. Wait ~2 minutes for it to provision.

## 2. Create the database

1. In your project: **SQL Editor → New query**.
2. Open [`supabase/schema.sql`](supabase/schema.sql) from this repo, copy **all** of it, paste, and click **Run**.
   - This creates the `registrations` + `students` tables, security rules, the anonymous submit function, and live updates.
   - The whole script is **idempotent** — safe to run again any time without errors.

## 3. Create your facilitator login

1. **Authentication → Users → Add user → Create new user**.
2. Enter the facilitator **email** and **password**. Tick **Auto Confirm User** so no email confirmation is needed.
3. (Recommended) **Authentication → Providers/Sign In → Email**: turn **OFF "Allow new users to sign up"**. You only need to *sign in* the account you just made — this stops anyone else creating one.

> Repeat step 1–2 for each facilitator who needs access.

## 4. Get your API keys

1. **Project Settings → API**.
2. Copy the **Project URL** and the **anon public** key (the publishable one — *never* the `service_role` secret).

## 5. Add the keys locally

Open [`.env.local`](.env.local) and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

Then start the app:

```bash
npm run dev
```

Open <http://localhost:3000>. The **Facilitator** tab should now show a sign-in form instead of the "not connected" notice.

## 6. Deploy to Vercel (for the event)

1. Push this repo to GitHub and import it in Vercel (or run `vercel`).
2. In the Vercel project: **Settings → Environment Variables**, add the same two `NEXT_PUBLIC_SUPABASE_*` values.
3. Deploy. Share the URL — mentors open it on their phones and register.

---

## How it works / security notes

- The **anon key is public** by design — it's safe to ship in the browser because Row-Level Security (from `schema.sql`) means anonymous users can **only submit** via the `submit_registration` function; they cannot read anyone's data.
- **Reading and deleting** registrations requires a signed-in facilitator — enforced by Postgres, not just the UI.
- Never put the **`service_role`** key in this app or in `NEXT_PUBLIC_*` vars.
- Free-tier projects **pause after ~1 week of inactivity** — just open the Supabase dashboard once before your event to wake it, or the first request will resume it.
