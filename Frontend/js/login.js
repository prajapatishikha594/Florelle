// Login page

renderNav("");

document.getElementById("sideArt").innerHTML = bouquetSVG([
  { position: "FILLER", name: "Baby's Breath", colour: "#FFFFFF" },
  { position: "OUTER", name: "Lily", colour: "#F7C6D6" },
  { position: "OUTER", name: "Lily", colour: "#F7C6D6" },
  { position: "INNER", name: "Rose", colour: "#D8345F" },
  { position: "INNER", name: "Rose", colour: "#D8345F" },
  { position: "CENTRE", name: "Peony", colour: "#F59BB9" }
], 230);

async function doLogin() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    showMessage("msg", "Please enter your email and password", false);
    return;
  }

  try {
    const data = await api("/auth/login", "POST", {
      email,
      password
    });

    saveLogin(data);

    const next = new URLSearchParams(location.search).get("next");

    if (data.role === "ADMIN") {
      location.href = "admin.html";
    } else {
      location.href = next || "designs.html";
    }

  } catch (err) {
    showMessage("msg", err.message, false);
  }
}

document.getElementById("loginBtn").onclick = doLogin;

document.getElementById("password").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    doLogin();
  }
});