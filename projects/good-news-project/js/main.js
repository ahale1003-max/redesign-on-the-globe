/* =========================================================
   Good News Project — site scripts
   Plain JavaScript, no libraries. Every page works without it;
   this file adds the friendly extras on top.
   ========================================================= */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  // Data files live in /data, next to /js — work out the path from this script's own URL
  // so it works on every page, including the ones inside /programs.
  var scriptURL = document.currentScript ? document.currentScript.src : location.href;
  var dataURL = function (file) { return new URL("../data/" + file, scriptURL).href; };

  var cache = {};
  function getJSON(file) {
    if (!cache[file]) {
      cache[file] = fetch(dataURL(file)).then(function (r) {
        if (!r.ok) throw new Error(file + " " + r.status);
        return r.json();
      });
    }
    return cache[file];
  }

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var money = function (n, cents) {
    return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 });
  };

  /* ---------- Header: shadow on scroll ---------- */
  var header = $(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile quick-action dock: tuck away on scroll down, glide back on scroll up ---------- */
  var dock = $(".action-bar");
  if (dock) {
    var lastY = window.scrollY;
    var travel = 0;          // distance scrolled in the current direction
    var ticking = false;
    var idleTimer;
    var setDock = function (show) { dock.classList.toggle("is-hidden", !show); };
    var update = function () {
      ticking = false;
      var y = window.scrollY;
      var dy = y - lastY;
      lastY = y;
      if (dy === 0) return;
      // reset the travel counter when the direction changes, so tiny finger wobbles don't flicker it
      travel = (dy > 0) === (travel > 0) ? travel + dy : dy;
      var nearTop = y < 120;
      var nearBottom = window.innerHeight + y > document.documentElement.scrollHeight - 80;
      if (nearTop || nearBottom || travel < -24) setDock(true);
      else if (travel > 36) setDock(false);
      // once scrolling settles, bring it back gently
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { setDock(true); }, 900);
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $(".menu-btn");
  var nav = $("#site-nav");
  var scrim = $(".nav-scrim");
  function setMenu(open) {
    if (!nav) return;
    nav.classList.toggle("is-open", open);
    if (scrim) scrim.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "✕ Close" : "☰ Menu";
    document.body.style.overflow = open ? "hidden" : "";
    if (dock) dock.classList.toggle("is-hidden", open);
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
    if (scrim) scrim.addEventListener("click", function () { setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  // Dropdowns (Programs, Get Involved): click to toggle, works for touch + keyboard
  $$(".nav__toggle-sub").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var li = btn.closest(".has-sub");
      var open = !li.classList.contains("is-open");
      $$(".has-sub.is-open").forEach(function (o) { if (o !== li) { o.classList.remove("is-open"); $(".nav__toggle-sub", o).setAttribute("aria-expanded", "false"); } });
      li.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-sub")) $$(".has-sub.is-open").forEach(function (o) { o.classList.remove("is-open"); });
  });

  /* ---------- "Open now" status (Central Time) ---------- */
  function centralNow() {
    var parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
    var dayIdx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { day: dayIdx, minutes: (parseInt(get("hour"), 10) % 24) * 60 + parseInt(get("minute"), 10) };
  }
  function toMin(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function isOpen(h, now) { return h.days.indexOf(now.day) > -1 && now.minutes >= toMin(h.open) && now.minutes < toMin(h.close); }

  var statusEls = $$("[data-status]");
  if (statusEls.length) {
    getJSON("site.json").then(function (site) {
      var now = centralNow();
      statusEls.forEach(function (el) {
        var h = site.hours[el.getAttribute("data-status")];
        if (!h) return;
        var open = isOpen(h, now);
        var dot = $(".status-dot", el);
        if (dot) dot.classList.toggle("is-open", open);
        var txt = $(".status-text", el);
        if (txt) txt.textContent = h.label + (open ? ": Open now" : ": Closed now");
      });
    }).catch(function () { /* keep the static text */ });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Animated counters ---------- */
  // <span data-count="3808540" data-prefix="$" data-suffix="+">3,808,540</span>
  // The number is already written in the HTML (for Google + no-JS); we just animate up to it.
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    var start = performance.now();
    var dur = 1600;
    function tick(t) {
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased).toLocaleString("en-US") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = $$("[data-count]");
  if ("IntersectionObserver" in window && counters.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { animateCount(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Capital campaign progress bars ---------- */
  $$("[data-progress]").forEach(function (bar) {
    var pct = Math.min(100, parseFloat(bar.getAttribute("data-progress")));
    var go = function () { bar.style.width = pct + "%"; };
    if ("IntersectionObserver" in window) {
      var po = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { go(); po.disconnect(); } }, { threshold: 0.5 });
      po.observe(bar);
    } else { go(); }
  });

  /* ---------- History timeline (about page) ---------- */
  var timelineEl = $("#timeline");
  if (timelineEl) {
    getJSON("timeline.json").then(function (items) {
      function render(tag) {
        timelineEl.innerHTML = items
          .filter(function (i) { return tag === "all" || i.tag === tag; })
          .map(function (i) {
            return '<li class="reveal is-visible"><div class="timeline__year">' + i.year + '</div><div class="timeline__text">' + i.text + "</div></li>";
          }).join("");
      }
      render("all");
      $$("[data-timeline-filter]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          $$("[data-timeline-filter]").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
          chip.setAttribute("aria-pressed", "true");
          render(chip.getAttribute("data-timeline-filter"));
        });
      });
    }).catch(function () { /* static fallback list stays in place */ });
  }

  /* ---------- e-CYCLING cost estimator ---------- */
  var est = $("#estimator");
  if (est) {
    getJSON("ecycle-pricing.json").then(function (data) {
      var rows = $(".estimator__rows", est);
      rows.innerHTML = data.items.map(function (item) {
        var unitWord = item.unit === "lb" ? "pounds" : item.unit === "battery" ? "batteries" : "items";
        return '<div class="estimator__row"><label for="est-' + item.id + '">' + item.label +
          "<small>" + item.hint + " · " + money(item.price, true) + "/" + item.unit + "</small></label>" +
          '<input type="number" inputmode="decimal" min="0" step="1" placeholder="0 ' + unitWord + '" id="est-' + item.id + '" data-price="' + item.price + '" aria-label="' + item.label + " in " + unitWord + '"></div>';
      }).join("");
      var out = $("#estimator-total");
      var update = function () {
        var total = $$("input", rows).reduce(function (sum, inp) {
          var v = parseFloat(inp.value);
          return sum + (isNaN(v) || v < 0 ? 0 : v * parseFloat(inp.getAttribute("data-price")));
        }, 0);
        out.textContent = money(total, true);
      };
      rows.addEventListener("input", update);
      update();
    }).catch(function () {
      $(".estimator__rows", est).innerHTML = '<p class="note">The cost calculator needs the site to be running on a web server. See the price table above.</p>';
    });
  }

  /* ---------- Mobile HELP Truck town finder ---------- */
  var townList = $("#town-list");
  if (townList) {
    getJSON("truck-communities.json").then(function (data) {
      townList.innerHTML = data.communities.map(function (t) { return "<li>" + t + "</li>"; }).join("");
    }).catch(function () {}).then(function () {
      var search = $("#town-search");
      var msg = $("#town-msg");
      if (!search) return;
      search.addEventListener("input", function () {
        var q = search.value.trim().toLowerCase();
        var shown = 0;
        $$("li", townList).forEach(function (li) {
          var hit = !q || li.textContent.toLowerCase().indexOf(q) > -1;
          li.hidden = !hit;
          if (hit) shown++;
        });
        msg.textContent = "wausau".indexOf(q) === 0 && q.length > 2
          ? "Wausau is our home base! Pick up any weekday, 9–4, at 1106 N. Fifth St."
          : q && !shown
          ?"The truck doesn't stop in \"" + search.value + "\" yet — call 715-843-5985 and we'll help you find the closest stop or arrange pickup in Wausau."
          : "";
      });
    });
  }

  /* ---------- Donate amount picker ---------- */
  var amounts = $$(".amount");
  if (amounts.length) {
    var impact = $("#impact-msg");
    var custom = $("#custom-amount");
    var choose = function (btn) {
      amounts.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      if (btn) { impact.textContent = btn.getAttribute("data-impact"); if (custom) custom.value = ""; }
    };
    amounts.forEach(function (btn) { btn.addEventListener("click", function () { choose(btn); }); });
    if (custom) custom.addEventListener("input", function () {
      choose(null);
      var v = parseFloat(custom.value);
      impact.textContent = v > 0 ? "Thank you! " + money(v) + " helps keep equipment clean, safe and ready for the next neighbor who needs it." : "";
    });
  }

  /* ---------- Photo gallery lightbox ---------- */
  var gallery = $(".gallery");
  if (gallery) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Photo viewer");
    box.innerHTML = '<button type="button" aria-label="Close photo">✕</button><figure style="margin:0"><img alt=""><p></p></figure>';
    document.body.appendChild(box);
    var close = function () { box.hidden = true; };
    $("button", box).addEventListener("click", close);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    $$("figure", gallery).forEach(function (fig) {
      fig.tabIndex = 0;
      var open = function () {
        var img = $("img", fig);
        $("img", box).src = img.src;
        $("img", box).alt = img.alt;
        $("p", box).textContent = (($("figcaption", fig) || {}).textContent) || img.alt;
        box.hidden = false;
        $("button", box).focus();
      };
      fig.addEventListener("click", open);
      fig.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
    });
  }

  /* ---------- Forms (mock-up: no data is sent anywhere) ---------- */
  $$("form[data-mock]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var msg = $(".form-msg", form);
      msg.hidden = false;
      msg.textContent = form.getAttribute("data-mock");
      form.reset();
      msg.focus();
    });
  });

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
