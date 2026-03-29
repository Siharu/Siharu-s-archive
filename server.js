// server.js — persistent runner for WNCORE broadcast
import broadcastHandler from './api/wncore-broadcast.js';

async function runLoop() {
  console.log('WNCORE broadcast loop started…');

  while (true) {
    try {
      // Call your existing handler as if it were triggered
      await broadcastHandler(
        { headers: { 'x-vercel-cron': '1' } }, // mimic Vercel cron
        { status: (code) => ({ json: (obj) => console.log(code, obj) }) }
      );
    } catch (err) {
      console.error('Loop error:', err);
    }

    // Wait 1 minute between runs
    await new Promise(r => setTimeout(r, 60 * 1000));
  }
}

// Start the loop
runLoop();
