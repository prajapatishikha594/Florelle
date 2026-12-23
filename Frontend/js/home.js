// Home page

renderNav("home");
renderFooter();

// Big bouquet picture in the hero section

document.getElementById("heroArt").innerHTML = bouquetSVG([
  { position: "FILLER", name: "Baby's Breath", colour: "#FFFFFF" },
  { position: "FILLER", name: "Baby's Breath", colour: "#FFFFFF" },
  { position: "FILLER", name: "Baby's Breath", colour: "#FFFFFF" },
  { position: "OUTER", name: "Lily", colour: "#F7C6D6" },
  { position: "OUTER", name: "Lily", colour: "#F7C6D6" },
  { position: "INNER", name: "Rose", colour: "#D8345F" },
  { position: "INNER", name: "Rose", colour: "#D8345F" },
  { position: "INNER", name: "Rose", colour: "#D8345F" },
  { position: "CENTRE", name: "Peony", colour: "#F59BB9" }
], 420);

// Real flower list from database

fetch("/api/flowers")
  .then(r => {
    if (!r.ok) throw new Error("Unable to load flowers");
    return r.json();
  })
  .then(list => {
    document.getElementById("flowerCount").textContent = list.length;

    document.getElementById("flowerStrip").innerHTML =
      list.map(f =>
        "<div>" +
        flowerSVG(f.name, f.colour, 56) +
        "<br>" + esc(f.name) +
        "</div>"
      ).join("");
  })
  .catch(() => {});

// Total available designs

fetch("/api/designs")
  .then(r => {
    if (!r.ok) throw new Error("Unable to load designs");
    return r.json();
  })
  .then(list => {
    document.getElementById("designCount").textContent = list.length;
  })
  .catch(() => {});