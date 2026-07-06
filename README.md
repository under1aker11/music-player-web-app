# Music Player Web App

A modern music player web application built with vanilla HTML, CSS, and JavaScript, powered by Supabase.

For free hosting with full functionality, see [FREE_HOSTING_GUIDE.md](FREE_HOSTING_GUIDE.md).

## Features

- 🎵 Browse and play music
- 🔍 Search for songs, artists, and albums
- ❤️ Like/unlike songs
- 📚 Create and manage playlists
- 🔐 User authentication (sign up/sign in)
- 📤 Upload your own music (MP3, FLAC, WAV)
- 🎨 Modern, responsive UI design
- 🎧 Full-featured audio player with playback controls

## Technologies

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend**: Supabase (PostgreSQL database, authentication)
- **Backend**: Supabase for app data, plus a small Python download service for YouTube imports
- **Icons**: Lucide Icons
- **Audio**: HTML5 Audio API

## Setup Instructions

### Prerequisites

- A Supabase account (create one at [supabase.com](https://supabase.com))
- Python 3 (for local development server)

For full free hosting, you will also need a free static host and a free Python web host for the YouTube import service. See [FREE_HOSTING_GUIDE.md](FREE_HOSTING_GUIDE.md).

### Configuration

1. **Set up Supabase**:
   - Create a new Supabase project
   - Run the main migration SQL: `supabase/migrations/20251103193641_create_music_player_schema.sql`
   - Run the storage setup SQL: `supabase/migrations/20251202_add_upload_feature.sql`
   - Get your Supabase URL and anon key from Project Settings > API

2. **Configure the app**:
   - Open `js/supabase.js`
   - Replace `YOUR_SUPABASE_URL` with your Supabase project URL
   - Replace `YOUR_SUPABASE_ANON_KEY` with your Supabase anon key
   - If you deploy the app, set the backend URL using the `api_base_url` query parameter once, such as `?api_base_url=https://your-backend.example.com`

### Running the App

You can run the app using Python's built-in HTTP server:

```bash
# Start the development server
npm run dev
# or
python -m http.server 8000
```

Then open your browser and navigate to `http://localhost:8000`

### Alternative: Use a different server

If you prefer using a different server:

```bash
# Using Node.js http-server
npx http-server

# Using PHP
php -S localhost:8000

# Using VS Code Live Server extension
# Right-click on index.html and select "Open with Live Server"
```

### Free Hosting With Full Functionality

If you want the app online with YouTube import, use two free services:

1. Host the frontend as a static site.
2. Host `server.py` as a separate Python web service.
3. Deploy the frontend once with `?api_base_url=https://your-backend.example.com` so the app remembers the backend URL.
4. Update Supabase Auth redirect URLs to include your production frontend URL.

See [FREE_HOSTING_GUIDE.md](FREE_HOSTING_GUIDE.md) for the full step-by-step process.

## Project Structure

```
Music Player Web App/
├── index.html           # Main HTML file
├── styles.css           # All application styles
├── js/
│   ├── app.js          # Main application logic
│   └── supabase.js     # Supabase client configuration
├── supabase/
│   └── migrations/     # Database schema
├── package.json        # Project metadata and scripts
└── README.md          # This file
```

## Features Overview

### Authentication
- Sign up with email and password
- Sign in to existing account
- Secure session management
- Sign out functionality

### Music Player
- Play/pause controls
- Next/previous track navigation
- Seek bar for timeline control
- Volume control with mute toggle
- Current time and duration display
- Queue management

### Music Library
- Browse all available songs
- View song details (title, artist, album, duration)
- Play songs with one click
- Like/unlike songs
- View liked songs collection

### Search
- Real-time search across songs, artists, and albums
- Instant results as you type
- Play songs directly from search results

### Playlists
- Create custom playlists
- Add descriptions and cover images
- View playlist details
- Manage multiple playlists

### Upload Music
- Upload your own music files (MP3, FLAC, WAV)
- Automatic duration detection
- Optional cover image upload
- Drag-and-drop support
- Real-time upload progress tracking
- Files stored securely in Supabase Storage
- **See [UPLOAD_GUIDE.md](UPLOAD_GUIDE.md) for detailed setup instructions**

## Database Schema

The app uses the following main tables:
- `songs` - Store song information (title, artist, album, audio URL, cover image, uploaded_by, etc.)
- `playlists` - User-created playlists
- `playlist_songs` - Songs within playlists
- `user_library` - User's liked songs

Storage buckets:
- `songs` - Audio files (MP3, FLAC, WAV)
- `covers` - Cover images (JPG, PNG, WEBP)

See `supabase/migrations/` for the complete schema.

## Browser Compatibility

This app works in all modern browsers that support:
- ES6+ JavaScript modules
- HTML5 Audio API
- CSS Grid and Flexbox
- Fetch API

Recommended browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Development Notes

- The app uses ES6 modules, so it must be served over HTTP (not `file://`)
- Supabase credentials are loaded from `js/supabase.js`
- The YouTube import feature needs a separate backend service; it cannot run from a pure static host by itself
- Icons are loaded from Lucide CDN
- No build step required - pure vanilla JavaScript

## Troubleshooting

### "Failed to create playlist" Error

If you encounter this error, **see [TROUBLESHOOTING.md](TROUBLESHOOTING.md)** for a detailed step-by-step guide.

Quick checks:

1. **Database Schema**: Ensure the migration SQL has been run in your Supabase project
   - Go to Supabase Dashboard → SQL Editor
   - Run the SQL from `supabase/migrations/20251103193641_create_music_player_schema.sql`

2. **Row Level Security (RLS)**: Verify RLS policies are correctly set up
   - Go to Supabase Dashboard → Authentication → Policies
   - The `playlists` table should have policies allowing authenticated users to INSERT, SELECT, UPDATE, and DELETE their own playlists

3. **User Authentication**: Make sure you're logged in
   - Check the browser console for authentication errors
   - Try logging out and back in

4. **Browser Console**: Check for detailed error messages
   - Open Developer Tools (F12)
   - Look for Supabase errors in the Console tab
   - The app will test database connectivity on login and show warnings

### Common Issues

**Problem**: Songs not loading
- **Solution**: Check if the `songs` table exists and has data. The RLS policy should allow all authenticated users to SELECT from songs.

**Problem**: "Error loading app" on startup
- **Solution**: Verify your Supabase URL and anon key in `js/supabase.js`. Make sure they're from the correct project.

**Problem**: YouTube import fails after deployment
- **Solution**: Open the deployed frontend with `?api_base_url=https://your-backend.example.com` so the app points to your hosted Python service. Make sure the backend service is running and publicly reachable.

**Problem**: Liked songs not saving
- **Solution**: Ensure the `user_library` table exists with proper RLS policies allowing authenticated users to INSERT and DELETE their own records.

### Testing Database Setup

After logging in, open the browser console (F12). The app automatically runs connectivity tests and will show:
- ✅ Green checkmarks for successful table access
- ⚠️ Warnings for permission issues
- Detailed error messages if something is wrong

### Need Help?

If you're still having issues:
1. Check all SQL migration files have been run
2. Verify your user exists in Supabase Authentication
3. Review the RLS policies in the Supabase Dashboard
4. Check the browser console for detailed error logs

## License

This project is open source and available under the MIT License.
