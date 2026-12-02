// Side rail for long pages: one dot per section, filled as you scroll, so you can see how far you are.
// Built from sections marked data-nav="Name". Click a dot to jump there.
// On phones the dots stay small at the edge, a label pops up while scrolling, and tapping opens the full list.
(() => {
const sections = [...document.querySelectorAll("section[data-nav][id]")];
if (sections.length < 3) return;

const nav = document.createElement("nav");
nav.className = "page-nav";
nav.setAttribute("aria-label", "Sections on this page");
nav.innerHTML = `
  <button class="pn-pill" type="button" aria-expanded="false" aria-controls="pn-list">
    <span class="pn-count"></span><span class="pn-now"></span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5"/></svg>
  </button>
  <div class="pn-rail">
    <span class="pn-track" aria-hidden="true"><span class="pn-fill"></span></span>
    <ol id="pn-list"></ol>
  </div>`;
const list = nav.querySelector("ol");
sections.forEach((s, i) => {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = `#${s.id}`;
  a.innerHTML = `<span class="pn-dot" aria-hidden="true"></span><span class="pn-label"></span>`;
  a.querySelector(".pn-label").textContent = s.dataset.nav;
  a.dataset.i = i;
  li.append(a);
  list.append(li);
});
document.body.append(nav);

const links = [...list.querySelectorAll("a")];
const pill = nav.querySelector(".pn-pill");
const fill = nav.querySelector(".pn-fill");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let current = -1;
let quiet;

// Which section is under the reading line, and how far through it you are.
function where() {
  const line = innerHeight * 0.35;
  let i = 0;
  sections.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) i = k; });
  const r = sections[i].getBoundingClientRect();
  const through = Math.min(1, Math.max(0, (line - r.top) / Math.max(r.height, 1)));
  // At the very bottom, the last section counts as reached even if it's short.
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  return atEnd ? { i: sections.length - 1, through: 1 } : { i, through };
}

function update() {
  const { i, through } = where();
  const steps = sections.length - 1;
  fill.style.transform = `scaleY(${Math.min(1, (i + (i < steps ? through : 0)) / steps)})`;
  if (i === current) return;
  current = i;
  links.forEach((a, k) => {
    a.classList.toggle("on", k === i);
    a.classList.toggle("past", k < i);
    if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  });
  nav.querySelector(".pn-count").textContent = `${i + 1}/${sections.length}`;
  nav.querySelector(".pn-now").textContent = sections[i].dataset.nav;
}

let ticking = false;
addEventListener("scroll", () => {
  if (!ticking) { ticking = true; requestAnimationFrame(() => { update(); ticking = false; }); }
  // Phones: show the section name while scrolling, then tuck it away.
  nav.classList.add("moving");
  clearTimeout(quiet);
  quiet = setTimeout(() => nav.classList.remove("moving"), 1600);
}, { passive: true });
addEventListener("resize", update);

function setOpen(open) {
  nav.classList.toggle("open", open);
  pill.setAttribute("aria-expanded", String(open));
  if (open) clearTimeout(quiet);
  else quiet = setTimeout(() => nav.classList.remove("moving"), 1600);
}
pill.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
// On phones the dots are too small to aim at, so a tap anywhere on the rail opens the list.
nav.querySelector(".pn-rail").addEventListener("click", (e) => {
  if (e.defaultPrevented) return; // a section in the open list was picked
  if (matchMedia("(max-width: 899px)").matches && !nav.classList.contains("open")) {
    e.preventDefault();
    setOpen(true);
  }
});
document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setOpen(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); pill.focus(); } });

list.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a || (matchMedia("(max-width: 899px)").matches && !nav.classList.contains("open"))) return;
  e.preventDefault();
  const target = sections[+a.dataset.i];
  target.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" });
  history.replaceState(null, "", `#${target.id}`);
  setOpen(false);
});

update();
})();
