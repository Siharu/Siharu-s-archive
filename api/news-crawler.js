// api/news-crawler.js
// Fetches from NewsData.io first, falls back to RSS feeds
// Summarizes via Gemini, returns structured articles for newspaper.html

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });

  const { section = 'mystery' } = req.query;

  const NEWSDATA_KEY = process.env.NEWSDATAIO_API_KEY;

  // NewsData.io category mapping
  const NEWSDATA_CATEGORIES = {
    mystery:     'science',
    crime:       'crime',
    conspiracy:  'world',
  };

  // NewsData.io keywords for more targeted results
  const NEWSDATA_KEYWORDS = {
    mystery:    'unexplained OR mystery OR anomaly OR phenomenon',
    crime:      'crime OR murder OR missing OR investigation',
    conspiracy: 'classified OR secret OR cover-up OR conspiracy OR declassified',
  };

  // RSS feeds fallback
  const RSS_FEEDS = {
    mystery: [
      'https://www.livescience.com/feeds/all',
      'https://rss.sciencealert.com/',
      'https://www.unexplained-mysteries.com/rss.php',
    ],
    crime: [
      'https://feeds.feedburner.com/truecrimepodcast',
      'https://www.crimeonline.com/feed/',
      'https://abcnews.go.com/abcnews/crimeheadlines',
    ],
    conspiracy: [
      'https://rss.app/feeds/tXH7P5qpJOlrHiQn.xml',
      'https://www.naturalblaze.com/feed',
      'https://activistpost.com/feed',
    ],
  };

  let articles = [];

  // ── 1. Try NewsData.io ────────────────────────────────────────
  if (NEWSDATA_KEY) {
    try {
      const category = NEWSDATA_CATEGORIES[section] || 'science';
      const q = encodeURIComponent(NEWSDATA_KEYWORDS[section] || 'mystery');
      const url = `https://newsdata.io/api/1/news?apikey=${NEWSDATA_KEY}&language=en&category=${category}&q=${q}&size=8`;

      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (r.ok) {
        const data = await r.json();
        if (data.results && data.results.length > 0) {
          articles = data.results
            .filter(item => item.title && item.description)
            .slice(0, 6)
            .map(item => ({
              title:       item.title || '',
              description: (item.description || item.content || '').replace(/<[^>]*>/g, '').slice(0, 400),
              url:         item.link || '',
              date:        item.pubDate || new Date().toISOString(),
              source:      item.source_id || item.source_name || 'NEWSDATA',
              imageUrl:    item.image_url || null,
            }));
        }
      }
    } catch (e) {
      console.warn('[news-crawler] NewsData.io failed:', e.message);
    }
  }

  // ── 2. Fallback to RSS if NewsData gave nothing ───────────────
  if (!articles.length) {
    const RSS_PROXY = 'https://api.rss2json.com/v1/api.json?rss_url=';
    const urls = RSS_FEEDS[section] || RSS_FEEDS.mystery;
    for (const feedUrl of urls) {
      try {
        const r = await fetch(`${RSS_PROXY}${encodeURIComponent(feedUrl)}&count=8`, {
          signal: AbortSignal.timeout(5000)
        });
        if (!r.ok) continue;
        const data = await r.json();
        if (data.items && data.items.length > 0) {
          articles = data.items.map(item => ({
            title:       item.title || '',
            description: (item.description || item.summary || '').replace(/<[^>]*>/g, '').slice(0, 300),
            url:         item.link || '',
            date:        item.pubDate || new Date().toISOString(),
            source:      data.feed?.title || 'UNKNOWN SOURCE',
          }));
          break;
        }
      } catch (feedErr) {
        continue;
      }
    }
  }

  // ── 3. Rewrite with Gemini ────────────────────────────────────
  if (articles.length > 0 && process.env.GEMINI_API_KEY) {
    try {
      const articleList = articles.slice(0, 5).map((a, i) =>
        `${i + 1}. TITLE: ${a.title}\nSUMMARY: ${a.description}`
      ).join('\n\n');

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are a sensationalist newspaper editor for a dark, mysterious publication called THE SIGNAL CHRONICLE.
Rewrite these real news summaries as dramatic newspaper headlines and short articles (2-3 sentences each) in the style of a 1940s noir newspaper.
Make them mysterious, unsettling, engaging. Keep the core facts but add drama.
Return ONLY a JSON array with objects: { "headline": string, "body": string, "byline": string, "category": string }

${section.toUpperCase()} SECTION ARTICLES:
${articleList}

Return ONLY valid JSON, no markdown.`
              }]
            }],
            generationConfig: { temperature: 0.88, maxOutputTokens: 1000 }
          })
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const raw = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const clean = raw.replace(/```json|```/g, '').trim();
        const rewritten = JSON.parse(clean);
        const merged = rewritten.map((r, i) => ({
          ...r,
          url:      articles[i]?.url || '',
          date:     articles[i]?.date || new Date().toISOString(),
          source:   articles[i]?.source || 'THE SIGNAL CHRONICLE',
          imageUrl: articles[i]?.imageUrl || null,
        }));
        return res.status(200).json({ ok: true, section, articles: merged, source: 'newsdata+gemini' });
      }
    } catch (geminiErr) {
      console.error('[news-crawler] Gemini rewrite failed:', geminiErr.message);
    }
  }

  // ── 4. Return raw articles if Gemini failed ───────────────────
  if (articles.length > 0) {
    return res.status(200).json({ ok: true, section, articles: articles.slice(0, 5), source: 'raw' });
  }

  // ── 5. Final fallback ─────────────────────────────────────────
  return res.status(200).json({
    ok: true,
    section,
    articles: getFallbackArticles(section),
    source: 'fallback',
  });
}

function getFallbackArticles(section) {
  const fallbacks = {
    mystery: [
      { headline: 'UNEXPLAINED SIGNALS DETECTED FROM PACIFIC OCEAN FLOOR', body: 'Scientists monitoring deep-sea hydrophones have recorded rhythmic pulses that match no known natural phenomena. The signals repeat every 31 minutes.', byline: 'Staff Reporter', category: 'UNKNOWN', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
      { headline: 'THREE HUNDRED MIGRATORY BIRDS FALL FROM SKY IN ENGLAND', body: 'No cause of death determined. Necropsies reveal internal structures intact. Local authorities urge calm but have cordoned off a one-mile radius.', byline: 'Field Correspondent', category: 'UNKNOWN', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
      { headline: 'LAKE DISAPPEARS OVERNIGHT IN CHILE — CRATER FOUND', body: 'A five-acre lake in Patagonia vanished completely between midnight and dawn. Emergency geologists have been dispatched. Local tribes say this happened once before, in 1931.', byline: 'South America Desk', category: 'UNKNOWN', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
    ],
    crime: [
      { headline: 'COLD CASE FROM 1987 REOPENED AFTER ANONYMOUS LETTER', body: 'A 37-year-old murder case has been handed to a new task force after an unsigned envelope arrived at police headquarters containing previously unknown evidence.', byline: 'Crime Desk', category: 'COLD CASE', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
      { headline: 'ENTIRE VILLAGE GOES SILENT — PHONES DEAD, RESIDENTS UNRESPONSIVE', body: 'Emergency services responding to a welfare check found 340 residents sitting in their homes, awake but unresponsive. All returned to normal 6 hours later. None recall anything.', byline: 'National Desk', category: 'INCIDENT', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
    ],
    conspiracy: [
      { headline: 'DECLASSIFIED DOCUMENTS REVEAL GOVERNMENT EXPERIMENT — 1960S', body: 'Newly released FOIA documents confirm a decade-long program testing experimental compounds on civilian water supplies in 14 states without public knowledge or consent.', byline: 'Investigation Unit', category: 'DECLASSIFIED', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
      { headline: 'ASTRONOMER FIRED AFTER REPORTING ANOMALY NEAR CYGNUS CONSTELLATION', body: 'A senior researcher at a European observatory lost their position hours after filing an official observation report. The report has been deleted from institutional records.', byline: 'Science Desk', category: 'SUPPRESSED', url: '#', date: new Date().toISOString(), source: 'THE SIGNAL CHRONICLE' },
    ],
  };
  return fallbacks[section] || fallbacks.mystery;
}
