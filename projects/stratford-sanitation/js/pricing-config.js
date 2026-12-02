// ALL PRICES BELOW ARE PLACEHOLDERS. Tanner hasn't set real ones yet.
// Change the numbers here and the estimator updates. Nothing else holds a price.
// When the numbers are real, set isSamplePricing to false and the
// "sample prices" stamp comes off the ticket.
globalThis.PRICING = {
  isSamplePricing: true,

  // Shown as a low-to-high range, this far either side of the total.
  // When someone ticks a "not sure" box, the range instead runs from the cheapest
  // the job could be (smallest tank, no extras) to the dearest (biggest tank,
  // every extra). That's worked out from the prices below, so it follows them.
  rangePercent: 10,

  travel: {
    freeMiles: 15,      // one-way road miles included in the price
    perMile: 3.5,       // per one-way mile past that
    maxMiles: 30,       // past this (from the closest station) the estimator says to call
  },

  // Septic costs more: the tank is usually buried and harder to get to.
  tankTypes: [
    { id: "septic",  label: "Septic tank",  note: "Water drains out to a drain field" },
    { id: "holding", label: "Holding tank", note: "No drain field. Holds it all until it's pumped" },
  ],

  // One row per stop on the size slider, smallest first.
  // septic and holding are the pump-out price for that size.
  sizes: [
    { gallons: 100,  septic: 215, holding: 175 },
    { gallons: 200,  septic: 225, holding: 185 },
    { gallons: 300,  septic: 240, holding: 195 },
    { gallons: 400,  septic: 250, holding: 205 },
    { gallons: 500,  septic: 265, holding: 220 },
    { gallons: 1000, septic: 325, holding: 270 },
    { gallons: 1500, septic: 390, holding: 325 },
    { gallons: 2000, septic: 450, holding: 375 },
    { gallons: 2500, septic: 515, holding: 430 },
    { gallons: 3000, septic: 575, holding: 480 },
    { gallons: 3500, septic: 640, holding: 535 },
    { gallons: 4000, septic: 700, holding: 585 },
    { gallons: 4500, septic: 765, holding: 640 },
    { gallons: 5000, septic: 825, holding: 690 },
  ],

  // group picks the heading it sits under on the page.
  // warn: things usually found only once the lid's off. Unless ticked, the
  // ticket warns that they could raise the price. It finishes "... about $75".
  // "unsure" has no price; ticking it takes away the email button so they call.
  addons: [
    { id: "crust",    group: "tank",   label: "Hard crust layer in the tank", note: "You've seen it, or the last pumper told you", price: 125, warn: "a hard crust layer adds" },
    { id: "overfull", group: "tank",   label: "Tank is overfull", note: "Hasn't been pumped in a long time and has been filling up", price: 100 },
    { id: "objects",  group: "tank",   label: "Wipes or other things flushed", note: "Wipes, condoms, feminine products and the like", price: 75, warn: "wipes or other flushed items add" },
    { id: "dig",      group: "access", label: "Lid has to be dug up", note: "Buried and no riser", price: 75 },
    { id: "snow",     group: "access", label: "Snow has to be cleared to the tank", note: "Clear a path for the truck ahead of time and skip this", price: 75 },
    { id: "trees",    group: "access", label: "Trees or branches need trimming", note: "The truck needs 13 ft of clearance overhead. Trim ahead of time and skip this", price: 100 },
    { id: "second",   group: "other",  label: "Second tank on the system", note: "Pumped the same trip", price: 125 },
    { id: "rush",     group: "other",  label: "Backed up now, need it today", note: "Same-day or after-hours", price: 150 },
    { id: "unsure",   label: "Not sure about any of these", note: "Call Tanner for a quote and he'll go over them with you", price: 0 },
  ],
};

// Where Tanner unloads. Travel is charged on the road miles from whichever
// station is closest to the customer, and each one gets a pin on the map.
// To add one, copy a line. For lat and lng, right-click the spot in Google Maps
// and click the two numbers at the top of the menu to copy them.
globalThis.STATIONS = [
  // Marshfield, Stratford and Spencer sit on the right street, but the exact
  // building isn't confirmed. Edgar and Wausau matched the address exactly.
  { name: "Marshfield", address: "2601 E 34th St, Marshfield, WI 54449", lat: 44.6354535, lng: -90.1374822 },
  { name: "Stratford",  address: "601 E North St, Stratford, WI 54484",  lat: 44.8081271, lng: -90.0757796 },
  { name: "Spencer",    address: "610 E Depot St, Spencer, WI 54479",    lat: 44.753827,  lng: -90.2911122 },
  { name: "Edgar",      address: "202 Thomas Hill Rd, Edgar, WI 54426",  lat: 44.9202868, lng: -89.961356 },
  { name: "Wausau",     address: "151401 Aster Rd, Wausau, WI 54401",   lat: 44.8655842, lng: -89.6700895 },
];

// The shop on County Road C. Address lookups favor places near here.
globalThis.SHOP = { lat: 44.7575469, lng: -90.0972535, label: "117290 County Road C, Stratford, WI" };
