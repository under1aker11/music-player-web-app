-- Database Verification Script
-- Run this in Supabase SQL Editor to verify your database setup

-- Check if all required tables exist
DO $$ 
DECLARE
    missing_tables text[] := ARRAY[]::text[];
BEGIN
    -- Check songs table
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'songs') THEN
        missing_tables := array_append(missing_tables, 'songs');
    END IF;
    
    -- Check playlists table
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'playlists') THEN
        missing_tables := array_append(missing_tables, 'playlists');
    END IF;
    
    -- Check playlist_songs table
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'playlist_songs') THEN
        missing_tables := array_append(missing_tables, 'playlist_songs');
    END IF;
    
    -- Check user_library table
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'user_library') THEN
        missing_tables := array_append(missing_tables, 'user_library');
    END IF;
    
    -- Report results
    IF array_length(missing_tables, 1) > 0 THEN
        RAISE NOTICE '❌ MISSING TABLES: %', array_to_string(missing_tables, ', ');
        RAISE NOTICE 'Run the migration SQL from: supabase/migrations/20251103193641_create_music_player_schema.sql';
    ELSE
        RAISE NOTICE '✅ All required tables exist';
    END IF;
END $$;

-- Check RLS status
SELECT 
    tablename,
    CASE 
        WHEN rowsecurity THEN '✅ Enabled'
        ELSE '❌ Disabled'
    END as rls_status
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
WHERE schemaname = 'public' 
    AND tablename IN ('songs', 'playlists', 'playlist_songs', 'user_library')
ORDER BY tablename;

-- Check RLS policies for playlists table
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd as operation,
    CASE 
        WHEN roles @> ARRAY['authenticated'::name] THEN '✅ authenticated'
        ELSE '⚠️ ' || array_to_string(roles, ', ')
    END as roles
FROM pg_policies
WHERE tablename IN ('songs', 'playlists', 'playlist_songs', 'user_library')
ORDER BY tablename, cmd;

-- Test sample data in songs
SELECT 
    'songs' as table_name,
    COUNT(*) as record_count,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Has data'
        ELSE '⚠️ Empty (add some songs to test)'
    END as status
FROM songs

UNION ALL

-- Show current user info
SELECT 
    'current_user' as table_name,
    0 as record_count,
    '👤 ' || auth.uid()::text as status
FROM (SELECT auth.uid()) sub;

-- Instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '================================================';
    RAISE NOTICE 'DATABASE VERIFICATION COMPLETE';
    RAISE NOTICE '================================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Check the results above:';
    RAISE NOTICE '1. All tables should exist';
    RAISE NOTICE '2. RLS should be enabled for all tables';
    RAISE NOTICE '3. Policies should exist for each operation';
    RAISE NOTICE '4. Songs table should have some test data';
    RAISE NOTICE '';
    RAISE NOTICE 'If anything is missing, run the migration SQL first:';
    RAISE NOTICE 'supabase/migrations/20251103193641_create_music_player_schema.sql';
    RAISE NOTICE '';
END $$;
