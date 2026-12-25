import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test as base } from '@playwright/test';
import { preview } from 'astro';

const examples = {
    mitte: {
        type: 'bezirk', name: 'Mitte', draft: false,
        services: ['entruempelung', 'aufloesung'],
        nearby: ['mitte', 'ortsteil-mitte', 'entwurf', 'west', 'west'],
        faq: [{ question: 'Was sollen wir vorbereiten?', answer: 'Bitte halten Sie die Schlüssel bereit.' }],
    },
    'ortsteil-mitte': {
        type: 'ortsteil', name: 'Mitte', bezirk: 'Mitte', draft: false,
        services: ['umzug'], nearby: ['mitte', 'west'], og_image: '/assets/img/umzug.jpg',
    },
    west: {
        type: 'ortsteil', name: 'West', bezirk: 'Nord', draft: false,
        services: ['transport'], nearby: ['ohne-status'],
    },
    entwurf: { type: 'bezirk', name: 'Nord', draft: true, services: ['umzug'] },
    'ohne-status': { type: 'bezirk', name: 'Süd', services: ['umzug'] },
};

function buildLocations(root: string) {
    for (const file of ['package.json', 'astro.config.mjs', 'tsconfig.json', 'public', 'src']) {
        cpSync(file, join(root, file), {
            recursive: true,
            filter: source => resolve(source) !== resolve('src/content/locations'),
        });
    }
    const directory = join(root, 'src/content/locations');
    mkdirSync(directory);
    for (const [slug, entry] of Object.entries(examples)) {
        const area = (entry.type === 'bezirk' ? 'Bezirk ' : 'Ortsteil ') + entry.name;
        writeFileSync(join(directory, slug + '.json'), JSON.stringify({
            ...entry,
            h1: 'Leistungen im ' + area,
            meta_title: 'Unser Angebot im ' + area,
            meta_description: 'Informationen zur Besichtigung im ' + area,
            intro_paragraphs: ['Wir besprechen den Auftrag vor Ort.'],
            sections: [{ heading: 'Anfahrt', paragraphs: ['Wie gelangen wir zum Eingang?'] }],
        }));
    }
    execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
}

// Build once per worker. Never change the site's content, dist or running dev server.
export const test = base.extend<{}, { locationURL: string }>({
    baseURL: async ({ locationURL }, use) => use(locationURL),
    locationURL: [async ({}, use, worker) => {
        mkdirSync(worker.project.outputDir, { recursive: true });
        const root = mkdtempSync(join(worker.project.outputDir, 'locations-'));
        try {
            buildLocations(root);
            const server = await preview({ root, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
            try {
                await use(`http://127.0.0.1:${server.port}`);
            } finally {
                await server.stop();
            }
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }, { scope: 'worker', timeout: 90_000 }],
});
