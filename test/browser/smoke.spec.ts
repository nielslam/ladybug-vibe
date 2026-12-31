import { expect, Page, test } from '@playwright/test';

/**
 * Rooktests tegen de echte Ladybug-backend in Frank!Framework 10.3.0 (zie README). Ze draaien in de
 * Geavanceerde weergave (de oorspronkelijke tabel en werkbalk); de eenvoudige weergave is nog niet gedekt.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lb-advanced', 'true'));
});

async function openDebug(page: Page): Promise<void> {
  await page.goto('/debug');
  await expect(page.locator('[data-cy-debug="tableRow"]').first()).toBeVisible();
}

test('shell: logo, Debug- en Test-tab, versie van de backend', async ({ page }) => {
  await openDebug(page);
  await expect(page.locator('ff-app-logo')).toBeVisible();
  await expect(page.getByRole('tab', { name: /Runs/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: /Tests/ })).toBeVisible();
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

test('debug: status als tag, geen gekleurde rijen', async ({ page }) => {
  await openDebug(page);
  await expect(page.locator('[data-cy-debug="tableRow"] ff-tag.status-tag').first()).toBeVisible();
  const bg = await page
    .locator('[data-cy-debug="tableRow"] td')
    .nth(1)
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const status = await page.locator('[data-cy-debug="tableRow"] ff-tag.status-tag').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).not.toBe(status);
});

test('debug: snelzoeken filtert en toont een lege staat', async ({ page }) => {
  await openDebug(page);
  const search = page.locator('[data-cy-debug="quickSearch"]');
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await search.fill('pipeline');
  await expect(page.locator('[data-cy-debug="tableRow"]').first()).toBeVisible();
  await search.fill('dit-bestaat-echt-niet-123');
  await expect(page.locator('[data-cy-debug="tableRow"]')).toHaveCount(0);
  await expect(page.locator('[data-cy-debug="emptyState"]')).toContainText('No reports match');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('[data-cy-debug="tableRow"]').first()).toBeVisible();
});

test('debug: sneltoetsen j en Enter openen een rapport, ? toont het overzicht', async ({ page }) => {
  await openDebug(page);
  await page.keyboard.press('j');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy-debug-editor="buttons"]').first()).toBeVisible();
  await expect(page.locator('[data-cy-checkpoint-header], [data-cy-debug-editor="copy"]').first()).toBeVisible();
  await page.locator('[data-cy-debug="tableRow"] td').nth(1).click();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toContainText('Next report');
});

test('debug: Compare staat er altijd en werkt pas bij twee rapporten', async ({ page }) => {
  await openDebug(page);
  const compare = page.locator('[data-cy-debug="compare"]');
  await expect(compare).toBeDisabled();
  await page.locator('[data-cy-debug="selectOne"]').nth(0).check();
  await expect(compare).toBeDisabled();
  await page.locator('[data-cy-debug="selectOne"]').nth(1).check();
  await expect(compare).toBeEnabled();
});

test('rapport: Save as test en uitleg bij stub-strategie', async ({ page }) => {
  await openDebug(page);
  await page.locator('[data-cy-debug="tableRow"] td').nth(1).click();
  await expect(page.locator('[data-cy-debug-editor="copy"]')).toContainText('Save as test');
  await expect(page.locator('[data-cy-report-buttons="reportStubHelp"]')).toBeVisible();
  await expect(page.locator('[data-cy-checkpoint-header]')).toContainText('Checkpoint');
});

test('test-tab: samenvatting na een run', async ({ page }) => {
  await page.goto('/test');
  await expect(page.locator('[data-cy-test="tableRow"]').first()).toBeVisible();
  await page.locator('[data-cy-test="runReport"]').first().click();
  await expect(page.locator('[data-cy-test="runResult"]').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy-test="runSummary"]')).toContainText('passed');
});
