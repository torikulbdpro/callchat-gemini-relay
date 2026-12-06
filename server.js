'use strict';
/* Call All — Gemini relay.
 * The main Call All service runs in a region Google geo-blocks for the
 * Gemini API ("User location is not supported for the API use"). This tiny
 * zero-dependency relay runs in a supported region and forwards Gemini
 * generateContent calls verbatim, adding the API key from its own env.
 * It never logs request/response bodies or the key. */
const http = require('http');

const RELAY_SECRET = process.env.RELAY_SECRET || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GOOGLE_BASE = 'https://generativelanguage.googleapis.com';
const ROUTE = /^\/v1beta\/models\/([A-Za-z0-9._-]+):generateContent$/;

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  const m = req.method === 'POST' ? ROUTE.exec(String(req.url || '').split('?')[0]) : null;
  if (!m) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not_found' }));
    return;
  }
  if (!RELAY_SECRET || req.headers['x-relay-secret'] !== RELAY_SECRET) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'unauthorized' }));
    return;
  }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', async () => {
    const body = Buffer.concat(chunks);
    try {
      const upstream = await fetch(GOOGLE_BASE + '/v1beta/models/' + m[1] + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') || 'application/json' });
      res.end(text);
    } catch (e) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'upstream_unreachable' }));
    }
  });
  req.on('error', () => { try { res.writeHead(400); res.end(); } catch (_) { /* already answered */ } });
});

const port = parseInt(process.env.PORT || '10000', 10);
server.listen(port, () => console.log('gemini relay listening on port ' + port));
