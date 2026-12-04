/* DEMO COPY ONLY (ontheglobemarketing.com/projects/stratford-sanitation/).
   The contact form here is switched off so visitors to our portfolio
   don't send requests to Tanner from a demo. */
window.addEventListener("submit", (e) => {
  const form = e.target;
  if (!form || form.id !== "contact-form") return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const status = document.getElementById("form-status");
  if (status) {
    status.textContent = "This is a demo copy, so the form is turned off. To reach Stratford Sanitation, call (715) 615-2545.";
  }
}, true);
