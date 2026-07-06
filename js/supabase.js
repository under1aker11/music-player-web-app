// Supabase Client Module
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Get environment variables from URL parameters or use defaults for development
const urlParams = new URLSearchParams(window.location.search);
const supabaseUrl = urlParams.get('supabase_url') || 'https://oncocyylpzxxmyyomdbt.supabase.co';
const supabaseAnonKey = urlParams.get('supabase_key') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uY29jeXlscHp4eG15eW9tZGJ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzMjg5NDQsImV4cCI6MjA5ODkwNDk0NH0.oP8InZ6Sz-Y0ev3X_SPTMFvSCmi-Y9E_X2QG_05LkQE';

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Check if credentials are configured
export function isConfigured() {
    return supabaseUrl !== 'https://oncocyylpzxxmyyomdbt.supabase.co' && supabaseAnonKey !== 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uY29jeXlscHp4eG15eW9tZGJ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzMjg5NDQsImV4cCI6MjA5ODkwNDk0NH0.oP8InZ6Sz-Y0ev3X_SPTMFvSCmi-Y9E_X2QG_05LkQE';
}
