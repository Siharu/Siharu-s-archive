// api/auth/verify.js — Admin password verification endpoint

import jwt from 'jsonwebtoken';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password required' });
  }

  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
  const jwtSecret = process.env.JWT_SECRET || adminPasswordHash;

  if (!adminPasswordHash) {
    console.error('ADMIN_PASSWORD_HASH not set in environment variables');
    return res.status(500).json({ error: 'Auth not configured' });
  }

  try {
    // Dynamically import bcryptjs
    const bcrypt = await import('bcryptjs');
    
    // Verify password against hash
    const isValid = await bcrypt.default.compare(password, adminPasswordHash);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Generate JWT token (valid for 30 minutes)
    const token = jwt.sign(
      { admin: true, iat: Math.floor(Date.now() / 1000) },
      jwtSecret,
      { expiresIn: '30m' }
    );

    return res.status(200).json({
      success: true,
      token: token,
      expiresIn: 1800 // 30 minutes in seconds
    });
  } catch (e) {
    console.error('Auth error:', e);
    return res.status(500).json({ error: 'Authentication failed', details: e.message });
  }
}
