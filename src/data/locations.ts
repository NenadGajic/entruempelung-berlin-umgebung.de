import { getCollection } from 'astro:content';

export function locationPath(slug: string) {
    return '/berlin/' + slug;
}

export async function getPublishedLocations() {
    const locations = await getCollection('locations', ({ data }) => !data.draft);
    return locations.sort((a, b) => a.id.localeCompare(b.id));
}
