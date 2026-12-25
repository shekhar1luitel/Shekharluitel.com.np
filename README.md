# ShekharLuitel.com.np

Shekhar Luitel’s portfolio: hand-built static HTML, CSS and vanilla JavaScript. No build step.

## How it is served

- GitHub Pages serves the **root of `main`** as it is (`.nojekyll`, custom domain in `CNAME`).
- Cloudflare sits in front as a proxy and cache. After a push, the plain URLs can serve the old HTML until Cloudflare's cache refreshes (or is purged). A `?query` skips the cache, so don't use one to check a deploy.
- Every file in the repo is public at its path, so keep drafts and private notes out of it.

## Pages

| Path | Files |
|---|---|
| `/` | `index.html`, `css/night.css`, `js/night.js` (live Nepal-time sky, weather, terminal) |
| `/blog/` | `blog/index.html` (same CSS/JS as the homepage) |
| `/blog/<post>/` | `blog/<post>/index.html`, `css/night-pages.css`, `css/developer.css`, `js/trail.js` (altitude reading trail, share button) |
| `/resume/` | `resume/index.html` (inline styles, print-ready) |
| 404 | `404.html` |

`js/mode.js` runs in the `<head>` of every page and picks day or night from real sunrise/sunset in Lalitpur.

## Editing

- CSS/JS links carry `?v=N`. Bump `N` on every page that uses the file when you change it, or browsers keep the old copy.
- New post: copy an existing `blog/<post>/` folder, then add it to `blog/index.html`, `feed.xml` (with a `media:content` line pointing at its share image) and `sitemap.xml`. Read time = words ÷ 200, rounded up; it appears on the post, its cards on `index.html` and `blog/index.html`, and in other posts' related cards. Add the post to `llms.txt` too. On `blog/index.html` the newest post is the feature card: point the card at it and move the `is-featured` class onto its `hub-row` (that row is hidden while no filter is on).
- Local preview: `python3 -m http.server 8765` in the repo root.
- Homepage scenes are one screen each (only the logbook scrolls). After layout changes check real viewports, not screen sizes: 1366×657 and 1280×649 (budget laptops), 1024×768, 820×1180, 390×664, 375×553 (iPhone SE in Safari) and 844×390 (phone sideways). Height tiers sit next to the scene rules at the top of `css/night.css`. If the hero copy still outgrows the screen (large browser text, odd sizes), `night.js` adds `.hero-flow` and the hero scrolls with the facts strip after the copy. Also sweep widths 320–1440: breakpoint edges (320, 901–1100) are where things broke.
- "Read as one page" (second skip link on the homepage, `?onepage=1`, remembered in localStorage, undone by `?onepage=0`): the plain scrolling layout reduced motion gets, so screen readers can reach every section and heading. Code paths that skip work under reduced motion also check `html.one-page`.
- Blog list thumbnails are 320px copies in `images/thumb/` (jpg + webp, `magick in -resize 320x -strip -quality 75 out`): a new post with a photo needs one, the full photo is ~5–10× the bytes for a 150px slot.
- Printing: `night.js` drops `html.scenes` on `beforeprint`, so homepage print rules must not rely on it; check with a fresh browser profile (`?v=` CSS is cached).
- Résumé PDF: after editing `resume/index.html`, rebuild `resume/Shekhar-Luitel-Resume.pdf` (A4) with the local preview running:
  `chromium --headless=new --no-pdf-header-footer --virtual-time-budget=5000 --print-to-pdf=resume/Shekhar-Luitel-Resume.pdf http://localhost:8765/resume/`

### Share cards

Posts without a wide photo get a 1200×630 card in `images/og-<slug>.jpg` (used by `og:image` and `twitter:image`). To make one, fill in the placeholders in `tools/og-card.html` (wrap a word of the title in `<em>` to colour it), save the result as `card.html`, then:

```sh
chromium --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=4000 --screenshot=card.png card.html
magick card.png -strip -quality 84 images/og-<slug>.jpg
```


## Live data

Weather, air quality and trek-camp temperatures come from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, no key). Its free tier is for non-commercial use.

The Bikram Sambat calendar table in `js/night.js` covers 2083–2084 BS only. Extend it before 2085 BS (April 2028). Lunar festival dates (`FEST_Y`) are filled in for 2083 BS only: add 2084 from the government holiday list before April 2027.

## License

MIT © 2024 Shekhar Luitel
