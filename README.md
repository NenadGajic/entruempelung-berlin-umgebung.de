# Entrümpelung Berlin und Umgebung

German marketing site built with Astro and TypeScript. Netlify runs `npm run build` on Node 24 and publishes the static files in `dist/`.

## Local development

Use Node 24 (see `.nvmrc`). With nvm installed, run the following from the repository root.

```sh
nvm use
npm ci
npm run dev
```

Open the URL printed by Astro. Run `npm run check` for type checking and a production build. Use `npm run preview` to inspect that build. The local servers do not process Netlify Forms or inject reCAPTCHA.

## Editing the site

- The homepage and contact page live in `src/pages/index.astro` and `src/pages/anfrage.astro`.
- Each key in `src/data/services.json` generates one service URL via `src/pages/[service].astro`. The service type lives in `src/data/pages.ts`. Adding a new service also requires checking the navigation, contact options and query parameter allowlist in `public/assets/js/form.js`.
- `src/data/site.json` supplies the production URL, SEO defaults and business details to `src/layouts/Layout.astro`. The layout renders metadata and JSON-LD.
- Shared markup lives in `src/components/`. Static files in `public/` retain their site paths.
- Edit site styles in `public/assets/css/modules/`. The import order in `public/assets/css/style.css` controls the cascade. Add new modules there and keep accessibility overrides last. Use root-relative URLs for assets in modules.
- Development loads CSS imports directly. The production build folds them into `/assets/css/style.css` and minifies the copied CSS and JavaScript.
- `src/pages/sitemap.xml.ts` includes the homepage, contact page and all service URLs. Add new route families there as they launch.

## Future Berlin location pages

Keep location data separate from service data. A route such as `src/pages/berlin/[slug].astro` can generate one page per published location from a typed collection, with its own local content, title, description, breadcrumbs and relevant service links. Reuse the layout and add the same published locations to the sitemap. No location pages are published yet.
