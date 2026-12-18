/* Hero demo: an agent gets a request, then the screenshot of the real app changes to match.
   One clock (t, in ms, growing for ever) drives the terminal; render(t) is a pure function of t
   except for the frame swap, which happens when the frame that should show changes. */
(function () {
  "use strict";

  var demo = document.getElementById("demo");
  var shot = document.getElementById("shot");
  if (!demo || !shot) return;

  var term = document.getElementById("term");
  var log = document.getElementById("term-log");
  var typedEl = document.getElementById("typed");
  var caret = document.getElementById("caret");
  var wave = document.getElementById("wave");
  var steps = document.getElementById("steps").querySelectorAll("button");
  var toggle = document.getElementById("play-toggle");

  var PROMPTS = [
    "Give me horizontal tabs",
    "Give me a blast from the past: Windows 98",
    "Arc is gone! Make me a replacement",
    "Give me a home button that links to DuckDuckGo",
    "Undo all my changes"
  ];
  // The look each prompt leads to. The last one returns to the first, so the loop has no seam.
  var FRAMES = ["horizontal", "win98", "arc", "home", "default"];
  var ALT = {
    "default": "Describe with its default layout: vertical tabs in a sidebar on the left.",
    horizontal: "Describe with horizontal tabs: address field and tabs in one row across the top.",
    win98: "Describe restyled as Windows 98 Internet Explorer: blue title bar, File and Edit menus, large toolbar buttons, address bar and status bar.",
    arc: "Describe restyled like Arc: tinted sidebar with pinned site tiles and the page set in as a card.",
    home: "The Arc-style browser with a new home button beside reload, showing DuckDuckGo."
  };

  var STEP = 7200;
  var TYPE_START = 400;
  var TYPE_MS = 32;
  var AFTER_TYPING = 350; // then the prompt is sent
  var BUILD = 1600;  // the agent works this long after the prompt is sent
  var REVEAL = 650;  // then the new look wipes in, left to right
  var PASS = 800;    // one sweep of the light band while it works
  var FOCUS_HOLD = 900; // the browser keeps attention this long after the swap
  var CARET_BLINK = 530;

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceQuery && reduceQuery.matches);

  var t = 0;
  var paused = reduce; // with reduced motion, nothing plays until asked
  var onScreen = true;
  var raf = 0;
  var last = 0;
  var lastHistoryKey = "";
  var lastTyped = null;
  var lastStep = -1;
  var firstHold = 2000; // on first load the typed prompt waits this long before it is sent

  // ---- Frames: one <picture> per look, stacked; only the top one is visible. ----
  var layers = { "default": shot.querySelector('[data-frame="default"]') };
  var ready = { "default": true };
  var shown = "default";
  var framesRequested = false;

  function requestFrames() {
    if (framesRequested) return;
    framesRequested = true;
    var model = layers["default"];
    var rename = function (text, name) { return text.replace(/default-/g, name + "-"); };
    FRAMES.forEach(function (name) {
      if (layers[name]) return;
      // Built from scratch, with every attribute set before the image starts loading.
      var layer = document.createElement("picture");
      layer.className = "layer";
      layer.setAttribute("data-frame", name);
      layer.setAttribute("aria-hidden", "true");
      var sources = model.querySelectorAll("source");
      for (var k = 0; k < sources.length; k++) {
        var source = document.createElement("source");
        source.type = sources[k].type;
        source.sizes = sources[k].sizes;
        source.srcset = rename(sources[k].getAttribute("srcset"), name);
        layer.appendChild(source);
      }
      var original = model.querySelector("img");
      var img = document.createElement("img");
      img.width = original.width;
      img.height = original.height;
      img.alt = "";
      img.decoding = "async";
      img.src = rename(original.getAttribute("src"), name);
      layer.appendChild(img);
      shot.insertBefore(layer, shot.firstChild);
      layers[name] = layer;
      var done = function () { ready[name] = true; if (paused) render(t); };
      var loaded = function () {
        if (img.decode) img.decode().then(done, done);
        else done();
      };
      if (img.complete && img.naturalWidth) loaded();
      else img.addEventListener("load", loaded, { once: true });
    });
  }

  // The look underneath and the one on top, which is clipped to the wipe's edge.
  var stack = "";
  function showFrames(under, top, edge) {
    var key = under + "|" + top;
    if (key !== stack) {
      stack = key;
      for (var name in layers) {
        var layer = layers[name];
        var on = name === top;
        layer.className = on ? "layer is-on" : name === under ? "layer is-under" : "layer";
        if (on) layer.removeAttribute("aria-hidden"); else layer.setAttribute("aria-hidden", "true");
        layer.querySelector("img").alt = on ? ALT[name] : "";
        if (!on) layer.style.clipPath = "";
      }
    }
    layers[top].style.clipPath = edge < 1 ? "inset(0 " + ((1 - edge) * 100).toFixed(2) + "% 0 0)" : "";
  }

  // ---- The clock ----
  function phase(t) {
    var step = Math.floor(t / STEP);
    var i = step % PROMPTS.length;
    var local = t - step * STEP;
    var prompt = PROMPTS[i];
    var sentAt = TYPE_START + prompt.length * TYPE_MS + AFTER_TYPING;
    return { step: step, i: i, local: local, prompt: prompt, sentAt: sentAt, swapAt: sentAt + BUILD };
  }

  function previousFrame(p) {
    return p.step === 0 ? "default" : FRAMES[(p.i + PROMPTS.length - 1) % PROMPTS.length];
  }

  function render(t) {
    var p = phase(t);
    var local = p.local;
    var sent = local >= p.sentAt;
    var working = sent && local < p.swapAt + REVEAL;

    // Typing: one character at a time, or the whole prompt at once with reduced motion.
    var typed = "";
    if (!sent && local >= TYPE_START) {
      typed = reduce ? p.prompt : p.prompt.slice(0, Math.floor((local - TYPE_START) / TYPE_MS));
    }
    if (typed !== lastTyped) { lastTyped = typed; typedEl.textContent = typed; }
    var typing = local >= TYPE_START && !sent && typed.length < p.prompt.length;
    caret.style.opacity = working ? "0" : typing || reduce ? "1" : (Math.floor(local / CARET_BLINK) % 2 ? "0" : "1");

    // Past requests (last three), the one just sent included.
    var count = p.step + (sent ? 1 : 0);
    var history = [];
    for (var k = Math.max(0, count - 3); k < count; k++) history.push(PROMPTS[k % PROMPTS.length]);
    var key = count + "|" + history.join("|");
    if (key !== lastHistoryKey) {
      lastHistoryKey = key;
      while (log.children.length > 1) log.removeChild(log.lastChild);
      history.forEach(function (text) {
        var row = document.createElement("div");
        row.className = "term-line term-past";
        var span = document.createElement("span");
        span.textContent = text;
        row.appendChild(span);
        log.appendChild(row);
      });
    }
    term.classList.toggle("is-working", working);

    // Attention moves from the agent to the browser while it works, and back once the new
    // look has landed: the terminal steps back and greys, the clay outline moves across.
    var focusEnd = p.swapAt + REVEAL + FOCUS_HOLD;
    var ramp = function (ms) {
      if (local >= p.sentAt && local <= focusEnd) return Math.min(1, (local - p.sentAt) / ms);
      if (local > focusEnd) return Math.max(0, 1 - (local - focusEnd) / ms);
      return 0;
    };
    var grey = ramp(400);
    var move = ramp(220);
    var ease = reduce ? 0 : move * move * (3 - 2 * move);
    var ring = ramp(300);
    shot.style.setProperty("--ring", ring.toFixed(3));
    shot.style.transform = ease ? "translate(" + (16 * ease).toFixed(1) + "px," + (-12 * ease).toFixed(1) + "px)" : "";
    term.style.setProperty("--ring", (1 - ring).toFixed(3));
    term.style.transform = ease ? "translate(" + (-28 * ease).toFixed(1) + "px," + (22 * ease).toFixed(1) + "px)" : "";
    term.style.filter = grey ? "saturate(" + (1 - 0.85 * grey).toFixed(3) + ")" : "";
    term.style.setProperty("--fade", (1 - 0.45 * ramp(450)).toFixed(3));

    // The build: light passes over the old look, then the last pass wipes in the new one.
    var before = previousFrame(p);
    var after = FRAMES[p.i];
    if (!ready[after]) requestFrames();
    var edge = 0, x = -1, wash = 0;
    if (local >= p.swapAt && ready[after]) {
      var r = reduce ? 1 : Math.min(1, (local - p.swapAt) / REVEAL);
      edge = r < 1 ? r * r * (3 - 2 * r) : 1;
      x = r < 1 ? edge : -1;
      wash = 1 - r;
    } else if (sent && local < p.swapAt) {
      // passes timed so the last one leaves just as the wipe begins
      var u = (p.swapAt - local) / PASS;
      x = 1.2 - (u - Math.floor(u)) * 1.4;
      wash = Math.min(1, (local - p.sentAt) / 250);
    }
    if (edge > 0) showFrames(before, after, edge);
    else showFrames(before, before, 1);
    wave.style.opacity = reduce ? "0" : wash.toFixed(3);
    wave.style.setProperty("--x", (x * 250).toFixed(1) + "%");

    if (p.i !== lastStep) {
      lastStep = p.i;
      for (var s = 0; s < steps.length; s++) {
        steps[s].className = s === p.i ? "is-current" : s < p.i ? "is-done" : "";
        if (s === p.i) steps[s].setAttribute("aria-current", "step");
        else steps[s].removeAttribute("aria-current");
      }
    }
  }

  function advance(dt) {
    var next = t + dt;
    var p = phase(t);
    var sendTime = p.step * STEP + p.sentAt;
    if (firstHold > 0 && t < sendTime && next >= sendTime) {
      var used = Math.min(firstHold, next - (sendTime - 1));
      firstHold -= used;
      next -= used;
    }
    var swapTime = p.step * STEP + p.swapAt;
    // If the next look hasn't loaded yet, the agent just takes longer.
    if (t < swapTime && next >= swapTime && !ready[FRAMES[p.i]]) {
      requestFrames();
      next = swapTime - 1;
    }
    t = next;
  }

  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 0; // no jump after a stall
    last = now;
    advance(dt);
    render(t);
    schedule();
  }

  function schedule() {
    var run = !paused && onScreen && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!raf) last = 0;
  }

  function setPaused(p) {
    paused = p;
    toggle.textContent = p ? "Play" : "Pause";
    toggle.setAttribute("aria-label", p ? "Play the demo" : "Pause the demo");
    if (!p) requestFrames();
    schedule();
  }

  toggle.addEventListener("click", function () { setPaused(!paused); });

  // A dot jumps to the moment its look appears; the loop carries on from there.
  Array.prototype.forEach.call(steps, function (button, k) {
    button.addEventListener("click", function () {
      requestFrames();
      firstHold = 0;
      var loop = STEP * PROMPTS.length;
      var start = Math.floor(t / loop) * loop + k * STEP;
      t = start + phase(start).swapAt + REVEAL + FOCUS_HOLD + 450;
      render(t);
    });
  });
  document.addEventListener("visibilitychange", schedule);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      schedule();
    }, { threshold: 0.25 }).observe(demo);
  }

  if (reduceQuery) {
    var onReduce = function () {
      reduce = reduceQuery.matches;
      setPaused(reduce);
    };
    if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", onReduce);
    else if (reduceQuery.addListener) reduceQuery.addListener(onReduce);
  }

  // The other looks load once the page has, when the browser is idle. Not with reduced
  // motion: then only on the first Play.
  if (!reduce) {
    var later = function () {
      if (window.requestIdleCallback) requestIdleCallback(requestFrames, { timeout: 2000 });
      else setTimeout(requestFrames, 1200);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later);
  }

  render(t);
  setPaused(paused);
})();
