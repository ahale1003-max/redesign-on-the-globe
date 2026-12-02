// Booking settings. The website and the booking server both read this file.
// After changing it: upload the site, then redeploy the booking server (see SCHEDULING-SETUP.md).
// These are placeholders until Tanner confirms them.
globalThis.SCHEDULE = {
  // Website bookings stop once a day has this many jobs, and the day shows as full.
  // Tanner: about 10 a day is normal, 14-15 is his limit. Stopping at 10 leaves him room
  // to squeeze in phone calls and emergencies himself.
  jobsPerDay: 10,

  // How far ahead customers can book, in days.
  daysAhead: 28,

  // Earliest a customer can book. 1 = tomorrow. Same-day jobs are a phone call.
  minNotice: 1,

  // Days Tanner works: 0 = Sunday, 1 = Monday ... 6 = Saturday.
  workDays: [1, 2, 3, 4, 5],

  // The window the customer is told. Tanner calls with a closer time before the day.
  hours: "7 AM to 5 PM",

  // A day is marked "truck nearby" when another job that day is this many miles away or less, as the crow flies.
  nearMiles: 8,

  timeZone: "America/Chicago",
};
