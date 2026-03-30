// ticker.js — WNCORE News Ticker for stories.html
// Injects the news ticker below the header on stories page

const TICKER_ITEMS = [
  '⚠ WNCORE BROADCAST — Rain of Obsedia reported over Dhaka for 3rd consecutive day',
  '📡 SIGNAL DETECTED — Frequency 88.7 intermittent. Source unknown. Possible interference.',
  '☢ ALERT — Fog of Medusa spreading beyond German borders. Berlin sector unsealed.',
  '🦅 GHUUL SIGHTING — Incident Zero variant spotted near south asian countries. Evacuation advised.',
  '❄ GLOBAL CHILLING — Temperature drop recorded across 47 regions. Hail warning issued.',
  '📻 WNCORE BULLETIN — Logbook Drifters report new Aquatic zombie variant in Pacific.',
  '🌕 MOON DOME — No transmissions received in 72 hours. Status of Moon Dwellers unknown.',
  '🐜 MIGRATION UPDATE — Insect swarm moving north. Birds following. Origin unclear.',
  '⚡ STATIC SKY — March 31st anniversary. Survivors reporting recurring sky glitch events.',
  '🩸 OBSEDIA REPORT — Black rain samples show unknown acidic compound. Research ongoing.',
  '📦 BLOOD PACT — Antarctic smugglers intercepted near Alaska safe zone perimeter.',
  '🏥 WHITE FLAG — Kuala Lumpur medic reports bite wounds healing with black tissue.',
  '🔴 GHUUL COUNT — 173 confirmed worldwide. 4 new sightings unverified. Stay alert.',
  '📖 DRIFTER INTEL — Fake logbooks circulating. Verify owl stamp before trusting intel.',
  '🌊 KRAKEN PAW — Pacific oil rig signals active. Aquatic zombie count rising.',
  '🛸 CYGNUS SIGNAL — 2007 transmission frequency detected again. Decoded: unknown.',
  '⚠ BLANK ZONE — 2028-2031 memory gap investigation ongoing. No answers yet.',
  '🔬 PRION THEORY — Underground researcher broadcast intercepted. Signal lost at 4 min mark.',
  '❄ SHIRO ONI — Tokyo vibration frequency spikes. White awakening events increasing.',
  '📡 WNCORE FREQUENCY — Scrambling detected on 88.7. Unknown faction suspected.',
  '🩸 INCIDENT ZERO — Reports of pale figure sighted near [####] outskirts. Unconfirmed.',
  '🌿 BOTANIST REPORT — Flowerless trees spreading in southern forest regions. Cause unknown.',
  '✈️ AIR CORRIDOR — Static Pilot reports clear route through Obsedia at 30,000ft. Temporary.',
  '📻 ROOFTOP SEERS — Broadcast interrupted. Resuming. Something wrong with the signal.',
  '🔒 ALASKA PERIMETER — Remaining Governments tighten borders. Outsiders turned away.',
];

function injectTicker() {
  // Don't inject if already exists
  if (document.getElementById('news-ticker-wrap')) return;

  const wrap = document.createElement('div');
  wrap.id = 'news-ticker-wrap';
  wrap.innerHTML = `
    <div class="ticker-label">📡 WNCORE</div>
    <div class="ticker-track">
      <div class="ticker-inner" id="ticker-inner-stories"></div>
    </div>
  `;

  // Insert after header
  const header = document.querySelector('header');
  if (header && header.nextSibling) {
    header.parentNode.insertBefore(wrap, header.nextSibling);
  } else {
    document.body.prepend(wrap);
  }

  // Populate with doubled items for seamless loop
  const inner = document.getElementById('ticker-inner-stories');
  const all   = [...TICKER_ITEMS, ...TICKER_ITEMS];
  inner.innerHTML = all.map(item =>
    `<span class="ticker-item">${item}</span><span class="ticker-sep"> ◆ </span>`
  ).join('');
}

document.addEventListener('DOMContentLoaded', injectTicker);
