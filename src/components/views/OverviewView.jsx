import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { PieChart as PieIcon, Target, TrendingUp, Wallet, Layers, Globe, Scale } from 'lucide-react';
import { COLORS } from '../../theme/colors';
import { fmtEur } from '../../utils/formatters';
import { portfolioTarget, INVESTED_GOAL, REBALANCE_BAND_PCT, BROKER_SNAPSHOT } from '../../data/portfolio';
import { GEO_EXPOSURE, REGION_GROUP, WORLD_MARKET_WEIGHTS, BASE_MONTHLY } from '../../data/strategy2027';
import { lookThroughExposure } from '../../utils/allocation';
import usePortfolio from '../../hooks/usePortfolio';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import useCashBalance from '../../hooks/useCashBalance';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import Badge from '../ui/Badge';
import HeroCard from '../ui/HeroCard';
import DeltaPill from '../ui/DeltaPill';
import CustomTooltip from '../ui/CustomTooltip';

const ZONE_COLOR = { 'États-Unis': COLORS.chart1, 'Europe': COLORS.chart2, 'Émergents': COLORS.chart3 };

function ChartHeader({ icon: Icon, title, badge }) {
  return (
    <div className="flex items-center gap-3 mb-6 flex-wrap">
      <span className="icon-chip"><Icon className="w-4 h-4" /></span>
      <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>{title}</h3>
      {badge}
    </div>
  );
}

export default function OverviewView() {
  const { totalDeposited } = useTotalDeposited();
  const { cashBalance } = useCashBalance();
  const { holdings, totals } = usePortfolio();

  const currentValue = totals.totalValue;
  const totalPEA = currentValue + cashBalance;
  const unrealizedPL = totals.totalUnrealizedPL;
  const unrealizedPLPct = totals.totalUnrealizedPLPct;
  const hasLive = currentValue > 0;
  const hasPL = totals.totalInvested > 0 && hasLive;
  const plPositive = unrealizedPL >= 0;

  const goalPct = Math.min((totalDeposited / INVESTED_GOAL) * 100, 100);
  const remaining = Math.max(0, INVESTED_GOAL - totalDeposited);

  // Hors cours en direct, on retombe sur le relevé courtier pour les poids.
  const weights = holdings.map((h) => {
    if (hasLive) return { id: h.id, weightPct: h.weightPct, value: h.currentValue };
    const snap = BROKER_SNAPSHOT.positions.find((p) => p.id === h.id);
    return { id: h.id, weightPct: (snap.value / BROKER_SNAPSHOT.securitiesValue) * 100, value: snap.value };
  });
  const weightOf = (id) => weights.find((w) => w.id === id)?.weightPct ?? 0;

  const donutData = holdings.map((h) => ({ name: h.label, value: weights.find((w) => w.id === h.id).value, pct: Number(weightOf(h.id).toFixed(1)), color: h.color }));

  const exposure = lookThroughExposure(weights, GEO_EXPOSURE);
  const zones = Object.entries(
    exposure.reduce((acc, e) => { const z = REGION_GROUP[e.region]; acc[z] = (acc[z] || 0) + e.pct; return acc; }, {}),
  ).map(([zone, pct]) => ({ zone, pct })).sort((a, b) => b.pct - a.pct);
  const topCountries = exposure.slice(0, 8);
  const maxCountry = Math.max(...topCountries.map((c) => c.pct), 1);

  return (
    <div className="space-y-7 sm:space-y-9">
      <SectionTitle
        eyebrow="Vue d'ensemble"
        title="Portefeuille & stratégie 2027"
        subtitle="Trois ETF, une règle : chaque mois, le versement va vers la ligne la plus en retard sur sa cible. Objectif : 10 000 € versés."
      />

      {/* Hero — patrimoine + objectif */}
      <HeroCard
        eyebrow="Valeur totale du PEA"
        value={hasLive ? fmtEur(Math.round(totalPEA)) : fmtEur(Math.round(BROKER_SNAPSHOT.totalValue))}
        sub={hasLive
          ? `Titres ${fmtEur(Math.round(currentValue))} · Espèces ${fmtEur(Math.round(cashBalance))}`
          : 'Relevé BoursoBank du 30/12/2026 · cours en direct indisponibles'}
        badge={hasPL ? <DeltaPill positive={plPositive} size="lg">{plPositive ? '+' : ''}{unrealizedPLPct.toFixed(2)} %</DeltaPill> : null}
      >
        <div className="w-full lg:w-80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-[0.18em] font-semibold" style={{ color: COLORS.heroInkDim }}>
              Objectif 10 000 € versés
            </span>
            <span className="text-sm font-bold tabular-nums" style={{ color: COLORS.sandLight }}>
              {goalPct.toFixed(1).replace('.', ',')} %
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full relative overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <div className="absolute left-0 top-0 h-full rounded-full" style={{ width: `${goalPct}%`, background: `linear-gradient(90deg, ${COLORS.sandDark}, ${COLORS.sandLight})` }} />
          </div>
          <div className="mt-3 text-xs" style={{ color: COLORS.heroInkDim }}>
            {fmtEur(Math.round(totalDeposited))} versés · reste {fmtEur(Math.round(remaining))} · plan {BASE_MONTHLY} €/mois
          </div>
        </div>
      </HeroCard>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card padding="p-5" hover>
          <StatBlock label="Capital versé" icon={Wallet} value={fmtEur(Math.round(totalDeposited))} sub="Cumul des versements" large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Évaluation titres" icon={Layers} value={hasLive ? fmtEur(Math.round(currentValue)) : '—'} sub={`${holdings.length} ETF capitalisants`} large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock
            label="Plus-value latente" icon={TrendingUp}
            value={hasPL ? `${plPositive ? '+' : ''}${fmtEur(Math.round(unrealizedPL))}` : '—'}
            sub={hasPL ? `${plPositive ? '+' : ''}${unrealizedPLPct.toFixed(2)} % sur le prix de revient` : null}
            accent={hasPL ? (plPositive ? COLORS.forest : COLORS.rust) : COLORS.ink}
            large
          />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Solde espèces" icon={Wallet} value={fmtEur(Math.round(cashBalance))} sub="Reliquat, investi au prochain ordre" large />
        </Card>
      </div>

      {/* Où est l'argent + alignement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <Card>
          <ChartHeader icon={PieIcon} title="Où est investi mon argent" />
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie isAnimationActive={false} data={donutData} dataKey="pct" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={52} paddingAngle={3} cornerRadius={5} label={({ pct }) => `${Math.round(pct)}%`} labelLine={false}>
                {donutData.map((e, i) => <Cell key={i} fill={e.color} stroke="var(--color-paper)" strokeWidth={2} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-5 space-y-1">
            {donutData.map((p) => (
              <div key={p.name} className="flex items-center justify-between text-sm py-2 border-b last:border-0" style={{ borderColor: COLORS.border }}>
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                  <span className="truncate font-medium" style={{ color: COLORS.ink }}>{p.name}</span>
                </div>
                <span className="tabular-nums flex-shrink-0 ml-2" style={{ color: COLORS.inkMid }}>
                  <strong style={{ color: COLORS.ink }}>{fmtEur(Math.round(p.value))}</strong> · {p.pct.toFixed(1).replace('.', ',')} %
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <ChartHeader icon={Scale} title="Alignement sur la cible 2027" badge={<Badge color={COLORS.inkLight}>bande ± {REBALANCE_BAND_PCT} pts</Badge>} />
          <div className="space-y-6">
            {portfolioTarget.map((t) => {
              const actual = weightOf(t.id);
              const delta = actual - t.value;
              const inBand = Math.abs(delta) <= REBALANCE_BAND_PCT;
              const scale = 80; // axe 0 → 80 %
              return (
                <div key={t.id}>
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-semibold text-sm" style={{ color: COLORS.ink }}>
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: t.color }} />
                        {t.name}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: COLORS.inkLight }}>{t.desc}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="tabular-nums text-sm font-bold" style={{ color: COLORS.ink }}>
                        {actual.toFixed(1).replace('.', ',')} % <span className="font-normal" style={{ color: COLORS.inkLight }}>/ {t.value} %</span>
                      </div>
                      <div className="text-[11px] tabular-nums font-semibold" style={{ color: inBand ? COLORS.forest : COLORS.sandDark }}>
                        {inBand ? '✓ dans la bande' : delta > 0 ? `▲ +${delta.toFixed(1).replace('.', ',')} pts` : `▼ ${delta.toFixed(1).replace('.', ',')} pts`}
                      </div>
                    </div>
                  </div>
                  <div className="relative h-3 rounded-full" style={{ backgroundColor: COLORS.border }}>
                    {/* bande de tolérance */}
                    <div className="absolute top-0 h-full rounded-full" style={{ left: `${((t.value - REBALANCE_BAND_PCT) / scale) * 100}%`, width: `${((2 * REBALANCE_BAND_PCT) / scale) * 100}%`, backgroundColor: COLORS.creamDark }} />
                    <div className="absolute left-0 top-0 h-full rounded-full" style={{ width: `${Math.min(actual / scale, 1) * 100}%`, backgroundColor: t.color }} />
                    {/* repère cible */}
                    <div className="absolute -top-1 h-5 w-0.5" style={{ left: `${(t.value / scale) * 100}%`, backgroundColor: COLORS.ink }} title={`Cible ${t.value} %`} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-xs" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
            Barre : poids actuel. Trait vertical : cible. Zone claire : tolérance. Les écarts se corrigent par les versements, sans vente.
          </p>
        </Card>
      </div>

      {/* Diversification géographique */}
      <Card>
        <ChartHeader icon={Globe} title="Diversification géographique" badge={<Badge color={COLORS.inkLight}>en transparence</Badge>} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] font-semibold mb-4" style={{ color: COLORS.inkLight }}>
              Mon PEA face au marché mondial
            </div>
            <div className="space-y-4">
              {WORLD_MARKET_WEIGHTS.map((w) => {
                const mine = zones.find((z) => z.zone === w.zone)?.pct ?? 0;
                return (
                  <div key={w.zone}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium" style={{ color: COLORS.ink }}>{w.zone}</span>
                      <span className="tabular-nums text-xs" style={{ color: COLORS.inkMid }}>
                        <strong style={{ color: COLORS.ink }}>{Math.round(mine)} %</strong> · monde {w.pct} %
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 rounded-full" style={{ backgroundColor: COLORS.border }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.min(mine, 100)}%`, backgroundColor: ZONE_COLOR[w.zone] || COLORS.inkLight }} />
                      </div>
                      <div className="h-1.5 rounded-full" style={{ backgroundColor: COLORS.border }}>
                        <div className="h-full rounded-full" style={{ width: `${w.pct}%`, backgroundColor: COLORS.inkLight }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
              Barre épaisse : mon PEA. Barre fine grise : indice mondial MSCI ACWI (30/11/2026). Le Japon, le Canada et le
              Pacifique ne sont pas couverts — écart assumé jusqu'à 10 000 €.
            </p>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] font-semibold mb-4" style={{ color: COLORS.inkLight }}>
              Principaux pays
            </div>
            <div className="space-y-2.5">
              {topCountries.map((c) => (
                <div key={c.region} className="flex items-center gap-3 text-sm">
                  <span className="w-32 flex-shrink-0 truncate" style={{ color: COLORS.inkMid }}>{c.region}</span>
                  <div className="flex-1 h-2.5 rounded-full" style={{ backgroundColor: COLORS.border }}>
                    <div className="h-full rounded-full" style={{ width: `${(c.pct / maxCountry) * 100}%`, backgroundColor: ZONE_COLOR[REGION_GROUP[c.region]] }} />
                  </div>
                  <span className="w-14 text-right tabular-nums font-semibold whitespace-nowrap" style={{ color: COLORS.ink }}>{c.pct.toFixed(1).replace('.', ',')} %</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Cap */}
      <Card>
        <ChartHeader icon={Target} title="Le cap" />
        <p className="text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.7, maxWidth: '52rem' }}>
          Reprise des versements <strong style={{ color: COLORS.ink }}>fin janvier 2027</strong>, {BASE_MONTHLY} € par mois.
          À ce rythme, les 10 000 € versés sont atteints en <strong style={{ color: COLORS.ink }}>juin 2028</strong> ;
          à 450 € par mois, dès <strong style={{ color: COLORS.ink }}>décembre 2027</strong>. L'allocation glisse de
          63 / 24 / 13 vers <strong style={{ color: COLORS.ink }}>55 / 30 / 15</strong> uniquement par les achats — aucune vente.
          Le détail mois par mois est dans l'onglet Plan DCA.
        </p>
      </Card>
    </div>
  );
}
