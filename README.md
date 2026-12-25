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
- Each key in `src/data/services.json` generates one service URL via `src/pages/[service].astro`. The service type lives in `src/data/pages.ts`. Adding a new service also requires checking the navigation, contact options and query parameter allowlist in `src/scripts/form.js`.
- `src/data/site.json` supplies the production URL, SEO defaults and business details to `src/layouts/Layout.astro`. Edit `businessPhone` and `businessEmail` there to update contact links and JSON-LD together. `PhoneLink.astro` preserves the display formatting and strips separators from the dialing link.
- Shared markup lives in `src/components/`. Static files in `public/` retain their site paths.
- The layout imports `src/styles/style.css`, which loads Bootstrap first, then shared styles from `src/styles/modules/` and accessibility overrides last. The homepage also imports `src/styles/home.css` for animations, Swiper and the hero. Use root-relative URLs for public assets.
- Astro bundles and minifies CSS and JavaScript. External bundles use hashed filenames in `dist/_astro/`.
- Add vanilla JavaScript in `src/scripts/` and reference it with a relative `<script src="…"></script>` in the relevant Astro file. The layout loads the menu, the homepage loads the slider with Swiper, and the contact page loads the form.
- `src/pages/sitemap.xml.ts` includes the homepage, contact page and all service URLs. Add new route families there as they launch.

## Future Berlin location pages

Keep location data separate from service data. A route such as `src/pages/berlin/[slug].astro` can generate one page per published location from a typed collection, with its own local content, title, description, breadcrumbs and relevant service links. Reuse the layout and add the same published locations to the sitemap. No location pages are published yet.
