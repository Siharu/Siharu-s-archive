// api/public-config.js — Safe config for browser
// Only returns PUBLIC configuration (no secrets)

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnon = process.env.SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseAnon) {
    console.error('[public-config] Missing SUPABASE_URL or SUPABASE_ANON_KEY env vars');
    return res.status(500).json({ error: 'Config not set' });
  }

  const config = {
    supabase: {
      url: supabaseUrl,
      key: supabaseAnon,
      // also expose as 'anon' so all consumers work regardless of which key name they use
      anon: supabaseAnon,
    },
    features: {
      chatEnabled: true,
      disclaimerEnabled: true,
      tvEnabled: true,
    }
  };

  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).json(config);
}
