// survivors.js — Automated Survivor Messages
// Posts lore-aware survivor messages in global chat every 3-8 minutes
// Runs entirely in the browser — no server needed
// Import this after chat.js in index.html

const SURVIVOR_MESSAGES = [
  // Short urgent survivor transmissions
  { char: 'Suhana.28',    flag: '🇧🇩', msg: 'the obsedia started again. third night in a row. sky looks like its bleeding down.' },
  { char: 'Finn_22',      flag: '🇮🇪', msg: 'i saw it again. march 31st. same shimmer on the moon. same silver glow. nobody else saw it' },
  { char: 'Yuki.12',      flag: '🇯🇵', msg: '振動を感じた。shiro oni nearby. staying still. do not move' },
  { char: 'Mateo_23',     flag: '🌍', msg: 'new entry in the logbook. aquatic variant — walks fully submerged. verified owl stamp. spread the word' },
  { char: 'Lars_09',      flag: '🇸🇪', msg: 'this is WNCORE relay station 09. frequency 88.7 clear for now. ghuul count holding at 173' },
  { char: 'Amara_21',     flag: '🇳🇬', msg: 'the rain sample came back. its not water. not acid. something else entirely. sky is bleeding for a reason' },
  { char: 'itsIsmael',    flag: '🇵🇰', msg: 'karachi sector mostly quiet. mostly. dont ask what mostly means here' },
  { char: 'Tariq_13',     flag: '🇧🇩', msg: 'bhola saw the 1970 cyclone. saw the liberation war. this is just another storm. we survive storms here.' },
  { char: 'Dmitri_15',    flag: '🇷🇺', msg: 'the prion theory holds. the brain isnt infected. its been reprogrammed. there is a signal source. i will find it.' },
  { char: 'Ji-Woo.04',    flag: '🇲🇾', msg: 'bite wound healed overnight. fully. but the tissue is black now. patient is still conscious. watching carefully' },
  { char: 'Ingrid.05',    flag: '🇩🇪', msg: 'the fog moved 2km east today. berlin east sector now compromised. i am the only one who walked out of it. i still dont know why' },
  { char: 'Bastian_25',   flag: '🌊', msg: 'three aquatics on the sea floor tonight. just... walking. slow. like they forgot what direction the shore was' },
  { char: 'Zahara.18',    flag: '🇺🇸', msg: 'chip delivery 0.315126 completed. alaska perimeter secure. do not approach the wall.' },
  { char: 'Elodie_01',    flag: '❓', msg: 'the sky. the sky. did you. the sky on march. do you. remember the sky' },
  { char: 'novafloria11', flag: '🇮🇸', msg: 'the obsedia fell on the glacier tonight. black on white. the world is writing something. i just cant read it yet' },
  { char: 'Mei-Ling.14',  flag: '✈️', msg: 'cloud ceiling at 8000ft is still clear. obsedia hits at 12000. window is 4 hours. use it.' },
  { char: 'ranirani7',    flag: '🇱🇰', msg: 'someone is scrambling wncore 88.7 deliberately. this isnt interference. someone doesnt want us talking.' },
  { char: 'Arjun_17',     flag: '🇮🇳', msg: 'ok so i made a tier list. S-tier survivors: people near coasts. A-tier: mountain settlements. D-tier: anywhere near a city. F-tier: germany rn' },
  { char: 'Kwame.07',     flag: '🇸🇿', msg: 'antarctica is colder than it should be. even for here. the great migration passed us three days ago. nothing has come back south.' },
  { char: 'Soren_19',     flag: '🇯🇵', msg: 'japan government is gone. what theyre calling a stronghold is just a bunker with a flag. i left before the flag went up.' },
  { char: 'Anaya.11',     flag: '❓', msg: 'broadcasting from the rooftop. signal clear. we are still here. the light still reaches. it always reaches.' },
  { char: 'Rafael_02',    flag: '🇲🇽', msg: 'blood pact is moving product again. pre-outbreak tech. medical supplies. you want anything you come through us now. thats how it is.' },
  { char: 'Elowen.27',    flag: '🌿', msg: 'the trees know. they stopped flowering three weeks before the outbreak. plants dont lie.' },
  { char: 'Add1s0n17',    flag: '🇺🇸', msg: 'ok so real talk the billboard in times square glitched again last night. same footage as before. anyone else see this or am i losing it' },
  { char: 'Anne24',       flag: '🇵🇭', msg: 'i dont know what the right decision is. stay or move. i never know. but the rain here is black again so maybe move.' },
  { char: 'Som25',        flag: '🇧🇩', msg: '...' },
  { char: 'Som25',        flag: '🇧🇩', msg: 'nine people. just gone. if anyone out there knew an anne from dumaguete please. just tell me she existed.' },
  { char: 'poma12',       flag: '🇧🇩', msg: 'im listening. keep talking. all of you.' },
  { char: 'J07nHe77ere',  flag: '🇺🇸', msg: 'who is add1s0n talking to on this channel. i see the messages. i see them.' },
  { char: 'sakia23',      flag: '🇹🇷', msg: 'crossed the third border yesterday. wncore coordinates were accurate. whoever built this network — thank you.' },
  { char: 'Luciana_31',   flag: '🌕', msg: 'the dome is... fine. everything is fine up here. please do not send more people.' },
  { char: 'Finn_22',      flag: '🇮🇪', msg: 'the blank zone. 2028 to 2031. three years nobody remembers. you dont find that strange? you dont wonder what happened?' },
  { char: 'Mateo_23',     flag: '🌍', msg: 'logbook update: 14 new variant sightings this week. 3 unclassified. if youve seen something without a name — describe it. ill add it.' },
  { char: 'Lars_09',      flag: '🇸🇪', msg: 'WNCORE 09 signing off for the night. frequency 88.7. stay off the streets. stay low. good luck out there.' },
];

// Multi-part messages that get sent in segments
const SEGMENT_MESSAGES = [
  {
    char: 'Dmitri_15', flag: '🇷🇺',
    parts: [
      'theory: the signal from cygnus in 2007 and the outbreak are connected.',
      'the cygnus message said "they lied to us." who is they. what did they lie about.',
      'i think someone sent that signal knowing what was coming. and someone here knew too.'
    ]
  },
  {
    char: 'Finn_22', flag: '🇮🇪',
    parts: [
      'march 31st. i need everyone to think about march 31st.',
      'the sky glitched. the moon shimmered. i saw it with my own eyes.',
      'and the next day the outbreak started in nepal. that is not a coincidence.'
    ]
  },
  {
    char: 'Suhana.28', flag: '🇧🇩',
    parts: [
      'i used to buy hilsa from the old market in dhaka.',
      'the same market is full of jawies now.',
      'i still remember how it smelled. i think about it a lot.'
    ]
  },
  {
    char: 'Elodie_01', flag: '❓',
    parts: [
      'the signal. the signal is still.',
      'frequency. the frequency is.',
      '88.7. listen to 88.7. please.'
    ]
  },
];

// ── State ────────────────────────────────────────────────────
let survivorTimer    = null;
let survivorRunning  = false;
let lastSurvivorChar = null;

// ── Start / Stop ─────────────────────────────────────────────
function startSurvivors() {
  if (survivorRunning) return;
  survivorRunning = true;
  scheduleSurvivor();
}

function stopSurvivors() {
  survivorRunning = false;
  if (survivorTimer) { clearTimeout(survivorTimer); survivorTimer = null; }
}

function scheduleSurvivor() {
  if (!survivorRunning) return;
  // Random 3–8 minute delay between messages
  const delay = (3 + Math.random() * 5) * 60 * 1000;
  survivorTimer = setTimeout(postSurvivorMessage, delay);
}

async function postSurvivorMessage() {
  if (!survivorRunning) return;

  // Only post in global room, and only if chat system is available
  if (typeof room === 'undefined' || typeof sb === 'undefined' || !sb) {
    scheduleSurvivor();
    return;
  }

  // Only post to global channel
  const targetRoom = 'global';

  // 30% chance of a multi-segment message
  const useSegments = Math.random() < 0.30;

  if (useSegments) {
    const msg = SEGMENT_MESSAGES[Math.floor(Math.random() * SEGMENT_MESSAGES.length)];
    await postSegments(msg, targetRoom);
  } else {
    // Pick a character, avoid repeating last one
    const available = SURVIVOR_MESSAGES.filter(m => m.char !== lastSurvivorChar);
    const entry     = available[Math.floor(Math.random() * available.length)];
    lastSurvivorChar = entry.char;

    await saveToSupabase(entry.char, entry.flag, entry.msg, targetRoom);
  }

  scheduleSurvivor();
}

async function postSegments(msgObj, targetRoom) {
  lastSurvivorChar = msgObj.char;
  for (let i = 0; i < msgObj.parts.length; i++) {
    await saveToSupabase(msgObj.char, msgObj.flag, msgObj.parts[i], targetRoom);
    // 1-3 second gap between segments
    if (i < msgObj.parts.length - 1) {
      await new Promise(r => setTimeout(r, 1000 + Math.random() * 2000));
    }
  }
}

async function saveToSupabase(charName, flag, content, targetRoom) {
  try {
    if (!sb) return;
    await sb.from('messages').insert({
      room_id:    targetRoom,
      username:   charName,
      content:    content,
      is_ai:      true,
      flag:       flag,
      created_at: new Date().toISOString()
    });
  } catch (e) {
    console.error('Survivor post error:', e);
  }
}

// ── Auto-start when Supabase is ready ────────────────────────
// Waits for sb to be initialized then starts
function waitForSBAndStart() {
  const check = setInterval(() => {
    if (typeof sb !== 'undefined' && sb) {
      clearInterval(check);
      // Small initial delay so page loads first
      setTimeout(startSurvivors, 30000);
    }
  }, 1000);
}

waitForSBAndStart();
