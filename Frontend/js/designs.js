// Step 1 - choose a bouquet design

if (requireLogin("CUSTOMER")) {
  renderNav("designs");
  renderSteps(1);
  renderFooter();

  let designs = [];
  let order = getOrder();

  function updateBar() {
    const txt = document.getElementById("selText");

    txt.textContent = order && order.design
      ? order.design.name + "   " + rupee(order.design.price)
      : "Nothing selected yet";
  }

  function draw() {
    const grid = document.getElementById("designGrid");

    grid.innerHTML = designs.map(d => {
      const sel = order && order.design &&
        order.design.id === d.design_id;

      return '<div class="card design-card ' +
        (sel ? "selected" : "") +
        '" data-id="' + d.design_id + '">' +

        '<div class="tick">✓</div>' +
        '<div class="thumb">' + designThumb(d.total_slots) + "</div>" +

        "<div>" +
        "<h3>" + esc(d.name) + "</h3>" +
        "<small>" + d.total_slots + " flowers</small>" +
        "<small>" + esc(d.description) + "</small>" +
        '<div class="price">' + rupee(d.base_price) + "</div>" +
        "</div></div>";
    }).join("");

    updateBar();
  }

  document.getElementById("designGrid").addEventListener("click", e => {
    const card = e.target.closest(".design-card");

    if (!card) return;

    const d = designs.find(x =>
      x.design_id === Number(card.dataset.id)
    );

    if (!d) return;

    // Choosing a different design clears old flower choices.
    if (!order || !order.design || order.design.id !== d.design_id) {
      order = {
        design: {
          id: d.design_id,
          name: d.name,
          price: d.base_price,
          total: d.total_slots
        },
        slots: [],
        picks: {},
        flowers: {},
        gift: ""
      };
    }

    saveOrder(order);

    document.getElementById("msgText").textContent = "";

    draw();
  });

  document.getElementById("nextBtn").onclick = () => {
    if (!order || !order.design) {
      document.getElementById("msgText").textContent =
        "Please choose a bouquet design.";
      return;
    }

    location.href = "flowers.html";
  };

  api("/designs")
    .then(list => {
      designs = list;
      draw();
    })
    .catch(err => {
      document.getElementById("designGrid").innerHTML =
        '<p class="empty">' + esc(err.message) + "</p>";
    });
}