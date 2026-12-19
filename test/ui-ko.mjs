// Panel checks that need a real browser.
//
// The tab is styled entirely from the host's --lumiverse-* variables, which
// means it is drawn by a theme this repository has never seen. Nothing about
// that can be checked by reading a diff: whether a label is readable on somebody
// else's palette is a measurement, and so is whether the panel fits a phone.
// These drive the built dist/frontend.js in headless Chromium against a stub of
// the host and measure what was actually painted.
//
//   bun run test:ui
//
// Playwright is not a dependency of this project and should not become one: it
// pulls a few hundred megabytes of browsers, and the install path here is
// "Lumiverse clones the repo". If it is not present this skips and exits
// cleanly. To run it:
//
//   bun add -d playwright && bunx playwright install chromium
//
// Everything that can be checked without a browser is in `bun test`, which
// needs nothing extra.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";
// The defaults, read from the panel's own source rather than copied here, so a
// setting added without one is caught instead of being described twice.
import { __testing } from "../src/frontend.ts";
// The settings a fresh install starts on, so a check against "the defaults" is
// reading the same numbers the panel has rather than a copy that goes stale.
const STOCK_DEFAULTS = __testing.CONFIG;

const { CONFIG, MACROS } = __testing;

const root = join(import.meta.dir, "..");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (_) {
  console.log(
    "playwright is not installed, skipping the browser checks.\n" +
      "  bun add -d playwright && bunx playwright install chromium",
  );
  process.exit(0);
}

const bundle = join(root, "dist", "frontend.js");
if (!existsSync(bundle)) {
  console.error("dist/frontend.js is missing. Run `bun run build` first.");
  process.exit(1);
}
const SOURCE = readFileSync(bundle, "utf8") + "\nwindow.__setup = setup;\nwindow.__moved = __testing.MOVED_DEFAULTS;\n";

// Lumiverse's stock theme. A reader's theme overrides these, which is the whole
// reason the readability sweep exists, so the checks below run against this and
// against palettes built to break it.
// Lumiverse's own page-wide rules, from its reset.css and global.css. Every
// part of the extension sits under these in Lumiverse, so every check does
// too. A rule here can outrank one of the extension's: its slider rules beat a
// selector of one class, and phones get a 16px floor on every text box.
const HOST_CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
img,picture,video,canvas,svg{display:block;max-width:100%;-webkit-user-select:none;user-select:none}
input,button,textarea,select{font:inherit;color:inherit}
@media screen and (max-width:600px){input,textarea,select{font-size:max(16px,1em)!important}}
button,a,[role="button"]{-webkit-user-select:none;user-select:none}
button{cursor:pointer;border:none;background:none}
a{color:inherit;text-decoration:none}
ul,ol{list-style:none}
input[type="range"]{-webkit-appearance:none;appearance:none;min-height:44px;background:transparent;cursor:pointer;touch-action:none}
input[type="range"]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:var(--lumiverse-fill-medium,rgba(0,0,0,.15))}
input[type="range"]::-moz-range-track{height:4px;border-radius:2px;background:var(--lumiverse-fill-medium,rgba(0,0,0,.15));border:none}
input[type="range"]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:var(--lumiverse-primary,#8c82ff);border:2px solid var(--lumiverse-bg,#1c1826);box-shadow:0 0 0 1px var(--lumiverse-primary-020,rgba(140,130,255,.2)),0 1px 4px rgba(0,0,0,.3);margin-top:-9px;cursor:pointer}
input[type="range"]::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:var(--lumiverse-primary,#8c82ff);border:2px solid var(--lumiverse-bg,#1c1826);box-shadow:0 0 0 1px var(--lumiverse-primary-020,rgba(140,130,255,.2)),0 1px 4px rgba(0,0,0,.3);cursor:pointer}
select{background-color:var(--lumiverse-bg-deep,#0a0812);color:var(--lumiverse-text,rgba(255,255,255,.9))}
select option{background-color:var(--lumiverse-bg-deep,#0a0812);color:var(--lumiverse-text,rgba(255,255,255,.9))}
::-webkit-scrollbar{width:6px;height:6px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--lumiverse-primary-020);border-radius:3px}
:focus-visible{outline:1.5px solid var(--lumiverse-primary-050);outline-offset:2px}
input:focus-visible,textarea:focus-visible,select:focus-visible,[contenteditable]:focus-visible{outline:none;border-color:var(--lumiverse-primary-050)}
`;

const THEME = HOST_CSS + `:root{
--lumiverse-primary:rgba(147,112,219,.9);--lumiverse-primary-hover:rgba(167,132,239,.95);
--lumiverse-primary-text:rgba(186,135,255,.95);--lumiverse-secondary:rgba(128,128,128,.15);
--lumiverse-secondary-hover:rgba(128,128,128,.25);--lumiverse-secondary-border:rgba(128,128,128,.25);
--lumiverse-danger:#ef4444;--lumiverse-success:#22c55e;--lumiverse-bg:rgba(28,24,38,.95);
--lumiverse-bg-elevated:rgba(35,30,48,.9);--lumiverse-border:rgba(147,112,219,.12);
--lumiverse-text:rgba(255,255,255,.9);--lumiverse-text-muted:rgba(255,255,255,.65);
--lumiverse-radius-sm:5px;--lumiverse-radius:8px;--lumiverse-radius-md:10px;
--lumiverse-radius-lg:12px;--lumiverse-fill-subtle:rgba(0,0,0,.1);
--lumiverse-fill:rgba(0,0,0,.15);--lumiverse-transition:200ms ease;
--lumiverse-font-family:system-ui,sans-serif;--lumiverse-font-scale:1;--lumiverse-ui-scale:1;}
body{background:rgb(10,8,18);margin:0}
/* The drawer Lumiverse hands the tab. The width cap is what makes a narrow
   viewport mean anything: pinned wide, a 320px phone would still measure a
   wide panel and the page would scroll sideways to hold it. */
#drawer{background:rgb(35,30,48);width:380px;max-width:100%;padding:12px;box-sizing:border-box}`;

let failures = 0;
let ran = 0;
function ok(name, pass, detail) {
  ran++;
  if (pass) {
    console.log("  ok   " + name);
  } else {
    failures++;
    console.log("  FAIL " + name + (detail ? "\n         " + detail : ""));
  }
}

// A step that comes out of nowhere once a movement is slowing down: more
// than 2px, and more than three times each of the two frames before it.
// Something that came in one step came as the card was built again, after its
// movement had ended. Read from the first frame where the movement starts to
// slow, since a movement starting is meant to speed up, and in plain
// distances, since a slow frame on the test machine covers twice the ground
// at most, not three times. `tops` is how far something has moved, one entry
// a frame.
function lateJump(tops) {
  const d = tops.map((t, i) => Math.abs(t - (i ? tops[i - 1] : 0)));
  let peak = d.length;
  for (let i = 1; i < d.length - 1; i++) if (d[i] > 0.5 && d[i + 1] < d[i]) { peak = i; break; }
  let worst = 0;
  for (let i = Math.max(2, peak + 1); i < d.length; i++)
    if (d[i] > 2 && d[i] > 3 * Math.max(d[i - 1], d[i - 2])) worst = Math.max(worst, d[i]);
  return Math.round(worst);
}

// Two frames, which is what the panel takes to build and then repair itself.
const settle = (page) =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );

// Something taken off the panel leaves over several frames, and the panel is
// drawn again once it has gone. Waits for every leave on the page to end,
// then for the panel to be drawn.
const leftAll = async (page) => {
  await page.waitForFunction(() => !document.querySelector("[data-arf-folding]"), null, { timeout: 3000 }).catch(() => {});
  await settle(page);
  await settle(page);
};

// A row switched off closes over a few frames rather than going in one, the same
// way a deleted block does, so anything asking whether it is gone waits that out
// first. Long enough for the 240ms fold plus a frame either side.
const closed = async (page) => {
  await page.evaluate(() => new Promise((r) => setTimeout(r, 320)));
  await settle(page);
};

// Boots the extension in a page with the tab mounted, and hands the callback the
// page plus whatever the stub host recorded.
// The chat input as Lumiverse actually renders it, kept beside this file and
// copied from a running install rather than written here. A shape invented to
// match the selector being checked can only ever agree with itself: this one
// carries the action bar, the attachment input, the mirror div, the send button
// and the spindle mounts, so anything the real markup would trip over trips over
// this first.
const COMPOSER_HTML = readFileSync(join(root, "test", "input-area.html"), "utf8")
  .replace(/^<!--[\s\S]*?-->\s*/, "")
  .trim();

async function inTab(browser, { css = "", viewport, touch = false, saved = null, presets = null, setups = null, storage = null, noMenu = false, noConfirm = false, moved = null } = {}, fn) {
  const page = await browser.newPage(
    viewport ? { viewport, hasTouch: touch, isMobile: touch } : {},
  );
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });

  // A real origin rather than about:blank, or localStorage throws and the
  // panel's saved settings cannot be set up at all.
  await page.route("http://lumiverse.test/", (r) =>
    r.fulfill({
      contentType: "text/html",
      body:
        '<!doctype html><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        "<title>tab</title><div id=drawer></div>",
    }),
  );
  await page.goto("http://lumiverse.test/");
  await page.addStyleTag({ content: THEME + css });
  if (saved) {
    await page.evaluate((s) => {
      localStorage.setItem("lv-auto-refine:settings:v1", JSON.stringify(s));
    }, saved);
  }
  // Presets are read once on the way up, so anything wanting one already saved
  // has to put it there before the extension starts. Model setups are read the
  // same way, which is what lets a check start from one saved by an older
  // version.
  if (presets) {
    await page.evaluate((list) => {
      localStorage.setItem("lv-auto-refine:presets:v1", JSON.stringify(list));
    }, presets);
  }
  if (setups) {
    await page.evaluate((list) => {
      localStorage.setItem("lv-auto-refine:setups:v1", JSON.stringify(list));
    }, setups);
  }
  // Anything else the panel reads on the way up, as key and text.
  if (storage) {
    await page.evaluate((all) => {
      for (const k of Object.keys(all)) localStorage.setItem(k, all[k]);
    }, storage);
  }
  await page.addScriptTag({ content: SOURCE, type: "module" });
  await page.waitForFunction(() => !!window.__setup);
  await page.evaluate((html) => {
    window.__makeComposer = (text) => {
      const host = document.createElement("div");
      host.innerHTML = html;
      const area = host.firstElementChild;
      document.body.appendChild(area);
      // Inside the one just added, not the first on the page: a check that makes
      // a second input area was writing its text into the first and then asking
      // why the extension read an empty box.
      //
      // By name, not by tag: the real markup has a mirror div beside it and an
      // attachment input above it, and "the first textarea in there" would be a
      // guess that happens to be right today.
      const box = area.querySelector('textarea[name="chat-message"]');
      // The real box is sized by the app's own stylesheet, which is not here, so
      // it is given a size: the extension will not take a box with no box.
      box.style.width = "200px";
      box.style.height = "40px";
      box.value = text;
      return box;
    };
  }, COMPOSER_HTML);
  // Rows for the moved-defaults table. It is empty between moves, so a check
  // of the notice brings its own rows, put in before the panel starts.
  if (moved) await page.evaluate((rows) => { window.__moved.push(...rows); }, moved);
  if (noMenu) await page.evaluate(() => { window.__noMenu = true; });
  // A Lumiverse with no confirm dialog of its own, which is what the armed
  // fallback is for.
  if (noConfirm) await page.evaluate(() => { window.__noConfirm = true; });

  await page.evaluate(() => {
    window.__sent = [];
    window.__handlers = {};
    window.__teardown = window.__setup({
      events: {
        on: (name, fn) => {
          (window.__handlers[name] = window.__handlers[name] || []).push(fn);
          return () => {};
        },
      },
      ui: {
        registerDrawerTab: (spec) => {
          window.__tabSpec = spec;
          const host = document.getElementById("drawer");
          return {
            root: host,
            setBadge: (v) => {
              window.__badge = v;
            },
            // Counted, so a check can see the tab was opened again.
            activate: () => {
              window.__activated = (window.__activated || 0) + 1;
            },
            destroy: () => {},
          };
        },
        // The host's own modal. It is a second thing on the screen, and a check
        // that wants to know whether two ever show at once has to be able to
        // see it.
        // The host's own confirm dialog. Recorded so a check can read what it
        // was asked, and answered with whatever the check set beforehand.
        ...(window.__noConfirm
          ? {}
          : {
              showConfirm: (spec) => {
                (window.__confirms = window.__confirms || []).push(spec);
                if (!window.__confirmLocks)
                  return Promise.resolve({ confirmed: window.__confirmSay !== false });
                // A host modal as one really behaves: it stops the page behind
                // it scrolling while it is up, which is done by stopping the
                // page scrolling at all, and lets go when it closes. The lock
                // sets the scroll to nought and letting go does not put it
                // back.
                const html = document.documentElement;
                html.style.overflow = "hidden";
                document.body.style.overflow = "hidden";
                return new Promise((r) =>
                  setTimeout(() => {
                    html.style.overflow = "";
                    document.body.style.overflow = "";
                    r({ confirmed: window.__confirmSay !== false });
                  }, 120),
                );
              },
            }),
        showModal: (spec) => {
          window.__modalSpec = spec || null;
          // Laid out as Lumiverse lays its pop-up out: a shade over the page,
          // a frame, a body, and the extension's root.
          if (window.__lvModal) {
            const root = document.createElement("div");
            root.setAttribute("data-spindle-modal", "m1");
            const shade = document.createElement("div");
            shade.style.cssText = "position:fixed;inset:0;z-index:10003;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)";
            const frame = document.createElement("div");
            frame.style.cssText = "width:340px;background:#222;border-radius:12px";
            const body = document.createElement("div");
            body.appendChild(root);
            frame.appendChild(body);
            shade.appendChild(frame);
            document.body.appendChild(shade);
            const fns = [];
            let gone = false;
            const handle = {
              root,
              onDismiss: (f) => fns.push(f),
              dismiss: () => {
                if (gone) return;
                gone = true;
                shade.remove();
                fns.forEach((f) => f());
              },
            };
            window.__lv = { handle, shade, frame };
            return handle;
          }
          const host = document.createElement("div");
          host.id = "hostmodal";
          document.body.appendChild(host);
          return {
            root: host,
            onDismiss: () => {},
            dismiss: () => host.remove(),
          };
        },
        // Only present when a check asks for it. A host without it is a host
        // whose floating button has no menu, which is the case that decides
        // whether the Extras row hides for the button or stays put.
        ...(window.__noMenu
          ? {}
          : {
              showContextMenu: (spec) => {
                window.__menu = spec;
                return Promise.resolve({ selectedKey: window.__menuPick || null });
              },
            }),
        createFloatWidget: (spec) => {
          // Mounting a component costs the real host something, and a check
          // that wants to know whether the extension does host work in the
          // frame somebody clicked in has to be able to say so.
          window.__slowHost && window.__slowHost();
          const host = document.createElement("div");
          host.id = "float";
          // The host owns the box the button is drawn in, so what it was asked
          // for is the only place the size is observable.
          window.__widgetSpec = spec || null;
          host.style.width = ((spec && spec.width) || 0) + "px";
          host.style.height = ((spec && spec.height) || 0) + "px";
          document.body.appendChild(host);
          window.__widget = true;
          return {
            root: host,
            destroy: () => {
              window.__slowHost && window.__slowHost();
              window.__widget = false;
              host.remove();
            },
          };
        },
        registerInputBarAction: (spec) => {
          // There is more than one of these now, so they are kept by id.
          // __inputAction stays as "is there a row at all", which is what the
          // checks about the row appearing and going away are asking.
          window.__inputActions = window.__inputActions || {};
          window.__inputActions[spec.id] = spec;
          window.__inputAction = spec;
          return {
            onClick: (fn) => {
              window.__inputClicks = window.__inputClicks || {};
              window.__inputClicks[spec.id] = fn;
              // The one that rewrites what you are typing, which the older
              // checks reach for by name.
              if (spec.id === "auto-refine-input") window.__inputClick = fn;
              return () => {};
            },
            destroy: () => {
              delete window.__inputActions[spec.id];
              const left = Object.keys(window.__inputActions);
              window.__inputAction = left.length ? window.__inputActions[left[0]] : null;
            },
          };
        },
      },
      // Lumiverse's notifications come from an extension's server side, and the
      // page has no way to show one itself, so the stub has none either. What
      // the panel asks the backend to show is kept as __toasts.
      sendToBackend: (m) => {
        window.__sent.push(m);
        if (m && m.type === "notify") (window.__toasts = window.__toasts || []).push(m.text);
      },
      onBackendMessage: (fn) => {
        window.__fromBackend = fn;
        return () => {};
      },
    });
  });
  await page.waitForFunction(() => document.querySelectorAll("#drawer .arf-tab").length > 0);
  // The readability sweep runs a frame after the panel is built, so anything
  // measuring what was painted has to let that frame happen first.
  await settle(page);

  try {
    await fn(page, errors);
  } finally {
    await page.close();
  }
  return errors;
}

// Move to a named tab. Everything below lives on one, so nearly every check
// starts here.
async function goTab(page, label) {
  await page.evaluate((want) => {
    const t = Array.from(document.querySelectorAll("#drawer .arf-tab")).find(
      (b) => b.textContent.trim() === want,
    );
    if (!t) throw new Error("no tab called " + want);
    t.click();
  }, label);
  await settle(page);
}

// Whether a setting is on the card to be used. A row that hangs off a switch is
// built either way and hidden when the switch is off, so being in the tree is
// not the question; being drawn is.
async function onScreen(page, key) {
  return page.evaluate((k) => {
    const box = document.querySelector('#drawer [data-arf-field="' + k + '"]');
    return !!box && !!box.offsetParent;
  }, key);
}

// What the sweep had to repair.
async function repaired(page) {
  return page.evaluate(() =>
    document.querySelectorAll('#drawer [data-arf-painted="ink"]').length,
  );
}

// Every repair, measured against what the line looked like before it. A panel
// that repaints healthy colors is overriding a theme it should be inheriting,
// and this is how that shows: the inline color is lifted off, the line is
// measured as the theme drew it, and anything that was already above its own
// floor should never have been touched.
//
// This replaced a check that the stock theme is repaired nought times. That was
// true only while the floor was the large-text one applied to everything; the
// stock theme does put a 12px button label at 4.33, and repairing it is the
// sweep doing its job, not overreaching.
async function overreached(page) {
  return page.evaluate(() => {
    const parse = (s) => {
      const m = /rgba?\(([^)]+)\)/.exec(s || "");
      if (!m) return null;
      const p = m[1].split(",").map((x) => parseFloat(x.trim()));
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const over = (f, b) => ({
      r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a),
      b: f.b * f.a + b.b * (1 - f.a), a: 1,
    });
    const lum = (c) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const backdrop = (node) => {
      const stack = []; let el = node;
      while (el && el !== document.documentElement) {
        const c = parse(getComputedStyle(el).backgroundColor);
        if (c && c.a > 0) { stack.push(c); if (c.a >= 0.999) break; }
        el = el.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      const pg = parse(getComputedStyle(document.body).backgroundColor);
      if (pg && pg.a >= 0.999) base = pg;
      for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
      return base;
    };
    const out = [];
    for (const el of document.querySelectorAll('#drawer [data-arf-painted="ink"]')) {
      const put = el.style.color;
      el.style.color = "";
      const st = getComputedStyle(el);
      const fg = parse(st.color);
      const px = parseFloat(st.fontSize) || 16;
      const big = px >= 24 || ((parseInt(st.fontWeight, 10) || 400) >= 700 && px >= 18.66);
      const floor = big ? 3 : 4.5;
      const bg = backdrop(el);
      const was = fg ? ratio(over(fg, bg), bg) : 0;
      el.style.color = put;
      if (was >= floor)
        out.push((el.className || el.tagName) + " was already " + was.toFixed(2) + " against " + floor);
    }
    return out;
  });
}

// The measured contrast of every visible text node against what is behind it.
// The mark on the floating button, measured against what is actually behind it.
//
// worstText walks text nodes, and the button has none: its mark is an SVG drawn
// in currentColor. So the one part of this extension that sits over somebody
// else's chat, in their theme, has never been measured at all. A color change
// could have taken it to nothing and every check would have stayed green.
//
// Held to 3, which is what the standard asks of a graphic rather than the 4.5
// it asks of body text.
async function markContrast(page, sel) {
  return page.evaluate((q) => {
    const parse = (str) => {
      const m = /rgba?\(([^)]+)\)/.exec(str || "");
      if (!m) return null;
      const p = m[1].split(",").map((x) => parseFloat(x.trim()));
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const over = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const lum = (c) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ratio = (a, b) => {
      const x = lum(a);
      const y = lum(b);
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const btn = document.querySelector(q);
    if (!btn) return null;
    // What is behind the mark: the button's own fill composited over whatever
    // is under it, since a fill with alpha in it shows the page through.
    let stack = [];
    let el = btn;
    while (el && el !== document.documentElement) {
      const c = parse(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0) {
        stack.push(c);
        if (c.a >= 0.999) break;
      }
      el = el.parentElement;
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    const page = parse(getComputedStyle(document.body).backgroundColor);
    if (page && page.a >= 0.999) base = page;
    for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
    const ink = parse(getComputedStyle(btn).color);
    if (!ink) return null;
    return { r: Math.round(ratio(over(ink, base), base) * 100) / 100, want: 3 };
  }, sel);
}

async function worstText(page) {
  return page.evaluate(() => {
    const parse = (s) => {
      const m = /rgba?\(([^)]+)\)/.exec(s || "");
      if (!m) return null;
      const p = m[1].split(",").map((x) => parseFloat(x.trim()));
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const over = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const lum = (c) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ratio = (a, b) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    // What is actually behind a node: the first ancestor painting an opaque
    // background, composited down. A transparent panel over a dark page reads
    // as the page, and measuring against "transparent" is how a check comes
    // back with a meaningless number.
    const backdrop = (node) => {
      let stack = [];
      let el = node;
      while (el && el !== document.documentElement) {
        const c = parse(getComputedStyle(el).backgroundColor);
        if (c && c.a > 0) {
          stack.push(c);
          if (c.a >= 0.999) break;
        }
        el = el.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      const pageBg = parse(getComputedStyle(document.body).backgroundColor);
      if (pageBg && pageBg.a >= 0.999) base = pageBg;
      for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
      return base;
    };

    // Against each line's own floor, not one number for the panel. 4.5 is what
    // the standard asks of body text and 3 is the concession for large text,
    // and reading a 12px label against the large-text figure is how text at
    // 3.77 was called readable while somebody was telling us it was not.
    let worst = 99;
    let where = "";
    let want = 4.5;
    let short = 99;
    const nodes = document.querySelectorAll("#drawer *");
    for (const el of nodes) {
      const text = Array.from(el.childNodes).some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
      if (!text) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const st = getComputedStyle(el);
      const fg = parse(st.color);
      if (!fg) continue;
      const px = parseFloat(st.fontSize) || 16;
      const big = px >= 24 || ((parseInt(st.fontWeight, 10) || 400) >= 700 && px >= 18.66);
      const floor = big ? 3 : 4.5;
      const bg = backdrop(el);
      const r = ratio(over(fg, bg), bg);
      // The furthest short of what it needs, so a heading at 3.1 does not hide
      // a 12px hint at 4.4.
      if (r / floor < short) {
        short = r / floor;
        worst = r;
        want = floor;
        where =
          (el.className || el.tagName) + " at " + px + "px: " + el.textContent.trim().slice(0, 40);
      }
    }
    return { worst: worst, want: want, where: where, ok: worst >= want };
  });
}


// Where Chromium actually is.
//
// Left to itself Playwright looks under its own download directory for a build
// named the way it would have downloaded it, and an image that carries a browser
// under any other name sends it to a path that does not exist. So the
// environment's own copy is looked for first, and CHROMIUM_PATH still wins.
function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!root || !existsSync(root)) return undefined;
  const inside = [
    "chrome-linux/chrome",
    "chrome-linux64/chrome",
    "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
    "chrome-win/chrome.exe",
  ];
  try {
    for (const dir of readdirSync(root)) {
      if (!/^chromium(-|$)/.test(dir)) continue;
      for (const rel of inside) {
        const p = join(root, dir, rel);
        if (existsSync(p)) return p;
      }
    }
  } catch (_) {}
  return undefined;
}

const chromePath = findChromium();
let browser;
try {
  browser = await chromium.launch({ executablePath: chromePath });
} catch (e) {
  const why = String((e && e.message) || e).split("\n")[0];
  // A browser that is there and will not start is a failure, not a skip.
  // Exiting 0 on that turns a red run green and nobody finds out.
  if (chromePath) {
    console.error("chromium is at " + chromePath + " and would not start:\n  " + why);
    process.exit(1);
  }
  console.log(
    "no browser to run against, skipping the browser checks.\n" +
      "  bunx playwright install chromium   (or set CHROMIUM_PATH)\n" +
      "  " + why,
  );
  process.exit(0);
}

// Decodes a PNG far enough to read its pixels, for a check of what is drawn
// that the page's own styles cannot answer.
function decodePixels(buf) {
  let pos = 8, width = 0, height = 0, depth = 0, color = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      depth = data[8]; color = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  if (depth !== 8 || (color !== 6 && color !== 2)) return null;
  const ch = color === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * ch;
  const out = Buffer.alloc(height * stride);
  const px = [];
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? out[y * stride + i - ch] : 0;
      const b = y > 0 ? out[(y - 1) * stride + i] : 0;
      const c = i >= ch && y > 0 ? out[(y - 1) * stride + i - ch] : 0;
      let v = line[i];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + i] = v & 255;
    }
    for (let x = 0; x < width; x++) {
      const o = y * stride + x * ch;
      px.push({ r: out[o], g: out[o + 1], b: out[o + 2] });
    }
  }
  return px;
}


const labels = ["프롬프트","컨텍스트","모델","검사·보호","로그","설정"];
for (const viewport of [{width:320,height:680},{width:360,height:780},{width:1280,height:900}]) {
 await inTab(browser,{viewport,touch:viewport.width<560},async(page)=>{
  const tabs=await page.locator("#drawer .arf-tab").allTextContents();
  ok("한국어 탭 "+viewport.width, JSON.stringify(tabs)===JSON.stringify(labels),JSON.stringify(tabs));
  for(let i=0;i<6;i++){
   await page.locator("#drawer .arf-tab").nth(i).click();
   await settle(page);
   const info=await page.evaluate(()=>{
    const panel=document.getElementById("drawer");
    const text=[...panel.querySelectorAll(".arf-lab,.arf-cardh,.arf-btn,.arf-note,.arf-pill")].filter(x=>x.getClientRects().length && x.innerText.trim() && !x.children.length).map(x=>x.innerText);
    return {width:panel.getBoundingClientRect().width,screen:innerWidth,scroll:document.documentElement.scrollWidth,tabs:[...panel.querySelectorAll(".arf-tab")].filter(x=>x.scrollWidth>x.clientWidth).map(x=>x.textContent),english:[...new Set(text.filter(x=>/[A-Za-z]{3,}/.test(x)&&!/[가-힣]/.test(x)))],korean:text.filter(x=>/[가-힣]/.test(x)).length}
   });
   ok("탭 "+labels[i]+" 화면 크기 "+viewport.width,info.width<=viewport.width&&info.scroll<=viewport.width+1&&info.tabs.length===0,JSON.stringify(info));
   console.log("AUDIT "+viewport.width+" "+labels[i]+" "+JSON.stringify(info.english));
  }
  const spec=await page.evaluate(()=>window.__tabSpec);
  ok("기존 탭 id 보존",spec.id==="auto-refine", JSON.stringify(spec));
  ok("한국어 확장 탭 이름",spec.title==="Auto Refine-ko",JSON.stringify(spec));
 });
}

// A saved English configuration and all dependent settings in a mock host.
// No actual model is called.
const opts={...STOCK_DEFAULTS, enabled:false, refineOn:false, thinkingMode:"on", judgeMode:"two", passMode:"many", retryRefine:2};
for(const k of ["guardSoften","protectOn","askNote","backupOn","refineAtOnce","wornOn","namesOn","fillerOn","swapOn","widgetOn","soundOn","inputRefine","keepOriginal","keepPutBack","answerEdits","judgeWorn","judgeBefore","judgeAfter","confirmBeforeSave"])opts[k]=true;
const errors = await inTab(browser,{viewport:{width:360,height:780},touch:true,saved:opts},async(page)=>{
  for(let i=0;i<6;i++){
    await page.locator("#drawer .arf-tab").nth(i).click();await settle(page);
    await page.evaluate(()=>{for(const e of document.querySelectorAll("#drawer .arf-fold"))if(e.getAttribute("aria-expanded")!=="true")e.click()});await settle(page);
    const x=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth,english:[...new Set([...document.querySelectorAll("#drawer .arf-lab,#drawer .arf-note,#drawer .arf-btn,#drawer .arf-pill")].filter(e=>!e.children.length&&e.getBoundingClientRect().height>0).map(e=>e.textContent.trim()).filter(s=>/[A-Za-z]{3,}/.test(s)&&!/[가-힣]/.test(s)))]}));
    ok("상세 설정 "+labels[i]+" 모바일 가로 넘침 없음",x.scroll<=x.width+1,JSON.stringify(x)); console.log("ADVANCED "+labels[i]+" "+JSON.stringify(x.english));
  }
  await page.locator("#drawer .arf-tab").nth(0).click();await settle(page);
  const presets=await page.locator('[data-arf-field="presetPick"] option').evaluateAll(xs=>xs.map(x=>({value:x.value,label:x.textContent})));
  ok("프리셋 고유 이름 보존",presets.some(p=>p.value==="A judge"&&p.label.includes("답변 검사형")),JSON.stringify(presets));
  const source=await page.evaluate(()=>Array.from(document.querySelectorAll("#drawer textarea")).map(x=>x.value));
  ok("기본 프롬프트 원문 표시",source.some(x=>x.includes("{{message}}")),JSON.stringify(source.map(x=>x.slice(0,40))));
  // Underlying keys remain English; change UI only.
  await page.locator("#drawer .arf-tab").nth(2).click();
  const cfg=await page.evaluate(()=>JSON.parse(localStorage.getItem("lv-auto-refine:settings:v1")||"{}"));
  ok("기존 설정 키와 값 보존",cfg.judgeMode==="two"&&cfg.thinkingMode==="on",JSON.stringify({judgeMode:cfg.judgeMode,thinkingMode:cfg.thinkingMode}));
});
ok("상세 설정 UI 콘솔 에러 없음",!errors.length,errors.join("\n"));
// Draft-only mode must use the present chat and never silently target a saved message.
const draftErrors = await inTab(browser, {
  viewport: { width: 360, height: 780 }, touch: true,
  saved: { ...STOCK_DEFAULTS, widgetOn: true, inputRefine: true, widgetAction: "draft", refineSide: "mine" }
}, async (page) => {
  await page.evaluate(() => {
    for (const f of window.__handlers.CHAT_CHANGED || []) f({ chatId: "c1" });
    window.__box = window.__makeComposer("original draft");
  });
  await settle(page);
  const tap = async () => page.evaluate(() => document.querySelector("#float .arf-float").click());
  const latest = async () => page.evaluate(() => window.__sent.filter(m => m.type === "try_refine").at(-1));
  await tap();
  let request = await latest();
  ok("플로팅 버튼이 현재 채팅방의 초안을 전달", request?.chatId === "c1" && request?.text === "original draft", JSON.stringify(request));
  await page.evaluate(id => window.__fromBackend({ type: "try_result", requestId: id, ok: true, after: "refined draft" }), request.requestId);
  ok("리파인 결과가 현재 초안에 반영됨", await page.evaluate(() => window.__box.value === "refined draft"));
  // Close the normal before/after result sheet as a user would before entering
  // another draft or opening settings; its shade intentionally blocks clicks.
  await page.locator("[data-arf-pop] .arf-x").click();
  await page.locator("[data-arf-shade]").waitFor({ state: "hidden" });
  await page.evaluate(() => { window.__box.value = "next draft"; });
  await tap(); request = await latest();
  await page.evaluate(id => {
    window.__box.value = "newer typing";
    window.__fromBackend({ type: "try_result", requestId: id, ok: true, after: "old result" });
  }, request.requestId);
  ok("요청 중 수정한 초안 보호", await page.evaluate(() => window.__box.value === "newer typing"));
  await tap(); request = await latest();
  await page.evaluate(id => {
    for (const f of window.__handlers.CHAT_CHANGED || []) f({ chatId: "c2" });
    window.__box.value = "other chat draft";
    window.__fromBackend({ type: "try_result", requestId: id, ok: true, after: "wrong chat output" });
  }, request.requestId);
  ok("채팅방 전환 후 결과 폐기", await page.evaluate(() => window.__box.value === "other chat draft"));
  await page.evaluate(() => { window.__box.value = ""; window.__sent.length = 0; });
  await tap();
  ok("입력창이 비어 있으면 저장 메시지를 수정하지 않음", await page.evaluate(() => !window.__sent.some(m => m.type === "try_refine" || m.type === "refine_now")));
  await goTab(page, "컨텍스트");
  ok("초안 컨텍스트 토글 표시", await onScreen(page, "draftPersona") && await onScreen(page, "draftHistory"));
  await page.evaluate(() => { window.__box.value = "preview draft"; });
  await page.locator('[data-arf-preview="draft"]').click();
  const preview = await page.evaluate(() => window.__sent.filter(m => m.type === "preview_prompt").at(-1));
  ok("초안 미리보기 요청 대상 확인", preview?.draft === true && preview?.chatId === "c2" && preview?.text === "preview draft", JSON.stringify(preview));
});
ok("초안 전용 기능 콘솔 에러 없음", !draftErrors.length, draftErrors.join("\n"));
await browser.close();
console.log("한국어 UI 검사: "+ran+"개, 실패 "+failures+"개");
process.exit(failures?1:0);
