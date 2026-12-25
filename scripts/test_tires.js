const T = require("../assets/js/tires.js");

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exitCode = 1;
  } else {
    console.log("ok:", msg);
  }
}

function almost(a, b, eps, msg) {
  assert(Math.abs(a - b) <= eps, `${msg} (got ${a}, expected ${b} ± ${eps})`);
}

const stock = T.tireMetrics("205/55R16");
assert(stock, "parse 205/55R16");
almost(stock.sidewallMm, 112.75, 0.01, "205/55 sidewall mm");
almost(stock.diameterMm, 16 * 25.4 + 2 * 112.75, 0.01, "205/55R16 diameter mm");
almost(stock.diameterIn, stock.diameterMm / 25.4, 0.0001, "diameter inches");

const next = T.tireMetrics("225/45R17");
almost(next.sidewallMm, 101.25, 0.01, "225/45 sidewall mm");

const cmp = T.compareTires("205/55R16", "225/45R17");
assert(cmp, "compare sizes");
const expectedPct = ((next.diameterMm - stock.diameterMm) / stock.diameterMm) * 100;
almost(cmp.diameterPct, expectedPct, 0.0001, "diameter percent");
assert(Math.abs(cmp.diameterPct) < 3, "205/55R16 vs 225/45R17 stays inside 3%");

const warn = T.compareTires("185/60R14", "225/45R17");
assert(warn.warnDiameter, "large mismatch trips 3% warning");

const speeds = T.speedometerTable(stock.diameterMm, next.diameterMm);
assert(speeds.length === 5, "five speedometer rows");
almost(speeds[2].indicated, 60, 0, "60 mph row");
almost(speeds[2].actual, 60 * (next.diameterMm / stock.diameterMm), 0.0001, "true speed at 60");

const fit = T.wheelFitment(
  { widthIn: 6.5, offsetMm: 45 },
  { widthIn: 7.5, offsetMm: 40 }
);
// width +1.0 in = +25.4 mm, half = 12.7 mm; offset drop 5 mm
almost(fit.pokeMm, 12.7 + 5, 0.05, "poke delta");
almost(fit.innerClearanceMm, -12.7 + 5, 0.05, "inner clearance delta");

assert(T.parseTireSize("P205/55R16"), "accept P-metric");
assert(!T.parseTireSize("205/55-16"), "reject junk size");

if (process.exitCode) {
  console.error("tire tests failed");
  process.exit(1);
}
console.log("all tire tests passed");
