# Upload Feature Setup Guide

## Prerequisites

Before using the upload feature, you need to set up Supabase Storage buckets and policies.

Upload is handled entirely by Supabase, so it works the same way on localhost and after deployment as long as your Supabase project URL and anon key are correct.

## Step-by-Step Setup

### 1. Run the Storage Migration

Go to your Supabase Dashboard → SQL Editor and run the SQL from:
`supabase/migrations/20251202_add_upload_feature.sql`

This will:
- ✅ Create `songs` storage bucket for audio files
- ✅ Create `covers` storage bucket for cover images
- ✅ Set up RLS policies for storage access
- ✅ Add `uploaded_by` column to songs table
- ✅ Update songs table policies to allow uploads

### 2. Verify Storage Buckets

1. Go to **Storage** in Supabase Dashboard
2. You should see two buckets:
   - `songs` (public)
   - `covers` (public)

### 3. Check Storage Policies

In each bucket, verify these policies exist:
- `Anyone can view [bucket]` (SELECT)
- `Authenticated users can upload [bucket]` (INSERT)
- `Users can update own [bucket]` (UPDATE)
- `Users can delete own [bucket]` (DELETE)

## Using the Upload Feature

### Upload Process

1. **Click "Upload Music"** in the sidebar
2. **Select audio file**:
   - Click the upload area or drag & drop
   - Supported: MP3, FLAC, WAV
   - Max size: 50MB
   - Duration is auto-detected

3. **Add cover image** (optional):
   - Click the cover upload area
   - Supported: JPG, PNG, WEBP
   - Max size: 5MB
   - Preview shown before upload

4. **Fill in song details**:
   - Title (required) - auto-filled from filename
   - Artist (required)
   - Album (optional)
   - Duration (auto-detected, read-only)

5. **Click "Upload Song"**
   - Progress bar shows upload status
   - Success message when complete
   - Song appears in home view immediately

### File Naming

Files are automatically renamed on upload to prevent conflicts:
```
timestamp_sanitized_filename.ext
Example: 1733184000_My_Song.mp3
```

### Storage Locations

- Audio files: `https://[project].supabase.co/storage/v1/object/public/songs/[filename]`
- Cover images: `https://[project].supabase.co/storage/v1/object/public/covers/[filename]`

## Supported Formats

### Audio Files
- **MP3** (.mp3) - Most common, widely supported
- **FLAC** (.flac) - Lossless audio, high quality
- **WAV** (.wav) - Uncompressed audio

### Cover Images
- **JPG/JPEG** (.jpg, .jpeg) - Standard image format
- **PNG** (.png) - Supports transparency
- **WEBP** (.webp) - Modern, efficient format

## Troubleshooting

### "Failed to upload song: permission denied"

**Solution**: Make sure storage policies are created. Run the migration SQL again.

### "File is too large"

**Solution**: 
- Audio files: Max 50MB (compress if needed)
- Cover images: Max 5MB (resize if needed)

### "Invalid file type"

**Solution**: Check file extension matches content. Some files may have incorrect extensions.

### Duration shows as 0

**Solution**: The browser couldn't read the audio metadata. Manually enter the duration in seconds.

### Uploaded song doesn't play

**Solution**: 
1. Check the audio file is valid (try playing locally)
2. Verify the file uploaded successfully in Storage bucket
3. Check browser console for errors

## Storage Limits

Supabase free tier includes:
- 1GB storage
- 2GB bandwidth per month

Monitor your usage in Supabase Dashboard → Settings → Usage

## Best Practices

1. **Compress audio** before uploading (use 128-320kbps MP3)
2. **Optimize images** (max 1000x1000px recommended)
3. **Use descriptive filenames** (helps with debugging)
4. **Test with small files first** (verify setup works)
5. **Keep backups** of original files

## Security Notes

- ✅ Only authenticated users can upload
- ✅ Users can only delete their own uploads
- ✅ Files are stored in public buckets (anyone can access URLs)
- ✅ Filenames are sanitized to prevent injection attacks
- ⚠️ Don't upload copyrighted material without permission

## Example Upload Flow

```javascript
// 1. User selects file
const file = document.getElementById('audio-file').files[0];

// 2. File is uploaded to Supabase Storage
const { data } = await supabase.storage
  .from('songs')
  .upload(filename, file);

// 3. Public URL is generated
const { publicUrl } = supabase.storage
  .from('songs')
  .getPublicUrl(filename);

// 4. Song entry is created in database
await supabase.from('songs').insert({
  title: 'My Song',
  artist: 'Artist Name',
  audio_url: publicUrl,
  uploaded_by: user.id
});
```

## Need Help?

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for more help with common issues.
