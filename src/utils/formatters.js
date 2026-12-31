const numberFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
});

export function fmt(n) {
  return numberFormatter.format(n);
}

export function fmtEur(n) {
  return fmt(n) + ' €';
}

const eur2Formatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Montant en euros avec centimes (cours, ordres, frais). */
export function fmtEur2(n) {
  return eur2Formatter.format(n) + ' €';
}

export function fmtPct(n, digits = 1) {
  return `${n.toFixed(digits).replace('.', ',')} %`;
}
