// ticker.js — WNCORE News Ticker v5
// Pure CSS animation — runs forever without JS intervention
// Triple-loop so it never gaps out
// Slightly slower: 220s per loop (was 160s)

const TICKER_ITEMS = [
  '⚠ WNCORE BROADCAST — Rain of ████████ reported over Japan, UK, Russia, Bangladesh, Nepal, Bhutan, Australia, Singapore, India, UAE — 3rd consecutive day. Signal loss in non-WNCORE sectors; global blackout in effect.',
  '📡 SIGNAL DETECTED — Frequency 88.7 intermittent. Decoded transmission (2011) re-looping: "THEY LIED TO US. SEND HELP. ANY WAY POSSIBLE. NO MATTER WHO IS OUT THERE."',
  '❗ CRITICAL ALERT — Unknown yellow ████ spreading beyond German borders. Contact renders water supplies toxic; fatal to all fauna and humans. Maintain 30m minimum distance from low-altitude smoke.',
  '☣ VARIANT IDENTIFIED — "████████ ZERO" variant spotted in South Asian sectors. High-speed movement confirmed between ████████ zones. Origin: unknown.',
  '❄ GLOBAL CHILLING — Rapid temperature drops recorded across 47 regions. Severe hail warning issued. ████████-infused ice crystals detected in multiple samples.',
  '📖 WNCORE BULLETIN — Logbook Drifters formation confirmed by last active radio station in UK. Verify entries against certified OWL stamp to avoid fabricated intelligence.',
  '🌑 LUNAR SILENCE — No transmissions from the Moon Structure in 72 hours. Status of VIP and governmental residents: UNKNOWN. ████████ last contact timestamp: 2032.04.09.',
  '🦋 MIGRATION ANOMALY — Trillions of insects and birds moving North. Origin point: Unknown. Destination: Unknown. Are they running from something? Toward something?',
  '📅 MARCH 31st — Survivors reporting recurring sky phenomena on this date. Moon shimmer confirmed by multiple witnesses. THE SKY ████████ — report all anomalies to Node 09.',
  '🧪 LAB REPORT — ████████ rain samples contain unknown acidic compound. Molecular structure suggests artificial origin. Source: not atmospheric. Repeat: NOT atmospheric.',
  '⚓ MARITIME ALERT — Pacific oil rig signals active. Rare ████████ variant spotted walking on sea floor at depth of 40m. Do not enter Pacific coastal waters.',
  '📻 CASUALTY UPDATE — Global population reduction confirmed at 64%. ████████ transformation accelerating. Unknown cause of accelerated conversion rate in last 72hrs.',
  '👤 THE ERASED — Reports of individuals vanishing from all records and memories. If you remember someone who "does not exist," report to Node 09. You are not alone.',
  '🌸 BOTANIST REPORT — Flowerless trees spreading through Southern forests. Infected wood is toxic on contact. Flowers have lost all scent. ████████ root system observed.',
  '✈ AIR CORRIDOR — Static Pilot reports temporary clear route at 30,000ft. Avoid dark ████████ cloud formations between 12,000–18,000ft. Window closes in 4 hours.',
  '🚫 ALASKA PERIMETER — Government remnants in Safe Zone have authorized lethal force. Survivors eliminated within 80m of military wall. Do not approach.',
  '⚡ VIBRATION ALERT — ████████ variants awakening via ground movement. Calcified fingers penetrate concrete. Avoid all heavy machinery and construction equipment.',
  '🏙 ROOFTOP SEERS — Broadcast interrupted for 14 minutes at 03:17. Warning: Some broadcasters are not what they appear. Verify signal source before acting on intel.',
  '⚖ THEORETICAL DATA — Intercepted broadcast: "The outbreak is a system delete, not a ████████." Signal terminated at source. Broadcaster identity: UNKNOWN.',
  '🏥 MEDICAL ADVISORY — Wounds from ████████ heal with black necrotic tissue. Patients remain conscious. No known cure. White Flag medics accepting samples at KL station.',
  '👁 HIGH-THREAT SIGHTING — Extremely pale white figure with impossible agility reported in ████████ sector. Hair: white. Eyes: reflective. Avoid all contact. Do not engage.',
  '🕰 BLANK ZONE — Investigation into 2028–2031 memory gap ongoing. Three years of global history erased. No records. No witnesses. No explanation.',
  '💀 VARIANT — "████████" elderly mutation reports from Tokyo confirmed. Bone protrusions through dorsal region. Extremely durable. Brain shots ineffective.',
  '📡 FREQUENCY ANOMALY — Scrambling detected on 88.7. Decoded string: "0.315126". Source: UNKNOWN. First appeared March 31st. Still transmitting.',
  '👁 HIGH-THREAT — Pale ████████ entities in ████████ sector. Hair shifts from white to brown in heavy rain. 173 confirmed worldwide. None contained.',
  '🌑 LUNAR ANOMALY — Ground telescopes confirm silver shimmer on moon surface. Visibility index: UNSTABLE. Last stable observation: March 31st, 2032.',
  '❗ BOTANICAL WARNING — Do not touch bark of orange-to-dark-brown infected trees. Growth mimics neural pathways. Floral scent production has permanently ceased.',
  '🌊 SUB-SURFACE — ████████ variants confirmed walking underwater in European sectors. Depth: up to 60m. Not even the sea floor is safe.',
  '☣ VARIANT DATA — ████████ confirmed to possess metal-crushing bite force exceeding 4,000 PSI. Reinforce all base entry points immediately.',
  '👤 MEMORY AUDIT — Survivors reporting "Phantom Grief" for individuals they cannot name or describe. Phenomenon accelerating. Possible connection to March 31st event.',
  '⚡ VIBRATION — Certain ████████ can detect ground movement from 2km distance. Avoid all heavy machinery, vehicles, and construction.',
  '📻 WORLD BULLETIN — WNCORE confirms 173 high-threat ████████ entities active globally. Do not approach pale white-haired figures regardless of behavior.',
  '🔴 SIGNAL_KAGE — Unknown entity broadcasting on 88.7. Decoded fragments: "nine of them" / "the sky knew" / "0.315126" / "march 31st was not an accident." Identity unknown.',
  '⚠ SUPPLY INTEL — Blood Pact moving pre-outbreak medical supplies through Antarctica route. Contact ████████ for details. Standard warning: Blood Pact terms are never free.',
  '📡 CYGNUS — 2007 signal origin re-analyzed. Message "They lied to us" broadcast from coordinates matching Cygnus X-1. Theoretical connection to Moon Dome construction: POSSIBLE.',
];

function buildTickerHTML() {
  // Triple the items so the ticker never visibly loops/gaps
  // The CSS animation translates -33.33% which = 1 full copy
  const triple = [...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS];
  return triple.map(item =>
    `<span class="ticker-item">${item}</span><span class="ticker-sep"> ◆ </span>`
  ).join('');
}

function initTicker() {
  const targets = [
    document.getElementById('ticker-inner'),
    document.getElementById('ticker-inner-stories'),
  ].filter(Boolean);

  targets.forEach(el => {
    if (el.children.length === 0) {
      el.innerHTML = buildTickerHTML();
    }
  });

  document.querySelectorAll('.ticker-inner').forEach(el => {
    if (el.children.length === 0) {
      el.innerHTML = buildTickerHTML();
    }
  });
}

// Expose for chat.js
window.buildTickerHTML = buildTickerHTML;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTicker);
} else {
  initTicker();
}

// ── Dhaka node echo — Bengali timezone/language visitors ─────────────────────
(function dhakaTicker() {
  const tz   = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lang = navigator.language || '';
  if (!(tz === 'Asia/Dhaka' || lang.startsWith('bn'))) return;
  setTimeout(() => {
    const inner = document.getElementById('ticker-inner') ||
                  document.querySelector('.ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.cssText = 'color:#cc0000;font-size:.9em;';
    item.textContent = '◆ ঢাকা নোড সক্রিয় — সিগন্যাল সনাক্ত হয়েছে ◆ ';
    inner.appendChild(item);
  }, 5000);
})();
