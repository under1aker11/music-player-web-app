-- Update RLS policies for songs table to enforce user privacy
-- Only allow users to see songs they uploaded

-- Drop the existing permissive policy
DROP POLICY IF EXISTS "Anyone can view songs" ON songs;

-- Create a new restrictive policy
DO $$ BEGIN
  CREATE POLICY "Users can only view own songs"
    ON songs FOR SELECT
    TO authenticated
    USING (auth.uid() = uploaded_by);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
