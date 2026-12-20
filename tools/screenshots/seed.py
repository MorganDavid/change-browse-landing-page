import sqlite3, uuid, json, glob, sys, os, time
# A pinned page that differs from the tab's page shows the pin as "icon / title".
WIKIPEDIA = {"url": "https://en.wikipedia.org/wiki/Main_Page", "title": "Wikipedia"}
TABS = [  # (url, title, section, pinned page, shown)
  ("https://github.com/", "GitHub", "favorites", None, False),
  ("https://news.ycombinator.com/", "Hacker News", "favorites", None, False),
  ("https://duckduckgo.com/", "DuckDuckGo", "favorites", None, False),
  ("https://en.wikipedia.org/wiki/Mount_Fuji", "Mount Fuji - Wikipedia", "pinned", WIKIPEDIA, False),
  ("https://www.rust-lang.org/", "Rust Programming Language", "normal", None, True),
  ("https://en.wikipedia.org/wiki/Web_browser", "Web browser - Wikipedia", "normal", None, False),
  ("https://developer.mozilla.org/en-US/", "MDN Web Docs", "normal", None, False),
]
base = os.path.expanduser("~/Library/Application Support/com.describebrowser.browser/other-setups/")
for name in sys.argv[1:]:
    d = glob.glob(base + f"setup-{name}-*")[0]
    now = int(time.time() * 1000)
    core = sqlite3.connect(d + "/core.db")
    core.execute("delete from tab")
    ids = []
    for i, (url, title, _, _, shown) in enumerate(TABS):
        u = uuid.uuid4(); ids.append(u)
        core.execute("insert into tab (id,url,title,opened_at,last_viewed_at,is_shown) values (?,?,?,?,?,?)",
                     (u.bytes, url, title, now - 1000 * (len(TABS) - i), now if shown else None, 1 if shown else 0))
    core.commit()
    org = [m for m in glob.glob(d + "/mods/*") if open(m + "/name.txt").read().strip() == "tab-organizer"][0]
    db = sqlite3.connect(org + "/data.db")
    db.execute("delete from item")
    for i, (u, t) in enumerate(zip(ids, TABS)):
        db.execute("insert into item (id,value) values (?,?)", (uuid.uuid4().bytes, json.dumps(
            {"type": "tab", "tabId": str(u), "folder": None, "section": t[2],
             "pinnedPage": t[3] or ({"url": t[0], "title": t[1]} if t[2] != "normal" else None), "position": i})))
    db.commit()
    print(name, "seeded")
