import {createServer} from 'node:http';
import {mkdirSync, readFileSync} from 'node:fs';
import {randomBytes, timingSafeEqual, createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import handler from '../server.js';
import {openStore} from './store.js';

const file = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const shell = file('../index.html').replace('<body>', '<body data-local-intake>');
const client = file('./client.js');
const stylesheet = file('./intake.css');
const digest = text => createHash('sha256').update(text).digest();
const lifetime = 1800;

// This entry point is never imported by the Vercel adapter or normal server.
export function startLocal({filename, passwords, port = 0}) {
  if (process.env.VERCEL || process.env.VERCEL_ENV) throw Error('Loopback only');
  const credentials = new Map();
  for (const [name, password] of Object.entries(passwords)) {
    if (!password || password.length < 16) throw Error('Set a disposable local password of at least 16 characters.');
    credentials.set(name, digest(password));
  }
  const store = openStore(filename);
  const sessions = new Map();
  const server = createServer(async (req, res) => {
    const reply = (code, data = {}) => {
      res.writeHead(code, {'Content-Type':'application/json'});
      res.end(JSON.stringify(data));
    };
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const host = '127.0.0.1:' + server.address().port;
    if (req.headers.host !== host) return reply(403);
    if (!req.url.startsWith('/local-intake/')) return handler(req, res, shell);
    const path = req.url.slice('/local-intake/'.length);
    const post = req.method === 'POST';
    if (!post && req.method !== 'GET') return reply(405);
    if (post && (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')) return reply(403);
    if (!post && ['client.js','intake.css'].includes(path)) {
      const script = path === 'client.js';
      res.writeHead(200, {'Content-Type': script ? 'text/javascript' : 'text/css'});
      return res.end(script ? client : stylesheet);
    }
    const token = req.headers.cookie?.match(/(?:^|; *)local_intake=([a-f0-9]{64})(?:;|$)/)?.[1];
    const cookie = (value, age) => res.setHeader('Set-Cookie',
      'local_intake=' + value + '; HttpOnly; SameSite=Strict; Path=/local-intake/; Max-Age=' + age);
    for (const [key, entry] of sessions) if (entry.expires <= Date.now()) sessions.delete(key);
    try {
      if (post && path === 'login') {
        let body = '';
        for await (const bytes of req) {
          body += bytes;
          if (body.length > 1024) return reply(413);
        }
        const {name, password} = JSON.parse(body);
        if (!credentials.has(name) || typeof password !== 'string' ||
            !timingSafeEqual(digest(password), credentials.get(name))) return reply(401);
        sessions.delete(token);
        const key = randomBytes(32).toString('hex');
        sessions.set(key, {name, expires:Date.now() + lifetime * 1000});
        cookie(key, lifetime);
        return reply(200);
      }
      if (post && path === 'logout') {
        sessions.delete(token);
        cookie('', 0);
        return reply(200);
      }
      const reviewer = sessions.get(token)?.name;
      if (!reviewer) return reply(401);
      let result;
      const packetAction = /^packet\/(inspect|approve|edit|export)$/.exec(path)?.[1];
      if (post && packetAction) {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 16384) return reply(413);
        }
        const packet = store.packet(reviewer,packetAction,JSON.parse(body));
        if (!packet) return reply(404);
        if (packet.blocked) return reply(409,packet);
        if (packetAction !== 'export') return reply(200,packet);
        res.writeHead(200, {'Content-Type':'application/json', 'Content-Disposition':'attachment; filename="DEMO-01-internal.json"'});
        return res.end(packet.body);
      }
      if (!post && path === 'inquiry') result = store.get(reviewer);
      else if (post && path === 'prepare') result = store.prepare(reviewer);
      else if (!post && /^source\/[a-z]+$/.test(path)) result = store.source(reviewer, path.slice(7));
      return result ? reply(200, result) : reply(404);
    } catch (error) {
      return reply(error instanceof SyntaxError ? 400 : 500);
    }
  });
  server.on('close', () => store.close());
  return server.listen(port, '127.0.0.1');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  mkdirSync('.local-intake', {recursive:true, mode:0o700});
  const server = startLocal({
    filename:'.local-intake/reviewer.sqlite',
    passwords:{reviewer:process.env.PILOT_LOCAL_PASSWORD},
    port:Number(process.env.PORT || 4181)
  });
  server.on('listening', () => console.log('Local synthetic intake at http://127.0.0.1:' + server.address().port + '/intake'));
}
