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

function travelCharge(miles, travel) {
  if (miles == null) return null;
  const billable = Math.max(0, miles - travel.freeMiles);
  return { billable, cost: toFive(billable * travel.perMile) };
}

const sum = (list) => list.reduce((n, a) => n + a.price, 0);

function estimate({ miles, tankType, gallons, sizeUnsure = false, addonIds = [] }, pricing) {
  const type = pricing.tankTypes.find((t) => t.id === tankType) || pricing.tankTypes[0];
  const size = sizeUnsure ? null : pricing.sizes.find((s) => s.gallons === gallons) || pricing.sizes[0];
  const tankPrices = pricing.sizes.map((s) => s[type.id]);
  // Not sure of the size: anywhere from the smallest tank to the biggest.
  const tank = size
    ? { min: size[type.id], max: size[type.id] }
    : { min: Math.min(...tankPrices), max: Math.max(...tankPrices) };
  const extrasUnsure = addonIds.includes("unsure");
  const addons = pricing.addons.filter((a) => addonIds.includes(a.id));
  // Not sure of the extras: anywhere from none of them to all of them.
  const extras = extrasUnsure
    ? { min: 0, max: sum(pricing.addons) }
    : { min: sum(addons), max: sum(addons) };
  const travel = travelCharge(miles, pricing.travel);
  const outOfRange = miles != null && miles > pricing.travel.maxMiles;
  const drive = travel ? travel.cost : 0;

  // Not sure about something means a phone call, not an emailed estimate.
  const needsCall = sizeUnsure || extrasUnsure;
  const spread = pricing.rangePercent / 100;
  const total = tank.min + extras.min + drive;
  // A sure answer gets a range either side of its price. Not sure runs from
  // the cheapest job it could be to the dearest, with no extra spread.
  const low = needsCall ? toFive(total) : toFive(total * (1 - spread));
  const high = needsCall ? toFive(tank.max + extras.max + drive) : toFive(total * (1 + spread));

  // Some extras usually can't be known until the lid's off, so show what they'd do to the price.
  // Not sure of the extras already counts them in the top price.
  const surprises = extrasUnsure ? [] : pricing.addons.filter((a) => a.warn && !addons.includes(a));
  const surpriseCost = sum(surprises);
  const riskHigh = needsCall ? high + surpriseCost : toFive((total + surpriseCost) * (1 + spread));
  const risk = surprises.length ? { items: surprises, price: surpriseCost, high: riskHigh } : null;

  return {
    type,
    size,
    sizeUnsure,
    tank,
    extrasUnsure,
    extras,
    addons,
    travel,
    outOfRange,
    needsCall,
    risk,
    total,
    low,
    high,
  };
}

const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

globalThis.EstimatorCore = { ROAD_FACTOR, crowMiles, travelCharge, estimate, money };
})();
