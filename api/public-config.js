// api/public-config.js — Safe config for browser
// Only returns PUBLIC configuration (no secrets)

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});

  // Only return non-sensitive config
  const config = {
    supabase: {
      url: process.env.SUPABASE_URL || '',
      key: process.env.SUPABASE_ANON_KEY || ''
    },
    features: {
      chatEnabled: true,
      disclaimerEnabled: true,
      tvEnabled: true
    }
  };

  res.headers = { 'Cache-Control': 'public, max-age=3600' };
  return res.status(200).json(config);
}
