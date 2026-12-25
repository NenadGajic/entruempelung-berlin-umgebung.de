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

Playwright starts and stops an isolated Astro preview on port 4391. The suite uses the existing `dist/` output. CI runs the same tests after the build. The shared routes in `tests/routes.ts` cover the homepage, contact page, Berlin overview, all services and published Berlin locations. Add other route families there as they launch.

The tests cover page rendering, desktop and mobile navigation, conditional form fields, mocked submissions, links and assets, metadata and structured data, sitemap coverage and responsive layouts. Run a single file with `npm run test:e2e -- responsive.spec.ts`.

Run `npm run test:e2e -- locations.spec.ts` to check the Berlin overview against actual publication flags and exercise the full location flow. The dedicated tests build an isolated site with synthetic districts, localities and drafts under `test-results/`. They use a temporary local port and clean up the copy afterward. No real location needs to be published for these tests.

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
- Pass an ordered `breadcrumbs` array of `{ name, url }` to the layout on inner pages. It supplies both `Breadcrumbs.astro` and the JSON-LD breadcrumb list. The optional `heading` prop overrides the heading, which defaults to the service name or the final breadcrumb label.
- Shared markup lives in `src/components/`. Static files in `public/` retain their site paths.
- The layout imports `src/styles/style.css`, which loads Bootstrap first, then shared styles from `src/styles/modules/` and accessibility overrides last. The homepage also imports `src/styles/home.css` for animations, Swiper and the hero. Use root-relative URLs for public assets.
- Astro bundles and minifies CSS and JavaScript. External bundles use hashed filenames in `dist/_astro/`.
- Add vanilla JavaScript in `src/scripts/` and reference it with a relative `<script src="…"></script>` in the relevant Astro file. The layout loads the menu, the homepage loads the slider with Swiper, and the contact page loads the form.
- `src/pages/sitemap.xml.ts` includes the homepage, contact page, Berlin overview, all service URLs and published Berlin locations. Add new route families there as they launch.

## Berlin location collection

The footer links to `/berlin`. The overview groups published locations by district and sorts districts and localities by their German names. Use the same spelling for the district's `name` and its localities' `bezirk`. A locality can appear before its district page is published. Only published pages receive links. When there are no published locations, the overview still offers service links and booking information.

Edit one German JSON file per location in `src/content/locations/`. Use `mitte.json` as a published example and set `draft` to `true` in new files until they are ready. The filename without `.json` is the location ID and URL slug under `/berlin/`. Use lowercase ASCII letters, digits and hyphens. Reserve `index` for the overview and `berlin` at the site root for this route family.

- Use `type: "bezirk"` for a district. For a locality use `type: "ortsteil"` and supply the parent district name in `bezirk`. Give a district and a locality with the same name distinct filenames.
- Set `name`, `h1`, `meta_title` and `meta_description`. An optional `og_image` points to a public image under `/assets/img/`. The overview image is the default for location pages.
- Add `intro_paragraphs` and at least one local section with a heading and paragraphs. Use `faq` for optional question and answer pairs.
- List at least one existing service slug in `services`. Optional `nearby` entries use other location slugs. Astro resolves both lists as collection references.
- New locations default to `draft: true`. Set `draft` to `false` to include a location in the next build. `src/pages/berlin/[slug].astro` renders it with `LocationPage.astro` at `/berlin/<slug>`. The overview, location routes, internal links and sitemap all use `getPublishedLocations()`. Omitted or true draft flags keep an entry unpublished.
- Each service page links to the Berlin overview and the published locations that list that service. Published districts and localities link to one another when the district names match. Keep the parent district name even when its own page is a draft.
- The template preserves the order of `nearby` links and skips drafts, self-links, duplicates and locations already linked through the district hierarchy. It omits empty link and FAQ sections. A single service preselects the inquiry form. Multiple services leave the choice open.

### Location metadata and structured data

The Berlin overview lists published pages in its `CollectionPage` JSON-LD. Each location uses the same title, description and social image sources for the page and its sharing metadata. Its visible breadcrumb trail and `BreadcrumbList` both follow Home → Berlin → location.

`src/data/structuredData.ts` describes each district as an `AdministrativeArea` within Berlin and each locality as a `Place` within its district. The location's `WebPage` includes the listed services and any visible questions and answers. All services refer to the same business from `src/data/site.json`. Locations describe service coverage without creating separate business listings.
