import data from './services.json';

export type ServiceSlug = keyof typeof data;
export type Breadcrumb = { name: string; url: string };
type FormGroup = 'address' | 'property' | 'disposal' | 'transport';

interface ServiceDefinition {
    label: string;
    nav_label?: string;
    footer_label?: string;
    form_label?: string;
    related_label?: string;
    submenu?: boolean;
    footer_order: number;
    form_fields: Partial<Record<FormGroup, boolean>>;
    card?: { title?: string; alt?: string; description: string };
    h1: string;
    meta_title: string;
    meta_description: string;
    og_image: string;
    hero: { src: string; alt: string };
    sidebar?: { title: string; items: string[] };
    heading: string;
    intro_paragraphs: string[];
    detail_heading?: string;
    detail_paragraphs?: string[];
    list_heading?: string;
    list_items?: string[];
    related_services: string[];
}

const definitions: Record<string, ServiceDefinition> = data;

export function requestUrl(slug?: ServiceSlug) {
    return slug ? '/anfrage?service=' + encodeURIComponent(slug) : '/anfrage';
}

const slugs = Object.keys(data) as ServiceSlug[];
export const services = slugs.map(slug => {
    const definition = definitions[slug];
    const url = '/' + slug;
    return {
        ...definition,
        slug,
        url,
        requestUrl: requestUrl(slug),
        breadcrumbs: [
            { name: 'Home', url: '/' },
            { name: definition.label, url },
        ],
        related_services: definition.related_services.map(target => {
            if (!Object.hasOwn(definitions, target)) {
                throw new Error(`Unknown related service "${target}" on "${slug}"`);
            }
            const related = definitions[target];
            return { label: related.related_label ?? related.h1, url: '/' + target };
        }),
    };
});

export type Service = typeof services[number];

export function servicesForGroup(group: FormGroup) {
    return services.filter(service => service.form_fields[group]).map(service => service.slug).join(',');
}
