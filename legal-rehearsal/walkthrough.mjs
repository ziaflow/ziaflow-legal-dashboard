import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import { chromium } from 'playwright';
import handler from './preview/server.mjs';

for (const width of [1280, 390, 320]) {
  test(`Morales citation → review → reblock at ${width}px`, async t => {
    const server = createServer(handler).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const root = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 768, isMobile: width < 768 });
    page.setDefaultTimeout(4000);
    const problems = [];
    page.on('pageerror', err => problems.push(err.message));
    page.on('request', req => { if (new URL(req.url()).origin !== root) problems.push(req.url()); });
    page.on('download', () => problems.push('download'));
    const button = name => page.getByRole('button', { name, exact: true });
    const link = name => page.getByRole('link', { name, exact: true });
    const frame = id => page.locator(`[data-node-id="${id}"]`);
    const check = async (id) => {
      if (id) await frame(id).waitFor();
      const issues = await page.evaluate(async () => {
        await document.fonts.ready;
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth) errors.push('page overflow');
        for (const img of document.images) {
          if (!img.naturalWidth || !img.naturalHeight) errors.push(img.src);
          if (img.checkVisibility() && (!img.width || !img.height)) errors.push('empty icon '+img.src);
        }
        for (const el of document.querySelectorAll('button,a[href],summary')) {
          const rect = el.getBoundingClientRect();
          if (rect.width && (rect.left < -1 || rect.right > innerWidth + 1)) errors.push(el.textContent);
        }
        return errors;
      });
      assert.deepEqual(issues, []);
    };
    const click = async locator => {
      await Promise.all([
        page.waitForEvent('load', { timeout: 8000 }),
        width < 768 ? locator.tap() : locator.click(),
      ]);
    };
    await page.goto(root);
    await check('5:6384');
    assert.match(await page.innerText('body'), /Blocked by EX-03, page 2/);
    assert.ok(await button('Simulate approval').isDisabled());
    await click(page.locator('.draft-link a'));
    assert.match(await page.innerText('h1'), /Evidence access restricted/);
    await click(link('Back to Matter Detail'));
    await click(button('Supervising Attorney'));
    await click(link('Review cited draft'));
    await check('5:6834');
    assert.ok(await button('Simulate approval').isDisabled());
    await click(page.locator('.citation'));
    await check();
    assert.equal(await page.innerText('h1'), 'EX-03 · Page 2');
    await page.reload();
    assert.match(await page.innerText('body'), /Identifiers|Identifying fields/);
    const before = page.url();
    await page.locator('summary').click();
    assert.equal(page.url(), before);
    assert.match(await page.innerText('details'), /Questions are off/);
    await click(link('Back to redaction review'));
    await click(button('Paralegal'));
    await click(button('Prepare redacted copy'));
    await check('5:6384');
    assert.ok(await button('Simulate approval').isDisabled());
    assert.match(await page.innerText('.copy-detail'), /EX-03-RED v1.*Identifiers omitted/);
    await click(page.locator('nav').getByText('Evidence & Exhibits'));
    await check('5:8118');
    assert.match(await page.innerText('.demo-evidence-copy'), /Separate copy prepared/);
    await click(link('Review redaction'));
    await click(button('Supervising Attorney'));
    await click(link('Review cited draft'));
    await check('5:6834');
    assert.match(await page.innerText('#medical'), /EX-03-RED · v1/);
    const wording = await page.locator('.passage').first().locator('p').evaluate(el => el.firstChild.textContent.trim());
    await click(button('Simulate approval'));
    await check('5:6834');
    await click(link('Open watermarked packet preview'));
    await check();
    const saved = page.url();
    assert.match(await page.innerText('.demo-watermark'), /NOT FOR FILING OR SENDING/);
    assert.ok((await page.innerText('main')).includes(wording));
    assert.deepEqual(await page.locator('li strong').evaluateAll(els => els.map(el => el.textContent.split(' ')[0])), ['EX-01','EX-02','EX-03-RED']);
    assert.doesNotMatch(await page.innerText('main'), /synthetic placeholder|Banner_ER_Billing_Summary\.pdf/);
    await click(link('Back to Human Review Queue'));
    await click(button('Simulate draft edit'));
    assert.match(await page.innerText('.demo-state'), /Revision 2 .*Internal preview blocked/);
    assert.equal((await page.goto(saved)).status(), 409);
    await page.goto(root);
    await click(button('Reset demo'));
    assert.match(await page.innerText('.demo-state'), /Revision 1 · Simulated paralegal · Internal preview blocked/);
    assert.equal((await page.goto(saved)).status(), 403);
    assert.deepEqual(problems, []);
  });
}
