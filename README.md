# Tondra Pizza: checkout A/B test

A clickable concept of a pizza ordering app with two checkout versions, and a dashboard that shows how I'd judge which one wins.

**Live demo:** https://pragyapanda.github.io/pizza-checkout-prototype/

## Start here

A guest orders pizza on their phone in Amsterdam. In today's checkout (Version A) the basket shows the subtotal only, they must create an account, and the card form comes first. Delivery and service fees appear at the very last step, so the total jumps by almost €4 just before paying.

Version B changes three things at once: fees are shown from the menu, guest checkout is the default, and iDEAL, Apple Pay and Google Pay come before the card form. The question is whether that turns more visits into paid orders without lowering the average order.

### What to look for in 2 minutes

1. Order a pizza in **Version A** and notice the fee warning at checkout. Then do the same in **Version B**.
2. Watch the **Events tracked** panel. Those four events are what the dashboard counts.
3. Open **Test results**. Switch the sample from 7,000 to 2,000 visits per version and watch the verdict change from "Ship B" to "No clear winner yet".

![Version B checkout in a phone frame, with iDEAL, Apple Pay and Google Pay buttons first and the same total the guest saw on the menu](docs/screenshots/checkout-version-b.png)

## At a glance

| | |
|---|---|
| Status | Concept prototype. One static page, simulated data, no backend. |
| Brand | Tondra Pizza is invented. Prices, rates and results are made up. |
| Tools | Built with Claude Code. Plain HTML, CSS and JavaScript. The statistics are in `stats.js` and covered by tests. |

## Hypothesis

If guests see the full price early, skip the account wall and pay with the method they already use, more visits end in a paid order.

| | Metric | Definition | Target |
|---|---|---|---|
| Primary | Conversion | Paid orders ÷ visits | At least +2 points |
| Diagnostic | Basket drop out | Baskets with no paid order ÷ baskets | Lower |
| Guardrail | AOV | Revenue ÷ paid orders, fees included | Not significantly lower |
| Guardrail | Payment success | Successful attempts ÷ attempts | Not significantly lower |

**Decision rule, written before the test:** ship B if conversion is higher with p < 0.05 and neither guardrail is significantly worse. The sample size is fixed up front: a 2 point lift on a 20% baseline at 80% power needs 6,510 visits per version, rounded up to 7,000. No stopping early because it looks good.

## Key decisions and tradeoffs

All numbers below come from the simulation's assumed rates (top of `sim.js`), not from a real restaurant.

**1. Conversion per visit, not per checkout, as the primary metric.** Showing fees on the menu costs B a little at the top: 44% of visits create a basket against 45% for A, and 68% of baskets reach checkout against 70%. Measured from checkout onwards, B looks like a huge win: 78% of checkouts end in a paid order against 64%, a gap of 14 points. Measured per visit, the early loss is counted and the real gain is about 3 points (20.2% to 23.3%). I'd report the 3, because that's what the business actually gets.

**2. AOV as a guardrail, not a goal.** Guests don't see saved favourites, so the simulation assumes extras drop from 38% of orders to 36%. That's worth only about €0.07 per order on a €24.70 average, which is why the dashboard shows no significant AOV difference. The guardrail is there for the case where the drop is bigger. A 3 point conversion gain is about 15% more orders, so AOV would have to fall by more than about €3.30 per order (to below €21.40) before B makes less money per visit than A.

**3. Three changes in one test.** This tells us whether the new checkout wins, not which change did it. Testing them one at a time is slower: each change on its own might add about 1 point, and detecting a 1 point lift on a 20% baseline needs about 25,600 visits per version, against 6,510 for 2 points. At 10,000 visits a week split across two versions, that's over 5 weeks per change instead of under 2 weeks for the bundle. Ship the winning bundle first, then split it in follow up tests.

**4. iDEAL first.** In the Netherlands about 7 in 10 online payments go through iDEAL, so hiding it behind "Other methods" hides the method most guests already use. The simulation assumes payment success rises from 90% to 95%, because a bank app approval fails less often than a typed card number with a 3D Secure step.

**5. The size of the prize.** At 10,000 visits a week, +3 points is about 300 extra paid orders a week, or roughly €7,500 in weekly revenue at a €24.70 average order. That's the number I'd put next to the engineering cost when asking for the build.

## Results in the simulation

At the planned 7,000 visits per version, B converts at about 23% against 20% for A (+3.0 points, 95% CI +1.6 to +4.3, p < 0.001). Payment success rises from about 90% to 95%. AOV moves by a few cents with no significant difference. At 2,000 visits the same effect is not yet distinguishable from zero, which is why the sample size is fixed in advance.

![Test results dashboard with a "Ship Version B" verdict, four metric cards, the funnel for both versions and the metric definitions](docs/screenshots/test-results.png)

## What's faked

Everything behind the UI. No payments are taken and nothing is sent anywhere. The results are generated in the browser: each simulated visit walks the funnel (menu, basket, checkout, payment) using assumed rates for each version, listed at the top of `sim.js`. A seeded random generator makes each run repeatable. "Run the test again" picks a new seed, so you can see how much results vary between runs.

## What I'd test next

Split the three changes to learn which one carries the lift, starting with fees early. Test a "save my details" prompt after a guest pays, to win back repeat orders without the account wall. Check the result by device and by new versus returning guests before rolling out to everyone.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder. Tests: `npm test` (Node 20 or later, no install needed).
