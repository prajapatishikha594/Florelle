// Helpers used by every page

const STATUS_TEXT = {
  PLACED: "Placed",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled"
};

const STATUS_FLOW = ["PLACED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

const POS_TEXT = {
  CENTRE: "Centre",
  INNER: "Inner ring",
  OUTER: "Outer ring",
  FILLER: "Filler"
};

function rupee(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

function esc(s) {
  return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, c =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c])
  );
}

function fmtDate(d) {
  if (!d) return "—";

  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// ---------- login info (kept in the browser) ----------

function getToken() {
  return localStorage.getItem("florelle_token");
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("florelle_user"));
  } catch (e) {
    return null;
  }
}

function saveLogin(data) {
  localStorage.setItem("florelle_token", data.token);
  localStorage.setItem("florelle_user", JSON.stringify({
    name: data.name,
    role: data.role
  }));
}

function logout() {
  localStorage.removeItem("florelle_token");
  localStorage.removeItem("florelle_user");
  sessionStorage.removeItem("florelleOrder");
  location.href = "index.html";
}

// Call at the top of a protected page.
// role is optional ("CUSTOMER" or "ADMIN").

function requireLogin(role) {
  const user = getUser();

  if (!user || !getToken()) {
    location.href = "login.html?next=" +
      encodeURIComponent(location.pathname.split("/").pop() + location.search);
    return false;
  }

  if (role && user.role !== role) {
    location.href = user.role === "ADMIN" ? "admin.html" : "index.html";
    return false;
  }

  return true;
}

// ---------- talking to the backend ----------

async function api(path, method, body) {
  const options = {
    method: method || "GET",
    headers: {
      "Content-Type": "application/json"
    }
  };

  const token = getToken();

  if (token) {
    options.headers.Authorization = "Bearer " + token;
  }

  if (body !== undefined && body !== null) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch("/api" + path, options);

  let data = null;

  try {
    data = await res.json();
  } catch (e) {
    // Response has no JSON body
  }

  if (res.status === 401 && token) {
    localStorage.removeItem("florelle_token");
    localStorage.removeItem("florelle_user");
    location.href = "login.html";
    throw new Error("Please login again");
  }

  if (!res.ok) {
    throw new Error((data && data.message) || "Something went wrong");
  }

  return data;
}

// ---------- order being built (kept until it is placed) ----------

function getOrder() {
  try {
    return JSON.parse(sessionStorage.getItem("florelleOrder"));
  } catch (e) {
    return null;
  }
}

function saveOrder(o) {
  sessionStorage.setItem("florelleOrder", JSON.stringify(o));
}

function orderTotal(o) {
  if (!o || !o.design) return 0;

  let total = Number(o.design.price || 0);

  Object.values(o.picks || {}).forEach(fid => {
    if (fid && o.flowers && o.flowers[fid]) {
      total += Number(o.flowers[fid].price || 0);
    }
  });

  return total;
}

// ---------- page pieces ----------

function renderNav(active) {
  const user = getUser();

  let links =
    '<a href="index.html" class="' +
    (active === "home" ? "active" : "") +
    '">Home</a>';

  if (!user || user.role === "CUSTOMER") {
    links +=
      '<a href="designs.html" class="' +
      (active === "designs" ? "active" : "") +
      '">Designs</a>';

    if (user) {
      links +=
        '<a href="orders.html" class="' +
        (active === "orders" ? "active" : "") +
        '">My Orders</a>';
    }
  }

  if (user && user.role === "ADMIN") {
    links += '<a href="admin.html">Admin Panel</a>';
  }

  if (user) {
    const firstName = String(user.name || "User").split(" ")[0];

    links +=
      '<span class="nav-user">Hi, ' + esc(firstName) + '</span>' +
      '<button class="btn btn-small btn-outline" onclick="logout()">Logout</button>';
  } else {
    links +=
      '<a href="register.html">Register</a>' +
      '<a class="btn btn-small" href="login.html" style="color:#fff">Login</a>';
  }

  const el = document.getElementById("navbar");

  if (el) {
    el.className = "navbar";

    el.innerHTML =
      '<div class="container">' +
      '<a class="brand" href="index.html">' +
      flowerSVG("Rose", "#C2547A", 30) +
      'Florelle</a>' +
      '<div class="nav-links">' + links + '</div>' +
      '</div>';
  }
}

function renderSteps(active) {
  const labels = [
    "Design",
    "Flowers",
    "Review",
    "Address & Payment"
  ];

  let html = "";

  labels.forEach((label, i) => {
    const number = i + 1;

    const cls =
      number < active ? "done" :
      number === active ? "active" : "";

    html +=
      '<div class="step ' + cls + '">' +
      '<div class="dot">' +
      (number < active ? "✓" : number) +
      '</div>' +
      label +
      '</div>';
  });

  const el = document.getElementById("steps");

  if (el) {
    el.className = "steps";
    el.innerHTML = html;
  }
}

function renderFooter() {
  const el = document.getElementById("footer");

  if (el) {
    el.innerHTML =
      "<footer>Florelle - Online Bouquet Studio &nbsp;|&nbsp; BCA Minor Project</footer>";
  }
}

function trackerHTML(status) {
  if (status === "CANCELLED") {
    return '<p style="margin:16px 0">' +
      '<span class="pill CANCELLED">Order cancelled</span>' +
      '</p>';
  }

  const current = STATUS_FLOW.indexOf(status);

  let html = '<div class="tracker">';

  STATUS_FLOW.forEach((s, i) => {
    const cls =
      i < current || status === "DELIVERED" ? "done" :
      i === current ? "current" : "";

    html +=
      '<div class="t-step ' + cls + '">' +
      '<i>' + (cls === "done" ? "✓" : "") + '</i>' +
      STATUS_TEXT[s] +
      '</div>';
  });

  return html + "</div>";
}

function showMessage(id, text, ok) {
  const el = document.getElementById(id);

  if (!el) return;

  el.textContent = text;
  el.className = "msg " + (ok ? "success" : "error");
}