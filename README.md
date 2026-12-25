# Entrümpelung Berlin und Umgebung

German marketing site built with Astro and TypeScript. Netlify runs `npm run build` on Node 24 and publishes the static files in `dist/`.

## Local development

Use Node 24 (see `.nvmrc`). With nvm installed, run the following from the repository root.

```sh
nvm use
npm ci
npm run dev
```

Open the URL printed by Astro. Run `npm run check` for type checking, a production build and tests of the generated Netlify contact form. Use `npm run preview` to inspect that build. The local servers do not process Netlify Forms or inject reCAPTCHA.

## Browser regression tests

Install the Playwright browser after `npm ci` and whenever the Playwright version changes. Run the tests against a fresh production build.

```sh
npx playwright install --only-shell chromium
npm run check
npm run test:e2e
```

Playwright starts and stops an isolated Astro preview on port 4391. The suite uses the existing `dist/` output. CI runs the same tests after the build. The shared routes in `tests/routes.ts` cover the homepage, contact page and every service in `src/content/services/`. Add other route families there as they launch.

The tests cover page rendering, desktop and mobile navigation, conditional form fields, mocked submissions, links and assets, metadata and structured data, sitemap coverage and responsive layouts. Run a single file with `npm run test:e2e -- responsive.spec.ts`.

## Contact form verification

`scripts/netlify-form.test.mjs` checks the HTML in `dist/anfrage/index.html` before Netlify processes it. It verifies form registration attributes, spam protection markup and field names, including fields hidden until a service is selected.

Live verification requires a Netlify deploy preview of the same commit. Check that reCAPTCHA loads on `/anfrage`. For an authorized test submission, use synthetic contact details and a unique marker in the notes. Confirm the marker appears in the site's Netlify Forms inbox under `contact` and in any configured notification destination. The success message alone cannot confirm delivery.

## Editing the site

- The homepage and contact page live in `src/pages/index.astro` and `src/pages/anfrage.astro`.
- Edit one JSON file per service in `src/content/services/`. Astro validates the collection against `src/content.config.ts` during `npm run check`. Keep filenames stable because `umzug.json`, for example, supplies both `/umzug` and the form value `umzug`.
- Use lowercase letters, digits and hyphens for new slugs. The contact route `anfrage` is reserved. Use existing slugs in `related_services`. The build checks these references when `src/data/pages.ts` derives links and breadcrumbs.
- Set `order` to control the menu, form and homepage cards. Set `submenu` for “Sonstiges” and `footer_order` for the footer. Add `card` and a matching `public/assets/img/icon/<slug>.png` to feature a service on the homepage.
- Set `form_fields` flags for the applicable groups (`address`, `property`, `disposal`, `transport`). Pass a service slug to `RequestButton.astro` to preselect it, or omit it for a general inquiry. The form accepts query values only from its generated service options.
- `src/data/site.json` supplies the production URL, SEO defaults and business details to `src/layouts/Layout.astro`. Edit `businessPhone` and `businessEmail` there to update contact links and JSON-LD together. `PhoneLink.astro` preserves the display formatting and strips separators from the dialing link.
- Pass an ordered `breadcrumbs` array of `{ name, url }` to the layout on inner pages. It supplies both `Breadcrumbs.astro` and the JSON-LD breadcrumb list. The heading uses the service name or the final breadcrumb label.
- Shared markup lives in `src/components/`. Static files in `public/` retain their site paths.
- The layout imports `src/styles/style.css`, which loads Bootstrap first, then shared styles from `src/styles/modules/` and accessibility overrides last. The homepage also imports `src/styles/home.css` for animations, Swiper and the hero. Use root-relative URLs for public assets.
- Astro bundles and minifies CSS and JavaScript. External bundles use hashed filenames in `dist/_astro/`.
- Add vanilla JavaScript in `src/scripts/` and reference it with a relative `<script src="…"></script>` in the relevant Astro file. The layout loads the menu, the homepage loads the slider with Swiper, and the contact page loads the form.
- `src/pages/sitemap.xml.ts` includes the homepage, contact page and all service URLs. Add new route families there as they launch.

## Future Berlin location pages

Keep location data separate from service data. A route such as `src/pages/berlin/[slug].astro` can generate one page per published location from a typed collection, with its own local content, title, description, breadcrumbs and relevant service links. Reuse the layout and add the same published locations to the sitemap. No location pages are published yet.
