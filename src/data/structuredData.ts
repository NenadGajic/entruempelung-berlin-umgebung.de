import type { CollectionEntry } from 'astro:content';
import { berlinPath, locationPath } from './locations';
import site from './site.json';

type Location = CollectionEntry<'locations'>;

export const absolute = (path: string) => new URL(path, site.baseUrl).href;
export const websiteId = absolute('/#website');
export const businessId = absolute('/#business');
export const berlinImage = '/assets/img/berlin-brandenburg.jpg';

const berlin = { '@type': 'City', '@id': absolute(berlinPath + '#city'), name: 'Berlin' };

export function berlinOverview(locations: Location[]) {
    return {
        '@type': 'CollectionPage',
        isPartOf: { '@id': websiteId },
        about: berlin,
        hasPart: locations.length ? locations.map(({ id, data }) => {
            const url = absolute(locationPath(id));
            return { '@type': 'WebPage', '@id': url + '#webpage', name: data.h1, url };
        }) : undefined,
    };
}

export function locationPage({ id, data }: Location, services: CollectionEntry<'services'>[]) {
    const url = absolute(locationPath(id));
    const district = {
        '@type': 'AdministrativeArea',
        name: data.type === 'bezirk' ? data.name : data.bezirk,
        containedInPlace: berlin,
    };
    const area = data.type === 'bezirk'
        ? district
        : { '@type': 'Place', name: data.name, containedInPlace: district };

    return {
        '@type': 'WebPage',
        isPartOf: { '@id': absolute(berlinPath + '#webpage') },
        about: { '@id': url + '#area', ...area },
        mainEntity: services.map(service => ({
            '@type': 'Service',
            '@id': url + '#service-' + service.id,
            name: service.data.label + ' in ' + data.name,
            serviceType: service.data.label,
            url: absolute('/' + service.id),
            areaServed: { '@id': url + '#area' },
            provider: { '@id': businessId },
        })),
        hasPart: data.faq.length ? data.faq.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })) : undefined,
    };
}

export type BerlinPage = ReturnType<typeof berlinOverview | typeof locationPage>;
