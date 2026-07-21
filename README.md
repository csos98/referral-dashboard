# Referral Network Dashboard

A private tool for tracking referral partners (real estate agents, attorneys,
CPAs, financial planners, builders) by category, with referral counts and
last-contact tracking. Built with React + Vite, backed by Supabase.

## 1. Set up the database

1. Open your Supabase project's **SQL Editor**.
2. Paste the contents of `supabase.sql` and run it. This creates two tables
   (`referral_partners`, `dashboard_settings`) with row-level security that
   requires a signed-in user for any access — see the note in that file.

## 2. Create your login

This app has no public sign-up form on purpose — only accounts you create
yourself can log in.

1. In Supabase: **Authentication -> Users -> Add user**.
2. Enter your email and a password, and make sure **Auto Confirm User** is
   checked (so you don't need an email confirmation step).
3. That's the account you'll use to sign in on the deployed site.
4. To add a second person later (e.g. an assistant), repeat this step for
   them — there's no self-serve signup, so you control who gets in.

## 3. Configure environment variables

1. Copy `.env.example` to `.env.local`.
2. In Supabase: **Settings -> API**, copy the **Project URL** and the
   **anon public** key (NOT the `service_role` key) into `.env.local`.

## 4. Run locally

```bash
npm install
npm run dev
```

Visit the printed local URL (usually `http://localhost:5173`).

## 5. Deploy

See `DEPLOY.md` for step-by-step instructions to put this on a real URL.

## Logo

Click the "Logo" button in the top right of the running site to upload your
own logo file (kept under ~600KB, SVG or PNG works well). It's saved to your
Supabase project so it persists across devices. This project does not ship
with any third-party company logo baked in — add your own copy of it here.
