import { createApp } from '../server/app.js';

let appPromise;

// Links in emails must open the live site. The daily scheduler calls a deployment's own
// address, so the request host is only a fallback for preview deployments.
export const publicOrigin = (req, env = process.env) =>
  env.APP_ORIGIN ||
  `https://${(env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL) || req.headers.host}`;

export default async function handler(req, res) {
  const path = req.query?.path;
  if (typeof path !== 'string' || !/^[a-zA-Z0-9/_.-]+$/.test(path) || path.includes('..')) {
    return res.status(400).json({ error: 'Invalid API path.' });
  }
  try {
    appPromise ||= createApp({
      production: true,
      appOrigin: publicOrigin(req),
    }).then((result) => result.app);
    const app = await appPromise;

    const query = new URLSearchParams(
      Object.entries(req.query)
        .filter(([name]) => name !== 'path')
        .flatMap(([name, value]) => [].concat(value).map((item) => [name, String(item)])),
    ).toString();
    req.url = `/api/${path}${query ? `?${query}` : ''}`;
    return app(req, res);
  } catch (error) {
    appPromise = undefined;
    console.error('MotoDoc API startup failed:', error.code || error.name);
    return res.status(503).json({ error: 'MotoDoc is temporarily unavailable.' });
  }
}
