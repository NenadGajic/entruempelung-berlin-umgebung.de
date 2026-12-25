import { readFileSync, readdirSync } from 'node:fs';
import type { CollectionEntry } from 'astro:content';

// Playwright runs outside Astro. Read source files independently of the generated routes.
const directory = new URL('../src/content/services/', import.meta.url);
export const services = new Map<string, CollectionEntry<'services'>['data']>();
for (const file of readdirSync(directory).filter(name => name.endsWith('.json'))) {
    const slug = file.slice(0, -'.json'.length);
    services.set(slug, JSON.parse(readFileSync(new URL(file, directory), 'utf8')));
}

export const routes = [
    { path: '/', heading: 'Unkomplizierte Entrümpelung in Berlin und Umgebung' },
    { path: '/anfrage', heading: 'Online-Anfrage' },
    ...Array.from(services, ([slug, service]) => ({
        path: '/' + slug,
        heading: service.h1,
    })),
];
