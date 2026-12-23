// Order confirmation + status tracker

if (requireLogin("CUSTOMER")) {
  renderNav("orders");
  renderFooter();

  const id = new URLSearchParams(location.search).get("id");
  const box = document.getElementById("box");

  if (!id) {
    box.innerHTML = '<p class="empty">Order ID is missing.</p>';
  } else {
    api("/orders/" + encodeURIComponent(id))
      .then(o => {
        const payText = {
          COD: "Cash on Delivery",
          UPI: "UPI",
          CARD: "Card"
        }[o.payment_method] || o.payment_method || "—";

        const groups = {};

        (o.items || []).forEach(item => {
          const name = item.flower_name || "Flower";
          groups[name] = (groups[name] || 0) + 1;
        });

        const flowerText = Object.keys(groups)
          .map(name => esc(name) + " × " + groups[name])
          .join(", ");

        box.innerHTML =
          '<div class="big-tick">✓</div>' +
          '<h1>Order placed successfully!</h1>' +
          '<p style="color:#8a6b77">Order ID <b>#FL' +
          esc(o.order_id) +
          "</b> · Payment: " + esc(payText) + "</p>" +

          trackerHTML(o.status) +

          '<div class="info-grid">' +
          '<div><h4>Your bouquet</h4>' +
          esc(o.design_name) + "<br>" +
          flowerText +
          '<br><b style="color:#c2547a">Total ' +
          rupee(o.total_amount) +
          "</b></div>" +

          "<div><h4>Delivering to</h4>" +
          esc(o.full_name) + ", " +
          esc(o.address_phone) + "<br>" +
          esc(o.address_line) + ",<br>" +
          esc(o.city) + " - " +
          esc(o.pincode) +
          "</div></div>" +

          '<div class="btn-row" style="justify-content:center">' +
          '<a class="btn" href="orders.html">Track my order</a>' +
          '<a class="btn btn-outline" href="designs.html">Order again</a>' +
          "</div>";
      })
      .catch(err => {
        box.innerHTML =
          '<p class="empty">' + esc(err.message) + "</p>";
      });
  }
}