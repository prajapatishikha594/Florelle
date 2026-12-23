// Step 4 - address, payment and placing the order
if (requireLogin("CUSTOMER")) {
  renderNav("designs");
  renderSteps(4);
  renderFooter();

  const order = getOrder();

  const complete = order && order.design && order.slots &&
    order.slots.length > 0 &&
    order.slots.every(s => order.picks[s.slot_id]);

  if (!complete) {
    location.href = "designs.html";
  } else {
    let saved = [];
    const flowerTotal = orderTotal(order) - Number(order.design.price);

    // Summary box
    document.getElementById("miniPreview").innerHTML = bouquetSVG(
      order.slots.map(s => {
        const f = order.flowers[order.picks[s.slot_id]];
        return {
          position: s.position_name,
          name: f.name,
          colour: f.colour
        };
      }),
      140
    );

    document.getElementById("sumDesign").textContent = order.design.name;

    const names = {};
    Object.values(order.picks).forEach(fid => {
      const n = order.flowers[fid].name;
      names[n] = (names[n] || 0) + 1;
    });

    document.getElementById("sumFlowers").textContent =
      Object.keys(names).map(n => n + " × " + names[n]).join(", ");

    document.getElementById("sumBase").textContent = rupee(order.design.price);
    document.getElementById("sumCountLabel").textContent =
      "Flowers (" + order.slots.length + ")";
    document.getElementById("sumFlowerPrice").textContent = rupee(flowerTotal);
    document.getElementById("totalAmt").textContent = rupee(orderTotal(order));

    // Highlight selected payment option
    document.getElementById("payOptions").addEventListener("change", () => {
      document.querySelectorAll(".pay").forEach(p => {
        const input = p.querySelector("input");
        p.classList.toggle("selected", input && input.checked);
      });
    });

    // Saved addresses
    function useNew() {
      if (!saved.length) return true;

      const selected = document.querySelector('input[name="addr"]:checked');
      return !selected || selected.value === "new";
    }

    api("/addresses")
      .then(list => {
        saved = Array.isArray(list) ? list : [];

        if (!saved.length) return;

        let html = "";

        saved.forEach((a, i) => {
          html +=
            '<label class="saved-addr">' +
            '<input type="radio" name="addr" value="' + a.address_id + '"' +
            (i === 0 ? " checked" : "") + ">" +
            "<b>" + esc(a.full_name) + "</b>, " + esc(a.phone) +
            "<br><small>" + esc(a.address_line) + ", " +
            esc(a.city) + " - " + esc(a.pincode) +
            "</small></label>";
        });

        html +=
          '<label class="saved-addr">' +
          '<input type="radio" name="addr" value="new">' +
          " Use a new address</label>";

        document.getElementById("savedAddresses").innerHTML = html;
        document.getElementById("newAddress").style.display = "none";

        document.getElementById("savedAddresses").addEventListener("change", () => {
          document.getElementById("newAddress").style.display =
            useNew() ? "block" : "none";
        });
      })
      .catch(() => {});

    // Place order
    document.getElementById("placeBtn").onclick = async () => {
      const btn = document.getElementById("placeBtn");

      if (btn.disabled) return;

      btn.disabled = true;

      try {
        let addressId;

        // Create a new address if required
        if (useNew()) {
          const addr = {
            full_name: document.getElementById("fullName").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            address_line: document.getElementById("addressLine").value.trim(),
            city: document.getElementById("city").value.trim(),
            pincode: document.getElementById("pincode").value.trim()
          };

          if (!addr.full_name || !addr.address_line || !addr.city) {
            throw new Error("Please fill your name, address and city");
          }

          if (!/^[0-9]{10}$/.test(addr.phone)) {
            throw new Error("Phone number must be 10 digits");
          }

          if (!/^[0-9]{6}$/.test(addr.pincode)) {
            throw new Error("Pincode must be 6 digits");
          }

          const made = await api("/addresses", "POST", addr);
          addressId = made.address_id;

          if (!addressId) {
            throw new Error("Address could not be saved. Please try again.");
          }
        } else {
          const selected = document.querySelector('input[name="addr"]:checked');

          if (!selected) {
            throw new Error("Please select a delivery address");
          }

          addressId = Number(selected.value);
        }

        // Check payment method
        const payment = document.querySelector('input[name="pay"]:checked');

        if (!payment) {
          throw new Error("Please select a payment method");
        }

        // Submit order
        const result = await api("/orders", "POST", {
  design_id: order.design.id,
  designId: order.design.id,

  items: order.slots.map(s => ({
    slotId: s.slot_id,
    flowerId: order.picks[s.slot_id]
  })),

  address_id: addressId,
  addressId: addressId,

  paymentMethod: document.querySelector('input[name="pay"]:checked').value,
  giftMessage: order.gift || ""
});
        if (!result || !result.orderId) {
          throw new Error("Order could not be placed. Please try again.");
        }

        sessionStorage.removeItem("florelleOrder");
        location.href = "confirm.html?id=" + result.orderId;

      } catch (err) {
        btn.disabled = false;
        showMessage("msg", err.message || "Something went wrong", false);
      }
    };
  }
}