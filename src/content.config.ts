import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const paragraphs = z.array(text).min(1);
const imagePath = text.startsWith('/assets/img/');
const order = z.number().int().positive();

const services = defineCollection({
    loader: glob({
        base: './src/content/services',
        pattern: '*.json',
        generateId: ({ entry }) => {
            const slug = entry.slice(0, -'.json'.length);
            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === 'anfrage') {
                throw new Error(`Invalid or reserved service slug: ${slug}`);
            }
            return slug;
        },
    }),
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

export const collections = { services };
