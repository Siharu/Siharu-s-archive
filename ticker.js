// ticker.js — WNCORE News Ticker for stories.html
// Injects the news ticker below the header on stories page

const TICKER_ITEMS = [
  '⚠ WNCORE BROADCAST — Rain of Black ██████ reported over Japan, UK, Russia, Bangladesh, Nepal, Bhutan, AU, Singapore, India, and UAE for 3rd consecutive day[cite: 92, 93, 95]. Signal loss in non-WNCORE sectors; global blackout remains in effect[cite: 1, 82].',
  '📡 SIGNAL DETECTED — Frequency 88.7 intermittent[cite: 61]. Decoded transmission (2011) re-looping: "THEY LIED TO US. SEND HELP. ANY WAY POSSIBLE"[cite: 62].',
  '❗ CRITICAL ALERT — Unknown yellow gas spreading beyond German borders[cite: 108]. Contact renders water supplies toxic; fatal to all local fauna and humans[cite: 109]. Maintain 30m minimum distance from low-altitude smoke.',
  '☣ VARIANT IDENTIFIED — "INC██████ ZERO" variant spotted in South Asian sectors. High-speed ██████ confirmed ██████ween ██████[cite: 172, 175].',
  '❄ GLOBAL CHILLING — Rapid temperature drops recorded across 47 regions[cite: 110, 111]. Severe hail warning issued[cite: 113].██████infused ice detected[cite: 114].',
  '📖 WNCORE BULLETIN — "Logbook Drifters" formation confirmed by the only remaining active radio station in UK [cite: 252]. Verify entries against the Premium "OWL" stamp to avoid fabricated intelligence[cite: 259].',
  '🌑 LUNAR SILENCE — No transmissions from the Moon Structure in 72 hours[cite: 63, 226]. Status of high-society govermental and VIP residents unknown[cite: 227, 228].',
  '🦋 MIGRATION ANOMALY — Trillions of insects and birds moving North[cite: 115, 116]. Origin point: Unknown. Are they running? [cite: 117]',
  '📅 MARCH 31st — Survivors reporting recurring Sky phenomena[cite: 26, 273]. Moon shimmer detected[cite: 272]. THE SKY██████[cite: 3].',
  '🧪 LAB REPORT — Black rain samples contain an unknown acidic compound[cite: 99]. Molecular structure suggests it is not natural, maybe man-made?[cite: 100].',
  '⚓ MARITIME ALERT — Pacific oil rig signals active[cite: 245, 247]. Rare ██████ spotted walking on the sea floor[cite: 153, 154].',
  '📻 CASUALTY UPDATE — Global population reduction confirmed at 64%[cite: 76]. The transformation process is accelerating. Unknown causes of deaths are rising rapidly',
  '👤 THE ERASED — Reports of individuals vanishing from all records and memories[cite: 43, 52]. If you remember or have images someone who "does not exist," report to Node 09[cite: 55].',
  '🌸 BOTANIST REPORT — Flowerless trees spreading through Southern forests[cite: 129, 131]. Infected wood is toxic; flowers have lost all scent.',
  '✈ AIR CORRIDOR — Unknown Pilot reports temporary clear route at 30,000ft. Avoid the dark, gooey clouds [cite: 102, 103].',
  '🚫 ALASKA PERIMETER — Government remnants in the Safe Zone have authorized lethal force[cite: 216, 219]. Survivors killed within 80m of the military wall.',
  '⚡ VIBRATION ALERT — "WH██████nts awakening via ground movement[cite: 138]. Calcified fingers can penetrate concrete[cite: 140].',
  '🏙 ROOFTOP SEERS — Broadcast interrupted[cite: 239]. Warning: Some broadcasters are not what they seem[cite: 240].',
  '⚖ THEORETICAL DATA — Intercepted broadcast: "The outbreak is a system delete, not a virus"[cite: 208, 265]. Signal terminated at source.',
  '🏥 MEDICAL ADVISORY — Wounds from large██████ants heal with black, necrotic tissue[cite: 135, 152, 182]. No known cure[cite: 78, 80].',
  '👁 HIGH-THREAT SIGHTING — Extremely pale white figure spotted with ██████ agility. Avoid all contact[cite: 189].',
  '🕰 BLANK ZONE — Investigation into the 20███–20███ memory gap remains stagnant[cite: 68]. Three years of history have been erased.',
  '💀 THE UNSEEN — Reports of "OLD" 20███s protruding from their backsin Tokyo,Japan [cite: 141, 143].',
  '📡 FREQUENCY ANOMALY — Scrambling detected on 88.7. Decoded string: "0.315126". Source: UNKNOWN.',
  '👁 HIGH-THREAT SIGHTING — Extremely agile white-haired entities reported in D██████ sector. Hair color shifts to brown in dark rain[cite: 190, 195].',
  '🌑 LUNAR ANOMALY — Ground-based telescopes confirm a "silver shimmer" on the moon’s surface. R██████bility index: UNSTABLE[cite: 272, 273].',
  '❗ CRITICAL ADVISORY — Do not touch the bark of orange to dark brown infected trees. Growth mimics neural pathways; floral scent production has ceased[cite: 129, 131].',
  '🚶 SECTOR UPDATE — Early-stage ██████ variants have reached full decay. Minimal threat reported in arid zones[cite: 124].',
  '🌊 SUB-SURFACE WARNING — Rare variants confirmed walking underwater in European sectors. Not even the sea floor is a safe zone[cite: 154, 156].',
  '☣ VARIANT DATA — ██████ confirmed to possess metal-crushing bite force. Reinforce all survival base entry points[cite: 135, 136].',
  '👤 MEMORY AUDIT — Survivors report "Phantom Grief" for individuals they cannot name. ██████ is accelerating[cite: 48, 52, 54].',
  '⚡ VIBRATION WARNING — Certain female figures can detect ground movement from kilometers away. Avoid heavy machinery[cite: 138, 139].',
  '📻 WORLD NEWS — WNCORE reports 173 high-threat entities active worldwide. Avoid all pale, white-haired figures[cite: 190, 205].'
];

function injectTicker() {
  if (document.getElementById('news-ticker-wrap')) {
    populateTicker('ticker-inner-stories');
    return;
  }
 
  const wrap = document.createElement('div');
  wrap.id = 'news-ticker-wrap';
  wrap.innerHTML = `
    <div class="ticker-label">📡 WNCORE</div>
    <div class="ticker-track">
      <div class="ticker-inner" id="ticker-inner-stories"></div>
    </div>
  `;
 
  // Insert right after header
  const header = document.querySelector('header');
  if (header && header.nextSibling) {
    header.parentNode.insertBefore(wrap, header.nextSibling);
  } else if (header) {
    header.parentNode.appendChild(wrap);
  } else {
    document.body.prepend(wrap);
  }
 
  populateTicker('ticker-inner-stories');
}
 
function populateTicker(innerId) {
  const inner = document.getElementById(innerId);
  if (!inner || inner.children.length > 0) return;
  // Double for seamless loop
  const all = [...TICKER_ITEMS, ...TICKER_ITEMS];
  inner.innerHTML = all.map(item =>
    `<span class="ticker-item">${item}</span><span class="ticker-sep"> ◆ </span>`
  ).join('');
}
 
document.addEventListener('DOMContentLoaded', injectTicker);
