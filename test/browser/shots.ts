import { chromium } from '@playwright/test';
// Gebruik: node --experimental-strip-types test/browser/shots.ts <prefix>  (maakt schermafbeeldingen, geen test)
const dir = process.env.SHOTS_DIR ?? '/tmp';
const prefix = process.argv[2] ?? 'shot';
const base = process.env.LADYBUG_URL ?? 'http://127.0.0.1:4310';
const browser = await chromium.launch();
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme as 'light' | 'dark' });
  const page = await ctx.newPage();
  await page.addInitScript((t) => { try { localStorage.setItem('lb-theme', t); } catch {} }, theme);
  await page.goto(base + '/debug');
  await page.locator('[data-cy-debug="tableRow"]').first().waitFor();
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/${prefix}-debug-${theme}.png` });
  await page.locator('[data-cy-debug="tableRow"] td').nth(1).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/${prefix}-report-${theme}.png` });
  const search = page.locator('[data-cy-debug="quickSearch"]');
  if (await search.count()) {
    await search.fill('geen-rapport-met-deze-naam');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/${prefix}-search-empty-${theme}.png` });
    await search.fill('');
    await page.locator('body').click({ position: { x: 1400, y: 880 } });
    await page.keyboard.press('?');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/${prefix}-shortcuts-${theme}.png` });
    await page.keyboard.press('Escape');
  }
  await page.goto(base + '/test');
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/${prefix}-test-${theme}.png` });
  await page.locator('[data-cy-test="toggleSelectAll"]').click();
  await page.locator('[data-cy-test="runAll"]').click();
  await page.locator('[data-cy-test="runResult"]').first().waitFor({ timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/${prefix}-test-run-${theme}.png` });
  await ctx.close();
}
await browser.close();
