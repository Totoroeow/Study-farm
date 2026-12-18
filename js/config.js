// config.js — connect the game to your Supabase project.
// Leave both empty to play in demo mode (saves only in this browser).
// Supabase dashboard → Project Settings → API: copy "Project URL" and the "anon public" key.
// The anon key is safe to put in a website: the database rules in supabase/schema.sql
// make sure each player can only see and change their own data.

export const CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
};
