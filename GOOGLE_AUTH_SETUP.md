# Setting up Google Sign-In (Supabase)

This guide explains how to configure Google Sign-In for your Music Player Web App. Although the request mentioned Firebase, this project uses Supabase for authentication. Supabase handles Google Sign-In directly, which is cleaner than mixing Firebase and Supabase.

## Prerequisites

- A Google Cloud Platform account.
- Access to your Supabase project dashboard.

## Step 1: Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g., "Music Player Auth").
3. Select the project.

## Step 2: Configure OAuth Consent Screen

1. In the Google Cloud Console, search for "OAuth consent screen".
2. Select **External** user type and click **Create**.
3. Fill in the required fields:
   - **App name**: Music Player
   - **User support email**: Your email
   - **Developer contact information**: Your email
4. Click **Save and Continue**.
5. Skip the "Scopes" section (defaults are fine for login).
6. Skip the "Test Users" section.
7. Review and click **Back to Dashboard**.

## Step 3: Create OAuth Credentials

1. Go to **Credentials** in the left menu.
2. Click **+ CREATE CREDENTIALS** and select **OAuth client ID**.
3. Select **Web application** as the application type.
4. Name it "Supabase Auth".
5. Under **Authorized redirect URIs**, you need to add the callback URL from Supabase.
   - Go to your Supabase Dashboard -> Authentication -> Providers -> Google.
   - Copy the **Callback URL (for OAuth)** (it looks like `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Paste it into the Google Cloud Console **Authorized redirect URIs** field.
6. Click **Create**.
7. Copy the **Client ID** and **Client Secret**.

## Step 4: Configure Supabase

1. Go to your Supabase Project Dashboard.
2. Navigate to **Authentication** -> **Providers**.
3. Click on **Google**.
4. Toggle **Enable Sign in with Google**.
5. Paste the **Client ID** and **Client Secret** from the previous step.
6. Click **Save**.

## Step 5: Verify URL Configuration

1. In Supabase, go to **Authentication** -> **URL Configuration**.
2. Ensure your **Site URL** matches your local development URL (e.g., `http://localhost:5500` or `http://127.0.0.1:5500`).
3. If you deploy your app, add the exact frontend URL to **Redirect URLs**.
   - For GitHub Pages project sites, include the full project path, such as `https://under1aker11.github.io/music-player-web-app/`.
4. If you host the frontend and backend separately, the backend URL does not need to be added here. Only the frontend URL matters for auth redirects.

## Done!

The "Sign up with Google" button in the app is already configured to use Supabase's OAuth flow. The app now redirects back to the exact page URL it was opened from, so the auth callback must match that deployed URL.
