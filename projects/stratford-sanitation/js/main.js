// Runs on every page: menu button, home page address box, contact form, review links.
(() => {
const { SITE } = globalThis;

// Opened straight from a folder, "about/" would show a file list, so point links at the page itself.
const fromFolder = location.protocol === "file:";
if (fromFolder) {
  const pageUrl = (href) => {
    const url = new URL(href, location.href);
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    return url.href;
  };
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    const href = link && link.getAttribute("href");
    if (e.defaultPrevented || !href || /^(https?:|mailto:|tel:|#)/.test(href)) return;
    e.preventDefault();
    location.href = pageUrl(href);
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "addr-go") return;
    e.preventDefault();
    location.href = pageUrl(e.target.getAttribute("action"));
  });
}

const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

// The header slides away while scrolling down and comes back as soon as you scroll up.
const head = document.querySelector(".masthead");
if (head) {
  const topline = document.querySelector(".topline");
  let lastY = scrollY;
  let queued = false;
  const show = (tuck) => {
    head.classList.toggle("tucked", tuck);
    const stuck = scrollY > (topline ? topline.offsetHeight : 0);
    document.documentElement.style.setProperty("--head-offset", !tuck && stuck ? `${head.offsetHeight}px` : "0px");
  };
  const onScroll = () => {
    queued = false;
    const y = Math.max(0, scrollY);
    if (Math.abs(y - lastY) < 6) return; // small jitters, like a phone's bounce, don't count
    const pastHead = y > (topline ? topline.offsetHeight : 0) + head.offsetHeight;
    const menuOpen = nav && nav.classList.contains("open");
    show(y > lastY && pastHead && !menuOpen);
    lastY = y;
  };
  addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  // Tabbing to a link in the header brings it back.
  head.addEventListener("focusin", () => show(false));
}

const addrGo = document.getElementById("addr-go");
if (addrGo) {
  addrGo.addEventListener("submit", () => {
    // The input has no name on purpose, so the address never lands in the URL.
    const value = document.getElementById("home-addr").value.trim();
    try {
      if (value) sessionStorage.setItem("ss-address", value);
    } catch { /* storage blocked, they'll retype it */ }
  });
}

const googleBtn = document.getElementById("google-review");
if (googleBtn && SITE.googleReviewUrl) {
  googleBtn.href = SITE.googleReviewUrl;
  googleBtn.hidden = false;
}

const form = document.getElementById("contact-form");
if (form) {
  const status = document.getElementById("form-status");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (data.get("company_site")) return; // bots fill the hidden box

    if (SITE.formEndpoint) {
      status.textContent = "Sending...";
      try {
        const res = await fetch(SITE.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.textContent = "Got it. Tanner will get back to you soon.";
      } catch {
        status.textContent = `That didn't go through. Please call ${SITE.phone}.`;
      }
      return;
    }

    const body = [
      `Name: ${data.get("name")}`,
      `Phone: ${data.get("phone")}`,
      `Address: ${data.get("address")}`,
      `Need: ${data.get("service")}`,
      "",
      data.get("message"),
    ].join("\n");
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("Website request from " + data.get("name"))}&body=${encodeURIComponent(body)}`;
    status.textContent = "Your email app should open with this filled in. Press send there. If nothing opened, call " + SITE.phone + ".";
  });
}
})();
