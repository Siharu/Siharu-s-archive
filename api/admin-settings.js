// api/admin-settings.js — Admin password change endpoint

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const action = req.url?.split('/').pop();

  // Change password endpoint
  if (action === 'change-password') {
    const { currentPassword, newPassword, token } = req.body;

    // Validate inputs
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
      const bcrypt = require('bcryptjs');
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

      // Log the new hash (admin needs to update it in Vercel)
      console.log('🔐 PASSWORD CHANGE REQUEST');
      console.log('Timestamp:', new Date().toISOString());
      console.log('New hash:', newHash);

      return res.status(200).json({
        success: true,
        message: 'Password changed successfully',
        instruction: 'Update ADMIN_PASSWORD_HASH in Vercel environment variables and redeploy',
        newHash: newHash // Admin manually updates this in Vercel
      });

    } catch (e) {
      console.error('Password change error:', e);
      return res.status(500).json({ error: 'Password change failed' });
    }
  }

  return res.status(404).json({ error: 'Not found' });
}
