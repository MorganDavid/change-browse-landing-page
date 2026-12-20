# Describe website

Landing page (and, later, docs) for Describe. Plain HTML, CSS and JavaScript: no build step.
Hosted on GitHub Pages.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Layout

```
index.html              Landing page
404.html                Served by GitHub Pages for missing paths (self-contained)
assets/theme/           Colours for light and dark mode (theme.css) and the header toggle (theme.js)
assets/css/base.css     Shared: font, reset, buttons, header, footer
assets/css/home.css     Landing page only
assets/js/hero.js       Hero animation (pauses off-screen, in background tabs and for reduced motion)
assets/fonts/           Self-hosted Inter (variable, Latin subset)
assets/img/og.png       Social sharing image, 1200×630
assets/img/shots/       Real screenshots of the browser, AVIF and WebP
tools/screenshots/      How to retake them, and the Arc-style config they use
favicon.svg, favicon-32.png, apple-touch-icon.png
robots.txt, sitemap.xml
.nojekyll               Serve files as-is, no Jekyll processing
```

## Adding docs

Put pages under `docs/` (e.g. `docs/index.html`, `docs/getting-started/index.html`), link
`../assets/css/base.css` (adjust depth) for the shared header, footer, type and buttons, and
add a `docs.css` for anything docs-specific. Keep links relative so the site works both on a
custom domain and at `https://<user>.github.io/<repo>/`. Add each page to `sitemap.xml`.

## Going live

The site is served by GitHub Pages at `https://describebrowser.com/` (the `CNAME` file). The URL
is also in `index.html`, `robots.txt` and `sitemap.xml`: social images and the canonical URL must
be absolute.

Downloads aren't out yet: where they will be, the page says "Coming soon". The GitHub links have
`data-soon`, and `assets/js/soon.js` answers a click with a "Coming soon" alert. When the browser
is public, give them the repository's address and remove `data-soon`.

In the repository's **Settings › Pages**, deploy from the `main` branch, folder `/ (root)`.
Under **Custom domain** enter `describebrowser.com`, and once the certificate is ready, tick
**Enforce HTTPS**.

## Screenshots and the social image

See `tools/screenshots/README.md`.
