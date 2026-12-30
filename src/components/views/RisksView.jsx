import { COLORS, colorWithAlpha } from '../../theme/colors';
import { risques } from '../../data/risks';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import { BEHAVIOUR_RULES } from '../../data/strategy2027';
import Card from '../ui/Card';
import SectionTitle from '../ui/SectionTitle';
import Badge from '../ui/Badge';

const investmentRules = [
  ...BEHAVIOUR_RULES.map((text) => ({ text, active: true })),
  { text: 'ETF uniquement, capitalisants, à frais annuels ≤ 0,30 %. Pas d\'actions individuelles.', active: true },
  { text: "Zéro produit à effet de levier, pas d'options, pas de structurés.", active: true },
  { text: 'Vente pour rééquilibrer : seulement au-delà de ± 10 points d\'écart.', active: false, note: 'Actif à partir de 20 000 €' },
];

const circuitBreakers = [
  {
    seuil: '−20 %',
    color: COLORS.rust,
    desc: "Baisse du marché : ne rien vendre, ne rien changer. Le versement du mois part comme prévu — il achète simplement plus de parts.",
  },
  {
    seuil: '+25 %',
    color: COLORS.forest,
    desc: "Hausse sur 12 mois : ne pas confondre chance et compétence. Pas de versement exceptionnel, pas de nouvel ETF.",
  },
  {
    seuil: '30 jours',
    color: COLORS.sand,
    desc: 'Envie de vendre ou de changer de stratégie : délai obligatoire entre la décision et l\'exécution.',
  },
  {
    seuil: '1 fois/an',
    color: COLORS.plum,
    desc: 'Décembre : relecture de la stratégie, vérification des frais BoursoBank et du statut PEA des ETF synthétiques.',
  },
];

const phases = [
  { label: 'Étape 1', titre: 'Reprise', range: '→ 10 000 € versés', desc: 'Retrouver le rythme : un versement et un ordre par mois. Trois ETF, cible 55 / 30 / 15.', color: COLORS.navy },
  { label: 'Étape 2', titre: 'Consolidation', range: '10k – 20k €', desc: 'Même méthode. Revue annuelle : ETF monde unique, Japon, ETF émergents moins cher.', color: COLORS.sand },
  { label: 'Étape 3', titre: 'Structuration', range: '20k – 80k €', desc: 'Rééquilibrage par vente autorisé au-delà de ± 10 points. Après le 27/11/2029, retraits partiels possibles.', color: COLORS.forest },
  { label: 'Étape 4', titre: 'Long terme', range: '80k €+', desc: 'Capitalisation jusqu\'au plafond de 150 000 € de versements.', color: COLORS.plum },
];

export default function RisksView() {
  const { totalDeposited } = useTotalDeposited();
  const currentPhaseIdx = totalDeposited < 10000 ? 0 : totalDeposited < 20000 ? 1 : totalDeposited < 80000 ? 2 : 3;

  return (
    <div className="space-y-8 sm:space-y-12">
      <SectionTitle
        eyebrow="Risques & IPS"
        title="Risques & Investment Policy Statement"
        subtitle="Risques identifiés fin 2026 pour la stratégie 2027, et règles écrites à l'avance pour ne pas décider sous le coup de l'émotion."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-px" style={{ backgroundColor: COLORS.border }}>
        {risques.map((r, i) => {
          const Icon = r.icon;
          return (
            <div key={i} className="p-4 sm:p-6" style={{ backgroundColor: COLORS.paper }}>
              <div className="flex items-start gap-3 sm:gap-4">
                <div
                  className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: colorWithAlpha(r.color, 0.08) }}
                >
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: r.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2 sm:gap-3 mb-2">
                    <h3 className="text-base sm:text-lg font-normal font-serif" style={{ color: COLORS.ink }}>
                      {r.titre}
                    </h3>
                    <Badge color={r.color}>{r.niveau}</Badge>
                  </div>
                  <p className="text-xs sm:text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.6 }}>
                    {r.desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Card padding="p-5 sm:p-10">
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="w-1 h-8" style={{ backgroundColor: COLORS.sand }} />
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] font-medium" style={{ color: COLORS.sand }}>
              Document contractuel personnel
            </div>
            <h3 className="text-xl sm:text-2xl font-normal font-serif" style={{ color: COLORS.ink }}>
              Investment Policy Statement
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12">
          <div>
            <h4
              className="text-sm uppercase tracking-[0.15em] font-medium mb-4 pb-2 border-b border-border"
              style={{ color: COLORS.navy }}
            >
              Règles d'investissement
            </h4>
            <ol className="space-y-3 text-sm" style={{ color: COLORS.ink, lineHeight: 1.6 }}>
              {investmentRules.map((r, i) => (
                <li key={i} className="flex gap-3" style={{ opacity: r.active ? 1 : 0.5 }}>
                  <span className="tabular-nums font-medium flex-shrink-0" style={{ color: COLORS.sand }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <span>{r.text}</span>
                    {r.note && (
                      <span className="block text-[10px] uppercase tracking-wider mt-0.5 font-medium" style={{ color: COLORS.inkLight }}>
                        {r.note}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h4
              className="text-sm uppercase tracking-[0.15em] font-medium mb-4 pb-2 border-b border-border"
              style={{ color: COLORS.navy }}
            >
              Circuit-breakers psychologiques
            </h4>
            <div className="space-y-3 sm:space-y-4">
              {circuitBreakers.map((b, i) => (
                <div key={i} className="flex gap-3 sm:gap-4 p-3 sm:p-4 border-l-4" style={{ borderColor: b.color, backgroundColor: COLORS.cream }}>
                  <div className="text-xl sm:text-2xl font-light tabular-nums flex-shrink-0 font-serif" style={{ color: b.color }}>
                    {b.seuil}
                  </div>
                  <div className="text-xs sm:text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.5 }}>
                    {b.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-border">
          <h4 className="text-sm uppercase tracking-[0.15em] font-medium mb-4 sm:mb-6" style={{ color: COLORS.navy }}>
            Étapes du capital versé
          </h4>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-0">
            {phases.map((p, i) => {
              const isActive = i === currentPhaseIdx;
              return (
                <div
                  key={i}
                  className="relative p-4 sm:p-5 border-b lg:border-b-0 lg:border-r last:border-0 border-border"
                  style={{ backgroundColor: isActive ? colorWithAlpha(p.color, 0.04) : 'transparent' }}
                >
                  <div className="absolute top-0 left-0 w-full h-0.5" style={{ backgroundColor: p.color }} />
                  {isActive && (
                    <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: p.color }} />
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="text-[10px] uppercase tracking-[0.2em] font-medium" style={{ color: p.color }}>
                      {p.label}
                    </div>
                    {isActive && <Badge color={p.color}>Actuelle</Badge>}
                  </div>
                  <div className="text-lg sm:text-xl font-normal mb-1 font-serif" style={{ color: COLORS.ink }}>
                    {p.titre}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider font-medium mb-2" style={{ color: COLORS.inkLight }}>
                    {p.range}
                  </div>
                  <div className="text-xs" style={{ color: COLORS.inkMid, lineHeight: 1.5 }}>
                    {p.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
