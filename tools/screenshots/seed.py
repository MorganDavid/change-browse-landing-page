import sqlite3, uuid, json, glob, sys, os, time
TABS = [  # (url, title, pinned, shown)
  ("https://github.com/", "GitHub", True, False),
  ("https://news.ycombinator.com/", "Hacker News", True, False),
  ("https://duckduckgo.com/", "DuckDuckGo", True, False),
  ("https://www.rust-lang.org/", "Rust Programming Language", False, True),
  ("https://en.wikipedia.org/wiki/Web_browser", "Web browser - Wikipedia", False, False),
  ("https://en.wikipedia.org/wiki/Mount_Fuji", "Mount Fuji - Wikipedia", False, False),
  ("https://developer.mozilla.org/en-US/", "MDN Web Docs", False, False),
]
base = os.path.expanduser("~/Library/Application Support/dev.changebrowse.browser/other-setups/")
for name in sys.argv[1:]:
    d = glob.glob(base + f"setup-{name}-*")[0]
    now = int(time.time() * 1000)
    core = sqlite3.connect(d + "/core.db")
    core.execute("delete from tab")
    ids = []
    for i, (url, title, pinned, shown) in enumerate(TABS):
        u = uuid.uuid4(); ids.append(u)
        core.execute("insert into tab (id,url,title,opened_at,last_viewed_at,is_shown) values (?,?,?,?,?,?)",
                     (u.bytes, url, title, now - 1000 * (len(TABS) - i), now if shown else None, 1 if shown else 0))
    core.commit()
    org = [m for m in glob.glob(d + "/mods/*") if open(m + "/name.txt").read().strip() == "tab-organizer"][0]
    db = sqlite3.connect(org + "/data.db")
    db.execute("delete from item")
    for i, (u, t) in enumerate(zip(ids, TABS)):
        db.execute("insert into item (id,value) values (?,?)", (uuid.uuid4().bytes, json.dumps(
            {"type": "tab", "tabId": str(u), "folder": None, "pinned": t[2], "position": i})))
    db.commit()
    print(name, "seeded")
