
// Admin panel - one page, six tabs
if (requireLogin("ADMIN")) {
  document.getElementById("adminName").textContent = getUser().name;

  const titles = {
    dashboard: "Dashboard",
    orders: "Orders",
    flowers: "Flowers",
    designs: "Bouquet Designs",
    customers: "Customers",
    reports: "Reports"
  };

  let flowerCache = [];
  let designCache = [];

  const loaders = {
    dashboard: loadDashboard,
    orders: loadOrders,
    flowers: loadFlowers,
    designs: loadDesigns,
    customers: loadCustomers,
    reports: loadReports
  };

  function showTab(name) {
    document.querySelectorAll(".sidebar a[data-tab]").forEach(a =>
      a.classList.toggle("active", a.dataset.tab === name)
    );

    document.querySelectorAll(".panel").forEach(p =>
      p.classList.toggle("active", p.id === name)
    );

    document.getElementById("pageTitle").textContent = titles[name];
    document.getElementById("msg").className = "msg";
    loaders[name]();
  }

  document.querySelectorAll(".sidebar a[data-tab]").forEach(a => {
    a.onclick = () => showTab(a.dataset.tab);
  });

  function ok(message) {
    showMessage("msg", message, true);
  }

  function fail(err) {
    showMessage("msg", err.message, false);
  }

  function pill(status) {
    return '<span class="pill ' + status + '">' +
      (STATUS_TEXT[status] || status) + "</span>";
  }

  // ---------- dashboard ----------
  async function loadDashboard() {
    try {
      const r = await api("/reports/sales");
      const s = r.summary || {};

      document.getElementById("stats").innerHTML =
        '<div class="card stat"><small>Total orders</small><b>' +
        (s.total_orders ?? 0) + "</b></div>" +

        '<div class="card stat"><small>Total revenue</small><b style="color:#c2547a">' +
        rupee(s.total_revenue ?? 0) + "</b></div>" +

        '<div class="card stat"><small>Total customers</small><b>' +
        (s.total_customers ?? 0) + "</b></div>" +

        '<div class="card stat"><small>Pending orders</small><b style="color:#e07b24">' +
        (s.pending_orders ?? 0) + "</b><small>Needs action</small></div>";

      const popular = r.popularFlowers || [];

      const max = Math.max(
        1,
        ...popular.map(f => Number(f.quantity ?? f.stems ?? 0))
      );

      document.getElementById("popFlowers").innerHTML =
        popular.length
          ? popular.map(f => {
              const quantity = Number(f.quantity ?? f.stems ?? 0);

              return '<div class="bar-row">' +
                '<div style="display:flex;justify-content:space-between">' +
                  "<span>" + esc(f.name) + "</span><b>" + quantity + "</b>" +
                "</div>" +
                '<div class="bar"><div style="width:' +
                  (quantity / max * 100) + '%"></div></div>' +
              "</div>";
            }).join("")
          : '<p class="empty">No sales yet</p>';

      const orders = await api("/orders");

      document.getElementById("recentOrders").innerHTML =
        orders.length
          ? "<table><thead><tr>" +
              "<th>ORDER</th><th>CUSTOMER</th><th>DESIGN</th>" +
              "<th>TOTAL</th><th>STATUS</th>" +
            "</tr></thead><tbody>" +

            orders.slice(0, 6).map(o =>
              "<tr><td><b>#FL" + o.order_id + "</b></td>" +
              "<td>" + esc(o.customer_name) + "</td>" +
              "<td>" + esc(o.design_name) + " / " + o.total_slots + "</td>" +
              "<td><b>" + rupee(o.total_amount) + "</b></td>" +
              "<td>" + pill(o.status) + "</td></tr>"
            ).join("") +

            "</tbody></table>"
          : '<p class="empty">No orders yet</p>';

    } catch (err) {
      fail(err);
    }
  }

  // ---------- orders ----------
  async function loadOrders() {
    try {
      const list = await api("/orders");

      document.getElementById("orderTable").innerHTML =
        list.length
          ? "<table><thead><tr>" +
              "<th>ORDER</th><th>DATE</th><th>CUSTOMER</th>" +
              "<th>DESIGN</th><th>TOTAL</th><th>PAYMENT</th>" +
              "<th>STATUS</th><th>UPDATE</th>" +
            "</tr></thead><tbody>" +

            list.map(o =>
              "<tr><td><b>#FL" + o.order_id + "</b></td>" +
              "<td>" + fmtDate(o.order_date || o.created_at) + "</td>" +
              "<td>" + esc(o.customer_name) + "</td>" +
              "<td>" + esc(o.design_name) + "</td>" +
              "<td>" + rupee(o.total_amount) + "</td>" +
              "<td>" + esc(o.payment_method) + " (" +
                esc(o.payment_status) + ")</td>" +
              "<td>" + pill(o.status) + "</td>" +
              '<td><select data-order="' + o.order_id +
                '" class="status-select" style="width:auto">' +

                Object.keys(STATUS_TEXT).map(s =>
                  '<option value="' + s + '"' +
                  (s === o.status ? " selected" : "") + ">" +
                  STATUS_TEXT[s] + "</option>"
                ).join("") +

              "</select></td></tr>"
            ).join("") +

            "</tbody></table>"
          : '<p class="empty">No orders yet</p>';

    } catch (err) {
      fail(err);
    }
  }

  document.getElementById("orderTable").addEventListener("change", async e => {
    if (!e.target.classList.contains("status-select")) return;

    try {
      await api(
        "/orders/" + e.target.dataset.order + "/status",
        "PUT",
        { status: e.target.value }
      );

      ok("Order #FL" + e.target.dataset.order + " updated");
      loadOrders();

    } catch (err) {
      fail(err);
    }
  });

  // ---------- flowers ----------
  async function loadFlowers() {
    try {
      flowerCache = await api("/flowers/all");

      document.getElementById("flowerTable").innerHTML =
        "<table><thead><tr>" +
          "<th></th><th>NAME</th><th>PRICE / STEM</th>" +
          "<th>STATUS</th><th></th>" +
        "</tr></thead><tbody>" +

        flowerCache.map(f => {
          const active = Number(f.is_active) === 1;

          return "<tr>" +
            "<td>" + flowerSVG(f.name, f.colour, 38) + "</td>" +
            "<td><b>" + esc(f.name) + "</b><br>" +
              "<small style='color:#8a6b77'>" +
                esc(f.description) + "</small></td>" +

            '<td><input class="table-input" type="number" min="1" value="' +
              f.price_per_stem + '" data-id="' + f.flower_id +
              '" data-action="price"></td>' +

            "<td>" +
              (active
                ? '<span class="pill DELIVERED">Available</span>'
                : '<span class="pill CANCELLED">Hidden</span>') +
            "</td>" +

            "<td>" +
              '<button class="btn btn-small btn-outline" data-id="' +
                f.flower_id + '" data-action="toggle" data-value="' +
                (active ? 0 : 1) + '">' +
                (active ? "Hide" : "Show") +
              "</button> " +

              '<button class="btn btn-small btn-danger" data-id="' +
                f.flower_id + '" data-action="delete">Delete</button>' +
            "</td>" +
          "</tr>";
        }).join("") +

        "</tbody></table>";

    } catch (err) {
      fail(err);
    }
  }

  async function updateFlower(id, changes) {
    const flower = flowerCache.find(f =>
      Number(f.flower_id) === Number(id)
    );

    if (!flower) {
      throw new Error("Flower details not found. Please refresh the list.");
    }

    await api("/flowers/" + id, "PUT", {
      name: flower.name,
      colour: flower.colour,
      description: flower.description,
      price_per_stem: changes.price_per_stem ?? flower.price_per_stem,
      is_active: changes.is_active ?? Number(flower.is_active)
    });
  }

  document.getElementById("addFlower").onclick = async () => {
    try {
      await api("/flowers", "POST", {
        name: document.getElementById("fName").value.trim(),
        colour: document.getElementById("fColour").value,
        price_per_stem: document.getElementById("fPrice").value,
        description: document.getElementById("fDesc").value.trim()
      });

      ["fName", "fPrice", "fDesc"].forEach(id => {
        document.getElementById(id).value = "";
      });

      ok("Flower added");
      loadFlowers();

    } catch (err) {
      fail(err);
    }
  };

  document.getElementById("flowerTable").addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b) return;

    try {
      if (b.dataset.action === "toggle") {
        await updateFlower(b.dataset.id, {
          is_active: Number(b.dataset.value)
        });

        ok("Flower status updated");
      }

      if (b.dataset.action === "delete") {
        if (!confirm("Delete this flower?")) return;

        await api("/flowers/" + b.dataset.id, "DELETE");
        ok("Flower deleted");
      }

      loadFlowers();

    } catch (err) {
      fail(err);
    }
  });

  document.getElementById("flowerTable").addEventListener("change", async e => {
    if (e.target.dataset.action !== "price") return;

    const price = Number(e.target.value);

    if (!Number.isFinite(price) || price <= 0) {
      fail(new Error("Enter a valid price."));
      loadFlowers();
      return;
    }

    try {
      await updateFlower(e.target.dataset.id, {
        price_per_stem: price
      });

      ok("Price updated");
      loadFlowers();

    } catch (err) {
      fail(err);
    }
  });

  // ---------- designs ----------
  async function loadDesigns() {
    try {
      designCache = await api("/designs/all");

      document.getElementById("designTable").innerHTML =
        "<table><thead><tr>" +
          "<th>NAME</th><th>FLOWERS</th><th>DESIGN CHARGE</th>" +
          "<th>STATUS</th><th></th>" +
        "</tr></thead><tbody>" +

        designCache.map(d => {
          const active = Number(d.is_active) === 1;

          return "<tr>" +
            "<td><b>" + esc(d.name) + "</b><br>" +
              "<small style='color:#8a6b77'>" +
                esc(d.description) + "</small></td>" +

            "<td>" + d.total_slots + "</td>" +

            '<td><input class="table-input" type="number" min="1" value="' +
              d.base_price + '" data-id="' + d.design_id +
              '" data-action="price"></td>' +

            "<td>" +
              (active
                ? '<span class="pill DELIVERED">Available</span>'
                : '<span class="pill CANCELLED">Hidden</span>') +
            "</td>" +

            "<td>" +
              '<button class="btn btn-small btn-outline" data-id="' +
                d.design_id + '" data-action="toggle" data-value="' +
                (active ? 0 : 1) + '">' +
                (active ? "Hide" : "Show") +
              "</button> " +

              '<button class="btn btn-small btn-danger" data-id="' +
                d.design_id + '" data-action="delete">Delete</button>' +
            "</td>" +
          "</tr>";
        }).join("") +

        "</tbody></table>";

    } catch (err) {
      fail(err);
    }
  }

  async function updateDesign(id, changes) {
    const design = designCache.find(d =>
      Number(d.design_id) === Number(id)
    );

    if (!design) {
      throw new Error("Design details not found. Please refresh the list.");
    }

    await api("/designs/" + id, "PUT", {
      name: design.name,
      description: design.description,
      base_price: changes.base_price ?? design.base_price,
      is_active: changes.is_active ?? Number(design.is_active)
    });
  }

  document.getElementById("addDesign").onclick = async () => {
    try {
      await api("/designs", "POST", {
        name: document.getElementById("dName").value.trim(),
        description: document.getElementById("dDesc").value.trim(),
        base_price: document.getElementById("dPrice").value,

        slots: {
          CENTRE: Number(document.getElementById("sCentre").value),
          INNER: Number(document.getElementById("sInner").value),
          OUTER: Number(document.getElementById("sOuter").value),
          FILLER: Number(document.getElementById("sFiller").value)
        }
      });

      ["dName", "dPrice", "dDesc"].forEach(id => {
        document.getElementById(id).value = "";
      });

      ok("Design added");
      loadDesigns();

    } catch (err) {
      fail(err);
    }
  };

  document.getElementById("designTable").addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b) return;

    try {
      if (b.dataset.action === "toggle") {
        await updateDesign(b.dataset.id, {
          is_active: Number(b.dataset.value)
        });

        ok("Design status updated");
      }

      if (b.dataset.action === "delete") {
        if (!confirm("Delete this design?")) return;

        await api("/designs/" + b.dataset.id, "DELETE");
        ok("Design deleted");
      }

      loadDesigns();

    } catch (err) {
      fail(err);
    }
  });

  document.getElementById("designTable").addEventListener("change", async e => {
    if (e.target.dataset.action !== "price") return;

    const price = Number(e.target.value);

    if (!Number.isFinite(price) || price <= 0) {
      fail(new Error("Enter a valid design charge."));
      loadDesigns();
      return;
    }

    try {
      await updateDesign(e.target.dataset.id, {
        base_price: price
      });

      ok("Design charge updated");
      loadDesigns();

    } catch (err) {
      fail(err);
    }
  });

  // ---------- customers ----------
  async function loadCustomers() {
    try {
      const list = await api("/customers");

      document.getElementById("customerTable").innerHTML =
        list.length
          ? "<table><thead><tr>" +
              "<th>NAME</th><th>EMAIL</th><th>PHONE</th>" +
              "<th>JOINED</th><th>ORDERS</th>" +
            "</tr></thead><tbody>" +

            list.map(c =>
              "<tr><td><b>" + esc(c.name) + "</b></td>" +
              "<td>" + esc(c.email) + "</td>" +
              "<td>" + esc(c.phone) + "</td>" +
              "<td>" + fmtDate(c.created_at) + "</td>" +
              "<td>" + (c.orders ?? 0) + "</td></tr>"
            ).join("") +

            "</tbody></table>"
          : '<p class="empty">No customers yet</p>';

    } catch (err) {
      fail(err);
    }
  }

  // ---------- reports ----------
  async function loadReports() {
    try {
      const r = await api("/reports/sales");
      const s = r.summary || {};

      const small = (title, head, rows) =>
        '<div class="card"><h3 style="margin-bottom:8px">' +
        title + "</h3>" +

        (rows.length
          ? "<table><thead><tr>" +
              head.map(h => "<th>" + h + "</th>").join("") +
            "</tr></thead><tbody>" +

            rows.map(row =>
              "<tr>" + row.map(c => "<td>" + c + "</td>").join("") + "</tr>"
            ).join("") +

            "</tbody></table>"
          : '<p class="empty">No data yet</p>') +

        "</div>";

      const dailySales = r.dailySales || [];
      const statusCounts = r.statusCounts || [];
      const popularDesigns = r.popularDesigns || [];
      const popularFlowers = r.popularFlowers || [];
      const paymentMethods = r.paymentMethods || [];

      document.getElementById("reportBox").innerHTML =
        '<div class="stat-grid">' +
          '<div class="card stat"><small>Average order value</small><b>' +
            rupee(Math.round(Number(s.average_order_value ?? r.averageOrderValue ?? 0))) +
          "</b></div>" +
        "</div>" +

        '<div class="dash-grid" style="grid-template-columns:1fr 1fr">' +

          small(
            "Sales - last 7 days",
            ["DATE", "ORDERS", "REVENUE"],
            dailySales.map(d => [
              esc(d.day),
              d.orders ?? d.count ?? 0,
              rupee(d.revenue ?? 0)
            ])
          ) +

          small(
            "Order status",
            ["STATUS", "ORDERS"],
            statusCounts.map(item => [
              pill(item.status),
              item.count ?? item.c ?? 0
            ])
          ) +

          small(
            "Popular designs",
            ["DESIGN", "ORDERS"],
            popularDesigns.map(d => [
              esc(d.name),
              d.orders ?? d.count ?? 0
            ])
          ) +

          small(
            "Popular flowers",
            ["FLOWER", "STEMS SOLD"],
            popularFlowers.map(f => [
              esc(f.name),
              f.quantity ?? f.stems ?? 0
            ])
          ) +

          small(
            "Payment methods",
            ["METHOD", "ORDERS"],
            paymentMethods.map(p => [
              esc(p.method),
              p.count ?? p.c ?? 0
            ])
          ) +

        "</div>";

    } catch (err) {
      fail(err);
    }
  }

  loadDashboard();
}
