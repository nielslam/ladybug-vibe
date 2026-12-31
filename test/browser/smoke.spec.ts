import { expect, Page, test } from '@playwright/test';

/** Rooktests tegen de echte Ladybug-backend in Frank!Framework 10.3.0 (zie README). */

async function openDebug(page: Page): Promise<void> {
  await page.goto('/debug');
  await expect(page.locator('[data-cy-debug="tableRow"]').first()).toBeVisible();
}

test('shell: logo, Debug- en Test-tab, versie van de backend', async ({ page }) => {
  await openDebug(page);
  await expect(page.locator('ff-app-logo')).toBeVisible();
  await expect(page.getByRole('tab', { name: /Debug/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: /Test/ })).toBeVisible();
  await expect(page.locator('#version')).toContainText('v');
});

test('debug: rapport openen toont boom en checkpoint', async ({ page }) => {
  await openDebug(page);
  await page.locator('[data-cy-debug="tableRow"] td').nth(1).click();
  await expect(page.locator('[data-cy-debug-editor="buttons"]').first()).toBeVisible();
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
});

test('debug: twee rapporten vergelijken opent een Compare-tab', async ({ page }) => {
  await openDebug(page);
  const boxes = page.locator('[data-cy-debug="selectOne"]');
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await page.locator('[data-cy-debug="compare"]').click();
  await expect(page).toHaveURL(/\/compare\//);
  await expect(page.getByRole('tab', { selected: true })).toBeVisible();
});

test('rapport-tab: rerun geeft een resultaat', async ({ page }) => {
  await openDebug(page);
  const id = (await page.locator('[data-cy-debug="tableRow"] td').nth(1).innerText()).trim();
  await page.goto(`/report/FileDebugStorage/${id}`);
  const rerun = page.locator('[data-cy-report="rerun"]');
  await expect(rerun).toBeVisible();
  await rerun.click();
  await expect(page.locator('[data-cy-report-buttons="rerunResult"]')).toBeVisible();
});

test('test-tab: tabel en werkbalk', async ({ page }) => {
  await page.goto('/test');
  await expect(page.locator('[data-cy-test="table"]')).toBeVisible();
  await expect(page.locator('[data-cy-test="runAll"]')).toBeVisible();
});

test('thema: donker zet data-theme op <html>', async ({ page }) => {
  await openDebug(page);
  const before = await page.locator('html').getAttribute('data-theme');
  await page.locator('[data-cy-theme-toggle]').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', before ?? '');
});
