import { getCollection, type CollectionEntry } from 'astro:content';

export type ServiceSlug = CollectionEntry<'services'>['id'];
export type Breadcrumb = { name: string; url: string };
type FormGroup = keyof CollectionEntry<'services'>['data']['form_fields'];

const entries = await getCollection('services');
const definitions = new Map(entries.map(({ id, data }) => [id, data]));

export function requestUrl(slug?: ServiceSlug) {
    if (slug === undefined) return '/anfrage';
    if (!definitions.has(slug)) throw new Error(`Unknown inquiry service: ${slug}`);
    return '/anfrage?service=' + encodeURIComponent(slug);
}

export const services = entries.sort((a, b) => a.data.order - b.data.order).map(({ id: slug, data }) => {
    const url = '/' + slug;
    return {
        ...data,
        slug,
        url,
        requestUrl: requestUrl(slug),
        breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: data.label, url },
        ],
        related_services: data.related_services.map(target => {
            const related = definitions.get(target);
            if (!related) throw new Error(`Unknown related service "${target}" on "${slug}"`);
            return { label: related.related_label ?? related.h1, url: '/' + target };
        }),
    };
});

export type Service = typeof services[number];

export function servicesForGroup(group: FormGroup) {
    return services.filter(service => service.form_fields[group]).map(service => service.slug).join(',');
}
