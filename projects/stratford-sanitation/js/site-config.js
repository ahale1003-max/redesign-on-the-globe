// Things that change once accounts exist. Nothing else needs touching for these.
globalThis.SITE = {
  phone: "(715) 615-2545",
  phoneHref: "tel:+17156152545",
  email: "stratfordsanitation26@gmail.com",

  // Paste a Formspree-style POST URL here and the contact form sends silently.
  // While it's empty the form opens the visitor's own email app, addressed to Tanner.
  formEndpoint: "",

  // Online booking on the estimator page. See SCHEDULING-SETUP.md.
  //   ""        booking is off; customers call or email like before
  //   "sample"  shows a made-up schedule to try it out. Nothing reaches Tanner. Don't launch with this.
  //   a link    the booking server's address, like https://stratford-sanitation-booking.NAME.workers.dev
  // Run the build after changing it, so the site's security rules allow the server.
  scheduleEndpoint: "sample", // DEMO COPY on ontheglobemarketing.com: made-up schedule, nothing reaches Tanner
  // Optional spam check (Cloudflare Turnstile). Paste its site key here and run the build.
  turnstileSiteKey: "",

  // Paste the "Ask for reviews" link from the Google Business Profile once it's verified.
  googleReviewUrl: "",
  facebookUrl: "https://www.facebook.com/p/Stratford-Sanitation-LLC-61591579240558/",
};
