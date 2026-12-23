const { calculateTotal } = require("../utils/price");

describe("calculateTotal", () => {
  test("should add design price and flower prices", () => {
    expect(calculateTotal(120, [25, 40, 55, 20])).toBe(260);
  });

  test("should return base price when no flowers are selected", () => {
    expect(calculateTotal(80, [])).toBe(80);
  });
});