import { globSync } from 'node:fs';
import { sep } from 'node:path';
import { expect, test } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import { routes } from './routes';

test('sitemap lists each published page exactly once at its canonical URL', async ({ request, page }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^(application|text)\/xml(?:;|$)/i);
    const xml = await response.text();
    const sitemap = await page.evaluate(source => {
        const doc = new DOMParser().parseFromString(source, 'application/xml');
        const root = doc.documentElement;
        return {
            name: root.localName,
            namespace: root.namespaceURI,
            locations: Array.from(root.children, child => {
                const loc = child.querySelectorAll(':scope > loc');
                if (child.localName !== 'url' || loc.length !== 1) throw Error('Invalid sitemap entry');
                return loc[0].textContent?.trim();
            }),
        };
    }, xml);
    expect(sitemap.name).toBe('urlset');
    expect(sitemap.namespace).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');

    // Discover pages separately so a new route missing from both lists fails the test.
    const published = globSync('**/index.html', { cwd: 'dist' }).map(file => {
        const path = file.split(sep).slice(0, -1).join('/');
        return new URL('/' + path, site.baseUrl).href;
    });
    const expected = routes.map(route => new URL(route.path, site.baseUrl).href).sort();
    expect(published.sort()).toEqual(expected);
    expect(sitemap.locations.sort()).toEqual(expected);

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect((await robots.text()).split(/\r?\n/)).toContain(`Sitemap: ${site.baseUrl}/sitemap.xml`);
});
