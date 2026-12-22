const { test, expect } = require('@playwright/test');

// storageState (admin session) applied globally via playwright.config.js

test.describe('Admin – User Management', () => {
  test('create-user form inputs and button are the same height', async ({ page }) => {
    await page.goto('/admin/users');

    // Username input, Password input, Role select trigger, Create button all use h-10
    const usernameInput = page.locator('form input').nth(0);
    const passwordInput = page.locator('form input[type="password"]').first();
    const roleSelect = page.locator('form [role="combobox"]').first();
    const createBtn = page.getByRole('button', { name: /^create$/i });

    await expect(createBtn).toBeVisible({ timeout: 10_000 });

    const boxes = await Promise.all([
      usernameInput.boundingBox(),
      passwordInput.boundingBox(),
      roleSelect.boundingBox(),
      createBtn.boundingBox(),
    ]);

    const [uBox, pBox, rBox, bBox] = boxes;
    expect(Math.abs(uBox.height - pBox.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(uBox.height - rBox.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(uBox.height - bBox.height)).toBeLessThanOrEqual(2);
  });
});

test.describe('Admin – Site Settings', () => {
  test.afterEach(async ({ page }) => {
    await page.request.patch('/api/admin/site-settings', { data: { hosterName: '', hosterLocation: '' } });
  });

  test('hosting provider is saved and listed in the privacy policy', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.getByText(/no external data processors/i)).toBeVisible();

    await page.goto('/admin/settings');
    await page.locator('#hosterName').fill('Example Hosting GmbH');
    await page.locator('#hosterLocation').fill('Germany');
    const saved = page.waitForResponse((r) => r.url().endsWith('/api/admin/site-settings') && r.request().method() === 'PATCH');
    await page.locator('form', { has: page.locator('#hosterName') }).getByRole('button').click();
    expect((await saved).ok()).toBeTruthy();

    await page.goto('/privacy');
    const row = page.getByRole('row', { name: /Example Hosting GmbH/ });
    await expect(row).toContainText('Germany');
    await expect(page.getByText(/no external data processors/i)).toHaveCount(0);
  });
});
