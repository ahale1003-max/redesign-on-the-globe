// Tanner's real prices (December 2026). Change the numbers here and the estimator updates.
// Nothing else holds a price.
globalThis.PRICING = {
  // Leave false now that the prices are Tanner's. true puts a "sample prices" stamp on the ticket.
  isSamplePricing: false,

  // 0 shows Tanner's exact price. A number like 10 would show a range that far either side of the total.
  // When someone ticks a "not sure" box, the range instead runs from the cheapest
  // the job could be (smallest tank, no extras) to the dearest (biggest tank,
  // every extra). That's worked out from the prices below, so it follows them.
  rangePercent: 0,

  travel: {
    freeMiles: 10,      // one-way road miles included in the price
    perMile: 1,         // dollars per one-way mile past that (15 miles = $5 extra)
    maxMiles: 30,       // past this (from the closest station) the estimator says to call
  },

  // Septic costs more: the tank is usually buried and harder to get to.
  tankTypes: [
    { id: "septic",  label: "Septic tank",  note: "Water drains out to a drain field" },
    { id: "holding", label: "Holding tank", note: "No drain field. Holds it all until it's pumped" },
  ],

  // Tanks smaller than this are priced on the phone.
  callBelowGallons: 500,

  // One row per stop on the size slider, smallest first.
  // septic and holding are the pump-out price for that size.
  // 1,000 and 1,500 septic are both $360 on purpose, to be competitive.
  sizes: [
    { gallons: 500,  septic: 310, holding: 130 },
    { gallons: 1000, septic: 360, holding: 140 },
    { gallons: 1500, septic: 360, holding: 150 },
    { gallons: 2000, septic: 410, holding: 160 },
    { gallons: 2500, septic: 460, holding: 175 },
    { gallons: 3000, septic: 510, holding: 185 },
    { gallons: 3500, septic: 560, holding: 195 },
    { gallons: 4000, septic: 610, holding: 205 },
    { gallons: 4500, septic: 660, holding: 215 },
    { gallons: 5000, septic: 710, holding: 225 },
  ],

  // The only extra charges. group picks the heading it sits under on the page.
  // price: null means Tanner prices it on the phone (short is how the ticket names it then). minimum: true shows "and up".
  // tanks: only offered for those tank types. oneOf: ticking one unticks the others in the same set.
  // "unsure" has no price; ticking it takes away the email button so they call.
  addons: [
    { id: "late6",  group: "tank",   tanks: ["holding"], oneOf: "late", label: "Not pumped in 6 months or more", note: "Holding tanks that have sat this long can take extra work", price: 100 },
    { id: "late12", group: "tank",   tanks: ["holding"], oneOf: "late", label: "Not pumped in a year or more", note: "The 6-month charge plus another $100", price: 200 },
    { id: "dig",    group: "access", label: "Cover has to be dug up", short: "digging up the cover", note: "Buried and no riser. We'll price it when you call", price: null },
    { id: "snow",   group: "access", label: "Snow has to be plowed to the tank", note: "$120 minimum. Plow a path ahead of time and skip this", price: 120, minimum: true },
    { id: "trees",  group: "access", label: "Trees or branches need trimming", short: "tree trimming", note: "The truck needs 13 ft of clearance overhead. We'll price it when you call, or trim ahead of time and skip this", price: null },
    { id: "unsure", label: "Not sure about any of these", note: "Call us for a quote and we'll go over them with you", price: 0 },
  ],

  // Always shown on the ticket: no set price, because it depends on what's found.
  flushedNote: "Wipes, toys or anything else flushed that shouldn't be is an extra charge, depending on what we find.",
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
