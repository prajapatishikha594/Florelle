// Step 2 - choose a flower for every position of the design

if (requireLogin("CUSTOMER")) {
  renderNav("designs");
  renderSteps(2);
  renderFooter();

  let order = getOrder();

  if (!order || !order.design) {
    location.href = "designs.html";
  } else {
    let active = 0;
    let flowers = [];

    function slotLabel(slot) {
      const same = order.slots.filter(
        s => s.position_name === slot.position_name
      );

      const base = POS_TEXT[slot.position_name] || slot.position_name;

      return same.length > 1
        ? base + " " + (same.indexOf(slot) + 1)
        : base;
    }

    function draw() {
      document.getElementById("designName").textContent =
        order.design.name;

      document.getElementById("designInfo").textContent =
        order.slots.length + " positions · design " +
        rupee(order.design.price);

      document.getElementById("slotList").innerHTML =
        order.slots.map((s, i) => {
          const fid = order.picks[s.slot_id];
          const f = fid ? order.flowers[fid] : null;

          return `
            <div class="slot ${i === active ? "active" : ""}" data-i="${i}">
              <div class="ic">
                ${f ? flowerSVG(f.name, f.colour, 30) : "+"}
              </div>
              <div>
                <span>${slotLabel(s)}</span>
                <b>${f ? esc(f.name) : "Choose a flower"}</b>
              </div>
            </div>
          `;
        }).join("");

      const cur = order.slots[active];

      document.getElementById("gridTitle").textContent =
        "Choose a flower for " + slotLabel(cur) +
        " (" + (active + 1) + " of " + order.slots.length + ")";

      document.getElementById("flowerGrid").innerHTML =
        flowers.map(f => {
          const chosen = order.picks[cur.slot_id] === f.flower_id;

          return `
            <div class="flower-card ${chosen ? "chosen" : ""}"
                 data-id="${f.flower_id}">
              <div class="art">
                ${flowerSVG(f.name, f.colour, 64)}
              </div>
              <b>${esc(f.name)}</b>
              <em>${rupee(f.price_per_stem)}/stem</em>
            </div>
          `;
        }).join("");

      document.getElementById("preview").innerHTML =
        bouquetSVG(order.slots.map(s => {
          const f = order.picks[s.slot_id]
            ? order.flowers[order.picks[s.slot_id]]
            : null;

          return {
            position: s.position_name,
            name: f ? f.name : null,
            colour: f ? f.colour : null
          };
        }), 200);

      const counts = {};

      Object.values(order.picks).forEach(fid => {
        if (fid) counts[fid] = (counts[fid] || 0) + 1;
      });

      let summary = `
        <div class="line">
          <span>Design charge</span>
          <b>${rupee(order.design.price)}</b>
        </div>
      `;

      Object.keys(counts).forEach(fid => {
        const f = order.flowers[fid];

        summary += `
          <div class="line">
            <span>${esc(f.name)} × ${counts[fid]}</span>
            <b>${rupee(f.price * counts[fid])}</b>
          </div>
        `;
      });

      document.getElementById("summaryLines").innerHTML = summary;

      document.getElementById("totalAmt").textContent =
        rupee(orderTotal(order));

      const filled = Object.values(order.picks).filter(Boolean).length;

      document.getElementById("filled").textContent =
        filled + " of " + order.slots.length + " positions filled";

      document.getElementById("nextBtn").disabled =
        filled < order.slots.length;

      saveOrder(order);
    }

    document.getElementById("slotList").addEventListener("click", e => {
      const el = e.target.closest(".slot");

      if (el) {
        active = Number(el.dataset.i);
        draw();
      }
    });

    document.getElementById("flowerGrid").addEventListener("click", e => {
      const el = e.target.closest(".flower-card");

      if (!el) return;

      order.picks[order.slots[active].slot_id] =
        Number(el.dataset.id);

      const next = order.slots.findIndex(
        (s, i) => i > active && !order.picks[s.slot_id]
      );

      if (next !== -1) {
        active = next;
      } else {
        const any = order.slots.findIndex(
          s => !order.picks[s.slot_id]
        );

        if (any !== -1) active = any;
      }

      draw();
    });

    document.getElementById("nextBtn").onclick = () => {
      location.href = "review.html";
    };

    Promise.all([
      api("/designs/" + order.design.id + "/slots"),
      api("/flowers")
    ])
      .then(([slots, list]) => {
        order.slots = slots;
        flowers = list;

        order.flowers = {};

        list.forEach(f => {
          order.flowers[f.flower_id] = {
            name: f.name,
            colour: f.colour,
            price: f.price_per_stem
          };
        });

        Object.keys(order.picks).forEach(sid => {
          if (!order.flowers[order.picks[sid]]) {
            delete order.picks[sid];
          }
        });

        const firstEmpty = order.slots.findIndex(
          s => !order.picks[s.slot_id]
        );

        active = firstEmpty === -1 ? 0 : firstEmpty;

        draw();
      })
      .catch(err => {
        document.getElementById("flowerGrid").innerHTML =
          '<p class="empty">' + esc(err.message) + "</p>";
      });
  }
}