# Retaking the screenshots

The hero and the "Describe has no settings menus." section use real screenshots of the browser
(the change-browse repo), in `assets/img/shots/`. To retake them:

1. Make a work folder and set `SHOTS_DIR` to it, and `CHANGE_BROWSE_REPO` to the browser's checkout
   (built once with `./run.sh`). Compile the window finder: `swiftc -O -o "$SHOTS_DIR/winid" winid.swift`.
2. For each look, make a setup folder `"$SHOTS_DIR/setup-<name>"` with `settings.json`
   `{ "config": "main" }` and `configs/main` copied from a template in the browser repo
   (`vertical-tabs`, `horizontal-tabs`, `windows-98`), or from `arc-config/` here for the Arc look.
   Each setup folder gets data of its own, so your own tabs aren't touched.
3. Open each once (`./shoot.sh <name>`), so the browser makes its data folder.
4. `python3 seed.py vertical-tabs horizontal-tabs windows-98 arc` writes the same tabs and pins into
   each one. Site icons only appear once a page has loaded, so show each tab once in one setup,
   then copy the `site_icon` and `page_with_icon` tables of its `core.db` into the others.
5. `./shoot.sh <name>` opens a 1200×750 window, brings it to the front, and captures it without a
   shadow to `"$SHOTS_DIR/<name>.png"` (2400×1500). The terminal needs Screen Recording and
   Accessibility permission.
6. The home-button frame (`arc-home.png`) is the Arc setup with `arc-home-button.diff` applied to
   its `mods/vertical-tabs/main.js`, after pressing the new home button so DuckDuckGo is showing.
   Undo the diff afterwards.
7. `node export.js [name...]` (with `sharp` installed) writes the AVIF and WebP sizes to
   `assets/img/shots/`, for every frame or only the ones named.
8. `og.html` is the social image: render it at 1200×630 to `assets/img/og.png`.

`arc-config/` is a mock-up for the website: the vertical-tabs template with a lavender theme,
favourites as tiles, a "Clear" divider, space dots, and an `arc-frame` mod that sets the page in
from the window's edge. It isn't a template of the browser.
