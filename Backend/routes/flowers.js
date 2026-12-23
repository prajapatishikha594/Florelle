const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Get available flowers
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM flower WHERE is_active = 1 ORDER BY flower_id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch flowers" });
  }
});

// Get all flowers (Admin only)
router.get("/all", auth("ADMIN"), async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM flower ORDER BY flower_id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch flowers" });
  }
});

// Add flower (Admin only)
router.post(
  "/",
  auth("ADMIN"),
  [
    body("name").trim().notEmpty(),
    body("colour").trim().notEmpty(),
    body("price_per_stem").isFloat({ min: 0 })
  ],
  async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { name, colour, description, price_per_stem } = req.body;

      const [result] = await db.query(
        "INSERT INTO flower (name, colour, description, price_per_stem) VALUES (?, ?, ?, ?)",
        [name, colour, description || "", price_per_stem]
      );

      res.status(201).json({
        message: "Flower added successfully",
        flower_id: result.insertId
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Could not add flower" });
    }
  }
);

// Update flower (Admin only)
router.put("/:id", auth("ADMIN"), async (req, res) => {
  try {
    const { name, colour, description, price_per_stem, is_active } = req.body;

    await db.query(
      "UPDATE flower SET name = ?, colour = ?, description = ?, price_per_stem = ?, is_active = ? WHERE flower_id = ?",
      [name, colour, description, price_per_stem, is_active, req.params.id]
    );

    res.json({ message: "Flower updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not update flower" });
  }
});

// Delete flower (Admin only)
router.delete("/:id", auth("ADMIN"), async (req, res) => {
  try {
    await db.query(
      "DELETE FROM flower WHERE flower_id = ?",
      [req.params.id]
    );

    res.json({ message: "Flower deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not delete flower" });
  }
});

module.exports = router;