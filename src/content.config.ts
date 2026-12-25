import { existsSync } from 'node:fs';
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const paragraphs = z.array(text).min(1);
const imagePath = text.startsWith('/assets/img/');
const order = z.number().int().positive();
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
type Collection = 'services' | 'locations';

function jsonEntries(collection: Collection, reserved: string[] = []) {
    return glob({
        base: `./src/content/${collection}`,
        pattern: '*.json',
        generateId: ({ entry }) => {
            const slug = entry.slice(0, -'.json'.length);
            if (!slugPattern.test(slug) || reserved.includes(slug)) {
                throw new Error(`Invalid or reserved slug in ${collection}: ${slug}`);
            }
            return slug;
        },
    });
}

// Astro logs missing references without failing sync. Reject them during schema validation.
function entryId(collection: Collection) {
    return z.string().refine(
        slug => slugPattern.test(slug) && existsSync(new URL(`./content/${collection}/${slug}.json`, import.meta.url)),
        { error: `Expected an existing slug in ${collection}` },
    );
}

const services = defineCollection({
    loader: jsonEntries('services', ['anfrage', 'berlin']),
    schema: z.strictObject({
        order,
        label: text,
        nav_label: text.optional(),
        footer_label: text.optional(),
        form_label: text.optional(),
        related_label: text.optional(),
        submenu: z.boolean().optional(),
        footer_order: order,
        form_fields: z.strictObject({
            address: z.boolean().optional(),
            property: z.boolean().optional(),
            disposal: z.boolean().optional(),
            transport: z.boolean().optional(),
        }),
        card: z.strictObject({
            title: text.optional(),
            alt: text.optional(),
            description: text,
        }).optional(),
        h1: text,
        meta_title: text,
        meta_description: text,
        og_image: imagePath,
        hero: z.strictObject({ src: imagePath, alt: text }),
        sidebar: z.strictObject({ title: text, items: paragraphs }).optional(),
        heading: text,
        intro_paragraphs: paragraphs,
        detail_heading: text.optional(),
        detail_paragraphs: paragraphs.optional(),
        list_heading: text.optional(),
        list_items: paragraphs.optional(),
        related_services: z.array(text),
    }),
});

const locationFields = {
    draft: z.boolean().default(true),
    name: text,
    h1: text,
    meta_title: text,
    meta_description: text,
    og_image: imagePath.optional(),
    intro_paragraphs: paragraphs,
    sections: z.array(z.strictObject({ heading: text, paragraphs })).min(1),
    services: z.array(entryId('services').pipe(reference('services'))).min(1),
    faq: z.array(z.strictObject({ question: text, answer: text })).default([]),
    nearby: z.array(entryId('locations').pipe(reference('locations'))).default([]),
};

const locations = defineCollection({
    loader: jsonEntries('locations', ['index']),
    schema: z.discriminatedUnion('type', [
        z.strictObject({ ...locationFields, type: z.literal('bezirk') }),
        z.strictObject({ ...locationFields, type: z.literal('ortsteil'), bezirk: text }),
    ]),
});

export const collections = { services, locations };
