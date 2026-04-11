// api/auth.js — Unified auth endpoint
// Handles: verify (login), change-password, token validation
// Consolidates auth/verify.js + auth/change-password.js

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

export default async function handler(req, res) {
  const action = req.query.action || 'verify'; // Default to verify/login

  try {
    if (action === 'verify') {
      return await handleVerify(req, res);
    } else if (action === 'change-password') {
      return await handleChangePassword(req, res);
    } else {
      return res.status(400).json({ error: `Unknown action: ${action}` });
    }
  } catch (e) {
    console.error(`[AUTH/${action}] Error:`, e);
    return res.status(500).json({ error: 'Server error' });
  }
}

async function handleVerify(req, res) {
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
}

async function handleChangePassword(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { currentPassword, newPassword, token } = req.body;

  if (!currentPassword || !newPassword || !token) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (newPassword.length < 12) {
    return res.status(400).json({ error: 'Password must be at least 12 characters' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'New password must be different from current' });
  }

  try {
    const adminHash = process.env.ADMIN_PASSWORD_HASH;

    if (!adminHash) {
      return res.status(500).json({ error: 'Admin auth not configured' });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, adminHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newHash = await bcrypt.hash(newPassword, 12);

    console.log('🔐 PASSWORD CHANGE REQUEST');
    console.log('Timestamp:', new Date().toISOString());
    console.log('New hash:', newHash);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      instruction: 'Update ADMIN_PASSWORD_HASH in Vercel environment variables and redeploy',
      newHash: newHash
    });
  } catch (e) {
    console.error('Password change error:', e);
    return res.status(500).json({ error: 'Password change failed' });
  }
}
