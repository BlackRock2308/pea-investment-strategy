// Historique constaté du PEA. Rien ici n'est une projection.
//
// Sources :
//  - 'git'    : valeurs enregistrées dans l'application à la date du commit
//  - 'broker' : relevé BoursoBank (captures d'écran)
// Les champs absents (null) n'ont pas pu être établis — ils ne sont pas estimés.

export const PORTFOLIO_SNAPSHOTS = [
  { date: '2026-05-05', source: 'git', totalDeposited: 3731, shares: { sp500: 77, stoxx600: 36, emerging: 21 }, cash: null },
  { date: '2026-05-29', source: 'git', totalDeposited: 4120, shares: { sp500: 84, stoxx600: 46, emerging: 21 }, cash: null },
  { date: '2026-07-06', source: 'git', totalDeposited: 4520, shares: { sp500: 96, stoxx600: 46, emerging: 21 }, cash: 15.99 },
  { date: '2026-12-30', source: 'broker', totalDeposited: 4820, shares: { sp500: 96, stoxx600: 60, emerging: 21 }, cash: 15.03, securitiesValue: 5410.02 },
];

// Versements 2026, mois par mois — estimés à partir des valorisations quotidiennes
// de l'export BoursoBank (voir scripts/build-performance-data.mjs), arrondis à 50 €.
// Avant 2026 : 620 € versés depuis l'ouverture du PEA (27/11/2024).
export { MONTHLY_2026 as CONTRIBUTIONS_2026, DEPOSITS_2026 } from './performance2026';

export const DEPOSITED_BEFORE_2026 = 620;
export const LAST_PURCHASE_DATE = '2026-07-30';
