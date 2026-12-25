import { expect, test, type Page } from '@playwright/test';
import { routes } from './routes';

async function checkLayout(page: Page) {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        const problems = [];
        if (root.scrollWidth > root.clientWidth) problems.push('document');
        // Catch clipped content even when a parent suppresses horizontal scrolling.
        for (const element of document.querySelectorAll('h1, .swiper-slide-active h2, .breadcrumb__area li, #contact-form input, #contact-form textarea, #contact-form select')) {
            if (!element.getClientRects().length || element.closest('[inert]')) continue;
            const rect = element.getBoundingClientRect();
            if (rect.left < -1 || rect.right > root.clientWidth + 1) {
                problems.push(element.id || element.textContent?.trim());
            }
        }
        return problems;
    });
    expect(overflow, page.url()).toEqual([]);
}

for (const { path } of routes) {
    test(`${path} fits small screens and switches navigation at the desktop breakpoint`, async ({ page }) => {
        await page.goto(path);
        for (const width of [320, 390, 768, 991, 992, 1280]) {
            await test.step(`${width}px`, async () => {
                await page.setViewportSize({ width, height: 844 });
                await expect(page.locator('.menu__bar-trigger')).toBeVisible({ visible: width < 992 });
                await expect(page.locator('#mobilemenu')).toBeVisible({ visible: width >= 992 });
                await checkLayout(page);
            });
        }
    });
}

test('smallest layout fits every slide and each conditional form section', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    const buttons = page.locator('.banner-pagination button');
    await expect(buttons).toHaveCount(3);
    for (const button of await buttons.all()) {
        await button.click();
        await expect(button).toHaveAttribute('aria-current', 'true');
        await checkLayout(page);
    }
    await page.goto('/anfrage');
    for (const option of await page.locator('#service option:enabled').all()) {
        await page.locator('#service').selectOption(await option.getAttribute('value') as string);
        await checkLayout(page);
    }
});
