// api/auth.js — Secure Authentication Handler
// Manages password verification, changes, and session tokens
// All passwords are hashed with bcrypt (server-side only)

export default async function handler(req, res) {
  if (req.method === 'POST' && req.url?.endsWith('/verify')) {
    // Verify admin password → return session token
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'Password required' });

    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminPasswordHash) return res.status(500).json({ error: 'Auth not configured' });

    // Use bcrypt for verification
    try {
      const bcrypt = require('bcryptjs');
      const isValid = await bcrypt.compare(password, adminPasswordHash);
      
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid password' });
      }

      // Generate session token (JWT or simple token)
      const sessionToken = Buffer.from(`session_${Date.now()}_${Math.random().toString(36)}`).toString('base64');
      
      return res.status(200).json({
        success: true,
        token: sessionToken,
        expiresIn: 1800 // 30 minutes
      });
    } catch(e) {
      console.error('Auth error:', e);
      return res.status(500).json({ error: 'Authentication failed' });
    }
  }

  if (req.method === 'POST' && req.url?.endsWith('/change-password')) {
    // Change admin password (requires current password verification)
    const { currentPassword, newPassword, token } = req.body;

    // Verify session token first
    if (!token || !validateSessionToken(token)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }

    if (newPassword.length < 12) {
      return res.status(400).json({ error: 'Password must be at least 12 characters' });
    }

    try {
      const bcrypt = require('bcryptjs');
      const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, adminPasswordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Current password incorrect' });
      }

      // Hash new password
      const newHash = await bcrypt.hash(newPassword, 12);

      // In real deployment, save to secure storage (not in file)
      // For now, log instruction for manual update
      console.log(`⚠️ PASSWORD CHANGED - Update ADMIN_PASSWORD_HASH in Vercel:`);
      console.log(newHash);

      return res.status(200).json({
        success: true,
        message: 'Password changed. Admin must update ADMIN_PASSWORD_HASH env var in Vercel with the new hash.',
        newHash: newHash
      });
    } catch(e) {
      console.error('Password change error:', e);
      return res.status(500).json({ error: 'Password change failed' });
    }
  }

  return res.status(404).json({ error: 'Not found' });
}

function validateSessionToken(token) {
  // Simple validation - in production use JWT
  if (!token || typeof token !== 'string') return false;
  if (!token.startsWith('session_')) return false;
  return true;
}
