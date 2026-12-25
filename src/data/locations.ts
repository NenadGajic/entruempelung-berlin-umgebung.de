import { getCollection, type CollectionEntry } from 'astro:content';

type Location = CollectionEntry<'locations'>;

export const berlinPath = '/berlin';

export function locationPath(slug: string) {
    return berlinPath + '/' + slug;
}

export function locationLabel({ data }: Location) {
    return data.type === 'bezirk' ? 'Bezirk ' + data.name : 'Ortsteil ' + data.name;
}

export async function getPublishedLocations() {
    const locations = await getCollection('locations', ({ data }) => !data.draft);
    return locations.sort((a, b) => a.id.localeCompare(b.id));
}

function byName(a: Location, b: Location) {
    return a.data.name.localeCompare(b.data.name, 'de');
}

export async function getServiceLocations(slug: string) {
    const locations = await getPublishedLocations();
    return locations.filter(({ data }) => data.services.some(service => service.id === slug)).sort(byName);
}

export async function getLocationLinks({ id, data }: Location) {
    const locations = await getPublishedLocations();
    const district = data.type === 'ortsteil'
        ? locations.find(entry => entry.data.type === 'bezirk' && entry.data.name === data.bezirk)
        : undefined;
    const localities = data.type === 'bezirk'
        ? locations.filter(entry => entry.data.type === 'ortsteil' && entry.data.bezirk === data.name).sort(byName)
        : [];

    // Keep the editor's nearby order without repeating the hierarchy or linking back to this page.
    const available = new Map(locations.map(entry => [entry.id, entry]));
    available.delete(id);
    if (district) available.delete(district.id);
    for (const entry of localities) available.delete(entry.id);
    const nearby: Location[] = [];
    for (const ref of data.nearby) {
        const entry = available.get(ref.id);
        if (!entry) continue;
        nearby.push(entry);
        available.delete(ref.id);
    }
    return { district, localities, nearby };
}
