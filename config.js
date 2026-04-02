// ═══════════════════════════════════════════════════════════════
// CONFIGURATION FILE - SENSITIVE CREDENTIALS
// ═══════════════════════════════════════════════════════════════
// This file contains all API keys and secrets
// Keep this file PRIVATE and NEVER commit to public repositories
// ═══════════════════════════════════════════════════════════════

window.CONFIG = {
  // Supabase Configuration
  supabase: {
    url: 'https://srxppxenkasomlrgyavr.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyeHBweGVua2Fzb21scmd5YXZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2ODAyMTYsImV4cCI6MjA5MDI1NjIxNn0.fRW8MHGEWb4E3XIp-zX3Hxgi2IFZ6H10YQKD8DrXgWQ'
  },

  // Admin Credentials (reference only - add to admin.js)
  admin: {
    panel_password: 'thisworldisnotmineiwanttogetgetoutoutnownow738389hre4l45p6p4m44m4m',
    chapters_user: 'theMainauthor345',
    chapters_password: 'illgetoutofthisworld275745397',
    exception_codes: [
      { user: 'Siharu847', pass: 'iwishiwasthere555' },
      { user: 'Kat242424', pass: 'godlovesyou1111' },
      { user: 'whatsyourbirthday', pass: '12345678910' }
    ]
  },

  // API Keys (if using external services)
  api: {
    // Add Gemini, Groq, etc. keys here
  }
};

// Initialize global config
window.SB_URL = window.CONFIG.supabase.url;
window.SB_KEY = window.CONFIG.supabase.key;

// Also set aliases for chat.js compatibility
window.SUPABASE_URL = window.CONFIG.supabase.url;
window.SUPABASE_ANON = window.CONFIG.supabase.key;
