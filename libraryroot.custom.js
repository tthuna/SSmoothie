// Smoothie theme for Millennium.
// 1. Palette remap: re-declares the colors of Steam's own stylesheets with Smoothie's neutral palette,
//    computed at runtime (no build step; follows Steam updates by itself).
// 2. Taller game-list rows (cover + two lines).
// 3. On game pages, the selected game's art as a blurred, crossfading backdrop.
//    The main button takes that art's dominant color.
// 4. Game list entries: name as tooltip (the icon-only list hides it) and a soft brightness pulse while downloading.

// Pure color logic, kept separate so tests/color.test.mjs can run it under node.
globalThis.SmoothieColor = (() => {
  const ACCENT = [139, 124, 246]; // #8b7cf6: buttons, fills
  const ACCENT_TEXT = [169, 156, 249]; // #a99cf9: light blue text, links
  const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;

  function parse(c) {
    c = c.trim();
    if (c[0] === "#") {
      let h = c.slice(1);
      if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join("");
      if (h.length !== 6 && h.length !== 8) return null;
      const n = (i) => parseInt(h.slice(i, i + 2), 16);
      return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
    }
    const nums = c.match(/[\d.]+%?/g);
    if (!nums || nums.length < 3 || nums.slice(0, 3).some((x) => x.endsWith("%"))) return null;
    let a = nums[3] ?? "1";
    a = a.endsWith("%") ? parseFloat(a) / 100 : parseFloat(a);
    return [Math.trunc(+nums[0]), Math.trunc(+nums[1]), Math.trunc(+nums[2]), a];
  }

  const hex = (v) => v.toString(16).padStart(2, "0");
  const fmt = (r, g, b, a) => (a < 1 ? `rgba(${r},${g},${b},${Math.round(a * 1000) / 1000})` : `#${hex(r)}${hex(g)}${hex(b)}`);

  function hls(r, g, b) { // same convention as Python's colorsys.rgb_to_hls; hue in degrees
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, l, 0];
    const d = max - min, s = l <= 0.5 ? d / (max + min) : d / (2 - max - min);
    let h = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d;
    h = ((h / 6) % 1 + 1) % 1;
    return [h * 360, l, s];
  }

  function remap(c, text = false) {
    const p = parse(c);
    if (!p) return c;
    const [r, g, b, a] = p, [hue, l, s] = hls(r, g, b), bluish = hue >= 180 && hue <= 250;
    if (text && bluish && l > 0.6) { const v = Math.round(l * 255); return fmt(v, v, v, a); } // text never blue-tinted
    if (bluish && s >= 0.5 && l >= 0.35) return fmt(...(l > 0.6 ? ACCENT_TEXT : ACCENT), a); // Steam accent blue
    if (s < 0.2 || (bluish && s < 0.6)) { // Steam blue-grey surfaces/text -> neutral, darker surfaces
      const v = Math.round(l * 255 * (l < 0.4 ? 0.88 : 1));
      return fmt(v, v, v, a);
    }
    return c; // greens, reds, oranges keep their meaning
  }

  // Flat color for a panel gradient, else null. Fades (a stop at ~0 alpha) stay: they blend over images.
  function flatten(val) {
    if (!val.includes("gradient(") || val.includes("transparent")) return null;
    const cs = (val.match(COLOR_RE) || []).map(parse);
    if (!cs.length || cs.includes(null) || cs.some((c) => c[3] < 0.05)) return null;
    const same = (c, ref) => c[0] === ref[0] && c[1] === ref[1] && c[2] === ref[2];
    if (cs.some((c) => same(c, ACCENT) || same(c, ACCENT_TEXT))) return fmt(...ACCENT, 1);
    const avg = (i) => cs.reduce((t, c) => t + c[i], 0) / cs.length;
    return fmt(Math.round(avg(0)), Math.round(avg(1)), Math.round(avg(2)), avg(3));
  }

  const recolor = (val, text) => val.replace(COLOR_RE, (m) => remap(m, text));

  // Dominant vivid color of RGBA pixels as { fill, text }, or null if the picture is greyish.
  function accent(px) {
    const bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]); // 30° hue bins: weight, r, g, b
    for (let i = 0; i < px.length; i += 4) {
      const [h, l, s] = hls(px[i], px[i + 1], px[i + 2]), w = s * (1 - Math.abs(2 * l - 1)); // vivid mid-tones count most
      if (w < 0.15) continue;
      const b = bins[Math.floor(h / 30) % 12];
      b[0] += w; b[1] += w * px[i]; b[2] += w * px[i + 1]; b[3] += w * px[i + 2];
    }
    const best = bins.reduce((a, b) => (b[0] > a[0] ? b : a));
    if (best[0] < px.length / 4 * 0.01) return null;
    let c = best.slice(1).map((v) => v / best[0]);
    const k = 200 / Math.max(...c); // same hue, bright enough to read as a button on black
    c = c.map((v) => Math.min(255, Math.round(v * k)));
    const lum = [0.2126, 0.7152, 0.0722].reduce((t, w, i) => t + w * (c[i] / 255) ** 2.2, 0);
    return { fill: fmt(...c, 1), text: lum > 0.18 ? "#000" : "#fff" }; // 0.18: black and white contrast equally
  }

  return { parse, fmt, remap, flatten, recolor, accent };
})();

if (typeof document !== "undefined") (() => {
  const C = globalThis.SmoothieColor;
  const root = document.documentElement;

  // Steam only ships hashed class names. Millennium translates the readable ones in the theme's CSS, not in its JS:
  // do the same from Millennium's class maps. $$("A .B") works on ".Name" tokens.
  let names = null;
  function $$(selector) {
    if (!names) {
      const maps = (window.opener || window).MILLENNIUM_API?.classMapList;
      if (!maps?.length) return []; // not ready yet: next tick
      names = {};
      for (const m of maps) for (const [k, v] of Object.entries(m || {})) if (typeof v === "string") (names[k] ??= new Set()).add(v);
    }
    return [...document.querySelectorAll(selector.replace(/\.([A-Za-z]\w*)/g, (m, n) =>
      `:is(${[n, ...(names[n] || [])].flatMap((c) => c.split(" ")).filter(Boolean).map((c) => "." + CSS.escape(c)).join(",")})`))];
  }

  // ---------- 1. Palette remap (every window: main, menus, popups, friends) ----------
  // CSSOM gives longhands, so `background: linear-gradient(...)` arrives as background-image.
  const PROPS = ["color", "background-color", "background-image", "border-top-color", "border-right-color",
    "border-bottom-color", "border-left-color", "outline-color", "box-shadow", "fill", "stroke"];
  const done = new WeakSet();
  let out = null;

  function ruleCss(rule) {
    const decls = [];
    for (const p of PROPS) {
      const v = rule.style.getPropertyValue(p);
      if (!v || v.includes("var(") || v.includes("url(")) continue;
      const nv = C.recolor(v, p === "color");
      const flat = p === "background-image" ? C.flatten(nv) : null;
      if (flat) decls.push(`background-image:none !important;background-color:${flat} !important`);
      else if (nv !== v) decls.push(`${p}:${nv} !important`);
    }
    return decls.length ? `${rule.selectorText}{${decls.join(";")}}` : "";
  }

  function walk(rules, acc) {
    for (const r of rules) {
      if (r.selectorText !== undefined && r.style) {
        const css = ruleCss(r);
        if (css) acc.push(css);
      } else if (r.cssRules && (r instanceof CSSMediaRule || r instanceof CSSSupportsRule)) {
        const inner = [];
        walk(r.cssRules, inner);
        if (inner.length) acc.push(`@${r instanceof CSSMediaRule ? "media " + r.media.mediaText : "supports " + r.conditionText}{${inner.join("\n")}}`);
      }
    }
  }

  function remapSheets() {
    if (!document.head) return;
    if (!out) { out = document.createElement("style"); out.id = "smoothie-remap"; document.head.appendChild(out); }
    for (const sheet of document.styleSheets) {
      if (done.has(sheet) || sheet.ownerNode === out) continue;
      let rules;
      try { rules = sheet.cssRules; } catch (e) { // cross-origin (the theme's own CSS) or still loading
        if (e.name === "SecurityError") done.add(sheet);
        continue;
      }
      done.add(sheet);
      const acc = [];
      walk(rules, acc);
      // unlayered !important: beats Steam's rules; the theme's own @layer smoothie !important still beats this
      if (acc.length) out.appendChild(document.createTextNode(acc.join("\n") + "\n"));
    }
  }

  // ---------- 2. Taller game-list rows ----------
  const GAME_ROW = 52;
  const fiberOf = (el) => el[Object.keys(el).find((k) => k.startsWith("__reactFiber"))];
  const upTo = (f, test) => { while (f && !(f.stateNode && test(f.stateNode))) f = f.return; return f && f.stateNode; };

  // shortcut: Steam hardcodes 26px rows (sp.js, RowHeightMeasure is a frozen bound method), so we wrap
  // react-virtualized's size getter inside the mounted Grid. If Steam changes the list, rows stay at 26px.
  function patchRows() {
    const el = document.querySelector(".ReactVirtualized__List");
    if (!el || el.dataset.smoothieRows) return;
    const fiber = fiberOf(el);
    const owner = fiber && upTo(fiber, (s) => typeof s.SetRowIsCollapsed === "function");
    const grid = fiber && upTo(fiber, (s) => s.state && s.state.instanceProps && s.state.instanceProps.rowSizeAndPositionManager);
    const list = fiber && upTo(fiber, (s) => typeof s.recomputeRowHeights === "function");
    if (!owner || !grid || !list) return;
    const mgr = grid.state.instanceProps.rowSizeAndPositionManager;
    const inner = mgr._cellSizeAndPositionManager || mgr;
    const wrap = (get) => (p) => (owner.visibleRows[p.index]?.bIsCollection ? get(p) : GAME_ROW);
    inner._cellSizeGetter = wrap(inner._cellSizeGetter);
    const configure = inner.configure.bind(inner);
    inner.configure = (o) => configure({ ...o, cellSizeGetter: wrap(o.cellSizeGetter) }); // Grid reconfigures on every props update
    el.dataset.smoothieRows = "1";
    list.recomputeRowHeights();
    root.classList.add("smoothie-tall-rows"); // CSS restyles rows only once heights changed
  }

  // ---------- 3. Game art backdrop (main window, game pages only) ----------
  // Crossfade: preload the new art, put it in the hidden layer (A/B), then flip which layer is visible.
  const isMain = () => root.classList.contains("MillenniumWindow_MainSteamWindow");
  let wanted = null;
  const hideArt = () => {
    wanted = null;
    root.classList.remove("smoothie-has-art");
    root.style.removeProperty("--sm-accent");
    root.style.removeProperty("--sm-accent-text");
  };
  function setAccent(img) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 48;
    const ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0, 48, 48);
    const c = C.accent(ctx.getImageData(0, 0, 48, 48).data);
    if (!c) { root.style.removeProperty("--sm-accent"); root.style.removeProperty("--sm-accent-text"); return; }
    root.style.setProperty("--sm-accent", c.fill);
    root.style.setProperty("--sm-accent-text", c.text);
  }
  const visible = (el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== "hidden";
  const seen = new WeakMap(); // hero element -> order of appearance
  let order = 0, missingSince = 0;
  function syncArt() {
    // two game pages coexist during a transition: the hero that appeared last is the incoming one
    const heroes = $$(".TopCapsule img.ImgSrc:not(.ImgBlur)").filter(visible);
    for (const h of heroes) if (!seen.has(h)) seen.set(h, ++order);
    const img = heroes.sort((x, y) => seen.get(x) - seen.get(y)).pop();
    if (!img) {
      const leaving = !$$(".MainPanel").some(visible) || $$(".LibraryHome").some(visible);
      missingSince ||= Date.now();
      // between two games, keep the previous backdrop; give up after 0.8 s (page without art)
      if (leaving || Date.now() - missingSince > 800) hideArt();
      return;
    }
    missingSince = 0;
    const src = img.currentSrc;
    if (!src || src === wanted) return; // still loading
    wanted = src;
    const pre = new Image();
    pre.onload = () => {
      if (wanted !== src) return; // user already moved to another game
      const showB = !root.classList.contains("smoothie-art-b");
      root.style.setProperty(showB ? "--smoothie-art-b" : "--smoothie-art-a", `url("${src.replace(/"/g, "%22")}")`);
      requestAnimationFrame(() => { // let the hidden layer get its image before fading it in
        if (wanted !== src) return;
        root.classList.toggle("smoothie-art-b", showB);
        root.classList.add("smoothie-has-art");
        safe("accent", () => setAccent(pre));
      });
    };
    pre.onerror = () => { if (wanted === src) hideArt(); }; // never show another game's colors
    pre.src = src;
  }

  // ---------- 4. Game list entries: tooltip and download pulse ----------
  function markEntries() { // Steam appends "42%" or "42% (325.4 Mbps)" to the name
    for (const el of $$(".GameListEntryContainer")) {
      el.classList.toggle("smoothie-downloading", /\d%(\s*\([^)]*\))?\s*$/.test(el.textContent));
      const name = el.querySelector("span")?.textContent;
      if (name && el.title !== name) el.title = name;
    }
  }

  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn("[smoothie]", name, e); } };
  const sync = () => {
    safe("remap", remapSheets); // picks up stylesheets Steam loads later (lazy chunks)
    if (!isMain()) return;
    safe("rows", patchRows);
    safe("art", syncArt);
  };
  const tick = () => { sync(); if (isMain()) safe("entries", markEntries); };
  // React to Steam's changes before they are painted, so its default look never shows
  let queued = false;
  const soon = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sync(); });
  };
  new MutationObserver(soon).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "class"] });
  document.addEventListener("load", soon, true); // stylesheets and heroes (load events do not bubble)
  setInterval(tick, 500); // what the observer cannot see (text changes, late React state)
  tick();
})();
