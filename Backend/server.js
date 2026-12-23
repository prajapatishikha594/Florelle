const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(express.json());

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/designs", require("./routes/designs"));
app.use("/api/flowers", require("./routes/flowers"));
app.use("/api/addresses", require("./routes/addresses"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/reports", require("./routes/reports"));

// Frontend files
app.use(express.static(path.join(__dirname, "..", "Frontend")));

// Unknown API path
app.use("/api", (req, res) =>
  res.status(404).json({ message: "API not found" })
);

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () =>
  console.log("Florelle running on http://localhost:" + PORT)
);