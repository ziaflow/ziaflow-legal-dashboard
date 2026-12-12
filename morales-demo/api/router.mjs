import handler from '../server.mjs';

export default function router(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/router') {
    // Vercel rewrites preserve the route in this parameter if needed.
    req.url = url.searchParams.get('demoPath') || '/not-found';
  }
  return handler(req, res);
}
