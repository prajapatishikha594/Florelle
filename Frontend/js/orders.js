// My Orders - list, tracking and cancel

if (requireLogin("CUSTOMER")) {
  renderNav("orders");
  renderFooter();

  async function loadOrders() {
    const box = document.getElementById("orderList");

    try {
      const list = await api("/orders");

      if (!list.length) {
        box.innerHTML =
          '<p class="empty">You have not placed any orders yet.<br><br>' +
          '<a class="btn" href="designs.html">Design your first bouquet</a>' +
          '</p>';
        return;
      }

      box.innerHTML = list.map(o =>
        '<div class="card order-card" data-id="' + o.order_id + '">' +
          '<div class="order-head">' +
            '<div>' +
              '<h3>#FL' + o.order_id + ' · ' + esc(o.design_name) + '</h3>' +
              '<small style="color:#8a6b77">' +
                fmtDate(o.order_date || o.created_at) +
                ' · ' + o.total_slots + ' flowers · ' +
                rupee(o.total_amount) +
              '</small>' +
            '</div>' +

            '<div>' +
              '<span class="pill ' + o.status + '">' +
                esc(STATUS_TEXT[o.status] || o.status) +
              '</span> ' +

              '<button class="btn btn-small btn-outline" data-action="view">' +
                'Details' +
              '</button>' +

              (o.status === "PLACED"
                ? ' <button class="btn btn-small btn-danger" data-action="cancel">Cancel</button>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="order-detail" id="detail' + o.order_id + '"></div>' +
        '</div>'
      ).join("");

    } catch (err) {
      box.innerHTML =
        '<p class="empty">' + esc(err.message) + '</p>';
    }
  }

  document.getElementById("orderList").addEventListener("click", async e => {
    const btn = e.target.closest("button");

    if (!btn) return;

    const card = btn.closest(".order-card");
    const id = card.dataset.id;

    if (btn.dataset.action === "cancel") {
      if (!confirm("Cancel this order?")) return;

      try {
        await api("/orders/" + id + "/cancel", "PUT");
        loadOrders();
      } catch (err) {
        showMessage("msg", err.message, false);
      }
    }

    if (btn.dataset.action === "view") {
      const detail = document.getElementById("detail" + id);

      if (detail.classList.contains("open")) {
        detail.classList.remove("open");
        return;
      }

      try {
        const o = await api("/orders/" + id);

        const rows = (o.items || []).map(i =>
          "<tr>" +
            "<td>" + esc(POS_TEXT[i.position_name] || i.position_name) + "</td>" +
            "<td>" + esc(i.flower_name) + "</td>" +
            '<td class="right">' + rupee(i.price) + "</td>" +
          "</tr>"
        ).join("");

        detail.innerHTML =
          trackerHTML(o.status) +

          "<table>" +
            "<thead>" +
              "<tr>" +
                "<th>POSITION</th>" +
                "<th>FLOWER</th>" +
                "<th class='right'>PRICE</th>" +
              "</tr>" +
            "</thead>" +

            "<tbody>" +
              rows +
              '<tr>' +
                '<td colspan="2">Design charge</td>' +
                '<td class="right">' + rupee(o.base_price) + '</td>' +
              '</tr>' +
            "</tbody>" +
          "</table>" +

          '<p style="margin-top:10px;font-size:14px">' +
            '<b>Delivering to:</b> ' +
            esc(o.full_name) + ", " +
            esc(o.address_line) + ", " +
            esc(o.city) + " - " +
            esc(o.pincode) +
            "<br>" +

            '<b>Payment:</b> ' +
            esc(o.payment_method) +
            " (" + esc(o.payment_status) + ")" +

            (o.gift_message
              ? "<br><b>Gift message:</b> " + esc(o.gift_message)
              : "") +
          "</p>";

        detail.classList.add("open");

      } catch (err) {
        showMessage("msg", err.message, false);
      }
    }
  });

  loadOrders();
}