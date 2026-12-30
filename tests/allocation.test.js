import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWeights, computeGaps, planMonthlyPurchase, applyOrders, buildRoadmap,
  contributionsToGoal, projectMarketValue, lookThroughExposure, portfolioValue,
} from '../src/utils/allocation.js';

// Instantané courtier du 30/12/2026, cibles 2027.
const snapshot = () => [
  { id: 'sp500', shares: 96, price: 35.29, costBasis: 30.68, targetPct: 55 },
  { id: 'stoxx600', shares: 60, price: 21.9, costBasis: 20.47, targetPct: 30 },
  { id: 'emerging', shares: 21, price: 33.69, costBasis: 30.06, targetPct: 15 },
];
const constraints = { minOrder: 200, feeFor: () => 0, maxOrders: 2 };

test('weights sum to 100 and match the broker snapshot', () => {
  const w = computeWeights(snapshot());
  assert.ok(Math.abs(w.reduce((s, x) => s + x.weightPct, 0) - 100) < 1e-9);
  assert.equal(w[0].weightPct.toFixed(1), '62.6');
  assert.equal(w[1].weightPct.toFixed(1), '24.3');
  assert.equal(w[2].weightPct.toFixed(1), '13.1');
});

test('gaps sum to the cash to invest and rank the most underweight first', () => {
  const gaps = computeGaps(snapshot(), 315.03);
  assert.ok(Math.abs(gaps.reduce((s, g) => s + g.gap, 0) - 315.03) < 1e-6);
  assert.equal(gaps[0].id, 'stoxx600');
});

test('monthly purchase buys whole shares of the most underweight ETF', () => {
  const plan = planMonthlyPurchase(snapshot(), 315.03, constraints);
  assert.equal(plan.skipped, false);
  assert.equal(plan.orders.length, 1);
  assert.equal(plan.orders[0].id, 'stoxx600');
  assert.equal(plan.orders[0].shares, 14); // 14 × 21,90 = 306,60
  assert.ok(Number.isInteger(plan.orders[0].shares));
  assert.ok(plan.orders[0].amount >= 200);
  assert.equal(plan.cashAfter, 8.43);
});

test('never spends more than the cash available, fees included', () => {
  const plan = planMonthlyPurchase(snapshot(), 315.03, { ...constraints, feeFor: () => 1.99 });
  assert.ok(plan.spent + plan.fees <= 315.03 + 1e-9);
  assert.ok(plan.cashAfter >= 0);
});

test('below the minimum order nothing is bought and cash is carried', () => {
  const plan = planMonthlyPurchase(snapshot(), 150, constraints);
  assert.equal(plan.skipped, true);
  assert.deepEqual(plan.orders, []);
  assert.equal(plan.cashAfter, 150);
});

test('two orders only when both reach the minimum', () => {
  const plan = planMonthlyPurchase(snapshot(), 465.03, constraints);
  assert.ok(plan.orders.length >= 1 && plan.orders.length <= 2);
  for (const o of plan.orders) assert.ok(o.amount >= 200);
  assert.ok(plan.spent <= 465.03);
});

test('applyOrders updates shares and weighted average cost', () => {
  const after = applyOrders(snapshot(), [{ id: 'emerging', shares: 9, price: 33.69, amount: 303.21, fee: 0 }]);
  const em = after.find((p) => p.id === 'emerging');
  assert.equal(em.shares, 30);
  assert.equal(em.costBasis.toFixed(2), ((21 * 30.06 + 303.21) / 30).toFixed(2));
  assert.equal(after.find((p) => p.id === 'sp500').shares, 96);
});

test('roadmap conserves cash and converges towards the targets', () => {
  const start = snapshot();
  const { rows, finalPositions, finalCash } = buildRoadmap({ positions: start, cash: 15.03, monthly: 300, months: 12, constraints });
  assert.equal(rows.length, 12);
  const spent = rows.reduce((s, r) => s + r.spent + r.fees, 0);
  assert.ok(Math.abs(15.03 + 12 * 300 - spent - finalCash) < 0.01);
  assert.ok(Math.abs(portfolioValue(finalPositions) - (portfolioValue(start) + spent)) < 0.01);
  const before = Math.max(...computeWeights(start).map((w) => Math.abs(w.deviationPct)));
  const after = Math.max(...computeWeights(finalPositions).map((w) => Math.abs(w.deviationPct)));
  assert.ok(after < before);
  assert.ok(after < 2, `écart max final ${after}`);
  for (const r of rows) for (const o of r.orders) assert.ok(o.amount >= 200);
});

test('contributions needed to reach 10 000 € invested', () => {
  assert.equal(contributionsToGoal(4820, 300, 10000), 18);
  assert.equal(contributionsToGoal(4820, 200, 10000), 26);
  assert.equal(contributionsToGoal(4820, 450, 10000), 12);
  assert.equal(contributionsToGoal(10000, 300, 10000), 0);
  assert.equal(contributionsToGoal(4820, 0, 10000), null);
});

test('market value projection at 0 % equals start plus contributions', () => {
  const v = projectMarketValue(5425.05, 300, 12, 0);
  assert.ok(Math.abs(v[11] - (5425.05 + 3600)) < 1e-6);
  assert.ok(projectMarketValue(5425.05, 300, 12, 6)[11] > v[11]);
});

test('look-through exposure sums to 100', () => {
  const exp = lookThroughExposure(
    [{ id: 'a', weightPct: 60 }, { id: 'b', weightPct: 40 }],
    { a: { US: 100 }, b: { Europe: 70, UK: 30 } },
  );
  assert.ok(Math.abs(exp.reduce((s, e) => s + e.pct, 0) - 100) < 1e-9);
  assert.equal(exp[0].region, 'US');
});

// --- Contraintes réelles BoursoBank -------------------------------------
import { brokerageFee, ORDER_CONSTRAINTS } from '../src/data/broker.js';

test('brokerage: Amundi is free, BNP capped at 0.5 %, flat 1.99 € from 398 €', () => {
  assert.equal(brokerageFee(300, 'emerging'), 0);
  assert.equal(brokerageFee(300, 'sp500'), 1.5);
  assert.equal(brokerageFee(100, 'stoxx600'), 0.5);
  assert.equal(brokerageFee(450, 'sp500'), 1.99);
  assert.equal(brokerageFee(1000, 'sp500'), 5);
  assert.equal(brokerageFee(0, 'sp500'), 0);
});

test('with real constraints: one line under 400 €, fees deducted from the budget', () => {
  const plan = planMonthlyPurchase(snapshot(), 315.03, ORDER_CONSTRAINTS);
  assert.equal(plan.orders.length, 1);
  const withFee = planMonthlyPurchase(
    snapshot(), 315.03, ORDER_CONSTRAINTS,
  );
  assert.equal(withFee.orders[0].id, 'stoxx600');
  assert.equal(withFee.orders[0].shares, 14);
  assert.equal(withFee.orders[0].fee, 1.53);
  assert.equal(withFee.cashAfter, 6.9);
  assert.ok(withFee.spent + withFee.fees <= 315.03);
});

test('with real constraints: two lines at 450 €, each at least 100 €', () => {
  const plan = planMonthlyPurchase(snapshot(), 465.03, ORDER_CONSTRAINTS);
  assert.equal(plan.orders.length, 2);
  for (const o of plan.orders) assert.ok(o.amount >= 100);
  assert.ok(plan.cashAfter >= 0);
});
