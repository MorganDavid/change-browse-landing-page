/* Hero demo: an agent takes five requests and the browser mock changes after each.
   One timeline (t, in ms) drives everything; render(t) is a pure function of t,
   so pausing, reduced motion and off-screen throttling are all just "stop advancing t". */
(function () {
  "use strict";

  var demo = document.getElementById("demo");
  if (!demo) return;

  var bwin = document.getElementById("bwin");
  var veil = bwin.querySelector(".veil");
  var term = document.getElementById("term");
  var termCard = document.getElementById("term-card");
  var log = document.getElementById("term-log");
  var typedEl = document.getElementById("typed");
  var caret = document.getElementById("caret");
  var steps = document.getElementById("steps").children;
  var toggle = document.getElementById("play-toggle");

  var PROMPTS = [
    "Move the tab bar to the top",
    "Add a home button",
    "Make it feel warmer",
    "Open my notes beside every page",
    "Add a reading mode"
  ];
  var STEP = 8900;                       // one request, start to finish
  var TOTAL = PROMPTS.length * STEP + 2200; // plus a hold on the final state
  var TYPE_MS = 38;                      // per character
  var END_STATE = 4 * STEP + 8700;       // all five changes applied, agent idle

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceQuery && reduceQuery.matches);

  var t = reduce ? END_STATE : 0;
  var paused = reduce;
  var onScreen = true;
  var raf = 0;
  var last = 0;
  var lastHistoryKey = "";
  var lastTyped = null;
  var lastApplied = -1;
  var lastStep = -1;

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function render(t) {
    var i = Math.min(PROMPTS.length - 1, Math.floor(t / STEP));
    var local = t - i * STEP;
    var prompt = PROMPTS[i];
    var chars = Math.min(prompt.length, Math.floor(local / TYPE_MS));
    var typedDone = chars >= prompt.length;
    var wStart = prompt.length * TYPE_MS + 2500; // the agent starts working
    var applied = local > 6000 ? i + 1 : i;
    var working = local >= wStart && local <= 6000;
    var focused = local >= wStart && local <= 8000; // attention on the browser

    function ramp(ms) {
      if (focused) return clamp01((local - wStart) / ms);
      if (local > 8000) return clamp01(1 - (local - 8000) / ms);
      return 0;
    }
    var fB = ramp(400);
    var fM = ramp(220);
    var fE = fM * fM * (3 - 2 * fM);
    var ring = ramp(300);

    // Browser: nudges forward, rings, and pulses while it is rebuilt.
    bwin.style.transform = "translate(" + (16 * fE).toFixed(1) + "px," + (-12 * fE).toFixed(1) + "px)";
    bwin.style.outlineColor = "rgba(217,119,87," + ring.toFixed(3) + ")";
    veil.style.opacity = working && !reduce
      ? (0.16 * (0.5 - 0.5 * Math.cos(2 * Math.PI * Math.max(0, local - wStart) / 1000))).toFixed(3)
      : "0";

    // Agent: steps back and desaturates while the browser has attention.
    var termOp = focused
      ? 1 - 0.3 * clamp01((local - wStart) / 450)
      : local > 8000 ? 0.7 + 0.3 * clamp01((local - 8000) / 300) : 1;
    term.style.opacity = termOp.toFixed(3);
    term.style.transform = "translate(" + (-28 * fE).toFixed(1) + "px," + (22 * fE).toFixed(1) + "px)";
    term.style.filter = fB > 0 ? "saturate(" + (1 - 0.85 * fB).toFixed(3) + ")" : "";
    termCard.style.outlineColor = "rgba(217,119,87," + (1 - ring).toFixed(3) + ")";

    // Browser state after `applied` changes.
    if (applied !== lastApplied) {
      lastApplied = applied;
      var a = applied;
      bwin.classList.toggle("is-top", a >= 1);
      bwin.classList.toggle("has-home", a >= 2);
      bwin.classList.toggle("is-warm", a >= 3);
      bwin.classList.toggle("has-notes", a === 4);
      bwin.classList.toggle("is-reading", a >= 5);
    }

    // Past requests (last three).
    var sent = local >= wStart ? i + 1 : i;
    var history = PROMPTS.slice(Math.max(0, sent - 3), sent);
    var key = history.join("|");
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

    // What is being typed.
    var typed = local >= wStart + 120 ? "" : prompt.slice(0, chars);
    if (typed !== lastTyped) { lastTyped = typed; typedEl.textContent = typed; }
    typedEl.style.opacity = (local >= wStart ? clamp01(1 - (local - wStart) / 120) : 1).toFixed(3);
    caret.style.opacity = typedDone && Math.floor(t / 500) % 2 ? "0" : "1";

    if (i !== lastStep) {
      lastStep = i;
      for (var k = 0; k < steps.length; k++) {
        steps[k].className = k === i ? "is-current" : k < i ? "is-done" : "";
      }
    }
  }

  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 100) : 0; // cap jumps after a stall
    last = now;
    t = (t + dt) % TOTAL;
    render(t);
    schedule();
  }

  function schedule() {
    if (!raf && !paused && onScreen && !document.hidden) {
      raf = requestAnimationFrame(frame);
    } else if (raf && (paused || !onScreen || document.hidden)) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!raf) last = 0;
  }

  function setPaused(p) {
    paused = p;
    toggle.textContent = p ? "Play" : "Pause";
    toggle.setAttribute("aria-label", p ? "Play animation" : "Pause animation");
    schedule();
  }

  toggle.addEventListener("click", function () { setPaused(!paused); });

  document.addEventListener("visibilitychange", schedule);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      schedule();
    }).observe(demo);
  }

  if (reduceQuery) {
    var onReduce = function () {
      reduce = reduceQuery.matches;
      if (reduce) { t = END_STATE; render(t); setPaused(true); }
      else setPaused(false);
    };
    if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", onReduce);
    else if (reduceQuery.addListener) reduceQuery.addListener(onReduce);
  }

  render(t);
  setPaused(paused);
})();
