/* ==========================================================================
   On The Globe Marketing — work data
   --------------------------------------------------------------------------
   This is the ONLY file you need to touch to add new work.

   To add a new client:
   1. If they are in a new state/country, add an entry to `regions`.
      - `id`        lowercase, no spaces (used in URLs: work.html#wisconsin)
      - `fips`      US states only: the 2-digit state FIPS code (lets the map
                    highlight the state). Leave out for countries.
      - `iso`       Countries only: ISO 3166-1 numeric code as a string
                    (e.g. "124" for Canada) so the map can highlight it.
      - `pin`       [longitude, latitude] where the map pin sits.
   2. Drop the client's site files in /projects/<slug>/ (optional — only needed
      if you want visitors to click around the live site inside ours).
   3. Drop screenshots in /img/work/.
   4. Add an entry to `projects` below. The home page list, the map pins,
      the Work page and the case study page all build themselves from it.
   ========================================================================== */

window.OTG_DATA = {
  regions: [
    {
      id: "wisconsin",
      name: "Wisconsin",
      abbr: "WI",
      country: "United States",
      fips: "55",
      pin: [-89.63, 44.96] // Wausau
    }
  ],

  projects: [
    {
      slug: "stewart-ave",
      client: "Stewart Ave Auto Group",
      short: "Stewart Ave",
      region: "wisconsin",
      city: "Wausau, WI",
      coords: [-89.63, 44.96],
      year: "2026",
      category: "Automotive",
      services: ["Website design", "Development", "Site structure", "Motion"],
      summary:
        "Three family businesses on one street — collision repair, a brand-new auto care shop, and self storage — given one front door online, and a clear way to find the right one.",

      // Live, clickable copy of the site that lives in /projects/stewart-ave/
      live: "projects/stewart-ave/index.html",
      // Pages visitors can jump between in the live preview
      pages: [
        { label: "Group", src: "projects/stewart-ave/index.html", shot: "img/work/stewart-index.jpg" },
        { label: "Auto Care", src: "projects/stewart-ave/autocare.html", shot: "img/work/stewart-autocare.jpg" },
        { label: "Collision", src: "projects/stewart-ave/collision.html", shot: "img/work/stewart-collision.jpg" },
        { label: "Storage", src: "projects/stewart-ave/storage.html", shot: "img/work/stewart-storage.jpg" }
      ],
      cover: "img/work/stewart-index.jpg",
      mobileShot: "img/work/stewart-mobile.jpg",

      // ---- Case study (shown on case.html?p=stewart-ave) -------------------
      caseStudy: {
        lede:
          "Stewart Ave is three businesses that share a name, a street and a family — but online they didn't share anything. That makes it easy to call the body shop about an oil change, or land on the wrong page entirely.",
        sections: [
          {
            label: "The starting point",
            title: "One name, three very different errands.",
            body: [
              "Stewart Ave Collision & Repair has been the go-to body shop in Central Wisconsin for years. Then the family opened Stewart Ave Auto Care in a new building for maintenance and general repair, and they also run Stewart Ave Storage on the west side of Wausau.",
              "Three businesses, three different customers, one name. The question wasn't how to make a nice website. It was how to get someone with a dented bumper, someone due for an oil change and someone moving apartments to the right place in one click."
            ]
          },
          {
            label: "What we noticed",
            title: "People don't think in company names. They think in problems.",
            body: [
              "Nobody searches for “Stewart Ave Auto Group.” They search for “body shop Wausau” or “storage unit near me.” So the first screen had to be organized by what you need, not by what the company is called.",
              "We also wanted the real places on screen. Footage of the actual shop floor, the new Auto Care building and the storage lot does more for trust than any stock photo of someone else's garage."
            ]
          },
          {
            label: "The thinking",
            title: "Three doors, one hallway.",
            body: [
              "The landing page is split into three panels — one per business — each with its own color: red for collision, blue for auto care, amber for storage. You pick your door and you're in. The colors carry through every page so you always know which business you're looking at.",
              "Underneath, every page shares the same structure: what we do, how to book, where we are, when we're open. Learn one and you know all three. We also added small “right place?” notes that send collision customers to the body shop and maintenance customers to Auto Care, because with three businesses sharing one name, that mix-up is the easiest one to make."
            ]
          },
          {
            label: "What we built",
            title: "A group site that works like three.",
            list: [
              "A split-panel landing page with real video from each location",
              "Auto Care page with services, hours and an appointment request form",
              "Collision page built around insurance, loaner cars and the lifetime warranty",
              "Storage page with unit sizes, the owner's own words and a call-to-reserve",
              "Mobile-first layout — most of these visits happen on a phone in a parking lot",
              "Motion kept quiet and switched off for anyone with reduced motion set"
            ]
          },
          {
            label: "Where it goes next",
            title: "Built to grow with them.",
            body: [
              "Because all three businesses share one system, adding a fourth location or a new service is a page, not a rebuild. Next up: local search setup for each business and a review strategy so the shops' reputations show up where people are actually looking."
            ]
          }
        ]
      }
    },
    {
      slug: "stratford-sanitation",
      client: "Stratford Sanitation LLC",
      short: "Stratford Sanitation",
      region: "wisconsin",
      city: "Stratford, WI",
      coords: [-90.07, 44.80],
      year: "2026",
      category: "Septic & Sanitation",
      services: ["Business starter", "Website design", "Development", "Local SEO", "Price estimator"],
      summary:
        "Tanner Drexler drove the pump truck for years, then bought the business. We gave his brand-new company everything it needed to be found: a website, local search groundwork, and a price estimator that answers the first question before anyone picks up the phone.",

      // Live, clickable copy of the site that lives in /projects/stratford-sanitation/
      // (booking runs in sample mode here, so nothing reaches Tanner's calendar)
      live: "projects/stratford-sanitation/index.html",
      pages: [
        { label: "Home", src: "projects/stratford-sanitation/index.html", shot: "img/work/stratford-index.jpg" },
        { label: "Price Estimator", src: "projects/stratford-sanitation/cost-estimator/index.html", shot: "img/work/stratford-estimator.jpg" },
        { label: "Service Area", src: "projects/stratford-sanitation/service-area/index.html", shot: "img/work/stratford-area.jpg" },
        { label: "Septic Pumping", src: "projects/stratford-sanitation/septic-tank-pumping/index.html", shot: "img/work/stratford-pumping.jpg" }
      ],
      cover: "img/work/stratford-index.jpg",
      mobileShot: "img/work/stratford-mobile.jpg",

      caseStudy: {
        lede:
          "Tanner had the truck, the license and a route full of customers who already knew him as the driver. What he didn't have was any way to be found as the new owner. A new business needs more than a website, so we built him the whole starter kit.",
        sections: [
          {
            label: "The starting point",
            title: "A familiar driver with a brand-new name.",
            body: [
              "Tanner drove for Zabler Transport for four years, then bought the business and started Stratford Sanitation LLC. Plenty of people around Stratford had already had their tank pumped by him; they just didn't know the company had changed hands.",
              "All he had online was a Facebook page. Someone searching for “septic pumping near me” had no way to find him, see what he charged or tell how far out he'd drive."
            ]
          },
          {
            label: "What we noticed",
            title: "Nobody wants to call just to ask the price.",
            body: [
              "With septic work, the first two questions are always the same: what will it cost, and will you come out to me? Most local companies make you call to find out, and plenty of people simply don't.",
              "And Tanner's best selling point isn't a slogan. It's the quality and reliability of his company's service. In his words: \"You call, we are there, and you don't have to worry about sloppy work. We're not known for the cheapest price because we don't do cheap work. We're reliable and have the best service we can possibly provide.\" So the site says it the way he does, with real photos of his truck on his route instead of stock pictures."
            ]
          },
          {
            label: "The thinking",
            title: "Answer the phone call before it happens.",
            body: [
              "The centerpiece is a price estimator. You put in your address and see the real drive from the nearest station on a map, along with the travel charge and a price for your tank size, laid out like a pump ticket.",
              "Then we built for search from day one: a page for each service, a page for every town he covers, a septic care guide that answers the questions people actually type into Google, and clean structured data so Google and AI assistants know exactly who he is, where he works and what he does."
            ]
          },
          {
            label: "What we built",
            title: "Everything a new business needs to get found.",
            list: [
              "A website that sounds like the business, with real photos from Tanner's route",
              "A price estimator with a live drive map and a pump-ticket price",
              "Online booking built to drop jobs onto his Google Calendar",
              "Service and town pages built around what people search for",
              "A septic care guide that answers common questions",
              "Local SEO groundwork: business listing data, sitemap, and AI-ready pages",
              "A launch plan for his Google Business Profile and reviews",
              "Mobile-first, with a call button always one tap away"
            ]
          },
          {
            label: "Where it goes next",
            title: "From starter kit to steady calls.",
            body: [
              "With the foundation in place, the next steps are his Google Business Profile, a steady flow of reviews from the customers he already serves, and seasonal reminders that help people book before their tank becomes an emergency."
            ]
          }
        ]
      }
    }
  ]
};
