// Checks the JWT token. Pass a role ("ADMIN" / "CUSTOMER") to restrict the route.
const jwt = require("jsonwebtoken");

module.exports = (role) => (req, res, next) => {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token missing" });
  }

  try {
    const data = jwt.verify(header.slice(7), process.env.JWT_SECRET);

    if (role && data.role !== role) {
      return res.status(403).json({ message: "Access denied" });
    }

    req.user = data;
    next();
  } catch (e) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};