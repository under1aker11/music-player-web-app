-- Storage Buckets Setup for Music Player
-- Run this in Supabase SQL Editor after running the main migration

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('songs', 'songs', true),
  ('covers', 'covers', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for songs bucket
DROP POLICY IF EXISTS "Anyone can view songs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload songs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own songs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own songs" ON storage.objects;

DO $$ BEGIN
  CREATE POLICY "Anyone can view songs"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'songs');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Authenticated users can upload songs"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'songs');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own songs"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'songs' AND owner = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own songs"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'songs' AND owner = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Storage policies for covers bucket
DROP POLICY IF EXISTS "Anyone can view covers" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload covers" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own covers" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own covers" ON storage.objects;

DO $$ BEGIN
  CREATE POLICY "Anyone can view covers"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'covers');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Authenticated users can upload covers"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'covers');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own covers"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'covers' AND owner = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own covers"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'covers' AND owner = auth.uid());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Add uploaded_by column to songs table to track who uploaded each song
ALTER TABLE songs ADD COLUMN IF NOT EXISTS uploaded_by uuid REFERENCES auth.users(id);

-- Update songs table policies to allow authenticated users to insert songs
-- Drop all existing policies first
DROP POLICY IF EXISTS "Anyone can view songs" ON songs;
DROP POLICY IF EXISTS "Authenticated users can upload songs" ON songs;
DROP POLICY IF EXISTS "Users can update own uploaded songs" ON songs;
DROP POLICY IF EXISTS "Users can delete own uploaded songs" ON songs;

-- Recreate policies with upload support
DO $$ BEGIN
  CREATE POLICY "Anyone can view songs"
    ON songs FOR SELECT
    TO authenticated
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Authenticated users can upload songs"
    ON songs FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = uploaded_by);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can update own uploaded songs"
    ON songs FOR UPDATE
    TO authenticated
    USING (auth.uid() = uploaded_by)
    WITH CHECK (auth.uid() = uploaded_by);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own uploaded songs"
    ON songs FOR DELETE
    TO authenticated
    USING (auth.uid() = uploaded_by);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
