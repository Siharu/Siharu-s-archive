// api/tracking.js
// ═══════════════════════════════════════════════════════════════
// Advanced Character & User Tracking System
// Maintains room participant state, @mentions, notifications
// ═══════════════════════════════════════════════════════════════

import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// In-memory cache of room participants (will sync with DB)
let roomParticipants = {}; // { roomId: { charName: { joinedAt, lastSpokeAt, status } } }

// ── Room Participation Management ─────────────────────────────
export async function addParticipant(roomId, characterName, isAI = true) {
  if (!roomParticipants[roomId]) roomParticipants[roomId] = {};
  
  const now = new Date().toISOString();
  roomParticipants[roomId][characterName] = {
    name: characterName,
    joinedAt: now,
    lastSpokeAt: now,
    status: 'active',
    isAI,
  };

  // Persist to DB
  try {
    await sb.from('room_participants').upsert({
      room_id: roomId,
      participant_name: characterName,
      joined_at: now,
      last_spoke_at: now,
      status: 'active',
      is_ai: isAI,
    }, { onConflict: 'room_id,participant_name' });
  } catch (e) {
    console.error('[tracking] addParticipant DB error:', e.message);
  }
}

export async function removeParticipant(roomId, characterName, reason = 'left') {
  if (roomParticipants[roomId]) {
    delete roomParticipants[roomId][characterName];
  }

  try {
    await sb.from('room_participants').delete()
      .eq('room_id', roomId)
      .eq('participant_name', characterName);
  } catch (e) {
    console.error('[tracking] removeParticipant DB error:', e.message);
  }
}

export async function updateLastSpoke(roomId, characterName) {
  const now = new Date().toISOString();
  if (roomParticipants[roomId] && roomParticipants[roomId][characterName]) {
    roomParticipants[roomId][characterName].lastSpokeAt = now;
  }

  try {
    await sb.from('room_participants').update({ last_spoke_at: now })
      .eq('room_id', roomId)
      .eq('participant_name', characterName);
  } catch (e) {
    console.error('[tracking] updateLastSpoke DB error:', e.message);
  }
}

export function getActiveParticipants(roomId) {
  return Object.values(roomParticipants[roomId] || {}).filter(p => p.status === 'active');
}

export function getParticipant(roomId, characterName) {
  return roomParticipants[roomId]?.[characterName] || null;
}

// ── @Mention Detection & Processing ───────────────────────────
export function parseMentions(text) {
  // Find all @word patterns
  const mentions = [];
  const regex = /@([a-zA-Z0-9._-]+)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    mentions.push(match[1]);
  }
  return mentions;
}

export function highlightMentions(text) {
  // Replace @mentions with highlighted version for display
  return text.replace(/@([a-zA-Z0-9._-]+)/g, '<span class="mention">@$1</span>');
}

// ── Notification Creation ────────────────────────────────────
export async function createNotification(userId, type, data, ttl = 86400) {
  // type: 'mention', 'reply', 'join', 'leave'
  try {
    await sb.from('user_notifications').insert({
      user_id: userId,
      type,
      data: JSON.stringify(data),
      read: false,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + ttl * 1000).toISOString(),
    });
  } catch (e) {
    console.error('[tracking] createNotification error:', e.message);
  }
}

export async function getUserNotifications(userId, limit = 20) {
  try {
    const { data, error } = await sb.from('user_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  } catch (e) {
    console.error('[tracking] getUserNotifications error:', e.message);
    return [];
  }
}

export async function markNotificationRead(notificationId) {
  try {
    await sb.from('user_notifications').update({ read: true })
      .eq('id', notificationId);
  } catch (e) {
    console.error('[tracking] markNotificationRead error:', e.message);
  }
}

// ── Character State Detection ────────────────────────────────
export function isMentioned(text, characterName) {
  const mentions = parseMentions(text);
  return mentions.some(m => m.toLowerCase() === characterName.toLowerCase());
}

export function shouldCharacterRespond(text, characterName, lastResponder, probability = 0.7) {
  // FIX: variable name was shadowing the exported isMentioned function, causing infinite recursion
  const mentioned = isMentioned(text, characterName);
  if (mentioned) return true;

  // Don't repeat if they just spoke
  if (lastResponder === characterName) return false;

  // Otherwise use standard probability
  return Math.random() < probability;
}

// ── Initialize Tracking ──────────────────────────────────────
export async function initializeRoomTracking(roomId) {
  try {
    const { data, error } = await sb.from('room_participants')
      .select('*')
      .eq('room_id', roomId);
    
    if (error) throw error;
    
    roomParticipants[roomId] = {};
    (data || []).forEach(p => {
      roomParticipants[roomId][p.participant_name] = {
        name: p.participant_name,
        joinedAt: p.joined_at,
        lastSpokeAt: p.last_spoke_at,
        status: p.status,
        isAI: p.is_ai,
      };
    });
  } catch (e) {
    console.error('[tracking] initializeRoomTracking error:', e.message);
  }
}

export async function cleanupExpiredParticipants(roomId, maxInactivityMs = 3600000) {
  // Remove participants inactive for more than 1 hour
  const cutoff = new Date(Date.now() - maxInactivityMs);
  const room = roomParticipants[roomId] || {};
  
  for (const [name, p] of Object.entries(room)) {
    if (new Date(p.lastSpokeAt) < cutoff) {
      await removeParticipant(roomId, name, 'timeout');
    }
  }
}
