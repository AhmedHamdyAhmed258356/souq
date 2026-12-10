# Souq

Souq is a storefront site for a fictional Cairo design shop: 85 objects across six departments, photographed on one warm ground. It is a hand-built static site — HTML, CSS and vanilla JavaScript, no framework, no build step, nothing to install.

## Pages

| File | What it is |
| --- | --- |
| `entry.html` | The entry page. Full-screen hero film, scroll-driven story panels, departments rail, then the site's front door. |
| `index.html` | The home page. |
| `shop.html` | The catalogue: all 85 objects, filtered by department. |
| `product.html` | A single product page, rendered from `data/products.json`. |
| `credits.html` | Photo credits. |

## Run it

Any static file server works. From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/entry.html>.

Opening the files straight from disk mostly works, but the entry page's hero film and the product pages fetch data over HTTP, so serve the folder rather than double-clicking the HTML.

## How it is put together

- `css/main.css` — the shared shell: fixed nav, menu overlay, bottom bar, departments rail, footer, legal row, and the shop and product layouts.
- `css/entry.css` — the entry page only: hero film and scene, story panels and their scroll behaviour, the scroll cue, and the responsive rules.
- `js/entry.js` — entry page behaviour: hero film loading, story scroll, the Cairo clock in the bottom bar, and the section label.
- `js/motion.js` — reveal and mask animations shared across pages.
- `js/app.js` — shared page behaviour: menu overlay, department filtering, product rendering.
- `js/vendor` — GSAP, ScrollTrigger and Lenis, vendored so the site has no external dependencies.
- `data/products.json` — the catalogue. Every product page and the shop grid render from it.
- `assets/img` — catalogue photography and the six hero stills.
- `assets/video` — the hero film in two cuts, plus posters. See below.
- `assets/fonts` — the two typefaces used across the site.

## The hero film

The entry page picks a cut at runtime, based on viewport width:

- phones and narrow windows get `assets/video/fennec-1080-phone.mp4` (1080 x 680, ~380 KB)
- everything wider gets `assets/video/fennec-1080.mp4` (1920 x 1080, ~1 MB)

Each has a matching poster JPEG. The film is skipped entirely on `prefers-reduced-data`, on a 2G/3G connection, or when the browser reports `saveData`; the six hero stills stand in for it in that case.

## Deployment

Static hosting only. The site is deployed on Cloudflare Pages; every file in this repository is the file that is served.
