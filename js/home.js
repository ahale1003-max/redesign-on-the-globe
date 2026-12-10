/* Home page: services stack details + project browser */
(function () {
  "use strict";
  const { data, livePreview, tabsFor, pad, projectsIn, reduceMotion } = window.OTG;

  /* ---------- Social calendar visual ---------- */
  const cal = document.querySelector("[data-cal]");
  if (cal) {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    // a believable posting rhythm: 3–4 posts a week, never every day
    const plan = [
      ["t-reel", "Shop tour"], [], ["t-photo", "Team pic"], [], ["t-story", "Hours"], ["t-photo", "Before / after"], [],
      [], ["t-reel", "Quick tip"], [], ["t-photo", "Customer car"], [], ["t-story", "Poll"], [],
      ["t-photo", "New service"], [], ["t-story", "Behind the counter"], ["t-reel", "Time-lapse"], [], [], ["t-photo", "Weekend"],
      [], ["t-reel", "FAQ"], [], ["t-photo", "Review"], ["t-story", "Promo"], [], []
    ];
    cal.innerHTML =
      days.map((d) => `<span class="cal__d">${d}</span>`).join("") +
      plan.map((c, i) =>
        c.length
          ? `<span class="cal__c ${c[0]}" style="--d:${i}"><span>${pad(i + 1)}</span><span>${c[1]}</span><b></b></span>`
          : `<span class="cal__c is-empty" style="--d:${i}"><span>${pad(i + 1)}</span></span>`
      ).join("");
  }

  /* ---------- Strategy route length ---------- */
  document.querySelectorAll("[data-route]").forEach((p) => {
    const len = Math.ceil(p.getTotalLength());
    p.style.setProperty("--len", len);
    p.setAttribute("stroke-dasharray", len);
  });

  /* ---------- Fit long service words on small screens ---------- */
  const words = Array.from(document.querySelectorAll(".svc__word"));
  function fitWords() {
    words.forEach((w) => {
      w.style.fontSize = "";
      const avail = w.clientWidth;
      if (w.scrollWidth > avail) {
        const fs = parseFloat(getComputedStyle(w).fontSize);
        w.style.fontSize = Math.floor(fs * (avail / w.scrollWidth) * 0.98) + "px";
      }
    });
  }
  fitWords();
  if (document.fonts) document.fonts.ready.then(fitWords);
  window.addEventListener("resize", fitWords);

  /* ---------- Stack: cards slide over each other (computers and tablets only) ---------- */
  const cards = Array.from(document.querySelectorAll("[data-stack] .svc"));
  const stackEl = document.querySelector("[data-stack]");
  const stackedMQ = window.matchMedia("(min-width: 761px)");
  const isStacked = () => stackedMQ.matches;

  cards.forEach((c, idx) => {
    const head = c.querySelector(".svc__head");
    head.setAttribute("tabindex", "0");
    const jump = () => {
      if (!isStacked()) return;
      // scrolling to a sticky element needs its "natural" position
      let y = stackEl.getBoundingClientRect().top + window.scrollY;
      for (let i = 0; i < idx; i++) y += cards[i].offsetHeight + 28;
      const peek = parseFloat(getComputedStyle(c).getPropertyValue("--peek")) || 90;
      window.scrollTo({ top: y - 84 - idx * peek, behavior: reduceMotion ? "auto" : "smooth" });
    };
    head.addEventListener("click", jump);
    head.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); } });
  });

  /* ---------- Phones: each service is a compact row that drops open ---------- */
  // Wrap each card's details in a drawer (harmless on desktop: display: contents)
  cards.forEach((c, idx) => {
    const head = c.querySelector(".svc__head");
    const body = c.querySelector(".svc__body");
    if (!head || !body) return;
    const drawer = document.createElement("div");
    drawer.className = "svc__drawer";
    drawer.id = "svc-drawer-" + idx;
    const clip = document.createElement("div");
    clip.className = "svc__clip";
    body.parentNode.insertBefore(drawer, body);
    clip.appendChild(body);
    drawer.appendChild(clip);
    const icon = document.createElement("span");
    icon.className = "svc__toggle";
    icon.setAttribute("aria-hidden", "true");
    head.appendChild(icon);
    head.addEventListener("click", () => { if (!isStacked()) setOpen(c, !c.classList.contains("is-open"), true); });
    head.addEventListener("keydown", (e) => {
      if (!isStacked() && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setOpen(c, !c.classList.contains("is-open"), true); }
    });
    // the side navigator / links can ask for a card to open
    c.addEventListener("svc:open", () => { if (!isStacked()) setOpen(c, true, false); });
  });
  function setOpen(card, open, keepInView) {
    // one open at a time keeps the list short
    if (open) cards.forEach((o) => { if (o !== card && o.classList.contains("is-open")) setOpen(o, false); });
    card.classList.toggle("is-open", open);
    const head = card.querySelector(".svc__head");
    head.setAttribute("aria-expanded", open ? "true" : "false");
    card.querySelector(".svc__drawer").setAttribute("aria-hidden", open ? "false" : "true");
    if (open && keepInView) {
      // a card closing above this one pulls it upward; follow it once things settle
      setTimeout(() => {
        const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 72;
        const top = card.getBoundingClientRect().top;
        if (top < navH + 8) window.scrollTo({ top: window.scrollY + top - navH - 12, behavior: reduceMotion ? "auto" : "smooth" });
      }, reduceMotion ? 0 : 420);
    }
  }
  function syncMode() {
    cards.forEach((c) => {
      const head = c.querySelector(".svc__head");
      const drawer = c.querySelector(".svc__drawer");
      if (!drawer) return;
      if (isStacked()) {
        head.removeAttribute("role"); head.removeAttribute("aria-expanded"); head.removeAttribute("aria-controls");
        drawer.removeAttribute("aria-hidden");
      } else {
        head.setAttribute("role", "button");
        head.setAttribute("aria-controls", drawer.id);
        const open = c.classList.contains("is-open");
        head.setAttribute("aria-expanded", open ? "true" : "false");
        drawer.setAttribute("aria-hidden", open ? "false" : "true");
      }
    });
  }
  syncMode();
  if (stackedMQ.addEventListener) stackedMQ.addEventListener("change", syncMode);
  // links like index.html#svc-websites open that card on phones
  function openFromHash() {
    const c = location.hash && cards.find((x) => "#" + x.id === location.hash);
    if (c) c.dispatchEvent(new Event("svc:open"));
  }
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  // A sticky card taller than the screen would be covered before its bottom
  // half is seen. Those stick by their bottom edge while they're in front,
  // then slide back down to their own tab slot as the next card covers them,
  // so the tab above is never left hidden. (The last card never needs this.)
  function fitSticky() {
    const vh = window.innerHeight;
    cards.forEach((c, i) => {
      c.style.top = "";
      c._nat = parseFloat(getComputedStyle(c).top);
      c._bot = null;
      if (!isStacked() || i === cards.length - 1) return;
      const h = c.offsetHeight;
      if (c._nat + h > vh - 8) c._bot = Math.round(Math.min(c._nat, vh - h - 16));
    });
    settle();
  }
  function settle() {
    const vh = window.innerHeight;
    cards.forEach((c, i) => {
      if (c._bot == null) return;
      const next = cards[i + 1];
      const nTop = next.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (vh - nTop) / Math.max(1, vh - next._nat)));
      c.style.top = Math.round(c._bot + (c._nat - c._bot) * p) + "px";
    });
  }
  fitSticky();
  if (document.fonts) document.fonts.ready.then(fitSticky);
  window.addEventListener("resize", fitSticky);

  // "02 / 04 — advertising" counter, so it's clear where you are
  let progress = null;
  if (cards.length && stackEl) {
    progress = document.createElement("div");
    progress.className = "stack-progress";
    progress.setAttribute("aria-hidden", "true");
    progress.innerHTML = `<span class="stack-progress__dots">${cards.map(() => "<i></i>").join("")}</span>
      <span><b data-sp-n>01</b> / ${pad(cards.length)}</span>
      <span class="stack-progress__hint">Click a tab above to go back</span>`;
    document.body.appendChild(progress);
  }

  if (cards.length) {
    let tick = false;
    const onScroll = () => {
      tick = false;
      const stacked = isStacked();
      if (stacked) settle();
      let current = 0;
      for (let i = 0; i < cards.length; i++) {
        const cur = cards[i];
        const a = cur.getBoundingClientRect();
        if (stacked && a.top <= parseFloat(getComputedStyle(cur).top) + 2) current = i;
        const next = cards[i + 1];
        let covered = 0;
        if (next) {
          const b = next.getBoundingClientRect();
          // how far the next card has travelled over this one (0..1)
          covered = Math.min(1, Math.max(0, (a.bottom - b.top) / Math.max(1, a.height)));
        }
        cur.classList.toggle("is-covered", stacked && covered > 0.05);
        const fx = stacked && !reduceMotion && covered > 0;
        cur.style.transform = fx ? `scale(${(1 - covered * 0.03).toFixed(4)})` : "";
        cur.style.filter = fx ? `brightness(${(1 - covered * 0.06).toFixed(3)})` : "";
      }
      if (progress) {
        const r = stackEl.getBoundingClientRect(), vh = window.innerHeight;
        const on = stacked && r.top < vh * 0.5 && r.bottom > vh * 0.55;
        progress.classList.toggle("is-on", on);
        progress.classList.toggle("has-hint", on && current > 0);
        progress.querySelector("[data-sp-n]").textContent = pad(current + 1);
        progress.querySelectorAll("i").forEach((d, i) => d.classList.toggle("is-on", i <= current));
      }
    };
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    onScroll();
  }

  /* ---------- Project browser ---------- */
  const list = document.querySelector("[data-plist]");
  const detail = document.querySelector("[data-detail]");
  if (!list || !detail) return;

  document.querySelector("[data-plist-count]").textContent = pad(data.projects.length);
  document.querySelector("[data-region-links]").innerHTML = data.regions
    .map((r) => `<li><a class="text-link" href="work.html#${r.id}"><span class="n">${pad(projectsIn(r.id).length)}</span>${r.name}</a></li>`)
    .join("");

  const items = data.projects.map(
    (p, i) => `
    <button class="plist__item" role="tab" type="button" aria-selected="${i === 0}" data-i="${i}">
      <span class="dot" aria-hidden="true"></span>
      <span class="plist__name">${p.short || p.client}</span>
      <span class="plist__cat">${p.category}</span>
    </button>`
  );
  // an honest open slot: there's room on the list
  items.push(`
    <button class="plist__item plist__item--open" role="tab" type="button" aria-selected="false" data-i="open">
      <span class="dot" aria-hidden="true"></span>
      <span class="plist__name">Your business?</span>
      <span class="plist__cat">Open</span>
    </button>`);
  list.innerHTML = items.join("");

  function showProject(i) {
    const p = data.projects[i];
    detail.innerHTML = `
      <div class="detail-swap">
        <p class="col-title label"><span>Project detail</span><span class="coord">${p.city}</span></p>
        <div class="detail__frame" data-view></div>
        <div class="detail__bar">
          <div class="tabs" data-tabs aria-label="Pages"></div>
          <div class="detail__actions">
            <a class="text-link" href="case.html?p=${p.slug}">Case study →</a>
            <a class="text-link" href="${p.live}" target="_blank" rel="noopener">Full screen ↗</a>
          </div>
        </div>
        <div class="detail__info">
          <div>
            <h3 class="detail__title">${p.client}</h3>
            <p class="detail__summary">${p.summary}</p>
          </div>
          <dl class="facts">
            <div><dt>Location</dt><dd>${p.city}</dd></div>
            <div><dt>Year</dt><dd>${p.year}</dd></div>
            <div><dt>Industry</dt><dd>${p.category}</dd></div>
            <div><dt>Work</dt><dd>${p.services.slice(0, 2).join(", ")}</dd></div>
          </dl>
        </div>
      </div>`;
    const preview = livePreview(detail.querySelector("[data-view]"), p);
    tabsFor(detail.querySelector("[data-tabs]"), preview);
  }

  function showOpen() {
    detail.innerHTML = `
      <div class="detail-swap">
        <p class="col-title label"><span>Project detail</span><span>—</span></p>
        <div class="detail__frame">
          <div class="slot">
            <div>
              <h3>This spot's open.</h3>
              <p>We're taking on a small number of new clients. Your business could be the next pin on the globe.</p>
              <a class="btn btn--brick" href="#contact">Start a project <span class="arrow">→</span></a>
            </div>
          </div>
        </div>
      </div>`;
  }

  const buttons = Array.from(list.querySelectorAll(".plist__item"));
  function select(btn) {
    buttons.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
    const i = btn.dataset.i;
    if (i === "open") showOpen(); else showProject(Number(i));
  }
  buttons.forEach((b, idx) => {
    b.addEventListener("click", () => select(b));
    b.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const n = buttons[(idx + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length];
      n.focus(); select(n);
    });
  });
  if (data.projects.length) showProject(0); else showOpen();
})();
