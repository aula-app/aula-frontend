import { expect, test } from '../../fixtures/aula-tests-fixture';
import * as shared from '../../support/utils';

const host = shared.getHost();

/**
 * Ensures the instance code is submitted so api_url is set in localStorage,
 * which is required before any public route renders correctly.
 */
async function ensureInstanceCode(page: import('@playwright/test').Page, dbInstanceCode: string) {
  const instanceCodeInput = page.getByTestId('instance-code');
  if ((await instanceCodeInput.isVisible()) && (await instanceCodeInput.isEnabled())) {
    await instanceCodeInput.fill(dbInstanceCode);
    await page.getByTestId('instance-code-confirm').click();
    await expect(instanceCodeInput).toBeDisabled({ timeout: 10000 });
  }
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
// Tooltip tests use the public layout footer buttons (e.g. dark-mode-toggle),
// which are IconButtons with a `hint` prop that renders a Tooltip.

async function gotoTooltipPage(page: import('@playwright/test').Page, dbInstanceCode: string) {
  await page.goto(host, { waitUntil: 'domcontentloaded' });
  await ensureInstanceCode(page, dbInstanceCode);
}

// Tooltip needs :focus-visible, i.e. keyboard focus.
async function focusViaKeyboard(page: import('@playwright/test').Page, locator: import('@playwright/test').Locator) {
  await locator.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
}

test('Tooltip - shows on hover and hides on mouse leave', async ({ page, dbInstanceCode }) => {
  await gotoTooltipPage(page, dbInstanceCode);

  const triggerButton = page.getByTestId('dark-mode-toggle');
  const tooltip = triggerButton.locator('xpath=..').locator('[role="tooltip"]');

  await expect(tooltip).toBeHidden();
  await triggerButton.hover();
  await expect(tooltip).toBeVisible();

  await page.mouse.move(0, 0);
  await expect(tooltip).toBeHidden();
});

test('Tooltip - shows on focus and hides on blur', async ({ page, dbInstanceCode }) => {
  await gotoTooltipPage(page, dbInstanceCode);

  const triggerButton = page.getByTestId('dark-mode-toggle');
  const tooltip = triggerButton.locator('xpath=..').locator('[role="tooltip"]');

  await expect(tooltip).toBeHidden();
  await focusViaKeyboard(page, triggerButton);
  await expect(tooltip).toBeVisible();

  await triggerButton.blur();
  await expect(tooltip).toBeHidden();
});

test('Tooltip - hides on Escape key', async ({ page, dbInstanceCode }) => {
  await gotoTooltipPage(page, dbInstanceCode);

  const triggerButton = page.getByTestId('dark-mode-toggle');
  const tooltip = triggerButton.locator('xpath=..').locator('[role="tooltip"]');

  await focusViaKeyboard(page, triggerButton);
  await expect(tooltip).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});
