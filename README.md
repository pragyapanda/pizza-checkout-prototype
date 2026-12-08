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

**1. I measure conversion per visit, not per checkout.** Showing fees on the menu may lose a few guests early. If I only counted from checkout onwards, Version B would look better than it really is. Counting per visit includes that early loss, so the gain is about 3 points (20.2% to 23.3%), not the 14 points it looks like from checkout (64% to 78%).

**2. AOV is a guardrail, not the goal.** Guest checkout means fewer saved favourites and fewer extras. A checkout that converts better but makes every order smaller could still lose money, so I check that AOV does not drop before shipping. In the simulation fewer extras cost about €0.07 on a €24.70 order, while B brings about 15% more orders. AOV would have to fall below €21.40 before B makes less money per visit.

**3. I test three changes at once.** This first test answers one question: is the new checkout better? It does not tell me which change did the work. That is fine for a first decision. One change alone might add only 1 point, and proving that needs about 25,600 visits per version, against 6,510 for the 2 point lift I plan for. At 10,000 visits a week, that is over 5 weeks per change instead of under 2 weeks for the bundle. If B wins, I split the changes in follow up tests, starting with showing fees early.

**4. iDEAL comes first.** In the Netherlands most online payments go through iDEAL. Hiding it behind "Other methods" would hide the way most guests already pay. The simulation assumes payment success rises from 90% to 95%, because approving in a bank app fails less often than typing a card number.

**5. The size of the prize.** At 10,000 visits a week, +3 points is about 300 extra paid orders, roughly €7,500 a week at a €24.70 average order. That is the number I would put next to the build cost.

All numbers in this section come from the simulation's assumed rates (top of `sim.js`), not from a real restaurant.

## Results in the simulation

At the planned 7,000 visits per version, B converts at about 23% against 20% for A (+3.0 points, 95% CI +1.6 to +4.3, p < 0.001). Payment success rises from about 90% to 95%. AOV moves by a few cents with no significant difference. At 2,000 visits the same effect is not yet distinguishable from zero, which is why the sample size is fixed in advance.

![Test results dashboard with a "Ship Version B" verdict, four metric cards, the funnel for both versions and the metric definitions](docs/screenshots/test-results.png)

## What's faked

Everything behind the UI. No payments are taken and nothing is sent anywhere. The results are generated in the browser: each simulated visit walks the funnel (menu, basket, checkout, payment) using assumed rates for each version, listed at the top of `sim.js`. A seeded random generator makes each run repeatable. "Run the test again" picks a new seed, so you can see how much results vary between runs.

## What I'd test next

Split the three changes to learn which one carries the lift, starting with fees early. Test a "save my details" prompt after a guest pays, to win back repeat orders without the account wall. Check the result by device and by new versus returning guests before rolling out to everyone.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder. Tests: `npm test` (Node 20 or later, no install needed).
