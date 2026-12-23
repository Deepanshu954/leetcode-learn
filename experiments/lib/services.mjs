// Stand-ins for the Gemini and Cloudinary HTTP APIs. They record what the backend sends them.
import http from 'node:http';

const state = { mode: 'ok', prompts: [], videoCalls: [] };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://services');
    let body = '';
    for await (const chunk of req) body += chunk;
    const send = (code, value) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    if (url.pathname === '/__state') {
      if (req.method === 'POST') Object.assign(state, { mode: 'ok', prompts: [], videoCalls: [] }, JSON.parse(body || '{}'));
      return send(200, state);
    }
    if (url.pathname.endsWith(':generateContent')) {
      state.prompts.push({ path: url.pathname, body: JSON.parse(body) });
      if (state.mode === 'refuse') return send(404, { error: { code: 404, message: 'model not found', status: 'NOT_FOUND' } });
      return send(200, { candidates: [{ content: { role: 'model', parts: [{ text: `Reply ${state.prompts.length}` }] }, finishReason: 'STOP' }] });
    }
    state.videoCalls.push(`${req.method} ${url.pathname}`);
    if (url.pathname.includes('/resources/video')) return send(200, { public_id: decodeURIComponent(url.pathname.split('/upload/')[1]), duration: 61.4 });
    if (url.pathname.endsWith('/video/destroy')) return send(200, { result: 'ok' });
    return send(404, { error: { message: 'not found' } });
  })
  .listen(Number(process.env.SERVICES_PORT), '127.0.0.1');
