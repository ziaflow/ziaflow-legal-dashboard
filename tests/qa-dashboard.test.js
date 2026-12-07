import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { test } from 'node:test';

const question = "What was Arizona's personal property threshold?";
const python = process.env.QA_PYTHON || 'python3';
const options = { timeout: 15000 };

async function openDashboard(t, interpreter = python) {
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '0', QA_PYTHON: interpreter },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => child.kill());
  const lines = createInterface({ input: child.stdout });
  const [line] = await once(lines, 'line', { signal: AbortSignal.timeout(5000) });
  const base = line.match(/http:\/\/127\.0\.0\.1:\d+$/)?.[0];
  assert.ok(base);
  const submit = (body, headers = {}) => fetch(`${base}/api/qa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return { base, submit };
}

test('dashboard endpoint matches CLI evidence across the effective date', options, async t => {
  const { base, submit } = await openDashboard(t);
  const page = await fetch(`${base}/qa`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Arizona Q&amp;A/);
  for (const as_of of ['2025-09-25', '2025-09-26', '2025-09-27']) {
    const cli = execFileSync(python, ['-m', 'legal_pilot.qa', question, '--as-of', as_of], { encoding: 'utf8' });
    const response = await submit({ question, as_of });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const reply = await response.json();
    assert.equal(reply.status, 'answered');
    assert.equal(reply.as_of, as_of);
    assert.ok(cli.includes(reply.message));
    assert.equal(reply.evidence.length, 2);
    for (const source of reply.evidence) {
      assert.ok(cli.includes(source.citation));
      assert.ok(cli.includes(source.url));
      assert.ok(cli.includes(source.quote));
    }
  }
});

test('clarification, unsupported requests and unverified rules return no evidence', options, async t => {
  const { submit } = await openDashboard(t);
  for (const [input, status] of [
    [question, 'clarify'],
    ['Calculate my case deadline', 'abstain'],
    ['What does Maricopa Civil Rule 7.1 require on 2025-09-27?', 'abstain'],
    ['What was the personal property threshold on 2025-09-28?', 'abstain'],
  ]) {
    const reply = await (await submit({ question: input, as_of: null })).json();
    assert.equal(reply.status, status);
    assert.deepEqual(reply.evidence, []);
  }
  assert.equal((await submit({ question }, { Origin: 'https://example.invalid' })).status, 403);
  assert.equal((await submit({ question: 'x'.repeat(5000) })).status, 413);
});

test('a missing resolver reports an outage without exposing process details', options, async t => {
  const { submit } = await openDashboard(t, '/nonexistent/ziaflow-python');
  const response = await submit({ question, as_of: '2025-09-27' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'The local authority resolver is unavailable.' });
});

test('real-property endpoint returns only the applicable subsection and clarifies ambiguity', options, async t => {
  const { submit } = await openDashboard(t);
  for (const [as_of, amount] of [['2025-09-25', '$100,000'], ['2025-09-26', '$300,000']]) {
    const response = await submit({ question: 'What was the real-property affidavit valuation threshold?', as_of });
    assert.equal(response.status, 200);
    const reply = await response.json();
    assert.equal(reply.status, 'answered');
    assert.ok(reply.message.includes(amount));
    assert.deepEqual(reply.evidence.map(e => e.citation), ['A.R.S. § 14-3971(E)(1)(a)']);
    assert.equal(reply.evidence[0].url, 'https://www.azleg.gov/legtext/57leg/1r/laws/0024.htm');
  }
  const reply = await (await submit({
    question: 'What was the property threshold?', as_of: '2025-09-27',
  })).json();
  assert.equal(reply.status, 'clarify');
  assert.match(reply.message, /personal property or real property/);
  assert.deepEqual(reply.evidence, []);
});

test('both published historical example controls resolve with their own dated citations', options, async t => {
  const { base, submit } = await openDashboard(t);
  const html = await (await fetch(`${base}/qa`)).text();
  const examples = [...html.matchAll(/data-question="([^"]+)" data-as-of="([^"]+)"/g)];
  assert.equal(examples.length, 2);
  const expected = [
    ['2025-09-27', '$200,000', ['A.R.S. § 14-3971(B)(2)(a)', 'A.R.S. § 14-3971(B)(2)(b)']],
    ['2025-09-26', '$300,000', ['A.R.S. § 14-3971(E)(1)(a)']],
  ];
  for (const [i, [, question, as_of]] of examples.entries()) {
    const [date, amount, citations] = expected[i];
    const reply = await (await submit({ question, as_of })).json();
    assert.equal(reply.status, 'answered');
    assert.equal(reply.as_of, date);
    assert.ok(reply.message.includes(amount));
    assert.deepEqual(reply.evidence.map(item => item.citation), citations);
  }
});
