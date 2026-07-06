# Troubleshooting Guide

## "Failed to create playlist" Error

This error typically occurs when there's an issue with the database setup or permissions. Follow these steps:

### Step 1: Check Database Migration

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Open and run the migration file: `supabase/migrations/20251103193641_create_music_player_schema.sql`
4. Make sure you see "Success" message

### Step 2: Verify RLS Policies

1. In Supabase Dashboard, go to **Authentication** → **Policies**
2. Find the `playlists` table
3. You should see these policies:
   - ✅ `Users can view own playlists` (SELECT)
   - ✅ `Users can create own playlists` (INSERT)
   - ✅ `Users can update own playlists` (UPDATE)
   - ✅ `Users can delete own playlists` (DELETE)

If any are missing, the migration didn't run correctly.

### Step 3: Check Browser Console

1. Open your app
2. Press **F12** to open Developer Tools
3. Go to the **Console** tab
4. Log in to your account
5. Look for these messages:
   - ✅ `Songs table accessible`
   - ✅ `Playlists table accessible`
   - ✅ `Playlist insert permission verified`

If you see ⚠️ warnings, the console will tell you what's wrong.

### Step 4: Test Manually in Supabase

1. Go to Supabase Dashboard → **Table Editor**
2. Select the `playlists` table
3. Try to insert a test row manually:
   ```
   user_id: [your user ID]
   name: Test Playlist
   description: Test
   cover_url: https://via.placeholder.com/232
   ```
4. If this fails, you have a database permission issue

## Common Issues

### Issue: "Cannot access playlists table"

**Cause**: RLS policies not set up correctly

**Fix**:
```sql
-- Run this in SQL Editor
ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create own playlists"
  ON playlists FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
```

### Issue: All songs/playlists show as empty

**Cause**: No data in the database

**Fix**: Add some test data
```sql
-- Add a test song
INSERT INTO songs (title, artist, album, duration, audio_url, cover_url)
VALUES (
  'Test Song',
  'Test Artist',
  'Test Album',
  180,
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://via.placeholder.com/300'
);
```

### Issue: "User is not logged in" 

**Cause**: Authentication session expired

**Fix**: Log out and log back in

### Issue: Upload fails with storage error

**Cause**: Storage buckets not created or policies not configured

**Fix**: Run the storage setup migration
```sql
-- Run this in SQL Editor: supabase/migrations/20251202_add_upload_feature.sql
-- Or manually create buckets in Storage section of Supabase Dashboard
```

### Issue: Uploaded songs not appearing

**Cause**: Songs table doesn't have uploaded_by column or RLS policies are too restrictive

**Fix**: Make sure the upload migration has been run and policies allow INSERT for authenticated users

### Issue: YouTube import fails after hosting

**Cause**: The frontend is still pointing at `localhost` or an old backend URL.

**Fix**:
1. Open the deployed frontend with your hosted backend URL once, for example:
   ```text
   https://your-app.example.com/?api_base_url=https://your-backend.example.com
   ```
2. Confirm the backend service is reachable in a browser.
3. Make sure the backend host has `ffmpeg` available.
4. If the URL changed, clear the browser storage for the site and load the app again with the new `api_base_url` value.

### Issue: Download service works locally but not on the host

**Cause**: The backend host may not be using the `PORT` environment variable or may not have installed dependencies.

**Fix**:
1. Confirm the host runs `gunicorn server:app` or `python server.py`.
2. Confirm `requirements.txt` is installed.
3. Confirm the host allows outbound network access and supports `yt-dlp`.

### Issue: Changes not taking effect

**Cause**: Browser cache

**Fix**: Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)

## Getting Your User ID

If you need to check your user ID for debugging:

1. Open browser console (F12)
2. Log in to the app
3. Type this in the console:
   ```javascript
   supabase.auth.getUser().then(({data}) => console.log('User ID:', data.user.id))
   ```

## Verify Database Setup Script

Run this query in Supabase SQL Editor to check your setup:

```sql
-- Check if tables exist
SELECT tablename, 
       CASE WHEN rowsecurity THEN '✅ RLS Enabled' ELSE '❌ RLS Disabled' END
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
WHERE schemaname = 'public' 
  AND tablename IN ('songs', 'playlists', 'playlist_songs', 'user_library')
ORDER BY tablename;
```

## Still Having Issues?

1. Double-check your Supabase URL and anon key in `js/supabase.js`
2. Make sure you're using the correct Supabase project
3. Verify your account has been confirmed (check email)
4. Try creating a new test user
5. Check the Network tab in DevTools for failed requests
6. Review full error stack trace in browser console
7. If YouTube import fails, verify the deployed backend URL and re-open the site with `api_base_url`

## Contact Support

If you've tried everything above and still have issues, please provide:
- Browser console errors (full text)
- Network tab showing failed requests
- Supabase project ID
- Steps to reproduce the issue
