import { expect, test } from '@playwright/test';
import { routes } from './routes';

test('internal links, anchors and local assets resolve', async ({ page, request }) => {
    const targets = new Map<string, string>();
    const ids = new Map<string, string[]>();
    const failures: string[] = [];

    page.on('response', response => {
        if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });

    for (const { path } of routes) {
        await page.goto(path);
        const references = await page.evaluate(() => {
            const urls = Array.from(document.querySelectorAll('a[href], link[href], [src], [data-background]'),
                el => el.getAttribute('href') ?? el.getAttribute('src') ?? el.getAttribute('data-background')!);
            // Lazy images and unselected responsive variants may never trigger a request.
            for (const el of document.querySelectorAll('[srcset]')) {
                for (const candidate of el.getAttribute('srcset')!.split(',')) {
                    urls.push(candidate.trim().split(/\s+/)[0]);
                }
            }
            return {
                urls: urls.map(value => new URL(value, document.baseURI).href),
                ids: Array.from(document.querySelectorAll('[id]'), el => el.id),
            };
        });
        ids.set(path, references.ids);
        for (const url of references.urls) {
            if (new URL(url).origin === new URL(page.url()).origin) targets.set(url, path);
        }
    }

    for (const [url, source] of targets) {
        const { pathname, hash } = new URL(url);
        if (hash && !ids.get(pathname)?.includes(decodeURIComponent(hash.slice(1)))) {
            failures.push(`Missing anchor ${url} on ${source}`);
        }
        const response = await request.get(url, { maxRedirects: 0 });
        if (!response.ok()) failures.push(`${response.status()} ${url} on ${source}`);
        await response.dispose();
    }
    expect(failures).toEqual([]);
});
