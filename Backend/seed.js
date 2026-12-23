// Run once after creating the database: npm run seed
// Adds the admin account, 14 flowers and 9 bouquet designs.
const bcrypt = require("bcrypt");
const db = require("./db");

const flowers = [
  ["Rose", "#D8345F", "Classic red rose", 25],
  ["Tulip", "#F0568A", "Soft cup-shaped tulip", 40],
  ["Lily", "#F7C6D6", "Fragrant pink lily", 45],
  ["Peony", "#F59BB9", "Full and fluffy peony", 60],
  ["Sunflower", "#F5C20F", "Bright sunflower", 30],
  ["Orchid", "#B65DC8", "Elegant purple orchid", 55],
  ["Carnation", "#E0457B", "Ruffled carnation", 20],
  ["Daisy", "#FFFFFF", "Fresh white daisy", 15],
  ["Lavender", "#9B7FD6", "Calming lavender stem", 25],
  ["Hydrangea", "#8FA8E8", "Blue hydrangea cluster", 50],
  ["Gerbera", "#F57A3C", "Cheerful orange gerbera", 20],
  ["Jasmine", "#FFF8E8", "Sweet-smelling jasmine", 10],
  ["Baby's Breath", "#FFFFFF", "Tiny white filler flowers", 15],
  ["Chrysanthemum", "#F2B21B", "Golden chrysanthemum", 20]
];

const designs = [
  ["Round Hand-Tied", "Classic round shape", 120, [1, 3, 2, 1]],
  ["Cascade", "Flowing, falling flowers", 180, [1, 3, 3, 2]],
  ["Classic Wrapped", "Simple paper wrap", 100, [1, 2, 2, 1]],
  ["Heart-Shaped", "For someone special", 220, [2, 3, 4, 1]],
  ["Posy", "Small and sweet", 80, [1, 2, 1, 1]],
  ["Bouquet Box", "Gift-ready flower box", 200, [1, 3, 3, 1]],
  ["Basket Arrangement", "Arranged in a basket", 250, [1, 3, 3, 2]],
  ["Mini Bunch", "A little surprise", 50, [1, 1, 0, 1]],
  ["Crescent", "Elegant curved style", 150, [1, 2, 3, 1]]
];

const positions = ["CENTRE", "INNER", "OUTER", "FILLER"];

async function seed() {
  const [admin] = await db.query(
    "SELECT user_id FROM users WHERE email = 'admin@florelle.com'"
  );

  if (admin.length === 0) {
    const hash = await bcrypt.hash("Admin@123", 10);

    await db.query(
      "INSERT INTO users (name, email, password, phone, role) VALUES ('Admin', 'admin@florelle.com', ?, '9999999999', 'ADMIN')",
      [hash]
    );

    console.log("Admin created -> admin@florelle.com / Admin@123");
  }

  const [f] = await db.query("SELECT COUNT(*) AS c FROM flower");

  if (f[0].c === 0) {
    for (const [name, colour, desc, price] of flowers) {
      await db.query(
        "INSERT INTO flower (name, colour, description, price_per_stem) VALUES (?,?,?,?)",
        [name, colour, desc, price]
      );
    }

    console.log(flowers.length + " flowers added");
  }

  const [d] = await db.query("SELECT COUNT(*) AS c FROM bouquet_design");

  if (d[0].c === 0) {
    for (const [name, desc, price, counts] of designs) {
      const total = counts.reduce((a, b) => a + b, 0);

      const [r] = await db.query(
        "INSERT INTO bouquet_design (name, description, base_price, total_slots) VALUES (?,?,?,?)",
        [name, desc, price, total]
      );

      let no = 1;

      for (let idx = 0; idx < counts.length; idx++) {
        for (let i = 0; i < counts[idx]; i++) {
          await db.query(
            "INSERT INTO design_slot (design_id, slot_no, position_name) VALUES (?,?,?)",
            [r.insertId, no++, positions[idx]]
          );
        }
      }
    }

    console.log(designs.length + " designs added");
  }

  await db.end();
  console.log("Seeding done");
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});