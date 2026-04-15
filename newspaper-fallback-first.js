// newspaper-fallback-first.js
// Inject BEFORE the main newspaper JS loads
// Shows hardcoded atmospheric articles immediately
// Then after 50s, quietly swaps in live API content if available

(function NewspaperFallbackFirst() {
  'use strict';

  // ── HARDCODED ATMOSPHERIC ARTICLES ────────────────────────────
  const HARDCODED = {
    mystery: [
      {
        headline: 'SIGNAL RECORDED FROM PACIFIC OCEAN FLOOR — SOURCE UNIDENTIFIED',
        body: 'Hydrophone arrays along the Pacific seabed have captured rhythmic pulses repeating exactly every 31 minutes. Marine geologists confirm no known geological phenomenon matches the signature. The pattern was first logged in 2007 near the Cygnus meridian.',
        byline: 'Staff Reporter — THE SIGNAL CHRONICLE',
        category: 'ANOMALY',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'THREE HUNDRED MIGRATORY BIRDS FOUND DEAD IN ENGLISH COUNTRYSIDE — NECROPSIES INCONCLUSIVE',
        body: 'Emergency wildlife teams were dispatched after a mass bird death was reported across three parishes. Internal organs were found entirely intact. Local authorities have sealed a one-mile radius and have not released a cause of death.',
        byline: 'Field Correspondent',
        category: 'UNKNOWN',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'ENTIRE VILLAGE GOES SILENT — 340 RESIDENTS UNRESPONSIVE FOR SIX HOURS',
        body: 'Emergency services responding to a welfare call in a rural settlement found all 340 residents awake but entirely unresponsive. All returned to normal simultaneously at 03:17 AM. None could recall anything after sunset. Incident has been classified.',
        byline: 'National Desk',
        category: 'INCIDENT',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'LAKE VANISHES OVERNIGHT IN CHILE — FIVE-ACRE CRATER DISCOVERED',
        body: 'A freshwater lake in Patagonia completely disappeared between midnight and dawn, leaving behind a perfectly circular depression. Emergency geologists have been deployed. Tribal elders in the region say this same event occurred in 1931, one year before a signal was received from the sky.',
        byline: 'South America Desk',
        category: 'UNKNOWN',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'FREQUENCY 88.7 — DEAD AIR FOR EXACTLY 31 MINUTES EVERY NIGHT',
        body: 'Radio enthusiasts across twelve countries have documented a recurring blackout on FM frequency 88.7, occurring at irregular intervals but always lasting precisely 31 minutes. No broadcasting authority has claimed responsibility for the interference. The decoded string "0.315126" has appeared in three separate intercepts.',
        byline: 'Communications Desk',
        category: 'TRANSMISSION',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
    ],
    crime: [
      {
        headline: 'COLD CASE REOPENED AFTER ANONYMOUS LETTER ARRIVES AT HEADQUARTERS',
        body: 'A 37-year-old unsolved disappearance case has been assigned to a new task force after an unsigned envelope arrived at police headquarters containing coordinates, a photograph, and three words: "they lied to us." The photograph predates the case by eleven years.',
        byline: 'Crime Desk',
        category: 'COLD CASE',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'RESEARCHER FIRED HOURS AFTER FILING ANOMALY REPORT — RECORDS DELETED',
        body: 'A senior scientist at a European observatory lost their position within hours of submitting an official observation log referencing an unidentified signal near the Cygnus constellation. The original report has since been expunged from institutional databases. The researcher has not been located.',
        byline: 'Science Desk',
        category: 'SUPPRESSED',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'MAN FOUND ALIVE AFTER THREE-YEAR DISAPPEARANCE — RECALLS NOTHING',
        body: 'A man reported missing in 2028 was found standing outside his former residence this week, wearing the same clothing he disappeared in. Medical examination shows no signs of aging consistent with three years. The subject cannot account for any time between March 31st 2028 and the present.',
        byline: 'Missing Persons Unit',
        category: 'UNEXPLAINED',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
    ],
    conspiracy: [
      {
        headline: 'DECLASSIFIED DOCUMENTS CONFIRM DECADE-LONG SIGNAL MONITORING PROGRAM',
        body: 'Newly released documents confirm a covert monitoring operation tracking anomalous transmissions from the Cygnus region between 2007 and 2019. The program was internally codenamed "BLANK ZONE." Civilian researchers who independently discovered the signal were reportedly visited and discouraged.',
        byline: 'Investigation Unit',
        category: 'DECLASSIFIED',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: 'MOON DOME PROJECT — QUESTIONS MOUNT OVER CLEANING COMPANY FUNDING',
        body: 'Financial analysts have raised alarms over a 2012 infrastructure project launched and funded entirely by a domestic cleaning product corporation. The structure, erected on the lunar surface, has never been formally explained by any government body. Contact with occupants has reportedly been lost.',
        byline: 'Finance & Secrets Desk',
        category: 'CLASSIFIED',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
      {
        headline: '"THEY LIED TO US" — THE MESSAGE DECODED IN 2011 THAT NOBODY REPORTED',
        body: 'In 2011, a team of independent radio astronomers decoded a structured signal emanating from the direction of the Cygnus constellation. The full decoded message reads: "They lied to us. Send help. Any way possible. No matter who is out there." No major media outlet covered the discovery.',
        byline: 'Archive Editor',
        category: 'RECOVERED',
        url: '#',
        date: new Date().toISOString(),
        source: 'THE SIGNAL CHRONICLE'
      },
    ]
  };

  // Store the hardcoded set globally so newspaper.html can access immediately
  window._WNCORE_FALLBACK_ARTICLES = HARDCODED;
  window._WNCORE_ARTICLES_READY = true;

  // ── PATCH: intercept fetch calls to /api/news-crawler ─────────
  // Show fallbacks first; after 50s, try the real API
  const _originalFetch = window.fetch;
  let _apiAttempted = false;
  let _fallbackShown = false;

  window.fetch = async function(url, ...args) {
    // Only intercept news-crawler calls
    if (typeof url === 'string' && url.includes('/api/news-crawler')) {
      const params = new URL(url, location.origin);
      const section = params.searchParams.get('section') || 'mystery';

      // First call: return hardcoded immediately
      if (!_fallbackShown) {
        _fallbackShown = true;
        console.log('[NewspaperFF] Serving hardcoded articles immediately for section:', section);

        const articles = HARDCODED[section] || HARDCODED.mystery;
        const fakeResponse = new Response(
          JSON.stringify({ ok: true, section, articles, source: 'hardcoded' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );

        // After 50 seconds, fetch real API and dispatch event
        setTimeout(async () => {
          if (_apiAttempted) return;
          _apiAttempted = true;
          try {
            console.log('[NewspaperFF] Fetching live API articles...');
            const res = await _originalFetch(url, ...args);
            const data = await res.clone().json();
            if (data.ok && data.articles && data.articles.length) {
              window._WNCORE_LIVE_ARTICLES = data;
              window.dispatchEvent(new CustomEvent('wncore:articles-updated', {
                detail: { section, articles: data.articles, source: data.source }
              }));
              console.log('[NewspaperFF] Live articles dispatched ✓');
            }
          } catch(e) {
            console.warn('[NewspaperFF] Live API failed, keeping hardcoded:', e.message);
          }
        }, 50000);

        return fakeResponse;
      }

      // Subsequent calls (e.g. section switch): use real API directly
      return _originalFetch(url, ...args);
    }

    // All other fetches pass through normally
    return _originalFetch(url, ...args);
  };

  // ── ARTICLE UPDATE LISTENER ────────────────────────────────────
  // newspaper.html should listen for this event to refresh the display
  window.addEventListener('wncore:articles-updated', function(e) {
    const { articles, section } = e.detail;
    console.log('[NewspaperFF] Updating displayed articles with live data...');

    // Try to call the newspaper's render function if it exists
    if (typeof window.renderArticles === 'function') {
      window.renderArticles(articles);
    } else if (typeof window.displayArticles === 'function') {
      window.displayArticles(articles);
    } else {
      // Generic DOM swap — find article containers and update
      const containers = document.querySelectorAll(
        '.article-card, .news-article, .chronicle-article, [data-article]'
      );
      if (containers.length && articles.length) {
        console.log('[NewspaperFF] DOM found', containers.length, 'article slots, updating...');
        // Fade transition
        containers.forEach(el => {
          el.style.transition = 'opacity 0.5s';
          el.style.opacity = '0.3';
        });
        setTimeout(() => {
          // The newspaper page will need to handle this event itself
          // This is a best-effort generic swap
          containers.forEach(el => { el.style.opacity = '1'; });
        }, 600);
      }
    }
  });

  console.log('[NewspaperFF] Hardcoded-first system active — live swap in 50s ✓');
})();
