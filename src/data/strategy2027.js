// Stratégie PEA 2027 — paramètres du plan. Document de référence :
// PEA_INVESTMENT_STRATEGY_2027.md à la racine du projet.

export const PLAN_YEAR = 2027;
export const PLAN_START = '2027-01'; // premier versement : fin janvier 2027
export const BASE_MONTHLY = 300;

const MONTHS_FR = ['Janv.', 'Fév.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

/** 'YYYY-MM' + n mois → 'YYYY-MM' */
export function addMonthsKey(key, n) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthKeyLabel(key, withYear = true) {
  const [y, m] = key.split('-').map(Number);
  return withYear ? `${MONTHS_FR[m - 1]} ${y}` : MONTHS_FR[m - 1];
}

export function currentMonthKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export const PLAN_MONTHS = Array.from({ length: 12 }, (_, i) => addMonthsKey(PLAN_START, i));

// Trois rythmes de versement. Seuls les versements sont certains.
export const SCENARIOS = [
  { id: 'prudent', label: 'Prudent', monthly: 200, desc: 'Si le budget reste serré' },
  { id: 'base', label: 'Base', monthly: 300, desc: 'Reprise du rythme historique' },
  { id: 'accelere', label: 'Accéléré', monthly: 450, desc: '10 000 € versés dès fin 2027' },
];

// Hypothèses de rendement annuel pour les projections de VALEUR (hypothétiques).
export const RETURN_ASSUMPTIONS = [
  { id: 'bear', label: 'Défavorable', rate: -10 },
  { id: 'flat', label: 'Marché plat', rate: 0 },
  { id: 'mid', label: 'Modéré', rate: 5 },
  { id: 'good', label: 'Favorable', rate: 8 },
];

// Exposition géographique de chaque ETF (en % de l'ETF), arrondie.
// Sources : S&P 500 ; composition d'ETZ au 30/11/2026 (justETF) ;
// indice de PAEEM au 23/12/2026 (Amundi).
export const GEO_EXPOSURE = {
  sp500: { 'États-Unis': 100 },
  stoxx600: { 'Royaume-Uni': 22, 'Suisse': 15, 'France': 14, 'Allemagne': 13, 'Autres Europe': 36 },
  emerging: { 'Taïwan': 26, 'Chine': 21, 'Corée du Sud': 19, 'Inde': 14, 'Autres émergents': 20 },
};

// Regroupement pour la lecture « grandes zones ».
export const REGION_GROUP = {
  'États-Unis': 'États-Unis',
  'Royaume-Uni': 'Europe', 'Suisse': 'Europe', 'France': 'Europe', 'Allemagne': 'Europe', 'Autres Europe': 'Europe',
  'Taïwan': 'Émergents', 'Chine': 'Émergents', 'Corée du Sud': 'Émergents', 'Inde': 'Émergents', 'Autres émergents': 'Émergents',
};

// Repère : poids dans l'indice mondial MSCI ACWI au 30/11/2026 (arrondi).
// Le Japon, le Canada et le Pacifique (~10 %) ne sont pas couverts par le PEA actuel.
export const WORLD_MARKET_WEIGHTS = [
  { zone: 'États-Unis', pct: 65 },
  { zone: 'Europe', pct: 14 },
  { zone: 'Émergents', pct: 11 },
  { zone: 'Japon, Canada, Pacifique', pct: 10 },
];

export const MONTHLY_RULES = [
  'Verser le montant du mois dès réception du salaire, puis passer l\'ordre entre le 25 et la fin du mois.',
  'Une seule ligne par mois : l\'ETF le plus en retard sur sa cible reçoit tout le cash disponible.',
  'Parts entières uniquement. Le reliquat reste en espèces et s\'ajoute au mois suivant.',
  'Jamais d\'ordre sous 100 € (minimum BoursoBank). Sous ce seuil, on reporte.',
  'À partir de 400 € disponibles, répartir sur les deux lignes les plus en retard.',
  'Frais : 0 € sur PAEEM (Amundi), 0,5 % sur ESE et ETZ — environ 1,50 € pour 300 €.',
  'Ordre à cours limité, pendant les heures de marché (9 h – 17 h 30), jamais « au marché » à l\'ouverture.',
];

export const REBALANCING_RULES = [
  'Rééquilibrage par les flux uniquement : on n\'achète que ce qui est en retard, on ne vend rien.',
  'Bande de tolérance : ± 5 points autour de chaque cible. À l\'intérieur, on ne fait rien de plus.',
  'Si une ligne sort de la bande deux trimestres de suite malgré les flux, les versements vont à 100 % sur les lignes en retard jusqu\'au retour dans la bande.',
  'Vente pour rééquilibrer : seulement au-delà de ± 10 points et une fois le portefeuille supérieur à 20 000 €.',
  'Revue de l\'allocation cible une fois par an, en décembre. Jamais en réaction à l\'actualité.',
];

export const BEHAVIOUR_RULES = [
  'Marché en baisse de 20 % ou plus : le versement continue, au même montant, à la même date.',
  'Aucune vente avant le 27/11/2029 (5 ans du PEA) : un retrait avant cette date clôture le plan.',
  'Mois difficile : verser moins (100 € minimum) plutôt que rien. Un mois sauté n\'est pas rattrapé à tout prix.',
  'Pas de nouvel ETF sans revue annuelle écrite. Trois lignes suffisent jusqu\'à 10 000 €.',
  'Consultation du portefeuille : une fois par mois, le jour de l\'ordre.',
];
