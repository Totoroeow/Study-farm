// config.js — connect the game to your Supabase project.
// Leave both empty to play in demo mode (saves only in this browser).
// Supabase dashboard → Project Settings → API Keys: copy the "Project URL" and the "Publishable" key.
// The publishable key is safe to put in a website: the database rules in supabase/schema.sql
// make sure each player can only see and change their own data.
// Never put the "secret" / "service_role" key here.

export const CONFIG = {
  supabaseUrl: 'https://hmuxprudxzbhhptquczy.supabase.co',
  supabaseAnonKey: 'sb_publishable_IP9IrifDUrtuZ6uxoi181Q_jNffcHUV',
};
