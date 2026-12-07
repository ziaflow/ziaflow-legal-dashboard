import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4180);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

let pendingQuestions = 0;
const requestLimit = 4096;

function sendJSON(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

async function handleQuestion(req, res) {
  const { host, origin } = req.headers;
  const localPort = req.socket.localPort;
  const localHost = host === `127.0.0.1:${localPort}` || host === `localhost:${localPort}`;
  if (!localHost || (origin && origin !== `http://${host}`)) {
    return sendJSON(res, 403, { error: 'This endpoint is available on localhost only.' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJSON(res, 405, { error: 'Use POST for questions.' });
  }
  if (req.headers['content-type'] !== 'application/json') {
    return sendJSON(res, 415, { error: 'Expected a JSON question.' });
  }
  const length = Number(req.headers['content-length']);
  if (!Number.isInteger(length) || length < 1 || length > requestLimit) {
    return sendJSON(res, 413, { error: 'Question request is too large or missing a length.' });
  }
  if (pendingQuestions >= 4) {
    return sendJSON(res, 503, { error: 'The local resolver is busy. Try again shortly.' });
  }
  pendingQuestions++;
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const reply = await new Promise((resolveReply, rejectReply) => {
      const child = execFile(process.env.QA_PYTHON || 'python3', ['-m', 'legal_pilot.qa_dashboard'], {
        cwd: root, timeout: 5000, maxBuffer: 32768, killSignal: 'SIGKILL',
      }, (error, stdout) => error ? rejectReply(error) : resolveReply(stdout));
      child.stdin.on('error', rejectReply);
      child.stdin.end(Buffer.concat(chunks));
    });
    sendJSON(res, 200, JSON.parse(reply));
  } catch {
    sendJSON(res, 503, { error: 'The local authority resolver is unavailable.' });
  } finally {
    pendingQuestions--;
  }
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    if (path === '/api/qa') return await handleQuestion(req, res);
    if (path === '/qa') path = '/qa.html';
    if (path === '/') path = '/index.html';
    const file = resolve(root, `.${path}`);
    if (!file.startsWith(root + sep)) throw new Error('Forbidden');
    const info = await stat(file);
    if (info.isDirectory()) throw new Error('Not found');
    const body = await readFile(file);
    const type = types[extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', function () {
  console.log(`ZiaFlow Legal Dashboard: http://127.0.0.1:${this.address().port}`);
});
