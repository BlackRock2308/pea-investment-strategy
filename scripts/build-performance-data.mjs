// Construit src/data/performance2026.js à partir des exports BoursoBank
// « performance portefeuille vs indice » placés dans data/performance/.
//
//   node scripts/build-performance-data.mjs
//
// Traitements appliqués (et signalés dans l'application) :
//  1. Base 100 à la clôture du 31/12/2025 → performance de l'année civile 2026.
//  2. Journée du 27/11/2026 : l'export indique +4,157 % alors que la valorisation
//     ne progresse que de 1,19 % (lendemain de Thanksgiving). On retient la
//     variation de valorisation. Résultat : +15,76 %, identique à « Ma performance
//     2026 » affichée par BoursoBank. Sans correction l'export donne +19,12 %.
//  3. Versements : écart entre la variation de valorisation et la performance du
//     jour, quand il dépasse 100 €. Montants estimés, arrondis à 50 €.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'data', 'performance');
const FILES = {
  cac: 'performance_postfolio_vs_cac.csv',
  cacGR: 'performance_postfolio_vs_cac_gross_return.csv',
  sx5e: 'performance_postfolio_vs_eurostoxx50.csv',
  ndx: 'performance_postfolio_vs_nasdaq100.csv',
  dji: 'performance_postfolio_vs_dowjones.csv',
};
const BASE_DATE = '2025-12-31';
const ANOMALY_DATE = '2026-11-27';
const TOTAL_DEPOSITED = 4820; // relevé BoursoBank du 30/12/2026

const pct = (s) => (s === '' || s == null ? null : Number(s.replace('%', '')));
const parse = (file) => readFileSync(join(SRC, file), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1)
  .map((line) => line.split(',').map((c) => c.replace(/^"|"$/g, '')));
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

const tables = Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, parse(f)]));
const base = tables.cac;

// Contrôle : les colonnes portefeuille doivent être identiques dans les 5 fichiers.
for (const [k, t] of Object.entries(tables)) {
  if (t.length !== base.length || t.some((r, i) => r.slice(0, 4).join() !== base[i].slice(0, 4).join())) {
    throw new Error(`Colonnes portefeuille différentes dans ${FILES[k]}`);
  }
}

// --- Portefeuille : performance corrigée, base 31/12/2025 ------------------
let idx = 1; let prevV = null; let rawIdx = 1;
const flows = [];
const rows = [];
for (const r of base) {
  const date = r[0]; const v = Number(r[1]); let day = pct(r[2]) / 100;
  rawIdx *= 1 + day;
  if (prevV != null) {
    if (date === ANOMALY_DATE) day = v / prevV - 1;
    else {
      const flow = v - prevV * (1 + day);
      if (Math.abs(flow) > 100) flows.push({ date, amount: Math.round(flow / 50) * 50 });
    }
  }
  if (date > BASE_DATE) idx *= 1 + day;
  prevV = v;
  if (date >= BASE_DATE) rows.push({ d: date, v: round(v), pf: date === BASE_DATE ? 0 : round((idx - 1) * 100, 3), day: date === BASE_DATE ? 0 : round(day * 100, 3) });
}

// --- Indices : colonne cumulée de l'export, rebasée au 31/12/2025 ----------
for (const [k, t] of Object.entries(tables)) {
  const byDate = Object.fromEntries(t.map((r) => [r[0], pct(r[5])]));
  const baseCum = byDate[BASE_DATE];
  let last = 0;
  for (const row of rows) {
    const c = byDate[row.d];
    if (c != null) last = round(((1 + c / 100) / (1 + baseCum / 100) - 1) * 100, 3);
    row[k] = last; // jours fériés américains : dernière valeur connue
  }
}

// --- Versements cumulés -----------------------------------------------------
const flows2026 = flows.filter((f) => f.date > BASE_DATE);
const depositedBefore2026 = TOTAL_DEPOSITED - flows2026.reduce((s, f) => s + f.amount, 0);
let cum = depositedBefore2026;
const flowByDate = Object.fromEntries(flows2026.map((f) => [f.date, f.amount]));
for (const row of rows) { cum += flowByDate[row.d] || 0; row.dep = cum; }

// --- Statistiques -----------------------------------------------------------
let peak = 1; let level = 1; let maxDD = 0; let ddDate = null; let peakDate = BASE_DATE; let ddPeakDate = null;
for (const row of rows) {
  level = 1 + row.pf / 100;
  if (level > peak) { peak = level; peakDate = row.d; }
  const dd = level / peak - 1;
  if (dd < maxDD) { maxDD = dd; ddDate = row.d; ddPeakDate = peakDate; }
}
const days = rows.slice(1);
const best = days.reduce((a, b) => (b.day > a.day ? b : a));
const worst = days.reduce((a, b) => (b.day < a.day ? b : a));
const monthly = [];
let prevLevel = 1;
for (const m of [...new Set(days.map((r) => r.d.slice(0, 7)))]) {
  const lastRow = days.filter((r) => r.d.startsWith(m)).at(-1);
  const lvl = 1 + lastRow.pf / 100;
  monthly.push({ month: m, pct: round((lvl / prevLevel - 1) * 100, 2), deposit: flows2026.filter((f) => f.date.startsWith(m)).reduce((s, f) => s + f.amount, 0) });
  prevLevel = lvl;
}
const last = rows.at(-1);

const meta = {
  source: 'BoursoBank — exports « performance portefeuille vs indice »',
  from: BASE_DATE, to: last.d,
  final: { pf: last.pf, cac: last.cac, cacGR: last.cacGR, sx5e: last.sx5e, ndx: last.ndx, dji: last.dji },
  rawExportFinalPct: round((rawIdx - 1) * 100, 3),
  anomalyDate: ANOMALY_DATE,
  startValue: rows[0].v, endValue: last.v,
  depositedBefore2026, deposited2026: flows2026.reduce((s, f) => s + f.amount, 0),
  maxDrawdownPct: round(maxDD * 100, 2), maxDrawdownDate: ddDate, maxDrawdownPeakDate: ddPeakDate,
  bestDay: { date: best.d, pct: best.day }, worstDay: { date: worst.d, pct: worst.day },
};

const out = `// FICHIER GÉNÉRÉ — ne pas modifier à la main.
// Source : data/performance/*.csv · script : scripts/build-performance-data.mjs
// d = date · v = valorisation (€) · pf = performance cumulée du portefeuille (%)
// day = performance du jour (%) · dep = versements cumulés estimés (€)
// cac, cacGR, sx5e, ndx, dji = performance cumulée des indices (%), base 31/12/2025.

export const PERF_META = ${JSON.stringify(meta, null, 2)};

export const DEPOSITS_2026 = ${JSON.stringify(flows2026)};

export const MONTHLY_2026 = ${JSON.stringify(monthly)};

export const PERF_SERIES = [
${rows.map((r) => '  ' + JSON.stringify(r)).join(',\n')},
];
`;
writeFileSync(join(root, 'src', 'data', 'performance2026.js'), out);
console.log(JSON.stringify(meta, null, 1));
console.log('versements', JSON.stringify(flows2026));
console.log('mensuel', JSON.stringify(monthly));
