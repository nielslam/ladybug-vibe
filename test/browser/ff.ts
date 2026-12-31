import { Locator, Page } from '@playwright/test';

/**
 * Kiest een optie in een `ff-select` (UI-library): een combobox met een lijst in een overlay, geen
 * native `<select>`, dus `selectOption` werkt niet. De toegankelijke naam is "<waarde> <label>"
 * (aria-labelledby wijst naar beide), daarom zoeken we op een naam die op het label eindigt.
 */
export async function chooseOption(page: Page, label: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: new RegExp(`${label}$`) }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/**
 * Klikt het label rond een radio of vinkje van de library (segmented control, `ff-checkbox`): de
 * native input is `sr-only`, waardoor `check()` blijft wachten tot hij zichtbaar is.
 */
export async function pick(control: Locator): Promise<void> {
  await control.locator('xpath=ancestor::label[1]').click();
}

/** Zet een library-vinkje op `checked`, zoals `setChecked` maar via het label (zie `pick`). */
export async function setChecked(control: Locator, checked: boolean): Promise<void> {
  if ((await control.isChecked()) !== checked) await pick(control);
}
