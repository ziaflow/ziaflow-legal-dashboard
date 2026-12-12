import handler from '../server.mjs';

const paths = new Map([
  ['home','/'],
  ['original','/evidence/EX-03/page/2'],
  ['preview','/preview'],
  ...['paralegal','attorney','edit','prepare','approve'].map(action => [action,'/actions/'+action]),
]);

export default function router(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const view = url.searchParams.get('view') ?? req.query?.view;
  if (typeof view === 'string') req.url = paths.get(view) ?? '/not-found';
  else if (url.pathname === '/api/router' || url.pathname === '/api/router.mjs') req.url = '/';
  return handler(req, res);
}
