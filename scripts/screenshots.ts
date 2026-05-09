import { chromium, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:7777';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(__dirname, '..', 'docs');

async function shot(page: Page, file: string, fullPage = false) {
  await page.screenshot({
    path: path.join(docsDir, file),
    fullPage,
  });
  console.log(`Captured: docs/${file}`);
}

async function gotoAndWait(page: Page, url: string) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
}

async function takeScreenshots() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1400, height: 1000 },
  });
  const page = await context.newPage();

  await page.addInitScript(() => {
    try {
      window.localStorage.setItem('theme', 'dark');
    } catch {
      // ignore
    }
  });

  await gotoAndWait(page, FRONTEND_URL);
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(300);
  await shot(page, 'screenshot-landing.png');

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard`);
  await shot(page, 'screenshot-overview.png');

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/skills`);
  await shot(page, 'screenshot-skills.png');

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/endpoints`);
  await shot(page, 'screenshot-endpoints.png');

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/webhooks`);
  await shot(page, 'screenshot-webhooks.png');

  const firstWebhookLink = await page
    .locator('a[href^="/dashboard/webhooks/"]')
    .first();
  if ((await firstWebhookLink.count()) > 0) {
    const href = await firstWebhookLink.getAttribute('href');
    if (href) {
      await gotoAndWait(page, `${FRONTEND_URL}${href}`);
      await shot(page, 'screenshot-deliveries.png');
    }
  }

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/emails`);
  await shot(page, 'screenshot-emails.png');

  // Try to capture the first email's detail page if any.
  const firstEmailLink = await page
    .locator('a[href^="/dashboard/emails/"]')
    .first();
  if ((await firstEmailLink.count()) > 0) {
    const href = await firstEmailLink.getAttribute('href');
    if (href) {
      await gotoAndWait(page, `${FRONTEND_URL}${href}`);
      await shot(page, 'screenshot-email-detail.png');
    }
  }

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/test`);
  await shot(page, 'screenshot-test.png');

  await gotoAndWait(page, `${FRONTEND_URL}/dashboard/simulate`);
  await shot(page, 'screenshot-simulate.png');

  await browser.close();
  console.log('Done. Screenshots saved to docs/');
}

takeScreenshots().catch((e) => {
  console.error(e);
  process.exit(1);
});
