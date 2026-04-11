// api/news-crawler.js
// Fetches RSS feeds from mystery/crime/conspiracy sources
// Summarizes via Gemini, returns structured articles for newspaper.html

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });

  const { section = 'mystery' } = req.query;

  // RSS feeds by section (CORS-friendly proxy approach)
  const FEEDS = {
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

  const RSS_PROXY = 'https://api.rss2json.com/v1/api.json?rss_url=';
  const urls = FEEDS[section] || FEEDS.mystery;

  try {
    // Fetch first working feed
    let articles = [];
    for (const url of urls) {
      try {
        const r = await fetch(`${RSS_PROXY}${encodeURIComponent(url)}&api_key=&count=8`, {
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

    // If we got articles and have Gemini key, summarize them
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
          // Merge with original URLs
          const merged = rewritten.map((r, i) => ({
            ...r,
            url:    articles[i]?.url || '',
            date:   articles[i]?.date || new Date().toISOString(),
            source: articles[i]?.source || 'THE SIGNAL CHRONICLE',
          }));
          return res.status(200).json({ ok: true, section, articles: merged });
        }
      } catch (geminiErr) {
        console.error('Gemini rewrite failed:', geminiErr.message);
      }
    }

    // Fallback: return raw articles
    return res.status(200).json({ ok: true, section, articles: articles.slice(0, 5) });

  } catch (e) {
    console.error('News crawler error:', e.message);
    // Return fallback articles so newspaper never shows empty
    return res.status(200).json({
      ok: true,
      section,
      articles: getFallbackArticles(section),
    });
  }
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
