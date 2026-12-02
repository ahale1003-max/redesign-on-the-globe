// Service area map: clicking a town lights up the road from the yard to it.
(() => {
const figure = document.getElementById("area-map");

if (figure) {
  const routes = figure.querySelector("#routes");
  const towns = figure.querySelectorAll(".town");
  const chips = figure.querySelectorAll(".chip");
  const stations = figure.querySelectorAll(".station");
  const text = (id, value) => { document.getElementById(id).textContent = value; };

  function select(source) {
    const { town, station, miles, min, via, page } = source.dataset;

    towns.forEach((t) => t.classList.toggle("on", t.dataset.town === town));
    stations.forEach((s) => s.classList.toggle("on", s.dataset.station === station));
    chips.forEach((c) => {
      const on = c.dataset.town === town;
      c.classList.toggle("on", on);
      c.setAttribute("aria-pressed", String(on));
    });

    routes.querySelectorAll(".route").forEach((r) => r.classList.remove("on"));
    const route = routes.querySelector(`[data-route="${town}"]`);
    routes.append(route);             // draw the picked road over any it shares
    void route.getBoundingClientRect(); // restart the draw-on each time
    route.classList.add("on");

    text("rp-station", station);
    text("rp-name", town);
    text("rp-miles", miles);
    text("rp-min", `${min} min`);
    text("rp-via", via);
    const link = document.getElementById("rp-page");
    link.hidden = !page;
    link.href = page || "#";
    link.textContent = `About ${town}`;
  }

  [...towns, ...chips].forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      select(el);
    });
  });

  select(figure.querySelector('.chip[data-town="Stratford"]'));
}
})();
