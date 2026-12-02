// Estimator step 5: pick a day and book it on Tanner's calendar.
// Talks to the booking server in scheduler/ (SITE.scheduleEndpoint). With "sample", it runs on a made-up schedule instead.
(() => {
const { SITE, SCHEDULE, ScheduleCore: S } = globalThis;
const endpoint = SITE.scheduleEndpoint;
const $ = (id) => document.getElementById(id);
const step = $("book-step");
if (!endpoint || !step) return;

const isSample = endpoint === "sample";
const job = { address: "", spot: null, needsCall: false, outOfRange: false, details: [] };
let days = [];
let picked = null;
let lastSpotKey = "";
let hours = SCHEDULE.hours;

step.hidden = false;
$("book-sample").hidden = !isSample;

/* ---------- where the days come from ---------- */

// Sample mode: a made-up but believable month, so the step can be tried before the calendar is hooked up.
const SAMPLE_TOWNS = [
  { name: "Colby", lat: 44.91, lng: -90.3157 }, { name: "Unity", lat: 44.8506, lng: -90.3161 },
  { name: "Spencer", lat: 44.7575, lng: -90.2987 }, { name: "Marshfield", lat: 44.6662, lng: -90.174 },
  { name: "Auburndale", lat: 44.6277, lng: -90.0087 }, { name: "Rozellville", lat: 44.7431, lng: -90.0249 },
  { name: "Stratford", lat: 44.8011, lng: -90.0793 }, { name: "Edgar", lat: 44.9225, lng: -89.9639 },
  { name: "Marathon City", lat: 44.9315, lng: -89.8402 }, { name: "Athens", lat: 45.035, lng: -90.0739 },
];
const sample = (() => {
  const today = S.todayIn(SCHEDULE.timeZone);
  const jobs = [];
  const off = new Set();
  // Same made-up month every visit on a given day, so it doesn't jump around.
  const roll = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = 1; i <= SCHEDULE.daysAhead; i++) {
    const d = S.addDays(today, i);
    const r = roll(d);
    if (i === 9) { off.add(d); continue; }
    const count = r % (SCHEDULE.jobsPerDay + 1);
    // Jobs on a day cluster in one area, the way a real route would.
    const base = r % SAMPLE_TOWNS.length;
    for (let k = 0; k < count; k++) {
      const t = SAMPLE_TOWNS[(base + (k % 2)) % SAMPLE_TOWNS.length];
      jobs.push({ id: `${d}-${k}`, date: d, lat: t.lat, lng: t.lng, town: t.name, created: "" });
    }
  }
  return { today, jobs, off };
})();

async function post(path, body) {
  const res = await fetch(endpoint.replace(/\/$/, "") + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Booking server error"), { friendly: data.error });
  return data;
}

async function loadDays() {
  if (isSample) {
    return S.buildDays({ today: sample.today, settings: SCHEDULE, jobs: sample.jobs, off: sample.off, customer: job.spot });
  }
  const data = await post("/days", job.spot || {});
  hours = data.hours || hours;
  return data.days;
}

async function sendBooking(form) {
  if (isSample) {
    await new Promise((r) => setTimeout(r, 600));
    const t = SAMPLE_TOWNS.reduce((best, x) => (S.crowMiles(job.spot, x) < S.crowMiles(job.spot, best) ? x : best));
    sample.jobs.push({ id: `mine-${picked}`, date: picked, ...job.spot, town: t.name, created: "" });
    return { ok: true, date: picked, hours };
  }
  return post("/book", {
    date: picked,
    name: form.name.value,
    phone: form.phone.value,
    email: form.email.value,
    notes: form.notes.value,
    website: form.website.value,
    address: job.address,
    lat: job.spot.lat,
    lng: job.spot.lng,
    details: job.details,
    turnstile: spamToken(),
  });
}

/* ---------- optional spam check ---------- */

let widget = null;
function startSpamCheck() {
  if (isSample || !SITE.turnstileSiteKey || widget !== null) return;
  widget = "loading";
  const s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  s.onload = () => { widget = globalThis.turnstile.render($("book-check"), { sitekey: SITE.turnstileSiteKey }); };
  document.head.append(s);
}
const spamToken = () => (globalThis.turnstile && typeof widget === "string" && widget !== "loading" ? globalThis.turnstile.getResponse(widget) : "");

/* ---------- drawing ---------- */

const longDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const shortDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const monthName = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const list = (towns) => (towns.length < 3 ? towns.join(" and ") : `${towns.slice(0, -1).join(", ")} and ${towns.at(-1)}`);

const TRUCK = `<svg class="d-truck" viewBox="0 0 34 16" aria-hidden="true"><rect x="1" y="2" width="19" height="9" rx="4"/><path d="M21 11V3h5l2 3.5h4.5V11z"/><circle cx="7" cy="13" r="2.4"/><circle cx="14" cy="13" r="2.4"/><circle cx="28" cy="13" r="2.4"/></svg>`;

function describe(day) {
  const where = day.towns.length ? list(day.towns) : "";
  if (day.status === "off") return "Tanner's off that day.";
  if (day.status === "full") return `That day's full. The truck's around ${where}.`;
  if (day.status === "closed") return "Not a work day.";
  if (day.near) return `The truck's already working near you that day, around ${where}.`;
  if (where) return `The truck's working around ${where} that day.`;
  return "Nothing's booked that day yet.";
}

function drawCalendar() {
  const cal = $("cal");
  if (!days.length) { cal.innerHTML = ""; return; }
  // Whole weeks, Sunday to Saturday.
  const first = S.addDays(days[0].date, -S.weekday(days[0].date));
  const lastDay = days.at(-1).date;
  const last = S.addDays(lastDay, 6 - S.weekday(lastDay));
  const byDate = new Map(days.map((d) => [d.date, d]));

  let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => `<span class="cal-head" aria-hidden="true">${w.slice(0, 2)}</span>`).join("");
  for (let d = first; d <= last; d = S.addDays(d, 1)) {
    const day = byDate.get(d);
    if (!day) { html += `<span class="day blank"></span>`; continue; }
    const num = +d.slice(8);
    const month = num === 1 || d === days[0].date ? `<span class="d-month">${monthName(d)}</span>` : "";
    const open = day.status === "open";
    const tag = day.status === "full" ? `<span class="d-tag">Full</span>` : day.status === "off" ? `<span class="d-tag">Off</span>` : day.near ? TRUCK : "";
    const label = `${longDate(d)}. ${open ? "Open." : ""} ${describe(day)}`;
    html += `<button type="button" class="day ${day.status}${day.near ? " near" : ""}${d === picked ? " picked" : ""}" data-date="${d}"
      aria-pressed="${d === picked}" aria-label="${esc(label)}" ${open ? "" : "aria-disabled=\"true\""}>${month}<span class="d-num">${num}</span>${tag}</button>`;
  }
  cal.innerHTML = html;
}

function drawPicked() {
  const day = days.find((d) => d.date === picked);
  $("book-pick").hidden = !day;
  if (!day) return;
  $("pick-day").textContent = longDate(day.date);
  $("pick-where").textContent = describe(day);
  $("pick-hours").textContent = `Tanner comes sometime from ${hours}, and calls a day or two before with a closer time.`;

  const callOnly = job.needsCall || job.outOfRange;
  $("book-form").hidden = callOnly;
  $("book-call").hidden = !callOnly;
  $("book-call-why").textContent = job.outOfRange
    ? "Your place is past the usual route, so call and Tanner will tell you what he can do."
    : "You're not sure about some of it, so call to set this day. Tanner will go over the price with you too.";
  $("book-go").textContent = `Book ${shortDate(day.date)}`;
  if (!callOnly) startSpamCheck();
}

function setMsg(text, isError) {
  $("book-msg").textContent = text;
  $("book-msg").classList.toggle("err", !!isError);
}

async function refresh() {
  try {
    days = await loadDays();
    if (picked && !days.some((d) => d.date === picked && d.status === "open")) picked = null;
    setMsg(job.spot ? "Days with the truck on them are days Tanner's already working near you." : "Put your address in at step 1 and the days Tanner's working near you will light up.");
  } catch (err) {
    days = [];
    picked = null;
    setMsg(`The schedule isn't loading right now. Call ${SITE.phone} and Tanner will set a day with you.`, true);
  }
  drawCalendar();
  drawPicked();
}

/* ---------- the customer's moves ---------- */

$("cal").addEventListener("click", (e) => {
  const btn = e.target.closest(".day.open");
  if (!btn) return;
  picked = btn.dataset.date;
  $("book-done").hidden = true;
  drawCalendar();
  drawPicked();
  $("book-pick").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
});

$("book-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const err = $("book-err");
  err.textContent = "";
  if (!job.spot) { err.textContent = "Put your address in at step 1 first, so Tanner knows where he's going."; return; }
  if (!form.reportValidity()) return;

  const btn = $("book-go");
  btn.disabled = true;
  btn.textContent = "Booking...";
  try {
    const out = await sendBooking(form);
    $("done-day").textContent = longDate(out.date);
    $("done-hours").textContent = `Tanner comes sometime from ${out.hours || hours}, and calls a day or two before with a closer time.`;
    $("done-sample").hidden = !isSample;
    $("done-ics").href = icsLink(out.date, out.hours || hours);
    $("book-pick").hidden = true;
    $("book-done").hidden = false;
    $("book-done").focus();
    form.reset();
    picked = null;
    days = await loadDays().catch(() => days);
    drawCalendar();
  } catch (error) {
    err.textContent = error.friendly || `Booking didn't go through. Call ${SITE.phone} and Tanner will set it up.`;
    await refresh();
  } finally {
    btn.disabled = false;
    if (picked) btn.textContent = `Book ${shortDate(picked)}`;
    if (globalThis.turnstile && typeof widget === "string" && widget !== "loading") globalThis.turnstile.reset(widget);
  }
});

// A calendar file the customer can add to their own phone calendar.
function icsLink(date, window) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Stratford Sanitation//Booking//EN", "BEGIN:VEVENT",
    `UID:${date}-${Date.now()}@stratfordsanitation.com`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${S.addDays(date, 1).replace(/-/g, "")}`,
    "SUMMARY:Tank pumping - Stratford Sanitation",
    `DESCRIPTION:Tanner comes sometime from ${window} and calls ahead with a closer time. ${SITE.phone}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
}

document.addEventListener("estimate", (e) => {
  Object.assign(job, e.detail);
  // Only ask the server again when the address moved, not on every tick of the size slider.
  const key = job.spot ? `${job.spot.lat.toFixed(4)},${job.spot.lng.toFixed(4)}` : "";
  if (key !== lastSpotKey) { lastSpotKey = key; refresh(); } else drawPicked();
});

refresh();
})();
