const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// Get logged-in customer's addresses
router.get("/", auth("CUSTOMER"), async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM address WHERE user_id = ? ORDER BY address_id DESC",
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Could not fetch addresses" });
  }
});

// Add a new address
router.post(
  "/",
  auth("CUSTOMER"),
  [
    body("full_name").trim().notEmpty(),
    body("address_line").trim().notEmpty(),
    body("city").trim().notEmpty(),
    body("phone").matches(/^[0-9]{10}$/),
    body("pincode").matches(/^[0-9]{6}$/)
  ],
  async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { full_name, address_line, city, phone, pincode } = req.body;

      const [result] = await db.query(
        `INSERT INTO address
        (user_id, full_name, address_line, city, phone, pincode)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [req.user.id, full_name, address_line, city, phone, pincode]
      );

      res.status(201).json({
        message: "Address added successfully",
        address_id: result.insertId
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Could not save address" });
    }
  }
);

module.exports = router;