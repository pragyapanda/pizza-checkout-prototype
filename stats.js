// A/B test maths used by the results dashboard. Works in the browser and in Node (for tests).
(function (root) {
  const Z_95 = 1.959964; // two sided, alpha 0.05
  const Z_80 = 0.841621; // power 0.8

  // Standard normal CDF (Abramowitz and Stegun 7.1.26, error below 1.5e-7).
  function normCdf(z) {
    const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
    const erf = 1 - poly * Math.exp(-(z * z) / 2);
    return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
  }

  function pTwoSided(z) {
    return 2 * (1 - normCdf(Math.abs(z)));
  }

  // Did B's rate differ from A's? Pooled z test, 95% CI on the difference (B minus A).
  function twoProportion(xA, nA, xB, nB) {
    const pA = xA / nA, pB = xB / nB, diff = pB - pA;
    const pooled = (xA + xB) / (nA + nB);
    const z = diff / Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
    const se = Math.sqrt(pA * (1 - pA) / nA + pB * (1 - pB) / nB);
    return { pA, pB, diff, z, p: pTwoSided(z), ci: [diff - Z_95 * se, diff + Z_95 * se] };
  }

  function meanVar(values) {
    const n = values.length;
    const mean = values.reduce((s, v) => s + v, 0) / n;
    const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1);
    return { n, mean, variance };
  }

  // Did B's average differ from A's (used for AOV)? Welch test with a normal
  // approximation, fine for the hundreds of orders per version the dashboard uses.
  function compareMeans(valuesA, valuesB) {
    const a = meanVar(valuesA), b = meanVar(valuesB);
    const diff = b.mean - a.mean;
    const se = Math.sqrt(a.variance / a.n + b.variance / b.n);
    const z = diff / se;
    return { meanA: a.mean, meanB: b.mean, diff, z, p: pTwoSided(z), ci: [diff - Z_95 * se, diff + Z_95 * se] };
  }

  // Sessions needed per version to detect an absolute lift `mde` on base rate `p1`
  // (alpha 0.05 two sided, power 0.8).
  function sampleSizePerArm(p1, mde) {
    const p2 = p1 + mde, pBar = (p1 + p2) / 2;
    const top = Z_95 * Math.sqrt(2 * pBar * (1 - pBar)) + Z_80 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
    return Math.ceil((top * top) / (mde * mde));
  }

  const api = { normCdf, pTwoSided, twoProportion, compareMeans, sampleSizePerArm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Stats = api;
})(this);
