// Vercel serverless function: verifies each IIT's latest MBA notice using Claude + web search.
// Needs the ANTHROPIC_API_KEY environment variable (set in Vercel project settings).
const IITS = [
  'IIT Bombay SJMSOM', 'IIT Delhi DMS', 'IIT Madras DoMS', 'IIT Kharagpur VGSoM',
  'IIT Roorkee DoMS', 'IIT Kanpur DoMS', 'IIT Guwahati School of Business',
  'IIT Jodhpur SME', 'IIT (ISM) Dhanbad', 'IIT Mandi School of Management'
];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body.profile !== 'object' || !Array.isArray(body.table) || body.table.length > 12) {
    return res.status(400).json({ error: 'Bad request' });
  }
  const payload = JSON.stringify({ profile: body.profile, table: body.table });
  if (payload.length > 20000) return res.status(413).json({ error: 'Too large' });

  const prompt =
    'You are checking IIT MBA admissions for the 2027-29 batch (CAT 2026). ' +
    'Candidate profile and my rule-based first pass: ' + payload + '. ' +
    'Search the web and check EACH of these individually on its own official admission page or notice: ' + IITS.join('; ') + '. ' +
    'Confirm or correct eligibility, the application fee for this candidate (find IIT Bombay\'s application fee), latest shortlisting percentile cutoffs, and the selection process. ' +
    'Respond with ONLY JSON, no markdown: {"summary":"3 sentences on the overall picture and which IITs to prioritise",' +
    '"items":[{"name":"exact name as given in the table","chance":"Strong|Possible|Stretch|Unlikely|Ineligible","fee":number or null,' +
    '"note":"one or two short sentences: what you verified or corrected, including cutoffs"}],"urls":["official or source urls"]}';

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
        max_tokens: 4000,
        tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 10 }],
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: (data.error && data.error.message) || 'Upstream error' });
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
    const a = text.indexOf('{'), z = text.lastIndexOf('}');
    if (a < 0 || z < a) return res.status(502).json({ error: 'No JSON in reply' });
    return res.status(200).json(JSON.parse(text.slice(a, z + 1)));
  } catch (e) {
    return res.status(502).json({ error: 'Verification failed' });
  }
};
