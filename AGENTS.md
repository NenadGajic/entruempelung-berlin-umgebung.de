# Repository guide

This German-language site uses Astro, TypeScript, Bootstrap 5, vanilla JavaScript and Swiper. Netlify publishes static HTML. See README.md for the project structure.

## Development

- Use Node 24 and npm ci. Run npm run dev during development and npm run check before committing. Use npm run preview to inspect the production build.
- Edit src/, public/, scripts/ and project configuration. Leave generated dist/, .astro/, dependencies and reference-only template/ untouched.
- Keep user-facing copy in German and use absolute site paths for internal links. Reuse components and preserve page metadata overrides.
- Keep canonical URLs and schema synchronized with src/data/site.json. Emit WebSite and LocalBusiness on every page, BreadcrumbList on non-home pages and Service on service pages. Update src/pages/sitemap.xml.ts when adding route families.
- Astro bundles src/styles/style.css globally and src/styles/home.css on the homepage. Keep public asset paths stable. Optimize JPEGs at quality 80. PNG optimization and WebP migrations are deferred.
- Keep vanilla JS in src/scripts/ and use Astro-processed script tags in the layout or relevant page. Preserve mobile menu cloning and popup behavior in menu.js and homepage Swiper behavior in slider.js.
- Legal pages and automated legal checks remain deferred.

## Contact form

Preserve the Netlify form in src/pages/anfrage.astro, including name="contact", method="POST", data-netlify="true", hidden form-name, honeypot, reCAPTCHA attributes and node. Keep IDs contact-form, form-success, form-submit-button, form-status, form-error and service. Preserve conditional-group elements, query preselection, disabled hidden controls, URL-encoded POST to / and inline feedback in form.js.

## Validation

Check dist/ for every page, working assets and sitemap.xml. Spot-check navigation, metadata, canonical URLs, JSON-LD, the slider and conditional form fields. Test loading, error and success responses with mocked submissions locally.
