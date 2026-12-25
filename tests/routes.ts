import services from '../src/data/services.json' with { type: 'json' };

export const routes = [
    { path: '/', heading: 'Unkomplizierte Entrümpelung in Berlin und Umgebung' },
    { path: '/anfrage', heading: 'Online-Anfrage' },
    ...Object.entries(services).map(([slug, service]) => ({
        path: '/' + slug,
        heading: service.h1,
    })),
];
