import { readFileSync, readdirSync } from 'node:fs';
import type { CollectionEntry } from 'astro:content';

// Playwright runs outside Astro. Read source files independently of the generated routes.
function readEntries<C extends 'services' | 'locations'>(collection: C) {
    const directory = new URL(`../src/content/${collection}/`, import.meta.url);
    const entries = new Map<string, CollectionEntry<C>['data']>();
    for (const file of readdirSync(directory).filter(name => name.endsWith('.json'))) {
        const slug = file.slice(0, -'.json'.length);
        entries.set(slug, JSON.parse(readFileSync(new URL(file, directory), 'utf8')));
    }
    return entries;
}

export const services = readEntries('services');
export const locations = readEntries('locations');

type Route = { path: string; heading: string; breadcrumb?: string };

export const routes: Route[] = [
    { path: '/', heading: 'Unkomplizierte Entrümpelung in Berlin und Umgebung' },
    { path: '/berlin', heading: 'Entrümpelung in Berlin', breadcrumb: 'Berlin' },
    { path: '/anfrage', heading: 'Online-Anfrage' },
    ...Array.from(services, ([slug, service]) => ({
        path: '/' + slug,
        heading: service.h1,
        breadcrumb: service.label,
    })),
    ...Array.from(locations)
        .filter(([, location]) => location.draft === false)
        .map(([slug, location]) => ({
            path: '/berlin/' + slug,
            heading: location.h1,
            breadcrumb: location.name,
        })),
];
