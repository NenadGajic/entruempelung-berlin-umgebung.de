import { expect, test } from '@playwright/test';

test('contact submission shows loading, recovers from an error and confirms a retry', async ({ page }) => {
    await page.goto('/anfrage?service=umzug');
    await page.locator('#name').fill('Test');
    await page.locator('#email').fill('test@example.com');
    await page.locator('#nummer').fill('123456');
    await page.locator('#abhol_plz').fill('10115 Berlin');
    await page.locator('#zustell_adresse').fill('Gartenstraße 2');

    // Hold the first response until the loading state has been checked.
    const pending = Promise.withResolvers<void>();
    let attempts = 0;
    await page.route('**/*', async route => {
        if (route.request().method() !== 'POST') return route.continue();
        const first = ++attempts === 1;
        if (first) await pending.promise;
        await route.fulfill({ status: first ? 500 : 200, body: '' });
    });

    const submit = page.locator('#form-submit-button');
    const status = page.locator('#form-status');
    const error = page.locator('#form-error');
    const success = page.locator('#form-success');
    const request = page.waitForRequest(req => req.method() === 'POST');
    await submit.press('Enter');
    const post = await request;
    expect(post.url()).toBe(new URL('/', page.url()).href);
    expect(post.headers()['content-type']).toContain('application/x-www-form-urlencoded');
    const fields = new URLSearchParams(post.postData()!);
    expect(Object.fromEntries(fields)).toMatchObject({
        'form-name': 'contact', service: 'umzug', name: 'Test',
        abhol_plz: '10115 Berlin', zustell_adresse: 'Gartenstraße 2',
    });
    expect(fields.has('objekt')).toBe(false);
    await expect(status).toBeVisible();
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAttribute('aria-busy', 'true');
    await expect(success).toBeHidden();

    pending.resolve();
    await expect(error).toBeVisible();
    await expect(status).toBeHidden();
    await expect(submit).toBeEnabled();
    await expect(page.locator('#abhol_plz')).toHaveValue('10115 Berlin');
    await submit.press('Enter');
    await expect(success).toBeVisible();
    await expect(page.locator('#contact-form')).toBeHidden();
    await expect(success.getByRole('heading', { name: 'Vielen Dank!' })).toBeFocused();
    expect(attempts).toBe(2);
});
