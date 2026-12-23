// Registration page

renderNav("");

document.getElementById("sideArt").innerHTML = bouquetSVG([
  { position: "FILLER", name: "Baby's Breath", colour: "#FFFFFF" },
  { position: "OUTER", name: "Tulip", colour: "#F0568A" },
  { position: "OUTER", name: "Tulip", colour: "#F0568A" },
  { position: "INNER", name: "Gerbera", colour: "#F57A3C" },
  { position: "INNER", name: "Daisy", colour: "#FFFFFF" },
  { position: "CENTRE", name: "Rose", colour: "#D8345F" }
], 230);

document.getElementById("registerBtn").onclick = async () => {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value;
  const confirm = document.getElementById("confirm").value;

  if (!name || !email || !phone || !password || !confirm) {
    showMessage("msg", "Please fill all the fields", false);
    return;
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    showMessage("msg", "Phone number must be 10 digits", false);
    return;
  }

  if (password.length < 6) {
    showMessage("msg", "Password must be at least 6 characters", false);
    return;
  }

  if (password !== confirm) {
    showMessage("msg", "Passwords do not match", false);
    return;
  }

  try {
    await api("/auth/register", "POST", {
      name,
      email,
      password,
      phone
    });

    showMessage("msg", "Account created! Taking you to login...", true);

    setTimeout(() => {
      location.href = "login.html";
    }, 1200);

  } catch (err) {
    showMessage("msg", err.message, false);
  }
};