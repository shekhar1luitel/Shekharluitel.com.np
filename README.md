# ShekharLuitel.com.np

Shekhar Luitel’s portfolio uses static HTML, CSS and JavaScript. The homepage, blog and résumé live in `index.html`, `blog/` and `resume/`. The homepage’s Nepal-time sky and interactive terminal use `js/night.js`, with shared day/night preferences in `js/mode.js`.

Eleventy copies those public pages and their assets into `dist/`. It also builds the additional Markdown pages, notes and project write-ups under `content/` using Nunjucks layouts.

## Project structure

```
assets/         Static assets (CSS, JS, images)
  css/
    base.css    Global tag styles and component rules
    themes.css  Theme tokens for light, dark, berry, and blueprint modes
    syntax.css  Minimal syntax highlighting overrides
  js/
    theme.js    Theme switcher (system/light/dark/berry/blueprint)
content/
  notes/        Markdown posts with front matter
  pages/        Top-level pages (home, work, notes, about, contact)
    work/       Project case studies referenced from the work index
includes/       Shared partials (header, footer)
layouts/        Base, home, page, work, and note layouts
```

## Getting started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server with live reload:
   ```bash
   npm run dev
   ```
   Eleventy will watch content and asset folders, rebuilding to `dist/` and serving via Browsersync.
3. Generate a production build:
   ```bash
   npm run build
   ```
   Outputs the static site to `dist/` for deployment.

## Theming

The public portfolio follows Nepal time by default. The morning and night buttons store an override in `localStorage`. The Markdown pages have a separate theme switcher that updates the `<html>` element's `data-theme` and `data-resolved-theme` attributes. Available options:

- `system` (default, follows OS preference)
- `light`
- `dark`
- `berry`
- `blueprint`

Color tokens live in `assets/css/themes.css`. Base typography, layout, and component rules stay in `assets/css/base.css` using tag selectors, custom elements (e.g., `<project-card>`), and attribute variants (e.g., `[variant="ghost"]`).

## Content authoring

- Edit `index.html` to update the portfolio’s featured work and `blog/` to update the public writing.
- Create additional Eleventy pages in `content/pages/` with front matter specifying a layout and permalink.
- Add notes in `content/notes/` with `layout: note.njk`, `date`, `tags`, and `excerpt` fields.
- Add project case studies under `content/pages/work/`, then reference them automatically via front matter (`order`, `featured`).

## Accessibility & SEO

- Skip link, semantic landmarks, ARIA-friendly navigation with `aria-current`.
- Inline critical CSS in the base layout to limit flash of unstyled content.
- The public feed (`/feed.xml`) and sitemap (`/sitemap.xml`) are maintained at the repository root and copied into the build.

## Deployment

### Netlify

1. Create a new Netlify site from your Git repository.
2. Set the build command to `npm run build` and the publish directory to `dist`.
3. Enable form notifications if you want Netlify to capture submissions from the contact form (`name="contact"`).

### Vercel

1. Import the repository into Vercel.
2. Use the default build command `npm run build` and output directory `dist` (configure under "Build & Output Settings").
3. Disable serverless functions—this is a purely static export.

## Performance targets

- Keep CSS payload under ~8 KB uncompressed across `base.css`, `themes.css`, and `syntax.css`.
- Avoid client-side frameworks. The public portfolio uses vanilla JavaScript and loads its optional 3D effect when enabled.

## License

MIT © 2024 Shekhar Luitel
