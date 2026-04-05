// api/auth/verify.js — Admin password verification endpoint

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password required' });
    }

    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
    const jwtSecret = process.env.JWT_SECRET;

    if (!adminPasswordHash) {
      console.error('[AUTH] ADMIN_PASSWORD_HASH not set in Vercel environment');
      return res.status(500).json({ error: 'Auth not configured — set ADMIN_PASSWORD_HASH in Vercel' });
    }

    console.log('[AUTH] Verifying password against hash');
    
    // Verify password against hash
    const isValid = await bcrypt.compare(password, adminPasswordHash);

    if (!isValid) {
      console.log('[AUTH] Invalid password attempt');
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Generate JWT token (valid for 30 minutes)
    const token = jwt.sign(
      { admin: true, iat: Math.floor(Date.now() / 1000) },
      jwtSecret || adminPasswordHash,
      { expiresIn: '30m' }
    );

    console.log('[AUTH] Login successful, token generated');
    
    return res.status(200).json({
      success: true,
      token: token,
      expiresIn: 1800 // 30 minutes in seconds
    });
  } catch (e) {
    console.error('[AUTH] Error:', e.message);
    return res.status(500).json({ 
      error: 'Authentication failed', 
      details: e.message,
      stack: process.env.NODE_ENV === 'development' ? e.stack : undefined
    });
  }
}
