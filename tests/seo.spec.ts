import { expect, test } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import { locations, routes, services } from './routes';

const absolute = (path: string) => new URL(path, site.baseUrl).href;
const provider = {
    '@type': 'LocalBusiness',
    '@id': absolute('/#business'),
    name: site.businessName,
    url: absolute('/'),
    telephone: site.businessPhone,
    email: site.businessEmail,
};

for (const { path, heading, breadcrumb } of routes) {
    test(`${path} has consistent metadata and structured data`, async ({ page }) => {
        await page.goto(path);
        const canonical = absolute(path);
        const service = services.get(path.slice(1));
        const overview = path === '/berlin';
        const location = path.startsWith('/berlin/') ? locations.get(path.slice('/berlin/'.length)) : undefined;
        const entry = service ?? location;
        const title = await page.title();
        const description = await page.locator('meta[name="description"]').getAttribute('content');
        expect(description).toMatch(/\S/);
        if (entry) {
            expect(title).toBe(entry.meta_title + ' | ' + site.titleSuffixInner);
            expect(description).toBe(entry.meta_description);
        }

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
        const meta = page.locator('meta[property="og:image"]');
        const image = await meta.getAttribute('content');
        expect(new URL(image!).origin).toBe(site.baseUrl);
        if (entry || overview) expect(image).toBe(absolute(entry?.og_image ?? '/assets/img/berlin-brandenburg.jpg'));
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
        if (overview) types.push('CollectionPage');
        if (location) types.push('WebPage');
        expect(schemas.map(schema => schema['@type']).sort()).toEqual(types.sort());
        for (const schema of schemas) expect(schema['@context']).toBe('https://schema.org');
        const byType = (type: string) => schemas.find(schema => schema['@type'] === type);
        expect(byType('WebSite')).toMatchObject({ '@id': absolute('/#website'), name: site.title, url: absolute('/') });
        expect(byType('LocalBusiness')).toMatchObject({ ...provider, areaServed: site.businessServiceArea });
        if (service) {
            expect(byType('Service')).toMatchObject({
                name: heading, serviceType: heading, url: canonical, description, image, provider,
            });
        }
        if (overview || location) {
            const entity = byType(overview ? 'CollectionPage' : 'WebPage');
            expect(entity).toMatchObject({
                '@id': canonical + '#webpage', url: canonical, name: heading, description, image,
                publisher: { '@id': provider['@id'] },
                breadcrumb: { '@id': byType('BreadcrumbList')['@id'] },
                isPartOf: { '@id': absolute(overview ? '/#website' : '/berlin#webpage') },
            });
            if (overview) {
                expect(entity.about).toMatchObject({ '@type': 'City', name: 'Berlin' });
                const urls = routes.filter(r => r.path.startsWith('/berlin/')).map(r => absolute(r.path));
                expect((entity.hasPart ?? []).map((part: { url: string }) => part.url).sort()).toEqual(urls.sort());
            }
            if (location) {
                expect(entity.about.name).toBe(location.name);
                const district = location.type === 'bezirk' ? entity.about : entity.about.containedInPlace;
                expect(district).toMatchObject({
                    '@type': 'AdministrativeArea',
                    name: location.type === 'bezirk' ? location.name : location.bezirk,
                    containedInPlace: { '@type': 'City', name: 'Berlin' },
                });
                const links = await page.locator('nav[aria-labelledby="local-services"] a').evaluateAll(
                    links => links.map(link => link.getAttribute('href')!)
                );
                expect(entity.mainEntity).toMatchObject(links.map(url => ({
                    '@type': 'Service', url: absolute(url),
                    areaServed: { '@id': entity.about['@id'] }, provider: { '@id': provider['@id'] },
                })));
                expect(entity.hasPart ?? []).toEqual((location.faq ?? []).map(({ question, answer }) => ({
                    '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
                })));
            }
        }
        if (path !== '/') {
            const current = breadcrumb ?? heading;
            await expect(page.locator('.breadcrumb__area [aria-current="page"]')).toHaveText(current);
            expect(byType('BreadcrumbList').itemListElement).toEqual([
                { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
                ...(location ? [{ '@type': 'ListItem', position: 2, name: 'Berlin', item: absolute('/berlin') }] : []),
                { '@type': 'ListItem', position: location ? 3 : 2, name: current, item: canonical },
            ]);
        }
    });
}
