// Total of a bouquet = design charge + price of every chosen flower
function calculateTotal(basePrice, flowerPrices) {
  let total = Number(basePrice);

  for (const p of flowerPrices) {
    total += Number(p);
  }

  return total;
}

module.exports = { calculateTotal };