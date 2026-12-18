// main.js — starts the game. Picks online mode (Supabase) if config.js is filled in,
// otherwise demo mode that saves in this browser.

import { CONFIG } from './config.js';
import { applyThemeCss } from './themes.js';

applyThemeCss();
import { createLocalBackend } from './backend-local.js';
import { startUI } from './ui.js';

let backend;
if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
  const { createSupabaseBackend } = await import('./backend-supabase.js');
  backend = await createSupabaseBackend(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
} else {
  backend = createLocalBackend();
}
startUI(backend);
