const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all customers (Admin only)
router.get("/", auth("ADMIN"), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        u.user_id,
        u.name,
        u.email,
        u.phone,
        COUNT(o.order_id) AS total_orders
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.user_id
      WHERE u.role = 'CUSTOMER'
      GROUP BY u.user_id
      ORDER BY u.user_id DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch customers" });
  }
});

module.exports = router;