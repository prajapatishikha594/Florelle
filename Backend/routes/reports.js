const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Sales report (Admin only)
router.get("/sales", auth("ADMIN"), async (req, res) => {
  try {
    const [summary] = await db.query(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(total_amount), 0) AS total_revenue,
        COUNT(DISTINCT user_id) AS total_customers,
        SUM(status IN ('PLACED', 'CONFIRMED', 'PREPARING')) AS pending_orders,
        COALESCE(AVG(total_amount), 0) AS average_order_value
      FROM orders
      WHERE status != 'CANCELLED'
    `);

    const [statusCounts] = await db.query(`
      SELECT status, COUNT(*) AS count
      FROM orders
      GROUP BY status
    `);

    const [popularFlowers] = await db.query(`
      SELECT f.name, COUNT(*) AS quantity
      FROM order_item oi
      JOIN flower f ON oi.flower_id = f.flower_id
      JOIN orders o ON oi.order_id = o.order_id
      WHERE o.status != 'CANCELLED'
      GROUP BY f.flower_id, f.name
      ORDER BY quantity DESC
      LIMIT 5
    `);

    const [popularDesigns] = await db.query(`
      SELECT d.name, COUNT(*) AS quantity
      FROM orders o
      JOIN bouquet_design d ON o.design_id = d.design_id
      WHERE o.status != 'CANCELLED'
      GROUP BY d.design_id, d.name
      ORDER BY quantity DESC
      LIMIT 5
    `);

    const [paymentMethods] = await db.query(`
      SELECT payment_method, COUNT(*) AS count
      FROM payment
      GROUP BY payment_method
    `);

    const [dailySales] = await db.query(`
      SELECT DATE(created_at) AS date,
             COUNT(*) AS orders,
             SUM(total_amount) AS revenue
      FROM orders
      WHERE status != 'CANCELLED'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
      LIMIT 7
    `);

    res.json({
      summary: summary[0],
      statusCounts,
      popularFlowers,
      popularDesigns,
      paymentMethods,
      dailySales
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not generate sales report" });
  }
});

module.exports = router;