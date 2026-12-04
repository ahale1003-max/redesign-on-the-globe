// The arithmetic behind the pump ticket. No page access, so it can be tested on its own.
(() => {
const EARTH_MILES = 3958.8;
// Back-country roads run about this much longer than a straight line.
const ROAD_FACTOR = 1.3;

function crowMiles(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.sqrt(h));
}

const toFive = (n) => Math.round(n / 5) * 5;

// Travel is charged to the dollar: 15 miles with 10 free at $1 a mile is $5.
function travelCharge(miles, travel) {
  if (miles == null) return null;
  const billable = Math.max(0, miles - travel.freeMiles);
  return { billable, cost: Math.round(billable * travel.perMile) };
}

// Unpriced extras (price: null) are quoted on the phone, so they add nothing here.
const sum = (list) => list.reduce((n, a) => n + (a.price || 0), 0);

// The extras offered for a tank type.
function addonsFor(tankType, pricing) {
  return pricing.addons.filter((a) => !a.tanks || a.tanks.includes(tankType));
}

function estimate({ miles, tankType, gallons, sizeUnsure = false, tooSmall = false, addonIds = [] }, pricing) {
  const type = pricing.tankTypes.find((t) => t.id === tankType) || pricing.tankTypes[0];
  const size = sizeUnsure || tooSmall ? null : pricing.sizes.find((s) => s.gallons === gallons) || pricing.sizes[0];
  const tankPrices = pricing.sizes.map((s) => s[type.id]);
  // Not sure of the size: anywhere from the smallest tank to the biggest.
  const tank = size
    ? { min: size[type.id], max: size[type.id] }
    : { min: Math.min(...tankPrices), max: Math.max(...tankPrices) };
  const offered = addonsFor(type.id, pricing);
  const extrasUnsure = addonIds.includes("unsure");
  const addons = offered.filter((a) => addonIds.includes(a.id));
  // Not sure of the extras: anywhere from none of them to all of them
  // (only one of a oneOf set can apply, so the dearest of each set counts).
  const most = Object.values(offered.reduce((best, a) => {
    const key = a.oneOf || a.id;
    if (!best[key] || (a.price || 0) > (best[key].price || 0)) best[key] = a;
    return best;
  }, {}));
  const extras = extrasUnsure
    ? { min: 0, max: sum(most) }
    : { min: sum(addons), max: sum(addons) };
  const quoted = addons.filter((a) => a.price == null);
  const travel = travelCharge(miles, pricing.travel);
  const outOfRange = miles != null && miles > pricing.travel.maxMiles;
  const drive = travel ? travel.cost : 0;

  // Not sure about something, or a tank too small for the price list, means a phone call.
  const needsCall = sizeUnsure || extrasUnsure || tooSmall;
  const spread = pricing.rangePercent / 100;
  const total = tank.min + extras.min + drive;
  // A sure answer gets a range either side of its price. Not sure runs from
  // the cheapest job it could be to the dearest, with no extra spread.
  const low = needsCall ? toFive(total) : toFive(total * (1 - spread));
  const high = needsCall ? toFive(tank.max + extras.max + drive) : toFive(total * (1 + spread));

  return {
    type,
    size,
    sizeUnsure,
    tooSmall,
    tank,
    extrasUnsure,
    extras,
    addons,
    quoted,
    travel,
    outOfRange,
    needsCall,
    total,
    low,
    high,
  };
}

const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

globalThis.EstimatorCore = { ROAD_FACTOR, crowMiles, travelCharge, addonsFor, estimate, money };
})();
