// Runs only against built frontend assets and the private loopback fixture from disposable-test.sh.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer, request } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const require = createRequire(path.resolve('.review/browser/package.json'));
const { chromium } = require('playwright-core');
const axe = require.resolve('axe-core/axe.min.js');
const output = path.resolve('.review/screenshots');
const baseline = process.argv.includes('--baseline');
const folder = path.resolve(
  baseline
    ? '.review/baseline-build'
    : process.argv.includes('--locked')
      ? '.review/install/web/dist'
      : 'dist',
);
const port = baseline ? 5186 : 5187;
const origin = 'http://127.0.0.1:' + port;
await fs.mkdir(output, { recursive: true });
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, origin).pathname;
  if (!baseline && pathname.startsWith('/api/v1/')) {
    const proxy = request(
      {
        hostname: '127.0.0.1',
        port: Number(process.env.REVIEW_API_PORT || 43199),
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (reply) => {
        res.writeHead(reply.statusCode, reply.headers);
        reply.pipe(res);
      },
    );
    proxy.on('error', () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(proxy);
    return;
  }
  const asset = /^\/assets\/[\w.-]+\.(js|css)$/.test(pathname);
  try {
    const bytes = await fs.readFile(
      asset ? path.join(folder, pathname) : path.join(folder, 'index.html'),
    );
    res.setHeader(
      'content-type',
      asset
        ? pathname.endsWith('.css')
          ? 'text/css'
          : 'text/javascript'
        : 'text/html',
    );
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve, reject) =>
  server.once('error', reject).listen(port, '127.0.0.1', resolve),
);
let browser;
try {
  browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--disable-background-networking', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({
    timezoneId: 'Asia/Dhaka',
    reducedMotion: 'reduce',
  });
  await context.route('**/*', (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const failures = [];
  const accessibility = [];
  page.on('pageerror', (e) => failures.push(e.name));
  async function screenshot(route, name) {
    await page.goto(origin + route, { waitUntil: 'networkidle' });
    await page.screenshot({
      path: path.join(output, name + '.png'),
      animations: 'disabled',
    });
    if (!baseline)
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        'Overflow ' + name,
      );
  }
  if (!baseline) {
    await page.goto(origin + '/leads');
    await page.getByLabel('Work email').fill('admin@salesdesk.com');
    const password = await fs.readFile(
      path.join(root, '.review/fixture-password'),
      'utf8',
    );
    await page
      .getByLabel('Password', { exact: true })
      .fill('intentionally-invalid-fixture-input');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('alert').waitFor();
    assert.equal(new URL(page.url()).pathname, '/login');
    await page.getByLabel('Password', { exact: true }).fill(password.trim());
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('link', { name: 'Create lead' }).waitFor();
    await page.goto(origin + '/leads?page=6');
    await page.getByText(/Page 6 of/).waitFor();
    await page.getByRole('link', { name: 'Create lead' }).click();
    await page.getByLabel('Full name').fill('Review fixture lead');
    await page
      .getByLabel('Company', { exact: true })
      .fill('Review fixture account');
    await page
      .getByLabel('Phone', { exact: true })
      .fill('019' + String(Date.now()).slice(-8));
    await page.getByLabel('Source', { exact: true }).selectOption('Referral');
    await page.getByLabel('Status', { exact: true }).selectOption('Qualified');
    await page.getByRole('button', { name: 'Save lead' }).click();
    await page.getByRole('heading', { name: 'Review fixture lead' }).waitFor();
    await page.reload();
    await page.getByRole('link', { name: 'Edit lead' }).click();
    await page.getByLabel('Notes', { exact: true }).fill('Agreed follow-up');
    await page.getByRole('button', { name: 'Save lead' }).click();
    await page.getByText('Agreed follow-up', { exact: true }).waitFor();
    await page.getByLabel('Create an opportunity').check();
    await page.getByLabel('Opportunity value (BDT)').fill('1234.56');
    await page.getByLabel('Expected close').fill('2027-01-12');
    await page.getByRole('button', { name: 'Confirm conversion' }).click();
    await page.getByRole('link', { name: 'Opportunity', exact: true }).click();
    const stages = page.getByLabel('Move to stage');
    await stages.waitFor();
    const options = await stages
      .locator('option')
      .evaluateAll((xs) => xs.map((x) => x.value));
    const { data: pipelines } = await (
      await context.request.get(origin + '/api/v1/pipelines')
    ).json();
    const won = pipelines
      .flatMap((p) => p.stages)
      .find((s) => s.isWon && options.includes(s.id));
    assert.ok(won);
    await stages.selectOption(won.id);
    await page.getByRole('button', { name: 'Confirm close' }).click();
    await page.getByText('Closed at', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Closed at', { exact: true }).waitFor();
    const openStage = pipelines
      .flatMap((p) => p.stages)
      .find((s) => !s.isLost && !s.isWon && options.includes(s.id));
    assert.ok(openStage);
    await page.getByLabel('Move to stage').selectOption(openStage.id);
    await page
      .getByLabel('Reason for reopening')
      .fill('Review fixture reopened');
    await page
      .getByRole('button', { name: 'Reopen deal', exact: true })
      .click();
    await page.getByText('Review fixture reopened', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Review fixture reopened', { exact: true }).waitFor();
    assert.equal(await page.getByText('Closed at', { exact: true }).count(), 0);
    console.log(
      'PASS invalid/valid login, restored session, page 6, lead create/edit/reload, conversion, deal close/reopen/reload',
    );
  }
  if (!baseline) {
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search workspace' });
    await dialog.getByLabel('Search records').fill('Review fixture account');
    await dialog.getByRole('link').first().waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    console.log('PASS keyboard command search and Escape');
  }
  if (!baseline) {
    await page.goto(origin + '/import');
    await page.getByLabel('CSV or Excel file').setInputFiles({
      name: 'review.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Name,,Company,Phone,Source\nImport fixture,,Review company,018' +
          String(Date.now()).slice(-8) +
          ',Other\nInvalid fixture,,Review company,invalid,Other',
      ),
    });
    await page.getByRole('button', { name: 'Preview rows' }).click();
    await page.getByRole('button', { name: 'Confirm import' }).click();
    await page.getByRole('button', { name: 'Refresh results' }).waitFor();
    for (
      let i = 0;
      i < 12 &&
      !(await page.getByRole('link', { name: 'Download failed rows' }).count());
      i++
    ) {
      await page.getByRole('button', { name: 'Refresh results' }).click();
      await page.waitForTimeout(600);
    }
    await page.getByRole('link', { name: 'Download failed rows' }).waitFor();
    await page.getByText('completed · 2 of 2 processed').waitFor();
    console.log('PASS mapped import with one valid and one failed row');
  }
  if (!baseline) {
    await page.goto(origin + '/companies');
    await page.getByRole('link', { name: 'Create company' }).click();
    const companyName = 'Browser company ' + Date.now();
    await page.getByLabel('Company name').fill(companyName);
    await page.getByRole('button', { name: 'Save company' }).click();
    await page.getByRole('heading', { name: companyName }).waitFor();
    const companyPage = page.url();
    await page.getByRole('link', { name: 'Edit company' }).click();
    await page.getByLabel('Industry').fill('Infrastructure');
    await page.getByRole('button', { name: 'Save company' }).click();
    await page.getByText('Infrastructure', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Add contact' }).click();
    const contactName = 'Browser contact ' + Date.now();
    await page.getByLabel('Full name').fill(contactName);
    await page
      .getByLabel('Email')
      .fill('contact-' + Date.now() + '@example.test');
    await page.getByRole('button', { name: 'Save contact' }).click();
    await page.getByRole('heading', { name: contactName }).waitFor();
    await page.getByRole('link', { name: 'Edit contact' }).click();
    await page.getByLabel('Job title').fill('Technology buyer');
    await page.getByRole('button', { name: 'Save contact' }).click();
    await page.getByText('Technology buyer', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Technology buyer', { exact: true }).waitFor();
    await page.goto(companyPage);
    await page.getByRole('link', { name: '1 contact', exact: true }).click();
    await page.getByRole('link', { name: contactName }).waitFor();
    console.log(
      'PASS customer creation, edit, reload and company relationship',
    );

    await page.goto(origin + '/tasks');
    await page.getByRole('button', { name: 'Create task' }).click();
    const taskTitle = 'Browser task ' + Date.now();
    await page.getByLabel('Task title').fill(taskTitle);
    await page.getByLabel('Time in Dhaka').fill('14:00');
    await page.getByRole('button', { name: 'Save task' }).click();
    const task = page.getByRole('listitem').filter({ hasText: taskTitle });
    await task.getByRole('button', { name: 'Complete', exact: true }).click();
    await page.getByLabel('Show tasks').selectOption('completed');
    await task.getByRole('button', { name: 'Reopen', exact: true }).waitFor();
    await task.getByRole('button', { name: 'Reopen', exact: true }).click();
    await task.waitFor({ state: 'hidden' });

    await page.goto(origin + '/meetings');
    await page.getByRole('button', { name: 'Schedule meeting' }).click();
    const title = 'Browser meeting ' + Date.now();
    await page.getByLabel('Meeting title').fill(title);
    await page.getByLabel('Company', { exact: true }).fill('Fictional account');
    await page.getByLabel('Attendee').fill('Fixture buyer');
    await page.getByLabel('Location').fill('Office');
    await page.getByLabel('Start in Dhaka').fill('15:00');
    await page.getByLabel('End in Dhaka').fill('15:30');
    await page.getByRole('button', { name: 'Save meeting' }).click();
    const meeting = page.getByRole('listitem').filter({ hasText: title });
    await meeting.getByRole('button', { name: 'Log outcome' }).click();
    await page
      .getByLabel('Meeting outcome')
      .fill('Fixture follow-up confirmed');
    await page.getByRole('button', { name: 'Save outcome' }).click();
    await page.reload();
    await meeting.getByText('Fixture follow-up confirmed').waitFor();
    console.log(
      'PASS task creation, completion and reopen, meeting creation and persisted outcome',
    );

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'More', exact: true }).click();
    const menu = page.getByRole('dialog', { name: 'Workspace navigation' });
    await menu.getByRole('link', { name: 'Reports', exact: true }).click();
    await page.getByRole('heading', { name: 'Sales report' }).waitFor();
    await menu.waitFor({ state: 'hidden' });
    console.log('PASS mobile More navigation');

    await page.goto(origin + '/dashboard', { waitUntil: 'networkidle' });
    const resources = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map(({ name }) => new URL(name).pathname),
    );
    const js = [
      ...new Set(
        resources.filter(
          (name) => name.startsWith('/assets/') && name.endsWith('.js'),
        ),
      ),
    ];
    const gzipBytes = (
      await Promise.all(
        js.map(
          async (name) =>
            gzipSync(await fs.readFile(path.join(folder, name))).length,
        ),
      )
    ).reduce((total, size) => total + size, 0);
    const apiRequests = resources.filter((name) => name.startsWith('/api/v1/'));
    assert.ok(js.length > 0);
    await fs.writeFile(
      '.review/network.json',
      JSON.stringify(
        { route: '/dashboard', gzipBytes, js, apiRequests },
        null,
        2,
      ),
    );
  }
  const routes = baseline
    ? [
        '/dashboard',
        '/my-day',
        '/leads',
        '/leads/lead-1',
        '/deals',
        '/login',
        '/reports',
        '/import',
      ]
    : [
        '/dashboard',
        '/my-day',
        '/leads',
        '/leads/lead-1',
        '/deals',
        '/reports',
        '/import',
      ];
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['light', 'dark']) {
      await page.goto(origin + '/dashboard');
      await page.evaluate(
        (t) => localStorage.setItem('salesdesk_v2_theme', t),
        theme,
      );
      for (const route of routes) {
        const name =
          (baseline ? 'baseline' : 'v2') +
          '-' +
          width +
          '-' +
          theme +
          '-' +
          route.slice(1).replaceAll('/', '-');
        await screenshot(route, name);
        if (!baseline && width === 1440) {
          await page.addScriptTag({ path: axe });
          const result = await page.evaluate(async () => {
            const { violations } = await window.axe.run(document, {
              runOnly: {
                type: 'tag',
                values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
              },
            });
            return violations.map((v) => ({ id: v.id, nodes: v.nodes.length }));
          });
          accessibility.push({ name, violations: result });
        }
      }
    }
  }
  if (!baseline) {
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByLabel('Work email').waitFor();
    for (const [width, height] of [
      [1440, 900],
      [1280, 800],
      [768, 1024],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      for (const theme of ['light', 'dark']) {
        await page.evaluate(
          (t) => localStorage.setItem('salesdesk_v2_theme', t),
          theme,
        );
        await screenshot('/login', 'v2-' + width + '-' + theme + '-login');
      }
    }
    await page.goto(origin + '/leads');
    await page.getByLabel('Work email').waitFor();
    await fs.writeFile(
      '.review/axe.json',
      JSON.stringify(accessibility, null, 2),
    );
    console.log(
      'PASS logout and protected direct link, responsive overflow checks',
    );
  }
  assert.deepEqual(failures, []);
  console.log('PASS screenshots and no uncaught page errors');
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
