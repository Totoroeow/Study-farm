// main.js — starts the game. Picks online mode (Supabase) if config.js is filled in,
// otherwise demo mode that saves in this browser.

import { CONFIG } from './config.js';
import { applyThemeCss } from './themes.js';

applyThemeCss();
import { createLocalBackend } from './backend-local.js';
import { startUI } from './ui.js';

// The loading screen (index.html) stays for at least a moment so the logo can be seen,
// then fades away once the game is ready, or if something went wrong, so it never gets stuck.
const SPLASH_MIN_MS = 1200;
const hideSplash = () => {
  const el = document.getElementById('splash'); if (!el) return;
  setTimeout(() => {
    el.classList.add('done');
    setTimeout(() => el.remove(), 600);
  }, Math.max(0, SPLASH_MIN_MS - performance.now()));
};

try {
  let backend;
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
    const { createSupabaseBackend } = await import('./backend-supabase.js');
    backend = await createSupabaseBackend(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
  } else {
    backend = createLocalBackend();
  }
  await startUI(backend);
} finally {
  hideSplash();
}
