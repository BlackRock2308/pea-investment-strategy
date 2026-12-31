// Contraintes BoursoBank — brochure tarifaire « applicable au 18 novembre 2026 ».
// À revérifier une fois par an (le minimum d'ordre a changé deux fois en 2026).

export const BROKER = {
  name: 'BoursoBank',
  tariff: 'Découverte',
  minOrder: 100,          // montant minimum par ordre d'achat sur PEA
  peaFeeCapPct: 0.5,      // plafond légal des frais de courtage en ligne sur PEA
  flatFee: 1.99,          // Découverte : 1,99 € jusqu'à 500 €
  flatFeeUpTo: 500,
  pctAbove: 0.6,          // puis 0,60 %
  zeroFeeIssuers: ['Amundi'], // Boursomarkets : 0 € à l'achat (ventes payantes)
  fractionalShares: false,
  socialChargesPct: 18.6, // prélèvements sociaux sur les gains depuis le 01/01/2026
  fiveYearDate: '2029-11-27',
};

// ETF dont l'achat est sans frais de courtage (partenaire Boursomarkets).
const ZERO_FEE_ETF_IDS = new Set(['emerging']);

/** Frais de courtage d'un ordre d'achat sur le PEA, tarif Découverte. */
export function brokerageFee(amount, etfId) {
  if (!(amount > 0) || ZERO_FEE_ETF_IDS.has(etfId)) return 0;
  const scale = amount <= BROKER.flatFeeUpTo ? BROKER.flatFee : (amount * BROKER.pctAbove) / 100;
  const cap = (amount * BROKER.peaFeeCapPct) / 100;
  return Math.round(Math.min(scale, cap) * 100) / 100;
}

// Règles d'exécution du moteur d'allocation.
export const ORDER_CONSTRAINTS = {
  minOrder: BROKER.minOrder,
  feeFor: brokerageFee,
  maxOrders: 2,
  splitAbove: 400, // une seule ligne par mois sous 400 € ; deux au-delà
};
