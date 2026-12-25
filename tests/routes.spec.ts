import { expect, test } from '@playwright/test';
import services from '../src/data/services.json' with { type: 'json' };

const routes = [
    { path: '/', heading: 'Unkomplizierte Entrümpelung in Berlin und Umgebung' },
    { path: '/anfrage', heading: 'Online-Anfrage' },
    ...Object.entries(services).map(([slug, service]) => ({
        path: '/' + slug,
        heading: service.h1,
    })),
];

for (const { path, heading } of routes) {
    test(`${path} renders the expected page`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));

        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page).toHaveURL(path);
        await expect(page).toHaveTitle(/\S/);
        await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toBeVisible();

        const title = page.getByRole('main').getByRole('heading', { level: 1 });
        await expect(title).toBeVisible();
        await expect(title).toHaveText(heading);
        await expect(page.getByRole('contentinfo')).toBeVisible();
        expect(errors).toEqual([]);
    });
}
