// Saves and loads a family's game progress. The key is a SHA-256 hash of the
// family code, made in the browser, so the code itself never leaves the device.
const { put, list } = require('@vercel/blob');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const k = String((req.query && req.query.k) || '');
  if (!/^[a-f0-9]{64}$/.test(k)) return res.status(400).json({ error: 'bad key' });
  const path = `progress/${k}.json`;

  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: path, limit: 1 });
      if (!blobs.length) return res.status(200).json({});
      const r = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: 'no-store' });
      return res.status(200).json(await r.json());
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      if (body.length > 60000) return res.status(413).json({ error: 'too big' });
      JSON.parse(body);
      await put(path, body, {
        access: 'public', addRandomSuffix: false, allowOverwrite: true,
        contentType: 'application/json', cacheControlMaxAge: 60,
      });
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
};
