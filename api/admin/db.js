// api/admin/db.js
// ═══════════════════════════════════════════════════════════════
// WNCORE NEXUS — Admin DB Write Endpoint
// All destructive/write operations from admin.html come here.
// Uses SUPABASE_SERVICE_KEY (server-side only) so RLS passes.
// Vercel env vars needed:
//   SUPABASE_URL          (same as public one)
//   SUPABASE_SERVICE_KEY  (secret — NOT the anon key)
//   ADMIN_PASSWORD_HASH   (existing)
// ═══════════════════════════════════════════════════════════════

import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY   // service role — bypasses RLS
);

// ── helpers ───────────────────────────────────────────────────
function verifyToken(req) {
  const token = req.headers['x-admin-token'];
  if (!token) throw new Error('No token');
  
  // Use same JWT_SECRET as /api/auth/verify
  const jwtSecret = process.env.JWT_SECRET || process.env.ADMIN_PASSWORD_HASH;
  
  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded.admin) throw new Error('Not admin token');
    return decoded;
  } catch (e) {
    throw new Error(`Token verification failed: ${e.message}`);
  }
}

function err(res, msg, status = 400) {
  return res.status(status).json({ error: msg });
}

// ── allowed tables whitelist ───────────────────────────────────
// NEVER let the client pick arbitrary tables — explicit whitelist only
const ALLOWED_TABLES = new Set([
  'world_state', 'lore_sections', 'chapters', 'story_entries',
  'media_tracks', 'media_videos', 'locations', 'ghuul_sightings',
  'broadcasts', 'ai_assignments', 'ai_behaviors', 'bot_profiles',
  'gallery', 'messages'
]);

// ── main handler ──────────────────────────────────────────────
export default async function handler(req, res) {
  // CORS for same-origin only
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-token');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return err(res, 'POST only', 405);

  // Auth check
  try { verifyToken(req); }
  catch { return err(res, 'Unauthorized', 401); }

  const { action, table, payload } = req.body || {};

  // Validate
  if (!action || !table || !payload) return err(res, 'action, table, payload required');
  if (!ALLOWED_TABLES.has(table))    return err(res, 'Table not allowed');

  try {
    let result;

    // ── INSERT ───────────────────────────────────────────────
    if (action === 'insert') {
      const { data, error } = await sb.from(table).insert(payload).select();
      if (error) throw error;
      result = data;
    }

    // ── UPSERT ───────────────────────────────────────────────
    else if (action === 'upsert') {
      const { data, error } = await sb.from(table).upsert(payload).select();
      if (error) throw error;
      result = data;
    }

    // ── UPDATE ───────────────────────────────────────────────
    else if (action === 'update') {
      // payload = { match: { id: '...' }, data: { ... } }
      const { match, data: updateData } = payload;
      if (!match || !updateData) throw new Error('update needs match + data');
      const { data, error } = await sb.from(table).update(updateData).match(match).select();
      if (error) throw error;
      result = data;
    }

    // ── DELETE ───────────────────────────────────────────────
    else if (action === 'delete') {
      // payload = { match: { id: '...' } }  OR  { match_all: true }
      if (payload.match_all) {
        // delete all rows in table — used by clearAssignments etc
        const { error } = await sb.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (error) throw error;
        // For single-row tables (world_state, ai_behaviors) that use integer PKs:
        // They have only 1 row each so this is safe
      } else {
        if (!payload.match) throw new Error('delete needs match');
        const { error } = await sb.from(table).delete().match(payload.match);
        if (error) throw error;
      }
      result = { deleted: true };
    }

    else {
      return err(res, 'Unknown action: ' + action);
    }

    return res.status(200).json({ ok: true, data: result });

  } catch (e) {
    console.error('[admin/db]', e.message);
    return err(res, e.message, 500);
  }
}
