# Retaking the screenshots

The hero and the "You can change almost anything." section use real screenshots of the browser
(the change-browse repo), in `assets/img/shots/`. To retake them:

1. Make a work folder and set `SHOTS_DIR` to it, and `CHANGE_BROWSE_REPO` to the browser's checkout
   (built once with `./run.sh`). Compile the window finder: `swiftc -O -o "$SHOTS_DIR/winid" winid.swift`.
2. For each look, make a setup folder `"$SHOTS_DIR/setup-<name>"` with `settings.json`
   `{ "config": "main" }` and `configs/main` copied from a template in the browser repo
   (`vertical-tabs`, `horizontal-tabs`, `windows-98`, `arc`).
   Each setup folder gets data of its own, so your own tabs aren't touched.
3. Open each once (`./shoot.sh <name>`), so the browser makes its data folder.
4. `python3 seed.py vertical-tabs horizontal-tabs windows-98 arc` writes the same tabs and pins into
   each one (in `~/Library/Application Support/com.describebrowser.browser/other-setups/`): three
   favorites, a pinned Wikipedia tab that has left its pinned page (so it shows "W / Mount Fuji"),
   and three normal tabs. Site icons only appear once a page has loaded, so show each tab once in one setup,
   then copy the `site_icon` and `page_with_icon` tables of its `core.db` into the others.
5. `./shoot.sh <name>` opens a 1200×750 window, brings it to the front, zooms the page out three
   steps (so rust-lang.org shows its wide layout), and captures it without a shadow to
   `"$SHOTS_DIR/<name>.png"`. Shoot on a Retina screen, so it's 2400×1500. To hide the page's
   scroll bar while a mouse is connected, run
   `defaults write com.describebrowser.browser AppleShowScrollBars WhenScrolling` first and
   `defaults delete com.describebrowser.browser AppleShowScrollBars` after. The terminal needs
   Screen Recording and Accessibility permission.
6. The home-button frame (`arc-home.png`) is the Arc setup with `arc-home-button.diff` applied to
   its `mods/vertical-tabs/main.js`, after pressing the new home button so DuckDuckGo is showing.
   Undo the diff afterwards.
7. `node export.js [name...]` (with `sharp` installed) writes the AVIF and WebP sizes to
   `assets/img/shots/`, for every frame or only the ones named.
8. `og.html` is the social image: render it at 1200×630 to `assets/img/og.png`.

`arc-config/` is the older mock-up of the Arc look, from before the browser had an `arc` template.
The current shots use the template.
