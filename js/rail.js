/* On The Globe Marketing — "the route": an on-page navigator.
   Computers: a slim rail on the right. A little dotted globe turns as you
   scroll, and a red pin travels down a flight path past each stop.
   Phones/tablets: a globe button in the corner with a progress ring; tap it
   for an itinerary sheet that jumps you anywhere on the page.

   A page opts in by marking sections:  data-rail="Label"
   and, optionally, spots inside them:  data-rail-sub="Label"
   The work section can use data-rail-projects to list projects instead. */
(function () {
  "use strict";
  const OTG = window.OTG || {};
  const reduceMotion = !!OTG.reduceMotion;
  const pad = OTG.pad || ((n) => String(n).padStart(2, "0"));
  const projects = (OTG.data && OTG.data.projects) || [];

  const sections = Array.from(document.querySelectorAll("[data-rail]"));
  if (sections.length < 3) return;

  const navH = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 72);

  /* ---------- stops ---------- */
  const stops = sections.map((el, i) => {
    let subs = Array.from(el.querySelectorAll("[data-rail-sub]")).map((s) => ({ label: s.dataset.railSub, el: s }));
    if (el.hasAttribute("data-rail-projects")) {
      subs = projects.map((p) => ({ label: p.short || p.client, slug: p.slug }));
    }
    return { i, label: el.dataset.rail, el, subs };
  });

  function jumpTo(el, after) {
    const y = el.getBoundingClientRect().top + window.scrollY - navH() + 1;
    window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? "auto" : "smooth" });
    if (after) setTimeout(after, reduceMotion ? 0 : 450);
  }
  function goSub(stop, sub) {
    if (sub.slug) {
      // open that project in the work browser, then bring it into view
      const items = Array.from(document.querySelectorAll(".plist__item"));
      const idx = projects.findIndex((p) => p.slug === sub.slug);
      const btn = items.find((b) => b.dataset.i === String(idx));
      if (btn) btn.click();
      jumpTo(stop.el);
      return;
    }
    // service cards are sticky: their own header knows how to scroll to them
    const head = sub.el.querySelector(".svc__head");
    if (head && window.matchMedia("(min-width: 761px)").matches) { head.click(); return; }
    sub.el.dispatchEvent(new Event("svc:open")); // phones: drop that card open
    jumpTo(sub.el);
  }

  /* ---------- the little globe ---------- */
  const DOTS = [];
  for (let lat = -75; lat <= 75; lat += 15) {
    const ring = Math.max(6, Math.round(22 * Math.cos((lat * Math.PI) / 180)));
    for (let k = 0; k < ring; k++) DOTS.push([(k / ring) * 360 - 180, lat]);
  }
  const HOME = [-89.63, 44.96]; // Wausau: where our pins start
  function makeGlobe(r) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `${-r - 2} ${-r - 2} ${2 * r + 4} ${2 * r + 4}`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<circle class="g-edge" r="${r}"/>`;
    const dots = DOTS.map(() => {
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("class", "g-dot");
      svg.appendChild(c);
      return c;
    });
    const home = document.createElementNS(ns, "circle");
    home.setAttribute("class", "g-home");
    svg.appendChild(home);
    const rad = Math.PI / 180;
    const tilt = -18 * rad; // lean the north pole toward us a touch
    function project(lon, lat, lambda) {
      const l = (lon + lambda) * rad, p = lat * rad;
      const x = Math.cos(p) * Math.sin(l);
      const y0 = Math.sin(p), z0 = Math.cos(p) * Math.cos(l);
      const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
      const z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
      return [x * r, -y * r, z];
    }
    return {
      svg,
      draw(lambda) {
        DOTS.forEach(([lon, lat], k) => {
          const [x, y, z] = project(lon, lat, lambda);
          const c = dots[k];
          if (z <= 0) { c.setAttribute("r", 0); return; }
          c.setAttribute("cx", x.toFixed(2));
          c.setAttribute("cy", y.toFixed(2));
          c.setAttribute("r", (r * (0.028 + z * 0.04)).toFixed(2));
          c.style.opacity = (0.25 + z * 0.75).toFixed(2);
        });
        const [hx, hy, hz] = project(HOME[0], HOME[1], lambda);
        home.setAttribute("cx", hx.toFixed(2));
        home.setAttribute("cy", hy.toFixed(2));
        home.setAttribute("r", hz > 0 ? (r * 0.14).toFixed(2) : 0);
      }
    };
  }

  /* ---------- computer rail ---------- */
  const rail = document.createElement("nav");
  rail.className = "rail";
  rail.setAttribute("aria-label", "On this page");
  const railGlobe = makeGlobe(20);
  rail.innerHTML = `
    <div class="rail__head">
      <div class="rail__globe"></div>
      <span class="rail__count label"><b data-rail-n>01</b>/${pad(stops.length)}</span>
    </div>
    <div class="rail__route">
      <span class="rail__line" aria-hidden="true"><span class="rail__flown"></span></span>
      <span class="rail__pin" aria-hidden="true"></span>
      <ol class="rail__stops">
        ${stops.map((s) => `
          <li><button class="rail__stop" type="button" data-stop="${s.i}">
            <span class="rail__label"><span class="rail__num">${pad(s.i + 1)}</span>${s.label}</span>
            <span class="rail__dot"></span>
          </button></li>`).join("")}
      </ol>
    </div>`;
  rail.querySelector(".rail__globe").appendChild(railGlobe.svg);
  document.body.appendChild(rail);
  rail.querySelectorAll(".rail__stop").forEach((b) =>
    b.addEventListener("click", () => jumpTo(stops[+b.dataset.stop].el))
  );

  /* ---------- phone button + itinerary sheet ---------- */
  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "rail-fab";
  fab.setAttribute("aria-label", "Jump to a section");
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", "rail-sheet");
  const fabGlobe = makeGlobe(15);
  const RING = 2 * Math.PI * 25;
  fab.innerHTML = `
    <svg class="rail-fab__ring" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="25" class="ring-bg"/>
      <circle cx="28" cy="28" r="25" class="ring-fg" stroke-dasharray="${RING.toFixed(1)}" stroke-dashoffset="${RING.toFixed(1)}"/>
    </svg>
    <span class="rail-fab__globe"></span>`;
  fab.querySelector(".rail-fab__globe").appendChild(fabGlobe.svg);
  document.body.appendChild(fab);

  const sheet = document.createElement("div");
  sheet.className = "rail-sheet";
  sheet.id = "rail-sheet";
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="rail-sheet__backdrop" data-close></div>
    <div class="rail-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="rail-sheet-title">
      <div class="rail-sheet__grab" aria-hidden="true"></div>
      <div class="rail-sheet__top">
        <div>
          <p class="label rail-sheet__eyebrow">Your route · stop <b data-sheet-n>01</b> of ${pad(stops.length)}</p>
          <h2 class="rail-sheet__title" id="rail-sheet-title">Where to?</h2>
        </div>
        <button class="rail-sheet__close" type="button" data-close aria-label="Close">×</button>
      </div>
      <ol class="rail-sheet__list">
        ${stops.map((s) => `
          <li class="rail-sheet__item" data-item="${s.i}">
            <button class="rail-sheet__stop" type="button" data-go="${s.i}">
              <span class="rail-sheet__mark" aria-hidden="true"></span>
              <span class="rail-sheet__num label">${pad(s.i + 1)}</span>
              <span class="rail-sheet__name">${s.label}</span>
              <span class="rail-sheet__here label">You're here</span>
            </button>
            ${s.subs.length ? `<div class="rail-sheet__subs">${s.subs.map((u, k) =>
              `<button class="rail-sheet__sub" type="button" data-go="${s.i}" data-sub="${k}">${u.label}</button>`).join("")}</div>` : ""}
          </li>`).join("")}
      </ol>
    </div>`;
  document.body.appendChild(sheet);

  let lastFocus = null;
  function openSheet() {
    lastFocus = document.activeElement;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add("is-open"));
    fab.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("rail-lock");
    const cur = sheet.querySelector(".rail-sheet__item.is-current .rail-sheet__stop") || sheet.querySelector(".rail-sheet__stop");
    cur && cur.focus({ preventScroll: true });
  }
  function closeSheet(restore = true) {
    sheet.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("rail-lock");
    setTimeout(() => { sheet.hidden = true; }, reduceMotion ? 0 : 280);
    if (restore && lastFocus) lastFocus.focus({ preventScroll: true });
  }
  fab.addEventListener("click", () => (sheet.hidden ? openSheet() : closeSheet()));
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) return closeSheet();
    const go = e.target.closest("[data-go]");
    if (!go) return;
    const stop = stops[+go.dataset.go];
    closeSheet(false);
    if (go.dataset.sub != null) goSub(stop, stop.subs[+go.dataset.sub]);
    else jumpTo(stop.el);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sheet.hidden) closeSheet();
    if (e.key === "Tab" && !sheet.hidden) {
      const f = Array.from(sheet.querySelectorAll("button"));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- follow the scroll ---------- */
  const flown = rail.querySelector(".rail__flown");
  const pin = rail.querySelector(".rail__pin");
  const railBtns = Array.from(rail.querySelectorAll(".rail__stop"));
  const sheetItems = Array.from(sheet.querySelectorAll(".rail-sheet__item"));
  const ringFg = fab.querySelector(".ring-fg");
  const nEls = [rail.querySelector("[data-rail-n]"), sheet.querySelector("[data-sheet-n]")];
  const workStop = stops.findIndex((s) => s.el.hasAttribute("data-rail-projects"));
  let lastCur = -1;

  function update() {
    tick = false;
    const vh = window.innerHeight;
    const line = navH() + (vh - navH()) * 0.35; // the "reading line"
    let cur = 0;
    const tops = stops.map((s) => s.el.getBoundingClientRect().top + window.scrollY);
    const y = window.scrollY + line;
    for (let i = 0; i < stops.length; i++) if (y >= tops[i]) cur = i;
    const end = i => (i + 1 < tops.length ? tops[i + 1] : document.documentElement.scrollHeight);
    const frac = Math.min(1, Math.max(0, (y - tops[cur]) / Math.max(1, end(cur) - tops[cur])));
    // the pin sits on a stop and only travels in the last stretch before the next one
    const travel = Math.max(0, (frac - 0.7) / 0.3);
    const pos = Math.min(stops.length - 1, cur + (cur < stops.length - 1 ? travel : 0));
    const pct = stops.length > 1 ? pos / (stops.length - 1) : 0;

    pin.style.setProperty("--p", pct.toFixed(4));
    flown.style.transform = `scaleY(${pct.toFixed(4)})`;

    const doc = document.documentElement.scrollHeight - vh;
    const pageP = doc > 0 ? Math.min(1, window.scrollY / doc) : 0;
    ringFg.setAttribute("stroke-dashoffset", (RING * (1 - pageP)).toFixed(1));

    // spin the globe with the scroll; Wisconsin turns to face you at "Our work"
    const target = workStop >= 0 ? workStop : stops.length - 1;
    const lambda = reduceMotion ? 89.63 : 89.63 + (pos - target) * 70;
    railGlobe.draw(lambda);
    fabGlobe.draw(lambda);

    if (cur !== lastCur) {
      lastCur = cur;
      railBtns.forEach((b, i) => { b.classList.toggle("is-current", i === cur); b.classList.toggle("is-past", i < cur); b.toggleAttribute("aria-current", i === cur); });
      sheetItems.forEach((li, i) => li.classList.toggle("is-current", i === cur));
      nEls.forEach((n) => n && (n.textContent = pad(cur + 1)));
    }

    // light or dark section under the rail?
    const mid = vh / 2;
    const under = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    const light = under && under.closest("[data-theme]") && under.closest("[data-theme]").dataset.theme === "light";
    rail.classList.toggle("on-light", !!light);

    // show the phone button once you've started scrolling, and get it out of
    // the way while someone is typing in the contact form
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest(".cform");
    fab.classList.toggle("is-shown", window.scrollY > 120 && !typing);
    rail.classList.add("is-shown");
  }
  let tick = false;
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req);
  document.addEventListener("focusin", req);
  document.addEventListener("focusout", req);
  if (document.fonts) document.fonts.ready.then(req);
  window.addEventListener("load", req);
  update();
})();
