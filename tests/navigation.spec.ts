import { expect, test } from '@playwright/test';

test('desktop submenu supports keyboard navigation, Escape and hover', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
    const toggle = nav.getByRole('button', { name: 'Sonstiges' });
    const move = nav.getByRole('link', { name: 'Umzug' });

    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await expect(move).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(move).toBeHidden();

    await toggle.hover();
    await move.click();
    await expect(page).toHaveURL('/umzug');
    await expect(nav.locator('[aria-current="page"]')).toHaveText('Umzug');
});

test('mobile menu has an independent submenu and restores focus on close', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const open = page.getByRole('button', { name: 'Menü öffnen' });
    const dialog = page.getByRole('dialog', { name: 'Hauptmenü' });
    const close = dialog.getByRole('button', { name: 'Menü schließen' });
    const toggle = dialog.getByRole('button', { name: 'Sonstiges' });

    await open.press('Enter');
    await expect(close).toBeFocused();
    await expect(page.locator('#mobilemenu')).toHaveCount(1);
    const submenu = await toggle.getAttribute('aria-controls');
    await expect(page.locator(`#${submenu}`)).toHaveCount(1);
    await toggle.click();
    await expect(dialog.locator(`#${submenu}`)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await expect(open).toHaveAttribute('aria-expanded', 'false');

    await open.click();
    await close.click();
    await expect(dialog).toBeHidden();
    await open.click();
    await toggle.click();
    await dialog.getByRole('link', { name: 'Transport' }).click();
    await expect(page).toHaveURL('/transport');
    await open.click();
    await expect(dialog.locator('[aria-current="page"]')).toHaveText('Transport');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: 'Kontakt' })).toBeVisible();
});
