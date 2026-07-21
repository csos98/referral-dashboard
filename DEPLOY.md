# Deploying to a real URL

The easiest free option is **Vercel** (or Netlify — steps are nearly identical).

## Option A: Vercel via GitHub (recommended)

1. Create a new GitHub repo and push this project to it:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/referral-dashboard.git
   git push -u origin main
   ```
2. Go to https://vercel.com, sign in, click **Add New -> Project**, and import
   that GitHub repo.
3. Vercel will detect it's a Vite project automatically. Before deploying,
   add your environment variables under **Settings -> Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. You'll get a URL like `referral-dashboard.vercel.app`.
   You can attach a custom domain later under **Settings -> Domains**.

## Option B: Netlify drag-and-drop (no GitHub needed)

1. Build the project locally:
   ```bash
   npm install
   npm run build
   ```
   This creates a `dist/` folder.
2. Go to https://app.netlify.com/drop and drag the `dist/` folder in.
3. Netlify will give you a live URL immediately. To set your Supabase
   variables for future rebuilds, go to **Site settings -> Environment
   variables** and add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, then
   redeploy from the Netlify dashboard (drag-and-drop deploys bake the env
   vars in at build time, so rebuild after adding them).

## Access control

The site itself requires signing in (Supabase Auth) — the data is refused at
the database level to anyone not logged in, not just hidden behind a URL.
The included `index.html` also sets `noindex, nofollow` so search engines
won't list it. There's no public sign-up form; you create accounts one at a
time in Supabase under Authentication -> Users, so you control exactly who
can log in.
