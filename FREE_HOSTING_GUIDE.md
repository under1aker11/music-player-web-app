# Free Hosting Guide

This project can be hosted for free, but the YouTube import feature needs a separate backend service. A static host can serve the frontend, while the Python download server runs on a free web host.

## Architecture

- Frontend: static files from this repo (`index.html`, `styles.css`, `js/`)
- Auth and database: Supabase free tier
- YouTube import: `server.py` on a separate free Python host

## What You Need

- A free Supabase project
- A free static host for the frontend, such as GitHub Pages, Netlify, or Cloudflare Pages
- A free Python host for `server.py` that supports long-running web apps and `ffmpeg`

## Step 1: Set Up Supabase

1. Create a new project in Supabase.
2. Run `supabase/migrations/20251103193641_create_music_player_schema.sql`.
3. Run `supabase/migrations/20251202_add_upload_feature.sql`.
4. Run `supabase/migrations/20251203_enforce_user_privacy.sql`.
5. Copy your Supabase URL and anon key from Project Settings > API.
6. Update `js/supabase.js` with your new Supabase URL and anon key.

## Step 2: Deploy the Backend

1. Push this repo to a GitHub repository.
2. Create a new free Python web service on your host of choice.
3. Set the start command to `gunicorn server:app`.
4. Make sure the host installs the Python dependencies from `requirements.txt`.
5. Install `ffmpeg` on the host if the platform requires it separately.
6. Deploy the backend and copy its public URL, for example `https://your-backend.example.com`.

If your platform does not support `gunicorn`, use `python server.py` instead. The server now respects the `PORT` environment variable.

## Step 3: Deploy the Frontend

1. Deploy the repo root as a static site.
2. Point the deploy root at the project folder that contains `index.html`.
3. Use the frontend URL from your host, for example `https://your-app.example.com`.

## Step 4: Connect the Frontend to the Backend

The app now reads the download API base URL from:

1. The `api_base_url` query parameter.
2. A saved browser setting in localStorage.
3. A local development fallback of `http://127.0.0.1:5001`.

For auth redirects, the app uses the current page URL by default and can also remember an explicit site URL from the `site_url` query parameter.

Open your deployed frontend once with the backend URL in the query string:

```text
https://your-app.example.com/?api_base_url=https://your-backend.example.com
```

If you need to force the auth redirect to a specific deployed frontend URL, open it once with both parameters:

```text
https://your-app.example.com/?api_base_url=https://your-backend.example.com&site_url=https://your-app.example.com
```

After that first visit, the app stores the backend URL locally and future visits use the saved value automatically.

## Step 5: Configure Supabase Auth

1. Open Supabase Dashboard > Authentication > URL Configuration.
2. Set Site URL to your deployed frontend URL.
3. Add your deployed frontend URL to Redirect URLs.
	- If you deploy on GitHub Pages, use the exact project URL, such as `https://under1aker11.github.io/music-player-web-app/`, not just the `github.io` root.
4. If you use Google sign-in, also add the deployed frontend URL as an allowed redirect in your Google OAuth setup if needed by your provider configuration.

## Step 6: Verify the Full App

1. Open the deployed frontend.
2. Sign up or sign in.
3. Load songs from Supabase.
4. Upload a track to confirm storage works.
5. Test the YouTube import feature with a public URL.

## Notes

- The frontend can be hosted on any free static host.
- The backend must be publicly reachable; it cannot stay on `localhost` after deployment.
- If the backend host sleeps, the first YouTube import may be slower while it wakes up.
- If the backend URL changes, reopen the site with the `api_base_url` query parameter again.