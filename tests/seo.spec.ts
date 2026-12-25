import { expect, test } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import services from '../src/data/services.json' with { type: 'json' };
import { routes } from './routes';

const absolute = (path: string) => new URL(path, site.baseUrl).href;
const provider = {
    '@type': 'LocalBusiness',
    name: site.businessName,
    url: absolute('/'),
    telephone: site.businessPhone,
    email: site.businessEmail,
};

for (const { path, heading } of routes) {
    test(`${path} has consistent metadata and structured data`, async ({ page }) => {
        await page.goto(path);
        const canonical = absolute(path);
        const service = Object.entries(services).find(([slug]) => path === '/' + slug)?.[1];
        const title = await page.title();
        const description = await page.locator('meta[name="description"]').getAttribute('content');
        expect(description).toMatch(/\S/);
        if (service) {
            expect(title).toBe(service.meta_title + ' | ' + site.titleSuffixInner);
            expect(description).toBe(service.meta_description);
        }

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
        const meta = page.locator('meta[property="og:image"]');
        const image = await meta.getAttribute('content');
        expect(new URL(image!).origin).toBe(site.baseUrl);
        if (service) expect(image).toBe(absolute(service.og_image));
        for (const [key, value] of Object.entries({ title, description, image, url: canonical })) {
            await expect(page.locator(`meta[property="og:${key}"]`)).toHaveAttribute('content', value!);
            if (key !== 'url') {
                await expect(page.locator(`meta[name="twitter:${key}"]`)).toHaveAttribute('content', value!);
            }
        }

        const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
        const schemas = scripts.map(text => JSON.parse(text));
        const types = ['WebSite', 'LocalBusiness'];
        if (path !== '/') types.push('BreadcrumbList');
        if (service) types.push('Service');
        expect(schemas.map(schema => schema['@type']).sort()).toEqual(types.sort());
        for (const schema of schemas) expect(schema['@context']).toBe('https://schema.org');
        const byType = (type: string) => schemas.find(schema => schema['@type'] === type);
        expect(byType('WebSite')).toMatchObject({ name: site.title, url: absolute('/') });
        expect(byType('LocalBusiness')).toMatchObject({ ...provider, areaServed: site.businessServiceArea });
        if (service) {
            expect(byType('Service')).toMatchObject({
                name: heading, serviceType: heading, url: canonical, description, image, provider,
            });
        }
        if (path !== '/') {
            const current = service?.label ?? heading;
            await expect(page.locator('.breadcrumb__area [aria-current="page"]')).toHaveText(current);
            expect(byType('BreadcrumbList').itemListElement).toEqual([
                { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
                { '@type': 'ListItem', position: 2, name: current, item: canonical },
            ]);
        }
    });
}
