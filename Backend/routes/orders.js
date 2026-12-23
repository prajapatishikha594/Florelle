
const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// ============================================
// POST /api/orders - Place order
// ============================================
router.post("/", auth("CUSTOMER"), async (req, res) => {
  const {
    designId,
    design_id,
    items,
    addressId,
    address_id,
    paymentMethod,
    payment_method,
    giftMessage,
    gift_message
  } = req.body;

  const finalDesignId = Number(designId || design_id);
  const finalAddressId = Number(addressId || address_id);
  const finalPaymentMethod = paymentMethod || payment_method;
  const finalGiftMessage = giftMessage || gift_message || null;

  if (
    !Number.isInteger(finalDesignId) ||
    !Number.isInteger(finalAddressId) ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      message: "Invalid order details."
    });
  }

  if (!["COD", "UPI", "CARD"].includes(finalPaymentMethod)) {
    return res.status(400).json({
      message: "Invalid payment method."
    });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Check design
    const [designRows] = await conn.query(
      `SELECT design_id, base_price, total_slots
       FROM bouquet_design
       WHERE design_id = ? AND is_active = 1`,
      [finalDesignId]
    );

    if (!designRows.length) {
      await conn.rollback();
      return res.status(400).json({
        message: "Selected bouquet design is unavailable."
      });
    }

    const design = designRows[0];

    // Check address belongs to logged-in customer
    const [addressRows] = await conn.query(
      `SELECT address_id
       FROM address
       WHERE address_id = ? AND user_id = ?`,
      [finalAddressId, req.user.id]
    );

    if (!addressRows.length) {
      await conn.rollback();
      return res.status(400).json({
        message: "Invalid delivery address."
      });
    }

    // Get all slots of the selected design
    const [slots] = await conn.query(
      `SELECT slot_id, slot_no
       FROM design_slot
       WHERE design_id = ?
       ORDER BY slot_no`,
      [finalDesignId]
    );

    if (items.length !== slots.length) {
      await conn.rollback();
      return res.status(400).json({
        message: "Please select a flower for every bouquet position."
      });
    }

    const slotMap = new Map(
      slots.map(slot => [Number(slot.slot_id), Number(slot.slot_no)])
    );

    const usedSlots = new Set();
    const orderItems = [];

    let total = Number(design.base_price);

    // Validate flowers and calculate total using database prices
    for (const item of items) {
      const slotId = Number(item.slotId || item.slot_id);
      const flowerId = Number(item.flowerId || item.flower_id);

      if (
        !Number.isInteger(slotId) ||
        !Number.isInteger(flowerId) ||
        !slotMap.has(slotId) ||
        usedSlots.has(slotId)
      ) {
        await conn.rollback();
        return res.status(400).json({
          message: "Invalid or duplicate bouquet position."
        });
      }

      usedSlots.add(slotId);

      const [flowerRows] = await conn.query(
        `SELECT flower_id, price_per_stem
         FROM flower
         WHERE flower_id = ? AND is_active = 1`,
        [flowerId]
      );

      if (!flowerRows.length) {
        await conn.rollback();
        return res.status(400).json({
          message: "One of the selected flowers is unavailable."
        });
      }

      const flowerPrice = Number(flowerRows[0].price_per_stem);

      total += flowerPrice;

      orderItems.push({
        slot_no: slotMap.get(slotId),
        flower_id: flowerId,
        price: flowerPrice
      });
    }

    // Create order
    const [orderResult] = await conn.query(
      `INSERT INTO orders
       (user_id, address_id, design_id, total_amount, gift_message, status)
       VALUES (?, ?, ?, ?, ?, 'PLACED')`,
      [
        req.user.id,
        finalAddressId,
        finalDesignId,
        total,
        finalGiftMessage
      ]
    );

    const orderId = orderResult.insertId;

    // Insert selected flowers
    for (const item of orderItems) {
      await conn.query(
        `INSERT INTO order_item
         (order_id, slot_no, flower_id, price)
         VALUES (?, ?, ?, ?)`,
        [
          orderId,
          item.slot_no,
          item.flower_id,
          item.price
        ]
      );
    }

    // Insert payment record
    await conn.query(
      `INSERT INTO payment
       (order_id, payment_method, payment_status, amount)
       VALUES (?, ?, 'PENDING', ?)`,
      [orderId, finalPaymentMethod, total]
    );

    await conn.commit();

    return res.status(201).json({
      message: "Order placed successfully.",
      orderId,
      order_id: orderId,
      total,
      total_amount: total
    });

  } catch (error) {
    await conn.rollback();
    console.error("PLACE ORDER ERROR:", error);

    return res.status(500).json({
      message: "Could not place order details."
    });

  } finally {
    conn.release();
  }
});


// ============================================
// GET /api/orders - Get all customer/admin orders
// ============================================
router.get("/", auth(), async (req, res) => {
  try {
    let sql = `
      SELECT
        o.order_id,
        o.user_id,
        o.design_id,
        o.total_amount,
        o.status,
        o.created_at AS order_date,
        bd.name AS design_name,
        (
          SELECT COUNT(*)
          FROM order_item oi
          WHERE oi.order_id = o.order_id
        ) AS total_slots,
        p.payment_method,
        p.payment_status
      FROM orders o
      JOIN bouquet_design bd
        ON bd.design_id = o.design_id
      LEFT JOIN payment p
        ON p.order_id = o.order_id
    `;

    const params = [];

    if (req.user.role !== "ADMIN") {
      sql += " WHERE o.user_id = ?";
      params.push(req.user.id);
    }

    sql += " ORDER BY o.created_at DESC";

    const [orders] = await db.query(sql, params);

    return res.json(orders);

  } catch (error) {
    console.error("GET ORDERS ERROR:", error);

    return res.status(500).json({
      message: "Could not load orders."
    });
  }
});


// ============================================
// GET /api/orders/:id - Get one order details
// ============================================
router.get("/:id", auth(), async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        message: "Invalid order ID."
      });
    }

    let sql = `
      SELECT
        o.order_id,
        o.user_id,
        o.design_id,
        o.address_id,
        o.total_amount,
        o.gift_message,
        o.status,
        o.created_at AS order_date,
        bd.name AS design_name,
        bd.base_price,
        a.full_name,
        a.phone AS address_phone,
        a.address_line,
        a.city,
        a.pincode,
        p.payment_method,
        p.payment_status
      FROM orders o
      JOIN bouquet_design bd
        ON bd.design_id = o.design_id
      JOIN address a
        ON a.address_id = o.address_id
      LEFT JOIN payment p
        ON p.order_id = o.order_id
      WHERE o.order_id = ?
    `;

    const params = [orderId];

    if (req.user.role !== "ADMIN") {
      sql += " AND o.user_id = ?";
      params.push(req.user.id);
    }

    const [orderRows] = await db.query(sql, params);

    if (!orderRows.length) {
      return res.status(404).json({
        message: "Order not found."
      });
    }

    const order = orderRows[0];

    // Get flowers selected in this order
    const [items] = await db.query(
      `SELECT
         oi.slot_no,
         oi.flower_id,
         oi.price,
         ds.position_name,
         f.name AS flower_name
       FROM order_item oi
       LEFT JOIN design_slot ds
         ON ds.design_id = ?
         AND ds.slot_no = oi.slot_no
       JOIN flower f
         ON f.flower_id = oi.flower_id
       WHERE oi.order_id = ?
       ORDER BY oi.slot_no`,
      [order.design_id, orderId]
    );

    order.items = items;

    return res.json(order);

  } catch (error) {
    console.error("GET ORDER DETAILS ERROR:", error);

    return res.status(500).json({
      message: "Could not load order details."
    });
  }
});


// ============================================
// PUT /api/orders/:id/status - Admin update status
// ============================================
router.put("/:id/status", auth("ADMIN"), async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    const allowedStatuses = [
      "PLACED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED"
    ];

    if (
      !Number.isInteger(orderId) ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid order ID or status."
      });
    }

    const [result] = await db.query(
      `UPDATE orders
       SET status = ?
       WHERE order_id = ?`,
      [status, orderId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Order not found."
      });
    }

    return res.json({
      message: "Order status updated successfully."
    });

  } catch (error) {
    console.error("UPDATE ORDER STATUS ERROR:", error);

    return res.status(500).json({
      message: "Could not update order status."
    });
  }
});


// ============================================
// PUT /api/orders/:id/cancel - Customer cancel
// ============================================
router.put("/:id/cancel", auth("CUSTOMER"), async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        message: "Invalid order ID."
      });
    }

    const [result] = await db.query(
      `UPDATE orders
       SET status = 'CANCELLED'
       WHERE order_id = ?
       AND user_id = ?
       AND status = 'PLACED'`,
      [orderId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({
        message: "Order cannot be cancelled."
      });
    }

    return res.json({
      message: "Order cancelled successfully."
    });

  } catch (error) {
    console.error("CANCEL ORDER ERROR:", error);

    return res.status(500).json({
      message: "Could not cancel order."
    });
  }
});

module.exports = router;
