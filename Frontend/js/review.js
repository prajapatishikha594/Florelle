// Step 3 - review the final bouquet

if (requireLogin("CUSTOMER")) {
  renderNav("designs");
  renderSteps(3);
  renderFooter();

  const order = getOrder();

  const complete = order &&
    order.design &&
    order.slots &&
    order.slots.length > 0 &&
    order.slots.every(s => order.picks[s.slot_id]);

  if (!complete) {
    location.href = "designs.html";
  } else {
    document.getElementById("designLabel").textContent =
      order.design.name + " · " + order.slots.length + " flowers";

    document.getElementById("bigPreview").innerHTML =
      bouquetSVG(order.slots.map(s => {
        const f = order.flowers[order.picks[s.slot_id]];

        return {
          position: s.position_name,
          name: f.name,
          colour: f.colour
        };
      }), 340);

    // Group rows by position and flower

    const groups = {};

    order.slots.forEach(s => {
      const fid = order.picks[s.slot_id];
      const key = s.position_name + "-" + fid;

      if (!groups[key]) {
        groups[key] = {
          pos: s.position_name,
          fid,
          qty: 0
        };
      }

      groups[key].qty++;
    });

    let rows = "";

    Object.values(groups).forEach(g => {
      const f = order.flowers[g.fid];

      rows +=
        "<tr>" +
          "<td>" + esc(POS_TEXT[g.pos] || g.pos) + "</td>" +
          "<td><b>" + esc(f.name) + "</b></td>" +
          "<td>× " + g.qty + "</td>" +
          '<td class="right"><b>' +
            rupee(f.price * g.qty) +
          "</b></td>" +
        "</tr>";
    });

    rows +=
      '<tr>' +
        '<td colspan="3">Design charge (' +
          esc(order.design.name) +
        ')</td>' +
        '<td class="right"><b>' +
          rupee(order.design.price) +
        '</b></td>' +
      '</tr>';

    document.getElementById("reviewRows").innerHTML = rows;

    document.getElementById("totalAmt").textContent =
      rupee(orderTotal(order));

    document.getElementById("gift").value = order.gift || "";

    function keepGift() {
      order.gift = document.getElementById("gift").value;
      saveOrder(order);
    }

    document.getElementById("editBtn").onclick = () => {
      keepGift();
      location.href = "flowers.html";
    };

    document.getElementById("nextBtn").onclick = () => {
      keepGift();
      location.href = "checkout.html";
    };
  }
}