const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Get available bouquet designs
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM bouquet_design WHERE is_active = 1 ORDER BY design_id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch designs" });
  }
});

// Get all designs (Admin only)
router.get("/all", auth("ADMIN"), async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM bouquet_design ORDER BY design_id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch designs" });
  }
});

// Get slots of a design
router.get("/:id/slots", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM design_slot WHERE design_id = ? ORDER BY slot_no",
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch design slots" });
  }
});

// Add a new design (Admin only)
router.post(
  "/",
  auth("ADMIN"),
  [
    body("name").trim().notEmpty(),
    body("description").optional().trim(),
    body("base_price").isFloat({ min: 0 }),
    body("positions").isArray({ min: 1 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const connection = await db.getConnection();

    try {
      const { name, description, base_price, positions } = req.body;
      const allowed = ["CENTRE", "INNER", "OUTER", "FILLER"];

      if (positions.some(p => !allowed.includes(p))) {
        return res.status(400).json({ message: "Invalid position name" });
      }

      await connection.beginTransaction();

      const [result] = await connection.query(
        "INSERT INTO bouquet_design (name, description, base_price, total_slots) VALUES (?, ?, ?, ?)",
        [name, description || "", base_price, positions.length]
      );

      for (let i = 0; i < positions.length; i++) {
        await connection.query(
          "INSERT INTO design_slot (design_id, slot_no, position_name) VALUES (?, ?, ?)",
          [result.insertId, i + 1, positions[i]]
        );
      }

      await connection.commit();

      res.status(201).json({ message: "Design added successfully" });
    } catch (err) {
      await connection.rollback();
      console.error(err);
      res.status(500).json({ message: "Could not add design" });
    } finally {
      connection.release();
    }
  }
);

// Update design (Admin only)
router.put("/:id", auth("ADMIN"), async (req, res) => {
  try {
    const { name, description, base_price, is_active } = req.body;

    await db.query(
      "UPDATE bouquet_design SET name = ?, description = ?, base_price = ?, is_active = ? WHERE design_id = ?",
      [name, description, base_price, is_active, req.params.id]
    );

    res.json({ message: "Design updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not update design" });
  }
});

// Delete design (Admin only)
router.delete("/:id", auth("ADMIN"), async (req, res) => {
  try {
    await db.query(
      "DELETE FROM bouquet_design WHERE design_id = ?",
      [req.params.id]
    );

    res.json({ message: "Design deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not delete design" });
  }
});

module.exports = router;