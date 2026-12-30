// Sélection d'ETF 2027 — faits vérifiés fin décembre 2026.
// Détail et sources : PEA_INVESTMENT_STRATEGY_2027.md, section 7.

export const SELECTED_ETFS = [
  {
    id: 'sp500',
    name: 'BNP Paribas Easy S&P 500 UCITS ETF EUR C',
    symbol: 'ESE', isin: 'FR0011550185', provider: 'BNP Paribas AM',
    index: 'S&P 500 (dividendes nets réinvestis)',
    role: 'Cœur', targetPct: 55,
    ter: '0,12 – 0,14 %', replication: 'Synthétique (swap)', distribution: 'Capitalisant',
    size: '≈ 9,1 Md€', price: 35.29, perf2026: 19.9,
    brokerage: '0,5 % à l\'achat',
    why: 'Les 500 plus grandes entreprises américaines, à très bas coût. Reste la première ligne, mais ramenée de 63 % à 55 % par les flux.',
    exposure: 'États-Unis 100 % · technologie ≈ 37 % · 10 premières valeurs ≈ 37 %',
    risks: 'Concentration sur une dizaine de valeurs technologiques ; dollar (−9 % ou +9 % par an possible face à l\'euro) ; CAPE de Shiller ≈ 38.',
  },
  {
    id: 'stoxx600',
    name: 'BNP Paribas Easy STOXX Europe 600 UCITS ETF C',
    symbol: 'ETZ', isin: 'FR0011550193', provider: 'BNP Paribas AM',
    index: 'STOXX Europe 600 (dividendes nets réinvestis)',
    role: 'Cœur', targetPct: 30,
    ter: '0,18 – 0,19 %', replication: 'Synthétique (swap)', distribution: 'Capitalisant',
    size: '≈ 1,3 Md€', price: 21.9, perf2026: 13.6,
    brokerage: '0,5 % à l\'achat',
    why: '600 sociétés de 17 pays, peu de technologie, beaucoup de finance, d\'industrie et de santé : le vrai contrepoids au S&P 500, en devises européennes.',
    exposure: 'Royaume-Uni 22 % · Suisse 15 % · France 14 % · Allemagne 13 % · 10 premières valeurs ≈ 19 %',
    risks: 'Croissance européenne faible (+0,4 % au T3 2026) ; inflation zone euro 3,7 % et BCE en phase de hausse ; poids des banques.',
  },
  {
    id: 'emerging',
    name: 'Amundi PEA Emergent (MSCI Emerging) ESG Transition UCITS ETF',
    symbol: 'PAEEM', isin: 'FR0013412020', provider: 'Amundi',
    index: 'MSCI EM ex-Egypt ESG Broad CTB Select (depuis le 02/06/2025)',
    role: 'Complément', targetPct: 15,
    ter: '0,30 %', replication: 'Synthétique (swap)', distribution: 'Capitalisant',
    size: '≈ 0,98 Md€', price: 33.69, perf2026: 17.2,
    brokerage: '0 € à l\'achat (Boursomarkets)',
    why: 'Seule ligne sans aucun recouvrement avec les deux autres. Valorisation basse (PER prévisionnel ≈ 8). Plafonnée à 15 % car très concentrée.',
    exposure: 'Taïwan 26 % · Chine 21 % · Corée 19 % · Inde 14 % · technologie ≈ 38 % · TSMC ≈ 15 %',
    risks: 'Volatilité (−9 % sur les 3 derniers mois de 2026) ; dépendance aux semi-conducteurs, comme le S&P 500 ; retard de 0,5 à 0,95 point par an sur son indice.',
  },
];

// Alternatives étudiées et non retenues pour 2027.
export const ALTERNATIVES = [
  { symbol: 'DCAM / WPEA', name: 'MSCI World (Amundi / iShares)', ter: '0,20 %', verdict: 'Non retenu', reason: 'Recouvre le S&P 500 à ≈ 70 % : ajouterait une ligne sans diversifier. Pertinent seulement pour un portefeuille à ETF unique.' },
  { symbol: 'GPEA / APEA', name: 'MSCI ACWI (Amundi / iShares)', ter: '0,30 % / 0,15 %', verdict: 'À surveiller', reason: 'Le monde entier en une ligne. Lancés en juillet et décembre 2026 : trop récents et trop petits. À réévaluer en décembre 2027.' },
  { symbol: 'PSP5', name: 'Amundi PEA S&P 500', ter: '0,12 %', verdict: 'Option', reason: 'Même indice qu\'ESE, achat sans frais. Économie ≈ 8 €/an : ne justifie pas une quatrième ligne aujourd\'hui.' },
  { symbol: 'PCEU', name: 'Amundi PEA MSCI Europe', ter: '0,15 %', verdict: 'Option', reason: 'Quasi identique à ETZ, achat sans frais. Économie ≈ 8 €/an : même conclusion.' },
  { symbol: 'MPEA', name: 'iShares MSCI EM Swap PEA', ter: '0,15 %', verdict: 'À surveiller', reason: 'Moitié moins cher que PAEEM, mais 12 M€ d\'encours et pas encore négociable chez BoursoBank.' },
  { symbol: 'PUST', name: 'Amundi PEA Nasdaq-100', ter: '0,30 %', verdict: 'Écarté', reason: 'Déjà contenu dans le S&P 500. Ajouterait de la technologie américaine, le risque principal du portefeuille.' },
  { symbol: 'PTPXE', name: 'Amundi PEA Japon TOPIX', ter: '0,20 %', verdict: 'Après 10 000 €', reason: 'Le Japon (5 % du monde) manque au portefeuille. Ligne trop petite pour être utile avant 10 000 €.' },
  { symbol: 'Actions', name: 'Sanofi, TotalEnergies… (poche 2026)', ter: '—', verdict: 'Abandonné', reason: 'Jamais achetées. Déjà présentes dans ETZ. 13 % en 2–3 titres contredit la diversification.' },
];

// Performances 2026 en euros (cumul annuel au 23–24/12/2026).
export const PERF_2026 = [
  { name: 'ESE · S&P 500', value: 19.9, kind: 'etf', id: 'sp500' },
  { name: 'PAEEM · émergents', value: 17.2, kind: 'etf', id: 'emerging' },
  { name: 'Mon PEA (BoursoBank)', value: 15.76, kind: 'me' },
  { name: 'ETZ · Europe 600', value: 13.6, kind: 'etf', id: 'stoxx600' },
  { name: 'CAC 40', value: 3.03, kind: 'bench' },
];
