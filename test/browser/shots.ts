import { chromium, type Page } from '@playwright/test';
// Schermafbeeldingen voor de PR (geen test): node test/browser/shots.ts <prefix>
const dir = process.env.SHOTS_DIR ?? '/tmp';
const prefix = process.argv[2] ?? 'shot';
const base = process.env.LADYBUG_URL ?? 'http://127.0.0.1:4310';
const browser = await chromium.launch();

async function setTheme(page: Page, theme: string): Promise<void> {
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
}

for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem('lb-advanced', 'false');
    } catch {}
  });
  const shot = async (name: string): Promise<void> => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${dir}/${prefix}-${name}-${theme}.png` });
  };
  await page.goto(base + '/debug');
  await page.locator('[data-cy-debug="tableRow"]').first().waitFor();
  await setTheme(page, theme);
  await shot('home');
  // Een mislukte run openen als die er is, anders de eerste.
  const failed = page.locator('[data-cy-debug="tableRow"].failed');
  await ((await failed.count()) ? failed.first() : page.locator('[data-cy-debug="tableRow"]').first()).click();
  await page.locator('[data-cy-flow]').waitFor();
  await shot('flow');
  await page.getByText('Inspect', { exact: true }).first().click();
  await shot('inspect');
  await page.getByText('Flow', { exact: true }).first().click();
  await page.getByText('Errors', { exact: true }).click();
  await shot('errors');
  await page.locator('[data-cy-advanced-toggle]').click();
  await shot('advanced');
  await page.locator('[data-cy-advanced-toggle]').click();
  await page.goto(base + '/test');
  await setTheme(page, theme);
  await page.locator('[data-cy-test="tableRow"]').first().waitFor();
  await page.locator('[data-cy-test="toggleSelectAll"]').click();
  await page.locator('[data-cy-test="runAll"]').click();
  await page.locator('[data-cy-test="runResult"]').first().waitFor({ timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await shot('tests');
  await ctx.close();
}
await browser.close();
