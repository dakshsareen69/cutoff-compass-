# Cutoff Compass

Static page (`index.html`) plus one serverless function (`api/verify.js`).

## Deploy on Vercel
1. Push this folder to a GitHub repo (or run `npx vercel` inside it).
2. In Vercel: Project > Settings > Environment Variables, add `ANTHROPIC_API_KEY` (from console.anthropic.com).
   Optional: `ANTHROPIC_MODEL` (default `claude-sonnet-4-6`).
3. Deploy. Framework preset: "Other". No build command needed.

## Notes
- Without the API key the page still works, using the built-in rules and rough chances only.
- Each "Evaluate" click makes one Anthropic API call with web search, which costs a little and can take up to a minute.
- Rules and fees in `index.html` (the `IITS` array) are from the 2026-28 notices; update them each cycle.
- Anyone with your link can trigger the API call. Consider adding rate limiting if you share it widely.
