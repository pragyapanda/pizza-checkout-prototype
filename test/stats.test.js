const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../stats.js');
const M = require('../sim.js');

const close = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} not within ${tol} of ${b}`);

test('normal CDF matches known values', () => {
  close(S.normCdf(0), 0.5, 1e-7);
  close(S.normCdf(1.96), 0.975, 1e-4);
  close(S.normCdf(-1.96), 0.025, 1e-4);
  close(S.pTwoSided(1.96), 0.05, 1e-4);
});

test('two proportion test: 20% vs 25% on 1000 each is significant', () => {
  const r = S.twoProportion(200, 1000, 250, 1000);
  close(r.diff, 0.05, 1e-12);
  close(r.z, 2.677, 1e-3);
  close(r.p, 0.0074, 1e-4);
  assert.ok(r.ci[0] > 0 && r.ci[1] > r.ci[0]);
});

test('two proportion test: same rates give p = 1', () => {
  const r = S.twoProportion(100, 500, 100, 500);
  assert.equal(r.diff, 0);
  close(r.p, 1, 1e-7);
});

test('compare means: identical samples show no difference', () => {
  const r = S.compareMeans([10, 20, 30, 40], [10, 20, 30, 40]);
  assert.equal(r.diff, 0);
  close(r.p, 1, 1e-7);
});

test('sample size for a 2 point lift on a 20% base is about 6,500 per version', () => {
  const n = S.sampleSizePerArm(0.2, 0.02);
  assert.ok(n > 6400 && n < 6600, String(n));
  assert.ok(S.sampleSizePerArm(0.2, 0.04) < n / 3, 'a bigger lift needs far fewer sessions');
});

test('simulation is repeatable for the same seed', () => {
  assert.deepEqual(M.simulate(1000, 7), M.simulate(1000, 7));
  assert.notDeepEqual(M.simulate(1000, 7), M.simulate(1000, 8));
});

test('simulated funnel never grows from one step to the next', () => {
  const { A, B } = M.simulate(3000, 1);
  for (const r of [A, B]) {
    assert.ok(r.baskets <= r.sessions && r.checkouts <= r.baskets);
    assert.ok(r.successes <= r.attempts && r.orders.length === r.successes);
  }
});

test('with a large sample, B converts better and A matches its assumed rate', () => {
  const { A, B } = M.simulate(50000, 3);
  const a = M.metrics(A), b = M.metrics(B);
  const v = M.VARIANTS.A;
  const expectedA = v.addToBasket * v.startCheckout * v.submitPayment
    * (v.paymentSuccess + (1 - v.paymentSuccess) * v.retryAfterFail * v.paymentSuccess);
  close(a.conversion, expectedA, 0.01);
  assert.ok(b.conversion > a.conversion);
  assert.ok(b.paymentSuccess > a.paymentSuccess);
  assert.ok(b.basketDropOut < a.basketDropOut);
});

test('metric definitions', () => {
  const m = M.metrics({ sessions: 10, baskets: 4, checkouts: 3, attempts: 3, successes: 2, orders: [20, 30] });
  assert.equal(m.conversion, 0.2);
  assert.equal(m.basketDropOut, 0.5);
  assert.equal(m.aov, 25);
  close(m.paymentSuccess, 2 / 3, 1e-12);
});
