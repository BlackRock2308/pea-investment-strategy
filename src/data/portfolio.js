import { COLORS } from '../theme/colors';

// ---------------------------------------------------------------------------
// Instantané courtier — source : captures d'écran BoursoBank du 30/12/2026.
// C'est le point de départ constaté de la stratégie 2027. Ne pas modifier :
// les opérations 2027 s'ajoutent via le journal (useInvestmentLog).
// ---------------------------------------------------------------------------
export const BROKER_SNAPSHOT = {
  date: '2026-12-30',
  source: 'BoursoBank — captures d\'écran du 30/12/2026',
  accountOpened: '2024-11-27',
  tariff: 'Découverte',
  totalDeposited: 4820.0,
  cash: 15.03,
  securitiesValue: 5410.02,
  totalValue: 5425.05,
  unrealizedPL: 605.05,
  unrealizedPLPct: 12.59,
  performance2026Pct: 15.76, // calculée par BoursoBank
  positions: [
    { id: 'sp500', shares: 96, costBasis: 30.68, price: 35.29, value: 3388.23, lastMove: '2026-07-03' },
    { id: 'stoxx600', shares: 60, costBasis: 20.47, price: 21.9, value: 1314.3, lastMove: '2026-07-30' },
    { id: 'emerging', shares: 21, costBasis: 30.06, price: 33.69, value: 707.49, lastMove: '2026-03-30' },
  ],
};

// Allocation cible 2027 : 55 % USA / 30 % Europe / 15 % émergents.
// (Stratégie 2026 archivée : 52 / 22 / 13 + 13 % d'actions à dividendes.)
export const ETF_HOLDINGS = [
  {
    id: 'sp500', isin: 'FR0011550185', ticker: 'ESE.PA', symbol: 'ESE', boursoCode: '1rTESE',
    label: 'BNP Easy S&P 500', shortLabel: 'S&P 500',
    shares: 96, costBasis: 30.68, targetPct: 55, color: COLORS.chart1,
    role: 'core', region: 'États-Unis',
  },
  {
    id: 'stoxx600', isin: 'FR0011550193', ticker: 'ETZ.PA', symbol: 'ETZ', boursoCode: '1rTETZ',
    label: 'BNP Easy Stoxx 600', shortLabel: 'Europe 600',
    shares: 60, costBasis: 20.47, targetPct: 30, color: COLORS.chart2,
    role: 'core', region: 'Europe',
  },
  {
    id: 'emerging', isin: 'FR0013412020', ticker: 'PAEEM.PA', symbol: 'PAEEM', boursoCode: '1rTPAEEM',
    label: 'Amundi PEA Emerging', shortLabel: 'Émergents',
    shares: 21, costBasis: 30.06, targetPct: 15, color: COLORS.chart3,
    role: 'complement', region: 'Marchés émergents',
  },
];

export const portfolioTarget = [
  { id: 'sp500',    name: 'ESE (S&P 500)', value: 55, color: COLORS.chart1, desc: 'Cœur — grandes capitalisations US' },
  { id: 'stoxx600', name: 'ETZ (Stoxx 600)', value: 30, color: COLORS.chart2, desc: 'Cœur — Europe, ancrage en euros' },
  { id: 'emerging', name: 'PAEEM (émergents)', value: 15, color: COLORS.chart3, desc: 'Complément — Asie & émergents' },
];

// Tolérance autour de la cible avant d'agir autrement que par les flux.
export const REBALANCE_BAND_PCT = 5;

export const TOTAL_DEPOSITED_DEFAULT = BROKER_SNAPSHOT.totalDeposited;
export const CASH_DEFAULT = BROKER_SNAPSHOT.cash;

// Objectif principal 2027-2028 : capital VERSÉ (pas la valeur de marché).
export const INVESTED_GOAL = 10000;

// Paliers historiques — conservés pour le simulateur long terme.
export const PHASE_1_THRESHOLD = 20000;
export const PHASE_2_THRESHOLD = 80000;
export const PEA_CEILING = 150000;
