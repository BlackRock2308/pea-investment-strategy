import { useMemo, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell, LabelList,
} from 'recharts';
import { LineChart as LineIcon, BarChart3, Wallet, Info } from 'lucide-react';
import { COLORS } from '../../theme/colors';
import { fmtEur } from '../../utils/formatters';
import { PERF_SERIES, PERF_META, MONTHLY_2026 } from '../../data/performance2026';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import Badge from '../ui/Badge';
import { useIsNarrow } from '../../hooks/useIsNarrow';

const MONTHS_FR = ['Janv.', 'Fév.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

// Couleur attachée à l'indice, jamais à son rang. Le portefeuille est en encre, plus épais.
const SERIES = [
  { key: 'pf', label: 'Mon PEA', color: COLORS.ink, width: 3, note: 'en euros, frais inclus' },
  { key: 'ndx', label: 'Nasdaq 100', color: COLORS.chart4, width: 1.75, note: 'en dollars' },
  { key: 'sx5e', label: 'Euro Stoxx 50', color: COLORS.chart2, width: 1.75, note: 'hors dividendes' },
  { key: 'cacGR', label: 'CAC 40 GR', color: COLORS.chart1, width: 1.75, dash: '5 4', note: 'dividendes réinvestis' },
  { key: 'dji', label: 'Dow Jones', color: COLORS.chart3, width: 1.75, note: 'en dollars' },
  { key: 'cac', label: 'CAC 40', color: COLORS.chart1, width: 1.75, note: 'hors dividendes' },
];

const pctFr = (n, d = 2) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d).replace('.', ',')} %`;
const dateFr = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(d)} ${MONTHS_FR[Number(m) - 1].toLowerCase()} ${y}`; };
const shortDate = (iso) => { const [, m, d] = iso.split('-'); return `${d}/${m}`; };

function TooltipBox({ title, children }) {
  return (
    <div className="px-4 py-3 rounded-xl border" style={{ backgroundColor: COLORS.paper, borderColor: COLORS.border, boxShadow: 'var(--shadow-tooltip)' }}>
      <div className="text-[10px] uppercase tracking-[0.15em] font-medium mb-2 pb-2 border-b" style={{ color: COLORS.inkLight, borderColor: COLORS.border }}>{title}</div>
      {children}
    </div>
  );
}

function PerfTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const sorted = [...payload].sort((a, b) => b.value - a.value);
  return (
    <TooltipBox title={dateFr(label)}>
      {sorted.map((e) => (
        <div key={e.dataKey} className="flex items-center gap-3 text-xs py-0.5">
          <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: e.color }} />
          <span style={{ color: COLORS.inkMid, fontWeight: e.dataKey === 'pf' ? 700 : 400 }}>{e.name}</span>
          <span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{pctFr(e.value)}</span>
        </div>
      ))}
    </TooltipBox>
  );
}

function ValueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <TooltipBox title={dateFr(label)}>
      <div className="flex items-center gap-3 text-xs py-0.5"><span style={{ color: COLORS.inkMid }}>Valeur du PEA</span><span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{fmtEur(Math.round(row.v))}</span></div>
      <div className="flex items-center gap-3 text-xs py-0.5"><span style={{ color: COLORS.inkMid }}>Capital versé</span><span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{fmtEur(row.dep)}</span></div>
      <div className="flex items-center gap-3 text-xs py-0.5"><span style={{ color: COLORS.inkMid }}>Écart</span><span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{row.v - row.dep >= 0 ? '+' : '−'}{fmtEur(Math.abs(Math.round(row.v - row.dep)))}</span></div>
    </TooltipBox>
  );
}

function MonthTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <TooltipBox title={`${row.label} 2026`}>
      <div className="flex items-center gap-3 text-xs py-0.5"><span style={{ color: COLORS.inkMid }}>Performance du mois</span><span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{pctFr(row.pct)}</span></div>
      <div className="flex items-center gap-3 text-xs py-0.5"><span style={{ color: COLORS.inkMid }}>Versé ce mois</span><span className="tabular-nums font-semibold ml-auto pl-4" style={{ color: COLORS.ink }}>{row.deposit ? fmtEur(row.deposit) : '—'}</span></div>
    </TooltipBox>
  );
}

export default function PerformanceView() {
  const narrow = useIsNarrow();
  const [visible, setVisible] = useState(() => new Set(SERIES.map((s) => s.key)));
  const toggle = (key) => {
    if (key === 'pf') return; // le portefeuille reste toujours affiché
    setVisible((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });
  };

  // Un repère par mois : première séance du mois.
  const monthTicks = useMemo(() => {
    const seen = new Set(); const ticks = [];
    for (const r of PERF_SERIES) { const m = r.d.slice(0, 7); if (r.d.startsWith('2026') && !seen.has(m)) { seen.add(m); ticks.push(r.d); } }
    return ticks;
  }, []);
  const tickMonth = (iso) => MONTHS_FR[Number(iso.slice(5, 7)) - 1];

  const monthly = MONTHLY_2026.map((m) => ({ ...m, label: MONTHS_FR[Number(m.month.slice(5, 7)) - 1] }));
  const f = PERF_META.final;
  const ranked = SERIES.map((s) => ({ ...s, value: f[s.key] })).sort((a, b) => b.value - a.value);
  const gain2026 = PERF_META.endValue - PERF_META.startValue - PERF_META.deposited2026;

  return (
    <div className="space-y-7 sm:space-y-9">
      <SectionTitle
        eyebrow="Performance 2026"
        title="Mon PEA face aux indices"
        subtitle={`Du ${dateFr(PERF_META.from)} au ${dateFr(PERF_META.to)}, d'après les exports BoursoBank. La performance du portefeuille neutralise les versements : elle mesure les placements, pas l'épargne.`}
      />

      {/* Chiffres clés */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card padding="p-5" hover>
          <StatBlock label="Performance 2026" value={pctFr(f.pf)} sub="Identique au chiffre BoursoBank" accent={COLORS.forest} large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Avance sur le CAC 40" value={`${pctFr(f.pf - f.cac, 1).replace(' %', '')} pts`} sub={`CAC 40 : ${pctFr(f.cac)}`} large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Pire repli de l'année" value={pctFr(PERF_META.maxDrawdownPct, 1)} sub={`Du ${shortDate(PERF_META.maxDrawdownPeakDate)} au ${shortDate(PERF_META.maxDrawdownDate)}`} accent={COLORS.rust} large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Gain en euros sur 2026" value={`+${fmtEur(Math.round(gain2026))}`} sub={`Pour ${fmtEur(PERF_META.deposited2026)} versés dans l'année`} large />
        </Card>
      </div>

      {/* Courbes cumulées */}
      <Card>
        <div className="flex items-center gap-3 mb-2">
          <span className="icon-chip"><LineIcon className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Performance cumulée</h3>
        </div>
        <p className="text-xs sm:text-sm mb-4" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
          Base 0 % à la clôture du 31/12/2025. Clique sur un indice pour le masquer ou l'afficher.
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          {ranked.map((s) => {
            const on = visible.has(s.key);
            return (
              <button
                key={s.key}
                onClick={() => toggle(s.key)}
                aria-pressed={on}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-opacity"
                style={{ borderColor: COLORS.border, backgroundColor: COLORS.paper, opacity: on ? 1 : 0.45, cursor: s.key === 'pf' ? 'default' : 'pointer' }}
                title={s.note}
              >
                <svg width="18" height="6" aria-hidden="true"><line x1="0" y1="3" x2="18" y2="3" stroke={s.color} strokeWidth={s.key === 'pf' ? 3 : 2} strokeDasharray={s.dash} /></svg>
                <span style={{ color: COLORS.ink, fontWeight: s.key === 'pf' ? 700 : 500 }}>{s.label}</span>
                <span className="tabular-nums font-semibold" style={{ color: COLORS.inkMid }}>{pctFr(s.value, 1)}</span>
              </button>
            );
          })}
        </div>

        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={PERF_SERIES} margin={{ top: 10, right: 12, left: -8, bottom: 5 }}>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="d" ticks={monthTicks} tickFormatter={tickMonth} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={{ stroke: COLORS.border }} />
            <YAxis tickFormatter={(v) => `${v} %`} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} width={48} />
            <Tooltip content={<PerfTooltip />} cursor={{ stroke: COLORS.inkLight, strokeDasharray: '3 3' }} />
            <ReferenceLine y={0} stroke={COLORS.inkLight} />
            {[...SERIES].reverse().filter((s) => visible.has(s.key)).map((s) => (
              <Line key={s.key} isAnimationActive={false} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} dot={false} activeDot={{ r: 4, stroke: 'var(--color-paper)', strokeWidth: 2 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>

        <div className="mt-5 flex gap-3 p-4 rounded-inner text-xs" style={{ backgroundColor: COLORS.cream, color: COLORS.inkMid, lineHeight: 1.65 }}>
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: COLORS.sand }} />
          <div>
            <strong style={{ color: COLORS.ink }}>Comparaison à lire avec prudence.</strong> Mon PEA est mesuré en euros, dividendes compris. Le Nasdaq 100 et le
            Dow Jones sont en dollars : en 2026 le dollar a gagné environ 10 % face à l'euro, ce qui a porté mes ETF américains et
            n'apparaît pas dans ces deux courbes. Le CAC 40 et l'Euro Stoxx 50 sont hors dividendes ; seul le « CAC 40 GR » les réinvestit.
            Mes trois ETF ne suivent aucun de ces indices — la comparaison directe est dans l'onglet Sélection ETF.
          </div>
        </div>
      </Card>

      {/* Mois par mois */}
      <Card>
        <div className="flex items-center gap-3 mb-2">
          <span className="icon-chip"><BarChart3 className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Performance du portefeuille, mois par mois</h3>
        </div>
        <p className="text-xs sm:text-sm mb-4" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
          Sept mois positifs sur douze. Mars (−5,2 %) et avril (+9,5 %) correspondent au choc pétrolier puis au cessez-le-feu ; les versements ont continué pendant la baisse.
        </p>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={monthly} margin={{ top: 18, right: narrow ? 4 : 12, left: -8, bottom: 5 }}>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(v) => `${v}\u00a0%`} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} width={narrow ? 44 : 48} />
            <Tooltip content={<MonthTooltip />} cursor={{ fill: 'transparent' }} />
            <ReferenceLine y={0} stroke={COLORS.inkLight} />
            <Bar isAnimationActive={false} dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={34}>
              {monthly.map((m) => <Cell key={m.month} fill={m.pct >= 0 ? COLORS.forest : COLORS.rust} />)}
              <LabelList dataKey="pct" position="top" formatter={(v) => (narrow && Math.abs(v) < 1 ? '' : `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}`)} style={{ fill: COLORS.inkMid, fontSize: narrow ? 9 : 10, fontWeight: 600 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Valeur vs versements */}
      <Card>
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <span className="icon-chip"><Wallet className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Valeur du PEA et capital versé</h3>
          <Badge color={COLORS.inkLight}>versements estimés</Badge>
        </div>
        <p className="text-xs sm:text-sm mb-4" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
          De {fmtEur(Math.round(PERF_META.startValue))} à {fmtEur(Math.round(PERF_META.endValue))} : l'essentiel vient des {fmtEur(PERF_META.deposited2026)} versés
          entre janvier et juillet, dont 1 500 € le 9 janvier. Aucun versement d'août à décembre.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs mb-3" style={{ color: COLORS.inkMid }}>
          <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLORS.navyLight }} /> Valeur du PEA (titres + espèces)</span>
          <span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={COLORS.sand} strokeWidth="2" strokeDasharray="5 4" /></svg> Capital versé cumulé</span>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={PERF_SERIES} margin={{ top: 10, right: 12, left: -8, bottom: 5 }}>
            <defs>
              <linearGradient id="perfValueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.navyLight} stopOpacity={0.25} />
                <stop offset="100%" stopColor={COLORS.navyLight} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="d" ticks={monthTicks} tickFormatter={tickMonth} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={{ stroke: COLORS.border }} />
            <YAxis ticks={[0, 2000, 4000, 6000]} domain={[0, 6000]} tickFormatter={(v) => `${v / 1000}k`} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} width={48} />
            <Tooltip content={<ValueTooltip />} cursor={{ stroke: COLORS.inkLight, strokeDasharray: '3 3' }} />
            <Area isAnimationActive={false} type="monotone" dataKey="v" name="Valeur du PEA" stroke={COLORS.navyLight} strokeWidth={2} fill="url(#perfValueGradient)" />
            <Line isAnimationActive={false} type="stepAfter" dataKey="dep" name="Capital versé" stroke={COLORS.sand} strokeWidth={2} strokeDasharray="5 4" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      {/* Note sur les données */}
      <Card>
        <div className="flex items-center gap-3 mb-3">
          <span className="icon-chip"><Info className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>D'où viennent ces chiffres</h3>
        </div>
        <ul className="space-y-2 text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.65, maxWidth: '56rem' }}>
          <li><strong style={{ color: COLORS.ink }}>Source.</strong> Cinq exports BoursoBank « performance portefeuille vs indice » ({PERF_SERIES.length} séances), conservés dans le dossier <code>data/performance</code> du projet.</li>
          <li><strong style={{ color: COLORS.ink }}>Une journée corrigée.</strong> Le {dateFr(PERF_META.anomalyDate)}, l'export indique +4,157 % alors que la valeur du portefeuille ne progresse que de 1,19 %.
            La variation de valeur a été retenue. Sans cette correction, l'export donne {pctFr(PERF_META.rawExportFinalPct)} sur l'année ; avec, {pctFr(f.pf)} — exactement le chiffre affiché par BoursoBank.</li>
          <li><strong style={{ color: COLORS.ink }}>Versements.</strong> Non fournis par l'export : déduits des sauts de valorisation, arrondis à 50 €. Total 2026 : {fmtEur(PERF_META.deposited2026)}, soit {fmtEur(PERF_META.depositedBefore2026)} versés avant 2026.</li>
          <li><strong style={{ color: COLORS.ink }}>Indices.</strong> Colonne cumulée de l'export, ramenée à une base au 31/12/2025. Les jours fériés américains reprennent la dernière valeur connue.</li>
        </ul>
      </Card>
    </div>
  );
}
