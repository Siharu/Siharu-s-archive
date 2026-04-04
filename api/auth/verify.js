// api/auth/verify.js — Admin password verification endpoint

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password required' });
  }

  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

  if (!adminPasswordHash) {
    console.error('ADMIN_PASSWORD_HASH not set in environment variables');
    return res.status(500).json({ error: 'Auth not configured' });
  }

  try {
    // Dynamically import bcryptjs
    const bcrypt = await import('bcryptjs');
    
    console.log('🔐 AUTH ATTEMPT');
    console.log('Password received:', password);
    console.log('Password length:', password.length);
    console.log('Hash stored:', adminPasswordHash.substring(0, 20) + '...');
    
    // Verify password against hash
    const isValid = await bcrypt.default.compare(password, adminPasswordHash);
    
    console.log('Comparison result:', isValid);

    if (!isValid) {
      console.log('❌ Password mismatch');
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Generate session token
    const sessionToken = Buffer.from(
      `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
    ).toString('base64');

    return res.status(200).json({
      success: true,
      token: sessionToken,
      expiresIn: 1800 // 30 minutes
    });
  } catch (e) {
    console.error('Auth error:', e);
    return res.status(500).json({ error: 'Authentication failed', details: e.message });
  }
}
