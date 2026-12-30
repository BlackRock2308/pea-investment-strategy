// Moteur d'allocation DCA — fonctions pures, sans dépendance UI.
//
// Principe : chaque mois, tout le cash disponible (versement + reliquat) part
// vers l'ETF le plus en retard sur sa cible, en parts entières, en respectant
// le montant minimum par ordre. Le rééquilibrage se fait par les flux, jamais
// par la vente.

const round2 = (n) => Math.round(n * 100) / 100;

export function positionValue(p) {
  return (p.shares || 0) * (p.price || 0);
}

export function portfolioValue(positions) {
  return positions.reduce((s, p) => s + positionValue(p), 0);
}

/** Poids réel de chaque ligne (en %), sur la seule valeur des titres. */
export function computeWeights(positions) {
  const total = portfolioValue(positions);
  return positions.map((p) => ({
    id: p.id,
    value: positionValue(p),
    weightPct: total > 0 ? (positionValue(p) / total) * 100 : 0,
    targetPct: p.targetPct,
    deviationPct: total > 0 ? (positionValue(p) / total) * 100 - p.targetPct : 0,
  }));
}

/**
 * Écart en euros de chaque ligne par rapport à sa cible, une fois le cash
 * disponible investi. Un écart positif = ligne sous-pondérée (à acheter).
 */
export function computeGaps(positions, cash = 0) {
  const totalAfter = portfolioValue(positions) + Math.max(0, cash);
  return positions
    .map((p) => ({
      id: p.id,
      price: p.price,
      gap: (p.targetPct / 100) * totalAfter - positionValue(p),
    }))
    .sort((a, b) => b.gap - a.gap);
}

function buildOrder(candidate, budget, feeFor) {
  if (!candidate || !(candidate.price > 0)) return null;
  let shares = Math.floor(budget / candidate.price);
  // Les frais sortent du même budget : on retire des parts tant que ça dépasse.
  while (shares > 0 && shares * candidate.price + feeFor(shares * candidate.price, candidate.id) > budget + 1e-9) {
    shares -= 1;
  }
  if (shares <= 0) return null;
  const amount = round2(shares * candidate.price);
  return { id: candidate.id, shares, price: candidate.price, amount, fee: round2(feeFor(amount, candidate.id)) };
}

/**
 * Propose le ou les ordres du mois.
 *
 * @param positions  [{ id, shares, price, targetPct }]
 * @param cash       cash disponible (versement du mois + reliquat)
 * @param constraints { minOrder, feeFor(amount, etfId), maxOrders, splitAbove }
 *   splitAbove : budget à partir duquel on répartit sur deux lignes (sinon une seule)
 * @returns { orders, spent, fees, cashAfter, skipped, reason }
 */
export function planMonthlyPurchase(positions, cash, constraints = {}) {
  const minOrder = constraints.minOrder ?? 0;
  const feeFor = constraints.feeFor ?? (() => 0);
  const maxOrders = constraints.maxOrders ?? 2;
  const splitAbove = constraints.splitAbove ?? 2 * minOrder;
  const available = Math.max(0, cash);

  const empty = (reason) => ({ orders: [], spent: 0, fees: 0, cashAfter: round2(available), skipped: true, reason });

  const gaps = computeGaps(positions, available).filter((g) => g.price > 0);
  if (gaps.length === 0) return empty('Aucun cours disponible');
  if (available < minOrder) return empty(`Cash inférieur au minimum d'ordre (${minOrder} €) — reporté au mois suivant`);

  const orders = [];
  const [first, second] = gaps;

  // Deux ordres seulement si le budget le justifie (splitAbove) ET que la
  // deuxième ligne est réellement en retard d'au moins un ordre minimum.
  const canSplit = maxOrders >= 2 && second && minOrder > 0
    && available >= Math.max(splitAbove, 2 * minOrder) && second.gap >= minOrder && first.gap > 0;

  if (canSplit) {
    const totalGap = first.gap + second.gap;
    let secondBudget = Math.max(minOrder, available * (second.gap / totalGap));
    secondBudget = Math.min(secondBudget, available - minOrder);
    // Arrondi supérieur en parts pour que le 2e ordre atteigne le minimum.
    const secondShares = Math.ceil(minOrder / second.price);
    const o2 = buildOrder(second, Math.max(secondBudget, secondShares * second.price + feeFor(secondShares * second.price, second.id)), feeFor);
    const o1 = o2 ? buildOrder(first, available - o2.amount - o2.fee, feeFor) : null;
    if (o1 && o2 && o1.amount >= minOrder && o2.amount >= minOrder) {
      orders.push(o1, o2);
    }
  }

  if (orders.length === 0) {
    const o = buildOrder(first, available, feeFor);
    if (!o || o.amount < minOrder) {
      return empty(`Ordre possible inférieur au minimum (${minOrder} €) — reporté au mois suivant`);
    }
    orders.push(o);
  }

  const spent = round2(orders.reduce((s, o) => s + o.amount, 0));
  const fees = round2(orders.reduce((s, o) => s + o.fee, 0));
  return { orders, spent, fees, cashAfter: round2(available - spent - fees), skipped: false, reason: null };
}

/** Applique des ordres à des positions (nouveau tableau, PRU recalculé). */
export function applyOrders(positions, orders) {
  return positions.map((p) => {
    const mine = orders.filter((o) => o.id === p.id);
    if (mine.length === 0) return p;
    const addShares = mine.reduce((s, o) => s + o.shares, 0);
    const addCost = mine.reduce((s, o) => s + o.amount + (o.fee || 0), 0);
    const shares = (p.shares || 0) + addShares;
    const prevCost = (p.shares || 0) * (p.costBasis || 0);
    return { ...p, shares, costBasis: shares > 0 ? (prevCost + addCost) / shares : 0 };
  });
}

/**
 * Feuille de route : simule N mois de DCA à cours constants.
 * Les cours réels bougeront — c'est un plan indicatif, recalculé chaque mois.
 */
export function buildRoadmap({ positions, cash = 0, monthly, months, constraints }) {
  let current = positions.map((p) => ({ ...p }));
  let carry = cash;
  const rows = [];
  for (let m = 0; m < months; m++) {
    const available = round2(carry + monthly);
    const plan = planMonthlyPurchase(current, available, constraints);
    current = applyOrders(current, plan.orders);
    carry = plan.cashAfter;
    rows.push({
      index: m,
      contribution: monthly,
      available,
      orders: plan.orders,
      spent: plan.spent,
      fees: plan.fees,
      cashAfter: plan.cashAfter,
      skipped: plan.skipped,
      reason: plan.reason,
      weights: computeWeights(current),
      securitiesValue: round2(portfolioValue(current)),
    });
  }
  return { rows, finalPositions: current, finalCash: carry };
}

/** Nombre de versements nécessaires pour atteindre un objectif de capital investi. */
export function contributionsToGoal(invested, monthly, goal) {
  if (invested >= goal) return 0;
  if (!(monthly > 0)) return null;
  return Math.ceil((goal - invested) / monthly - 1e-9);
}

/**
 * Projection de la valeur de marché, mois par mois. Hypothétique : seuls les
 * versements sont certains, le rendement ne l'est pas.
 */
export function projectMarketValue(startValue, monthly, months, annualRatePct) {
  const r = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;
  const out = [];
  let value = startValue;
  for (let m = 1; m <= months; m++) {
    value = value * (1 + r) + monthly;
    out.push(value);
  }
  return out;
}

/** Exposition géographique "en transparence" à partir des poids par ETF. */
export function lookThroughExposure(weights, exposureByEtf) {
  const acc = {};
  for (const w of weights) {
    const exposure = exposureByEtf[w.id] || {};
    for (const [region, share] of Object.entries(exposure)) {
      acc[region] = (acc[region] || 0) + (w.weightPct * share) / 100;
    }
  }
  return Object.entries(acc)
    .map(([region, pct]) => ({ region, pct }))
    .sort((a, b) => b.pct - a.pct);
}
