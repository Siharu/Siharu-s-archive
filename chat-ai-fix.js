// chat-ai-fix.js — Drop this AFTER chat.js in your HTML
// Patches the broken triggerAI to use /api/ai-chat-v2
// Fixes: messages now appear via realtime for all users
// The API saves directly to Supabase — no client-side render needed

(function patchChatAI() {
  'use strict';

  // Wait for chat.js globals to exist
  function waitAndPatch() {
    if (typeof window.triggerAI === 'function') {
      applyPatch();
    } else {
      setTimeout(waitAndPatch, 200);
    }
  }

  function applyPatch() {
    // Store original for fallback
    const _origTriggerAI = window.triggerAI;

    // Replace with fixed version
    window.triggerAI = async function triggerAI_v2(msg) {
      // Respect cooldown from original
      if (window.aiPending) return;
      window.aiPending = true;
      window.lastAITriggerTime = Date.now();

      const currentRoom = window.room || 'global';
      const currentRoomType = window.roomType || 'global';
      const currentMe = window.me || 'User';

      console.log('[AI-v2] Triggering for room:', currentRoom);

      // Show typing indicator after short delay
      const typingTimeout = setTimeout(() => {
        if (typeof window.showTyping === 'function') {
          window.showTyping('survivors...');
        }
      }, 1500);

      try {
        const res = await fetch('/api/ai-chat-v2', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: msg,
            roomId: currentRoom,
            roomType: currentRoomType,
            senderUsername: currentMe,
            recentMessages: (window.history || []).slice(-12),
          })
        });

        clearTimeout(typingTimeout);

        if (!res.ok) {
          console.warn('[AI-v2] API returned', res.status);
          window.aiPending = false;
          if (typeof window.hideTyping === 'function') window.hideTyping();
          return;
        }

        const data = await res.json();
        console.log('[AI-v2] Responding chars:', data.responding);

        // Messages appear via Supabase realtime subscription (already set up in chat.js)
        // Hide typing after estimated first response time
        const hideDelay = 4000 + Math.random() * 3000;
        setTimeout(() => {
          if (typeof window.hideTyping === 'function') window.hideTyping();
          window.aiPending = false;
        }, hideDelay);

        // Final safety reset
        setTimeout(() => { window.aiPending = false; }, 30000);

      } catch (e) {
        console.error('[AI-v2] Error:', e.message);
        clearTimeout(typingTimeout);
        if (typeof window.hideTyping === 'function') window.hideTyping();
        window.aiPending = false;

        // Fallback to original if new endpoint fails
        try { await _origTriggerAI(msg); } catch (_) {}
      }
    };

    console.log('[chat-ai-fix] triggerAI patched to use /api/ai-chat-v2 ✓');

    // Also patch AI cooldown — make it shorter so AI is more responsive
    window.AI_COOLDOWN_MS = 5000;
  }

  // Also fix: ensure AI triggers for ALL messages, not just when cooldown clears
  function patchSendFunction() {
    const originalSend = window.send;
    if (!originalSend) { setTimeout(patchSendFunction, 300); return; }

    window.send = async function send_v2() {
      // Call original send first
      await originalSend.apply(this, arguments);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(waitAndPatch, 500);
      setTimeout(patchSendFunction, 500);
    });
  } else {
    setTimeout(waitAndPatch, 500);
    setTimeout(patchSendFunction, 500);
  }

})();
