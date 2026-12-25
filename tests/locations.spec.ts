import { test as productionTest, expect, type Locator, type Page } from '@playwright/test';
import site from '../src/data/site.json' with { type: 'json' };
import { test } from './location-preview';
import { locations } from './routes';

async function links(container: Locator) {
    return container.locator('a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
}

async function schema(page: Page, type: string) {
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    return scripts.map(text => JSON.parse(text)).find(value => value['@type'] === type);
}

productionTest('the site overview links to exactly the published collection entries', async ({ page }) => {
    const expected = Array.from(locations)
        .filter(([, entry]) => entry.draft === false)
        .map(([slug]) => '/berlin/' + slug);
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Einsatzgebiet Berlin' }).click();
    await expect(page).toHaveURL('/berlin');
    const directory = page.getByRole('navigation', { name: 'Berliner Bezirke und Ortsteile' });
    await expect(directory).toHaveCount(expected.length ? 1 : 0);
    expect((await links(directory)).sort()).toEqual(expected.sort());
    await expect(page.getByRole('navigation', { name: 'Leistungen in Berlin' })).toBeVisible();
    await expect(page.locator('.footer__cta .default_button')).toHaveAttribute('href', '/anfrage');
});

test('overview groups localities and lists only published pages in the sitemap and JSON-LD', async ({ page, request }) => {
    const paths = ['/berlin/mitte', '/berlin/ortsteil-mitte', '/berlin/west'];
    await page.goto('/berlin');
    const groups = page.locator('.districts section');
    await expect(groups.locator('h3')).toHaveText(['Bezirk Mitte', 'Bezirk Nord']);
    expect(await links(groups.first())).toEqual(paths.slice(0, 2));
    expect(await links(groups.last())).toEqual(['/berlin/west']);

    const published = paths.map(path => site.baseUrl + path);
    const overview = await schema(page, 'CollectionPage');
    expect(overview.hasPart.map((part: { url: string }) => part.url).sort()).toEqual(published);

    const xml = await request.get('/sitemap.xml');
    const locations = await page.evaluate(source => {
        const document = new DOMParser().parseFromString(source, 'application/xml');
        return Array.from(document.querySelectorAll('loc'), loc => loc.textContent!)
            .filter(url => new URL(url).pathname.startsWith('/berlin/'));
    }, await xml.text());
    expect(locations.sort()).toEqual(published);
    for (const slug of ['entwurf', 'ohne-status', 'unbekannt']) {
        expect((await request.get('/berlin/' + slug)).status()).toBe(404);
    }
});

test('district and locality links exclude self, duplicate, draft and hierarchy references', async ({ page }) => {
    await page.goto('/berlin/mitte');
    const nearby = page.getByRole('navigation', { name: 'In der Nähe' });
    const children = page.getByRole('navigation', { name: 'Ortsteile im Bezirk Mitte' });
    expect(await links(children)).toEqual(['/berlin/ortsteil-mitte']);
    expect(await links(nearby)).toEqual(['/berlin/west']);

    await children.getByRole('link', { name: 'Ortsteil Mitte' }).click();
    await expect(page).toHaveURL('/berlin/ortsteil-mitte');
    await expect(page.locator('.area a')).toHaveAttribute('href', '/berlin/mitte');
    expect(await links(nearby)).toEqual(['/berlin/west']);

    await nearby.getByRole('link', { name: 'Ortsteil West' }).click();
    await expect(page).toHaveURL('/berlin/west');
    await expect(page.locator('.area')).toHaveText('Ortsteil West im Bezirk Nord');
    await expect(page.locator('.area a')).toHaveCount(0);
    await expect(nearby).toHaveCount(0);
});

test('service links work both ways and only a single service is preselected', async ({ page }) => {
    const services = page.getByRole('navigation', { name: 'Leistungen in Mitte' });
    const inquiry = page.locator('.footer__cta .default_button');
    await page.goto('/umzug');
    const localLinks = page.locator('main a[href^="/berlin/"]');
    await expect(localLinks).toHaveCount(1);
    await localLinks.click();
    await expect(page).toHaveURL('/berlin/ortsteil-mitte');
    expect(await links(services)).toEqual(['/umzug']);
    await inquiry.click();
    await expect(page).toHaveURL('/anfrage?service=umzug');
    await expect(page.locator('#service')).toHaveValue('umzug');

    await page.goto('/berlin/mitte');
    expect(await links(services)).toEqual(['/entruempelung', '/aufloesung']);
    await inquiry.click();
    await expect(page).toHaveURL('/anfrage');
    await expect(page.locator('#service')).toHaveValue('');
});

test('district FAQ works by keyboard and matches the structured data', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/berlin/mitte');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leistungen im Bezirk Mitte');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content', site.baseUrl + '/assets/img/berlin-brandenburg.jpg'
    );
    const faq = page.locator('article details');
    const summary = faq.locator('summary');
    await expect(summary).toHaveText('Was sollen wir vorbereiten?');
    await expect(faq.locator('p')).toBeHidden();
    await summary.press('Enter');
    await expect(faq.locator('p')).toBeVisible();
    await expect(faq.locator('p')).toHaveText('Bitte halten Sie die Schlüssel bereit.');
    const entity = await schema(page, 'WebPage');
    expect(entity.about).toMatchObject({ '@type': 'AdministrativeArea', name: 'Mitte' });
    expect(entity.hasPart).toEqual([{
        '@type': 'Question', name: await summary.textContent(),
        acceptedAnswer: { '@type': 'Answer', text: await faq.locator('p').textContent() },
    }]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('locality metadata, service area and breadcrumb trail agree with the page', async ({ page }) => {
    await page.goto('/berlin/ortsteil-mitte');
    const url = site.baseUrl + '/berlin/ortsteil-mitte';
    await expect(page).toHaveTitle('Unser Angebot im Ortsteil Mitte | ' + site.titleSuffixInner);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content', site.baseUrl + '/assets/img/umzug.jpg'
    );
    const trail = page.getByRole('navigation', { name: 'Brotkrumennavigation' });
    expect(await links(trail)).toEqual(['/', '/berlin']);
    await expect(trail.locator('[aria-current="page"]')).toHaveText('Mitte');
    expect((await schema(page, 'BreadcrumbList')).itemListElement).toEqual(
        ['/', '/berlin', '/berlin/ortsteil-mitte'].map((path, i) => ({
            '@type': 'ListItem', name: ['Home', 'Berlin', 'Mitte'][i], position: i + 1, item: site.baseUrl + path,
        }))
    );
    const entity = await schema(page, 'WebPage');
    expect(entity.about).toMatchObject({
        '@type': 'Place', name: 'Mitte',
        containedInPlace: { '@type': 'AdministrativeArea', name: 'Mitte', containedInPlace: { name: 'Berlin' } },
    });
    expect(entity.mainEntity).toMatchObject([{
        '@type': 'Service', url: site.baseUrl + '/umzug',
        areaServed: { '@id': entity.about['@id'] }, provider: { '@id': site.baseUrl + '/#business' },
    }]);
    await expect(page.locator('article details')).toHaveCount(0);
    expect(entity.hasPart).toBeUndefined();
});
