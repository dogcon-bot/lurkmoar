/* Tire & wheel math. Shared by the UI and the verification script. */
(function (root) {
  const IN_PER_MM = 1 / 25.4;
  const MM_PER_IN = 25.4;
  const INCHES_PER_MILE = 63360;

  function parseTireSize(raw) {
    if (!raw || typeof raw !== "string") return null;
    const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
    const match = cleaned.match(/^(?:P|LT)?(\d{3})\/(\d{2,3})Z?R(\d{2})$/);
    if (!match) return null;
    const widthMm = Number(match[1]);
    const aspect = Number(match[2]);
    const rimIn = Number(match[3]);
    if (widthMm < 125 || widthMm > 405) return null;
    if (aspect < 25 || aspect > 90) return null;
    if (rimIn < 12 || rimIn > 24) return null;
    return { raw: cleaned, widthMm, aspect, rimIn };
  }

  function tireMetrics(size) {
    const parsed = typeof size === "string" ? parseTireSize(size) : size;
    if (!parsed) return null;
    const sidewallMm = parsed.widthMm * (parsed.aspect / 100);
    const diameterMm = parsed.rimIn * MM_PER_IN + sidewallMm * 2;
    const diameterIn = diameterMm * IN_PER_MM;
    const circumferenceMm = Math.PI * diameterMm;
    const circumferenceIn = Math.PI * diameterIn;
    const revsPerMile = INCHES_PER_MILE / circumferenceIn;
    return {
      ...parsed,
      sidewallMm,
      sidewallIn: sidewallMm * IN_PER_MM,
      diameterMm,
      diameterIn,
      circumferenceMm,
      circumferenceIn,
      revsPerMile,
    };
  }

  function pctDelta(stock, next) {
    if (!stock) return 0;
    return ((next - stock) / stock) * 100;
  }

  function compareTires(stockSize, newSize) {
    const stock = tireMetrics(stockSize);
    const next = tireMetrics(newSize);
    if (!stock || !next) return null;
    const diameterPct = pctDelta(stock.diameterMm, next.diameterMm);
    return {
      stock,
      next,
      diameterPct,
      sidewallDeltaMm: next.sidewallMm - stock.sidewallMm,
      circumferenceDeltaMm: next.circumferenceMm - stock.circumferenceMm,
      revsDelta: next.revsPerMile - stock.revsPerMile,
      warnDiameter: Math.abs(diameterPct) > 3,
    };
  }

  function speedometerTable(stockDiameter, newDiameter, speeds) {
    const list = speeds || [30, 45, 60, 70, 80];
    return list.map((indicated) => {
      const actual = indicated * (newDiameter / stockDiameter);
      return {
        indicated,
        actual,
        error: actual - indicated,
      };
    });
  }

  function wheelFitment(stock, next) {
    const stockWidthMm = Number(stock.widthIn) * MM_PER_IN;
    const newWidthMm = Number(next.widthIn) * MM_PER_IN;
    const stockOffset = Number(stock.offsetMm);
    const newOffset = Number(next.offsetMm);
    if (![stockWidthMm, newWidthMm, stockOffset, newOffset].every(Number.isFinite)) {
      return null;
    }
    const halfWidthDelta = (newWidthMm - stockWidthMm) / 2;
    const offsetDelta = stockOffset - newOffset;
    const pokeMm = halfWidthDelta + offsetDelta;
    const innerClearanceMm = -halfWidthDelta + offsetDelta;
    return {
      pokeMm,
      innerClearanceMm,
      widthDeltaMm: newWidthMm - stockWidthMm,
      offsetDeltaMm: newOffset - stockOffset,
    };
  }

  const api = {
    parseTireSize,
    tireMetrics,
    compareTires,
    speedometerTable,
    wheelFitment,
    pctDelta,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.LurkmoarTires = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
