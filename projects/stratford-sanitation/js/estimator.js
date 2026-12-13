// Estimator page: address lookup, route on the map, mile ruler, tank picker, ticket.
(() => {
const { SITE, PRICING, SHOP, STATIONS } = globalThis;
const { estimate, addonsFor, crowMiles, money, ROAD_FACTOR } = globalThis.EstimatorCore;
// The site root, worked out from where this file sits (js/estimator.js).
const ROOT = new URL("../", document.currentScript.src);

const $ = (id) => document.getElementById(id);

const state = {
  miles: null,
  minutes: null,
  isRoughDistance: false,
  station: null,
  address: "",
  dest: null,
  tankType: "septic",
  gallons: 1000,
  sizeUnsure: false,
  tooSmall: false,
  addonIds: [],
  notes: "",
};

/* ---------- pickers ---------- */

const gal = (n) => `${n.toLocaleString("en-US")} gal`;

// Septic: tank with a pipe out to the drain field. Holding: closed tank, filled higher.
// Width follows the log of the gallons, so 100 and 5,000 both fit and still look different.
function tankArt(gallons, type, fill = "#f43a0c") {
  const septic = type === "septic";
  const w = 30 + 66 * (Math.log(gallons / 100) / Math.log(50));
  const field = septic ? 28 : 0;
  const x = (130 - w - field) / 2;
  const level = septic ? 24 : 16;
  const lid = (at) => `<rect x="${at - 5}" y="3" width="10" height="7" fill="currentColor"/>`;
  // Small tanks get one lid; two would run together.
  const lids = w < 45 ? lid(x + w / 2) : lid(x + w * 0.27) + lid(x + w * 0.73);
  const drain = septic
    ? `<path d="M${x + w} 28h9" stroke="currentColor" stroke-width="3"/>` + [13, 20, 27].map((dx) => `<path d="M${x + w + dx} 14v28" stroke="currentColor" stroke-width="2.5" stroke-dasharray="3 3"/>`).join("")
    : "";
  return `<svg viewBox="0 0 130 44" aria-hidden="true"><rect x="${x}" y="10" width="${w}" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><rect x="${x + 2}" y="${level}" width="${w - 4}" height="${38 - level}" fill="${fill}"/>${lids}${drain}</svg>`;
}

const GROUPS = [["tank", "In the tank"], ["access", "Getting to it"], ["other", "Anything else"]];
// Sizes that get a number under the slider. The rest get a tick.
const LABELED = [500, 2500, 5000];

function buildPickers() {
  $("types").insertAdjacentHTML("beforeend", PRICING.tankTypes.map((t) => `
    <label class="type-opt">
      <input type="radio" name="tank-type" value="${t.id}" ${t.id === state.tankType ? "checked" : ""}>
      <span class="type-card">${tankArt(1000, t.id)}<span><b>${t.label}</b><small>${t.note}</small></span></span>
    </label>`).join(""));
  $("types").addEventListener("change", (e) => { state.tankType = e.target.value; syncAddons(); render(); });

  const range = $("size-range");
  const last = PRICING.sizes.length - 1;
  range.max = last;
  range.value = Math.max(0, PRICING.sizes.findIndex((s) => s.gallons === state.gallons));
  $("size-ticks").innerHTML = PRICING.sizes.map((s, i) => {
    const text = i === 0 || i === last || LABELED.includes(s.gallons) ? s.gallons.toLocaleString("en-US") : "";
    return `<span style="--p:${(i / last) * 100}%">${text}</span>`;
  }).join("");
  const step = (i) => {
    range.value = Math.max(0, Math.min(last, i));
    state.gallons = PRICING.sizes[+range.value].gallons;
    render();
  };
  range.addEventListener("input", () => step(+range.value));
  $("size-down").addEventListener("click", () => step(+range.value - 1));
  $("size-up").addEventListener("click", () => step(+range.value + 1));
  $("size-unsure-note").textContent = "Shows the price from the smallest tank to the biggest. Call us for a quote.";
  $("size-small-note").textContent = `Tanks under ${PRICING.callBelowGallons.toLocaleString("en-US")} gallons are priced on the phone.`;
  // "Not sure" and "smaller" can't both be true, so the newest answer wins.
  $("size-unsure").addEventListener("change", (e) => {
    state.sizeUnsure = e.target.checked;
    if (state.sizeUnsure) { state.tooSmall = false; $("size-small").checked = false; }
    render();
  });
  $("size-small").addEventListener("change", (e) => {
    state.tooSmall = e.target.checked;
    if (state.tooSmall) { state.sizeUnsure = false; $("size-unsure").checked = false; }
    render();
  });
  $("job-notes").addEventListener("input", (e) => { state.notes = e.target.value.trim(); render(); });

  const box = (a) => `
    <label class="add" data-id="${a.id}">
      <input type="checkbox" name="addon" value="${a.id}">
      <span>${a.label}<small>${a.note}</small></span>
    </label>`;
  $("addons").innerHTML = GROUPS.map(([id, title]) => {
    const items = PRICING.addons.filter((a) => a.group === id);
    return items.length ? `<h3 class="add-group">${title}</h3>${items.map(box).join("")}` : "";
  }).join("") + PRICING.addons.filter((a) => !a.group).map(box).join("");

  $("addons").addEventListener("change", (e) => {
    const boxes = [...document.querySelectorAll('input[name="addon"]')];
    // "Not sure" and a specific extra can't both be true, and only one of a oneOf set
    // (like 6 months / a year) applies, so the newest answer wins.
    if (e.target.checked) {
      const picked = PRICING.addons.find((a) => a.id === e.target.value);
      const pickedUnsure = picked.id === "unsure";
      boxes.forEach((b) => {
        if (b === e.target) return;
        const other = PRICING.addons.find((a) => a.id === b.value);
        if ((other.id === "unsure") !== pickedUnsure || (picked.oneOf && other.oneOf === picked.oneOf)) b.checked = false;
      });
    }
    syncAddons();
    render();
  });
  syncAddons();
}

// Shows only the extras that apply to the picked tank type, and unticks the rest.
function syncAddons() {
  const offered = addonsFor(state.tankType, PRICING).map((a) => a.id);
  document.querySelectorAll("#addons .add").forEach((label) => {
    const on = offered.includes(label.dataset.id);
    label.hidden = !on;
    if (!on) label.querySelector("input").checked = false;
  });
  // Hide a group heading when nothing under it applies.
  document.querySelectorAll("#addons .add-group").forEach((h) => {
    const items = [];
    for (let el = h.nextElementSibling; el && !el.classList.contains("add-group"); el = el.nextElementSibling) items.push(el);
    h.hidden = items.every((el) => el.hidden || !el.classList.contains("add"));
  });
  state.addonIds = [...document.querySelectorAll('input[name="addon"]')].filter((b) => b.checked).map((b) => b.value);
}

const addonPrice = (a, e) => a.id === "unsure" ? `up to ${money(e.extras.max)}`
  : a.price == null ? "We'll quote"
  : money(a.price) + (a.minimum ? "+" : "");

/* ---------- ticket and ruler ---------- */

function render() {
  const e = estimate(state, PRICING);
  const t = PRICING.travel;

  renderSize();
  $("sample-stamp").hidden = !PRICING.isSamplePricing;
  $("ticket-to").textContent = state.address ? `To: ${state.address}` : "To: enter your address";

  const kind = e.type.label.toLowerCase();
  const rows = [e.tooSmall
    ? [`Pump ${kind}, under ${gal(PRICING.callBelowGallons)}`, "Call"]
    : e.sizeUnsure
    ? [`Pump ${kind}, size unknown`, `${money(e.tank.min)} to ${money(e.tank.max)}`]
    : [`Pump ${gal(e.size.gallons)} ${kind}`, money(e.tank.min)]];
  e.addons.forEach((a) => rows.push([a.label, addonPrice(a, e)]));

  let travelNote = `First ${t.freeMiles} miles are included`;
  if (e.travel) {
    const approx = state.isRoughDistance ? "about " : "";
    travelNote = `${approx}${state.miles.toFixed(1)} mi one way from the ${state.station.name} station` + (e.travel.billable > 0
      ? `, ${e.travel.billable.toFixed(1)} past the free ${t.freeMiles} at ${money(t.perMile)} a mile`
      : `, inside the free ${t.freeMiles}`);
  }
  $("lines").innerHTML = rows.map(([label, price]) => `<tr><td>${label}</td><td>${price}</td></tr>`).join("")
    + `<tr><td>Travel<small>${travelNote}</small></td><td>${e.travel ? money(e.travel.cost) : "--"}</td></tr>`;

  const callOnly = e.outOfRange || e.tooSmall;
  const range = e.low === e.high ? money(e.low) : `${money(e.low)} to ${money(e.high)}`;
  $("total").textContent = callOnly ? "Call us" : range;
  $("total-label").textContent = e.tooSmall ? "Price" : e.needsCall ? "Rough guess" : e.travel ? "Estimate" : "Before travel";
  $("far-note").hidden = !e.outOfRange;
  $("call-note").hidden = !e.needsCall || e.outOfRange;
  $("call-why").textContent = e.tooSmall
    ? `Tanks under ${gal(PRICING.callBelowGallons)} are priced on the phone.`
    : "You're not sure about some of it, so this runs from the least it could cost to the most. We'll work out the real price with you on the phone.";
  $("send-est").hidden = e.needsCall;
  $("quoted-note").hidden = !e.quoted.length || callOnly;
  if (e.quoted.length) $("quoted-note").textContent = `Plus ${e.quoted.map((a) => a.short || a.label.toLowerCase()).join(" and ")}, which we'll price when we talk.`;
  $("flushed-text").textContent = PRICING.flushedNote;

  renderRuler();
  updateMailLink(e);

  // The booking step (booking.js) listens for this.
  document.dispatchEvent(new CustomEvent("estimate", { detail: {
    address: state.address,
    spot: state.dest,
    needsCall: e.needsCall || e.tooSmall,
    notes: state.notes,
    outOfRange: e.outOfRange,
    // The booking server adds the notes itself, so they're not repeated here.
    details: details(e).filter((line) => !line.startsWith("Notes:")),
  } }));
}

// The job in a few lines, for the email to Tanner and the calendar booking.
function details(e) {
  return [
    `Address: ${state.address || "(not entered)"}`,
    `Distance: ${state.miles == null ? "unknown" : `${state.miles.toFixed(1)} miles from the ${state.station.name} station`}`,
    `Tank: ${e.tooSmall ? `under ${gal(PRICING.callBelowGallons)}` : e.sizeUnsure ? "size unknown" : gal(e.size.gallons)}, ${e.type.label.toLowerCase()}`,
    `Extras: ${e.addons.map((a) => a.label + (a.price == null ? " (to be quoted)" : "")).join(", ") || "none"}`,
    `Estimate shown: ${e.outOfRange ? "outside the usual range" : e.tooSmall ? "call for a price" : e.low === e.high ? money(e.low) : `${money(e.low)} to ${money(e.high)}`}`,
    `Notes: ${state.notes || "none"}`,
  ];
}

function renderSize() {
  const range = $("size-range");
  const off = state.sizeUnsure || state.tooSmall;
  range.style.setProperty("--fill", `${(range.value / range.max) * 100}%`);
  range.setAttribute("aria-valuetext", gal(state.gallons));
  [range, $("size-down"), $("size-up")].forEach((el) => { el.disabled = off; });
  $("size").classList.toggle("off", off);
  $("size-read").textContent = state.tooSmall ? `Under ${gal(PRICING.callBelowGallons)}` : off ? "Not sure" : gal(state.gallons);
  $("size-art").innerHTML = off
    ? tankArt(state.tooSmall ? 300 : 1000, state.tankType, "#c8cbc9")
    : tankArt(state.gallons, state.tankType);
}

function renderRuler() {
  const { maxMiles, freeMiles } = PRICING.travel;
  $("ruler-free").style.width = `${(freeMiles / maxMiles) * 100}%`;
  $("ruler-ticks").innerHTML = [1, 2, 3].reduce((html, q) => html + `<span>${Math.round((maxMiles * q) / 4)}</span>`, "<span>Station</span>") + `<span>${maxMiles} mi</span>`;
  const m = state.miles == null ? 0 : Math.min(state.miles, maxMiles);
  const pct = (m / maxMiles) * 100;
  $("ruler-drive").style.width = `${pct}%`;
  $("ruler-truck").style.left = `${pct}%`;
  $("read-miles").textContent = state.miles == null ? "--" : `${state.isRoughDistance ? "~" : ""}${state.miles.toFixed(1)} mi`;
  $("read-time").textContent = state.minutes == null ? "--" : `${Math.round(state.minutes)} min`;
}

function updateMailLink(e) {
  const lines = [
    "Hello, I used the estimator on your website.",
    "",
    ...details(e),
    "",
    "My name and best phone number:",
  ];
  $("send-est").href = `mailto:${SITE.email}?subject=${encodeURIComponent("Septic pumping estimate request")}&body=${encodeURIComponent(lines.join("\n"))}`;
}

/* ---------- map ---------- */

let map, destMarker, routeLine, lastDrive;

function pinIcon(color, label) {
  return L.divIcon({
    className: "pin",
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    html: `<svg viewBox="0 0 30 40" width="30" height="40" aria-label="${label}"><path d="M15 1C7 1 1 7 1 15c0 10 14 24 14 24s14-14 14-24C29 7 23 1 15 1z" fill="${color}" stroke="#111" stroke-width="2"/><circle cx="15" cy="15" r="5" fill="#fff"/></svg>`,
  });
}

function loadInto(el) {
  return new Promise((resolve, reject) => {
    el.onload = resolve;
    el.onerror = reject;
    document.head.append(el);
  });
}

const vendorCss = (path) => loadInto(Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL(`js/vendor/${path}`, ROOT).href }));
// async off, so scripts added together still run in order.
const vendorJs = (path) => loadInto(Object.assign(document.createElement("script"), { async: false, src: new URL(`js/vendor/${path}`, ROOT).href }));

function loadMapCode() {
  // Leaflet measures the map when it starts, so its stylesheets have to be in first.
  return Promise.all([
    vendorCss("leaflet/leaflet.css"),
    vendorCss("maplibre/maplibre-gl.css"),
    vendorJs("leaflet/leaflet.js"),
    vendorJs("maplibre/maplibre-gl.js"),
    vendorJs("maplibre/leaflet-maplibre-gl.js"),
  ]);
}

function canDrawVectorMap() {
  const canvas = document.createElement("canvas");
  return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
}

async function startMap() {
  await loadMapCode();
  map = L.map("map", { scrollWheelZoom: false });
  map.fitBounds(L.latLngBounds(STATIONS.map((s) => [s.lat, s.lng])).pad(0.4), { maxZoom: 9 });
  new ResizeObserver(() => map.invalidateSize()).observe($("map"));
  const osm = '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  if (canDrawVectorMap()) {
    L.maplibreGL({
      style: "https://tiles.openfreemap.org/styles/liberty",
      attribution: `<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from ${osm}`,
    }).addTo(map);
  } else {
    // Very old devices can't draw the map above.
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      referrerPolicy: "strict-origin-when-cross-origin",
      attribution: `&copy; ${osm}`,
    }).addTo(map);
  }
  STATIONS.forEach((s) => {
    L.marker([s.lat, s.lng], { icon: pinIcon("#123f2e", `${s.name} station`), title: `${s.name} station` })
      .bindTooltip(`${s.name} station`, { direction: "top", offset: [0, -38] })
      .addTo(map);
  });

  map.on("click", (e) => {
    setDestination({ lat: e.latlng.lat, lng: e.latlng.lng }, "Spot picked on the map");
  });
  drawDrive();
}

/* ---------- address lookup and route ---------- */

// Tolerates a service being down: the caller falls back to something else.
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

const PHOTON = "https://photon.komoot.io/api/";
const NEAR = `lat=${SHOP.lat}&lon=${SHOP.lng}`;
const WISCONSIN_BOX = "-92.9,42.4,-86.7,47.1";

function placeLabel(p) {
  const street = [p.housenumber, p.street || p.name].filter(Boolean).join(" ");
  return [street, p.city || p.county, p.state === "Wisconsin" ? "WI" : p.state, p.postcode].filter(Boolean).join(", ");
}

async function photon(query, limit) {
  const data = await getJSON(`${PHOTON}?q=${encodeURIComponent(query)}&limit=${limit}&${NEAR}&bbox=${WISCONSIN_BOX}`);
  return data.features.map((f) => ({
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    label: placeLabel(f.properties),
  }));
}

async function nominatim(query) {
  const data = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q=${encodeURIComponent(query)}`);
  return data.map((d) => ({ lat: +d.lat, lng: +d.lon, label: d.display_name.split(",").slice(0, 4).join(",") }));
}

async function lookup(query) {
  try {
    const hits = await photon(query, 1);
    if (hits.length) return hits[0];
  } catch { /* try the next one */ }
  const hits = await nominatim(query);
  return hits[0] || null;
}

async function drivingRoute(from, dest) {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
  const data = await getJSON(url);
  const r = data.routes[0];
  return { station: from, miles: r.distance / 1609.34, minutes: r.duration / 60, path: r.geometry.coordinates.map(([x, y]) => [y, x]) };
}

// Drives from every station and keeps the shortest. Throws if none could be routed.
async function closestRoute(dest) {
  const tries = await Promise.allSettled(STATIONS.map((s) => drivingRoute(s, dest)));
  const routes = tries.filter((t) => t.status === "fulfilled").map((t) => t.value);
  if (!routes.length) throw new Error("no route");
  return routes.reduce((best, r) => (r.miles < best.miles ? r : best));
}

function setMsg(text, isError) {
  $("est-msg").textContent = text;
  $("est-msg").classList.toggle("err", !!isError);
}

async function setDestination(dest, label) {
  state.address = label;
  state.dest = { lat: dest.lat, lng: dest.lng };
  setMsg("Working out the drive...");
  let path;
  try {
    const r = await closestRoute(dest);
    Object.assign(state, { miles: r.miles, minutes: r.minutes, isRoughDistance: false, station: r.station });
    path = r.path;
    setMsg(`${r.miles.toFixed(1)} road miles from the ${r.station.name} station to ${label}.`);
  } catch {
    // Routing service unavailable. A straight line times the road factor still gets close.
    const station = STATIONS.reduce((best, s) => (crowMiles(s, dest) < crowMiles(best, dest) ? s : best));
    const miles = crowMiles(station, dest) * ROAD_FACTOR;
    Object.assign(state, { miles, minutes: (miles / 40) * 60, isRoughDistance: true, station });
    path = [[station.lat, station.lng], [dest.lat, dest.lng]];
    setMsg(`Couldn't get exact road directions just now, so the distance from the ${station.name} station is a close guess.`);
  }
  lastDrive = { dest, path };
  drawDrive();
  render();
}

// Also runs once the map is up, in case the address got there first.
function drawDrive() {
  if (!map || !lastDrive) return;
  if (destMarker) destMarker.remove();
  if (routeLine) routeLine.remove();
  destMarker = L.marker([lastDrive.dest.lat, lastDrive.dest.lng], { icon: pinIcon("#f43a0c", "Your place") }).addTo(map);
  routeLine = L.polyline(lastDrive.path, { color: "#f43a0c", weight: 5, opacity: 0.9 }).addTo(map);
  map.fitBounds(routeLine.getBounds(), { padding: [36, 48] });
}

function wireAddressForm() {
  const input = $("addr");
  const list = $("suggest");
  let timer;
  let picks = [];

  const closeList = () => { list.hidden = true; list.innerHTML = ""; input.setAttribute("aria-expanded", "false"); };

  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 5) return closeList();
    timer = setTimeout(async () => {
      try {
        picks = (await photon(q, 5)).filter((p) => p.label);
      } catch { picks = []; }
      if (!picks.length) return closeList();
      list.innerHTML = picks.map((p, i) => `<li role="option" data-i="${i}" id="opt-${i}"></li>`).join("");
      [...list.children].forEach((li, i) => { li.textContent = picks[i].label; });
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }, 320);
  });

  list.addEventListener("click", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
    const p = picks[+li.dataset.i];
    input.value = p.label;
    closeList();
    setDestination(p, p.label);
  });

  document.addEventListener("click", (e) => { if (!e.target.closest(".addr-form")) closeList(); });
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") closeList(); });

  $("addr-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    closeList();
    const q = input.value.trim();
    if (!q) return setMsg("Type your address first.", true);
    setMsg("Looking that up...");
    try {
      const hit = await lookup(q.match(/wi\b|wisconsin/i) ? q : `${q}, WI`);
      if (!hit) return setMsg("Couldn't find that address. Rural fire numbers are hit and miss, so click your place on the map instead.", true);
      setDestination(hit, q);
    } catch {
      setMsg(`The address lookup isn't answering. Click your place on the map, or call ${SITE.phone}.`, true);
    }
  });

  // Carried over from the box on the home page.
  let carried = null;
  try {
    carried = sessionStorage.getItem("ss-address");
    sessionStorage.removeItem("ss-address");
  } catch { /* storage blocked, nothing to carry */ }
  if (carried) {
    input.value = carried;
    $("addr-form").requestSubmit();
  }
}

buildPickers();
render();
// The map code is big, so the address box doesn't wait for it.
wireAddressForm();
startMap().catch(() => setMsg("The map didn't load, but the address box still works."));
})();
