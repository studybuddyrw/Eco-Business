# Deploying Kora Business (Eco Business)

This app is a **static React/Vite bundle** plus a **hosted Supabase backend**.
There is no server of your own to run, so deployment = publishing `dist/` and
pointing the environment at Supabase.

Total cost: **$0** (Vercel Hobby + Supabase Free). The `.rw` domain is bought
separately from a registrar — that is a purchase only you make.

---

## 1. One-time Supabase setup (do this first)

Open your Supabase project → **SQL Editor** → paste and run `supabase-schema.sql`
once. It creates every table, RLS policies, the `handle_new_user` trigger, the
`business-logos` storage bucket and its policies.

Then:

1. **Authentication → URL Configuration**
   - **Site URL** → your production URL (e.g. `https://your-app.vercel.app`,
     updated again after the custom domain is attached)
   - **Redirect URLs** → add the same URL, plus `http://localhost:3000` for
     local work
   - Without this, the email-verification link cannot return to your app.
2. **Authentication → Email → Confirm email** → ON (signup shows the
   "check your inbox" flow; the verification link signs the user in).
3. **Project Settings → API** → copy the **Project URL** and the
   **publishable (anon) key** — you will need them in step 2 below.

> If you skip step 1, the app still works but every database-backed screen
> shows an honest "tables are not set up yet" state.

---

## 2. Deploy to Vercel

1. Push this repository to GitHub (already done: `github.com/studybuddyrw/Eco-Business`).
2. Go to <https://vercel.com/new> → **Import** the `Eco-Business` repository.
   Framework preset: **Vite** (auto-detected).
3. In **Environment Variables**, add exactly:
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | your Supabase Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | your Supabase publishable/anon key |
   | `VITE_APP_NAME` | `Kora Business` (optional) |
   | `VITE_APP_URL` | the production URL (optional) |
4. **Deploy**. Build command and output directory come from `vercel.json`
   (`npm run build` → `dist`).
5. `vercel.json` contains an SPA rewrite (`/(.*) → /index.html`) so deep links
   and page refreshes work — do not remove it.

`VITE_*` variables are baked into the bundle at build time. They are **public
by design**: the Supabase publishable key only works because Row Level Security
guards the data. No password, service-role key or secret may ever be added to
these — service-role keys must stay in server-side code only (there is none
here).

### What must work after deploying (test checklist)

- [ ] `/` loads, no console errors
- [ ] `/register` → create account → **"Check your inbox"** screen appears
- [ ] Click the verification link in the email → lands signed in
- [ ] Onboarding → **Get Started** → lands on `/dashboard` (or `/starter`)
- [ ] Refresh on `/dashboard` and on `/find` — no 404 (SPA rewrite works)
- [ ] `/find` list + map render (tiles load, attribution visible)
- [ ] `/voice` shows honest browser-support state
- [ ] Business logo upload stores a file in Supabase Storage
- [ ] Language switcher changes EN / FR / RW and survives reload

---

## 3. Connect the `.rw` domain

1. **Buy the domain yourself** at a Rwandan registrar (RICTL-accredited
   registrars, e.g. GoNet Rwanda, RICTL, or your usual registrar).
2. In Vercel: **Project → Settings → Domains → Add** → enter your domain.
3. Vercel then displays the **exact DNS records to create** — copy the values
   verbatim from that screen into your registrar's DNS panel. Records are
   host-generated; never use values from a tutorial. You will typically see:
   - an **A record** for the bare domain (points at the host's IP), and/or
   - a **CNAME record** for `www` (points at the host's hostname), and
   - sometimes a **TXT record** for domain verification.
   Which of these Vercel gives you, and the values, come from Vercel — I do not
   guess them.
4. Wait for propagation (minutes up to 48 h). Vercel shows status live.
5. **After it resolves:** set the final URL as Supabase **Site URL** and add
   `https://yourdomain.rw` + `https://www.yourdomain.rw` to **Redirect URLs**,
   then redeploy so the bundle picks up `VITE_APP_URL`.

---

## 4. Local commands

```bash
npm install
npm run dev        # dev server on :3000
npm run build      # tsc -b && vite build  →  dist/
npm run preview    # serve dist/ locally
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```

> **Windows note:** some antivirus products block
> `node_modules/@esbuild/win32-x64/esbuild.exe`, which makes `npm run build`
> fail locally with `spawn UNKNOWN`. This is a local-only issue — Vercel builds
> on Linux and is unaffected. `build-check.mjs` (transpile-only harness) is the
> local fallback used during development.

## 5. Repository hygiene

- `.env` is gitignored and must stay that way — only `.env.example` is tracked.
- Never commit `node_modules/`, `dist/`, `dist-check/`.
- Third-party component licenses: see `THIRD_PARTY_NOTICES.md`.
