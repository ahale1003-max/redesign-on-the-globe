// Works out which days can be booked. Shared by the booking server and the website's sample mode,
// and tested by build/check.mjs, so the rules live in one place.
//
// Days are plain "YYYY-MM-DD" strings in Tanner's time zone.
// Tanner keeps a calendar just for work. On it:
//   - an event whose title starts with "Off" blocks the day (vacation, truck in the shop, weather).
//     An all-day "Off" event over several days blocks every one of them.
//   - every other event is a job and fills one spot that day. Jobs the website books carry their exact spot;
//     ones Tanner types in himself are placed by the first route town named in the title or location, if any.
(() => {
const DAY_MS = 86400000;

const toUTC = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const fromUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (d, n) => fromUTC(toUTC(d) + n * DAY_MS);
const weekday = (d) => new Date(toUTC(d)).getUTCDay();

// Today's date where Tanner is, not where the server happens to run.
function todayIn(timeZone, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function crowMiles(a, b) {
  const R = 3958.8, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// The public calendar names towns, never addresses, so each job is shown by the closest town on a fixed list.
function nearestTown(spot, towns) {
  return towns.reduce((best, t) => (crowMiles(spot, t) < crowMiles(spot, best) ? t : best)).name;
}

// Google Calendar events -> { jobs: [{date, lat, lng, town, id, created}], off: Set of dates }
function readEvents(items, timeZone, towns = []) {
  const jobs = [];
  const off = new Set();
  for (const ev of items) {
    if (ev.status === "cancelled") continue;
    const mark = ev.extendedProperties?.private || {};
    const allDay = !!ev.start?.date;
    const date = allDay ? ev.start.date : todayIn(timeZone, new Date(ev.start?.dateTime));
    if (mark.ss === "job") {
      jobs.push({ id: ev.id, date, lat: +mark.lat, lng: +mark.lng, town: mark.town, phone: mark.phone || "", created: ev.created || "" });
    } else if (/^\s*off\b/i.test(ev.summary || "")) {
      // All-day end dates are exclusive: a Mon-Wed vacation ends on Thursday.
      const end = allDay ? ev.end?.date || addDays(date, 1) : addDays(date, 1);
      for (let d = date; d < end; d = addDays(d, 1)) off.add(d);
    } else {
      const text = `${ev.summary || ""} ${ev.location || ""}`.toLowerCase();
      const t = towns.find((x) => new RegExp(`\\b${x.name.toLowerCase()}\\b`).test(text));
      jobs.push({ id: ev.id, date, lat: t ? t.lat : NaN, lng: t ? t.lng : NaN, town: t ? t.name : "", phone: "", created: ev.created || "" });
    }
  }
  return { jobs, off };
}

// One entry per calendar day from today through the booking window.
// status: "open", "full", "off" (Tanner blocked it), "closed" (not a work day or too soon).
// towns: where the truck is already working that day. near: a job that day is close to the customer.
function buildDays({ today, settings, jobs, off, customer }) {
  const days = [];
  const first = addDays(today, settings.minNotice);
  const last = addDays(today, settings.daysAhead);
  for (let d = today; d <= last; d = addDays(d, 1)) {
    const todays = jobs.filter((j) => j.date === d);
    let status = "open";
    if (d < first || !settings.workDays.includes(weekday(d))) status = "closed";
    else if (off.has(d)) status = "off";
    else if (todays.length >= settings.jobsPerDay) status = "full";
    const towns = status === "open" || status === "full" ? [...new Set(todays.map((j) => j.town).filter(Boolean))] : [];
    const near = status === "open" && !!customer && todays.some((j) => crowMiles(customer, j) <= settings.nearMiles);
    days.push({ date: d, status, towns, near });
  }
  return days;
}

globalThis.ScheduleCore = { addDays, weekday, todayIn, crowMiles, nearestTown, readEvents, buildDays };
})();
