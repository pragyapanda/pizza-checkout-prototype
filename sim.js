// Simulated A/B results for the two checkout versions. Every number is invented.
// Each session walks the funnel: menu, basket, checkout, payment.
(function (root) {
  // Assumptions behind the simulation. These are the "true" rates; each run samples from them.
  const VARIANTS = {
    A: {
      name: 'Version A: current checkout',
      addToBasket: 0.45,   // menu to basket
      startCheckout: 0.70, // basket to checkout
      submitPayment: 0.68, // account wall and late fees lose people here
      paymentSuccess: 0.90, // card typos and 3DS failures
      retryAfterFail: 0.50,
      extrasRate: 0.38,
    },
    B: {
      name: 'Version B: wallets first, fees early, guest checkout',
      addToBasket: 0.44,   // seeing fees on the menu loses a few people early
      startCheckout: 0.68,
      submitPayment: 0.80, // no account wall, no surprise at the last step
      paymentSuccess: 0.95, // iDEAL and wallets fail less than typed cards
      retryAfterFail: 0.50,
      extrasRate: 0.36,    // guests see fewer saved favourites, so slightly fewer extras
    },
  };

  const PIZZA_PRICES = [9.5, 11.5, 12.5, 13.5, 14.5];
  const EXTRA_PRICES = [3.5, 2.5, 4.0];
  const FEES = 2.99 + 0.99; // delivery plus service, the same in both versions

  // Small seeded random generator so a run can be repeated exactly.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function basketValue(rand, v) {
    const pizzas = rand() < 0.55 ? 1 : rand() < 0.7 ? 2 : 3;
    let total = 0;
    for (let i = 0; i < pizzas; i++) total += PIZZA_PRICES[Math.floor(rand() * PIZZA_PRICES.length)];
    if (rand() < v.extrasRate) total += EXTRA_PRICES[Math.floor(rand() * EXTRA_PRICES.length)];
    return Math.round((total + FEES) * 100) / 100;
  }

  function simulateVariant(v, sessions, rand) {
    const r = { sessions, baskets: 0, checkouts: 0, attempts: 0, successes: 0, orders: [] };
    for (let i = 0; i < sessions; i++) {
      if (rand() >= v.addToBasket) continue;
      r.baskets++;
      const value = basketValue(rand, v);
      if (rand() >= v.startCheckout) continue;
      r.checkouts++;
      if (rand() >= v.submitPayment) continue;
      r.attempts++;
      let paid = rand() < v.paymentSuccess;
      if (!paid && rand() < v.retryAfterFail) {
        r.attempts++;
        paid = rand() < v.paymentSuccess;
      }
      if (paid) {
        r.successes++;
        r.orders.push(value);
      }
    }
    return r;
  }

  function simulate(sessionsPerVersion, seed) {
    const rand = mulberry32(seed);
    return { A: simulateVariant(VARIANTS.A, sessionsPerVersion, rand), B: simulateVariant(VARIANTS.B, sessionsPerVersion, rand) };
  }

  // The metric definitions the dashboard uses.
  function metrics(r) {
    const paid = r.orders.length;
    return {
      conversion: paid / r.sessions,                      // paid orders per session
      basketDropOut: r.baskets ? 1 - paid / r.baskets : 0, // baskets that never became a paid order
      aov: paid ? r.orders.reduce((s, v) => s + v, 0) / paid : 0, // average paid order, fees included
      paymentSuccess: r.attempts ? r.successes / r.attempts : 0,  // successful attempts per attempt
    };
  }

  const api = { VARIANTS, FEES, mulberry32, simulate, metrics };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sim = api;
})(this);
