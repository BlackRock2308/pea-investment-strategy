import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { Layers, BarChart3, ListChecks } from 'lucide-react';
import { COLORS } from '../../theme/colors';
import { fmtEur2 } from '../../utils/formatters';
import { ETF_HOLDINGS } from '../../data/portfolio';
import { SELECTED_ETFS, ALTERNATIVES, PERF_2026 } from '../../data/etfs';
import Card from '../ui/Card';
import SectionTitle from '../ui/SectionTitle';
import Badge from '../ui/Badge';
import { useIsNarrow } from '../../hooks/useIsNarrow';

const COLOR_BY_ID = Object.fromEntries(ETF_HOLDINGS.map((e) => [e.id, e.color]));

const VERDICT_STYLE = {
  'Non retenu': { color: COLORS.inkLight },
  'Écarté': { color: COLORS.rust, bg: COLORS.negBg },
  'Abandonné': { color: COLORS.rust, bg: COLORS.negBg },
  'À surveiller': { color: COLORS.sandDark, bg: COLORS.ochreBg },
  'Option': { color: COLORS.navy, bg: COLORS.navyBg },
  'Après 10 000 €': { color: COLORS.sandDark, bg: COLORS.ochreBg },
};

function Fact({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.14em] font-semibold" style={{ color: COLORS.inkLight }}>{label}</div>
      <div className="text-sm font-semibold mt-1" style={{ color: COLORS.ink }}>{value}</div>
    </div>
  );
}

function PerfTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="px-3 py-2 rounded-xl border text-xs" style={{ backgroundColor: COLORS.paper, borderColor: COLORS.border, boxShadow: 'var(--shadow-tooltip)' }}>
      <span style={{ color: COLORS.inkMid }}>{d.name} : </span>
      <span className="tabular-nums font-semibold" style={{ color: COLORS.ink }}>+{String(d.value).replace('.', ',')} %</span>
    </div>
  );
}

export default function EtfsView() {
  const narrow = useIsNarrow();
  const perfData = PERF_2026.map((p) => ({
    ...p,
    fill: p.kind === 'etf' ? COLOR_BY_ID[p.id] : p.kind === 'me' ? COLORS.ink : COLORS.inkLight,
  }));

  return (
    <div className="space-y-7 sm:space-y-9">
      <SectionTitle
        eyebrow="Sélection ETF"
        title="Trois ETF, pas un de plus"
        subtitle="Les trois lignes actuelles ne se recouvrent presque pas et coûtent ≈ 0,17 % par an en moyenne. La revue 2027 les conserve, abandonne la poche d'actions et change les poids : 55 % États-Unis, 30 % Europe, 15 % émergents."
      />

      {/* Fiches des ETF retenus */}
      <div className="space-y-5">
        {SELECTED_ETFS.map((e) => (
          <Card key={e.id} className="relative overflow-hidden">
            <div className="absolute top-0 left-0 h-full w-1" style={{ backgroundColor: COLOR_BY_ID[e.id] }} />
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="text-xl font-extrabold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>{e.symbol}</span>
                  <Badge color={e.role === 'Cœur' ? COLORS.navy : COLORS.sandDark} bg={e.role === 'Cœur' ? COLORS.navyBg : COLORS.ochreBg}>{e.role}</Badge>
                </div>
                <div className="text-sm font-medium" style={{ color: COLORS.inkMid }}>{e.name}</div>
                <div className="text-[11px] font-mono mt-1" style={{ color: COLORS.inkLight }}>{e.isin} · {e.provider}</div>
              </div>
              <div className="flex-shrink-0 lg:text-right">
                <div className="text-4xl font-extrabold tabular-nums leading-none" style={{ color: COLORS.ink, letterSpacing: '-0.04em' }}>{e.targetPct} %</div>
                <div className="text-[11px] uppercase tracking-[0.14em] font-semibold mt-1.5" style={{ color: COLORS.inkLight }}>Cible 2027</div>
              </div>
            </div>

            <p className="text-sm mb-5" style={{ color: COLORS.ink, lineHeight: 1.65, maxWidth: '54rem' }}>{e.why}</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-4 border-t border-b" style={{ borderColor: COLORS.border }}>
              <Fact label="Frais annuels" value={e.ter} />
              <Fact label="Courtage" value={e.brokerage} />
              <Fact label="Encours" value={e.size} />
              <Fact label="Cours 30/12/26" value={fmtEur2(e.price)} />
              <Fact label="2026 en euros" value={`+${String(e.perf2026).replace('.', ',')} %`} />
              <Fact label="Structure" value={`${e.distribution}`} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5 text-xs" style={{ color: COLORS.inkMid, lineHeight: 1.6 }}>
              <div><span className="block text-[10px] uppercase tracking-[0.14em] font-semibold mb-1" style={{ color: COLORS.inkLight }}>Indice</span>{e.index} · {e.replication}</div>
              <div><span className="block text-[10px] uppercase tracking-[0.14em] font-semibold mb-1" style={{ color: COLORS.inkLight }}>Exposition</span>{e.exposure}</div>
              <div><span className="block text-[10px] uppercase tracking-[0.14em] font-semibold mb-1" style={{ color: COLORS.inkLight }}>Risques principaux</span>{e.risks}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* Rétrospective 2026 */}
      <Card>
        <div className="flex items-center gap-3 mb-2">
          <span className="icon-chip"><BarChart3 className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Rétrospective 2026, en euros</h3>
        </div>
        <p className="text-xs sm:text-sm mb-4" style={{ color: COLORS.inkLight, lineHeight: 1.6, maxWidth: '52rem' }}>
          Cumul annuel au 23–24 décembre 2026. Plus de la moitié de la hausse d'ESE vient du dollar : le S&P 500 n'a gagné
          qu'environ 8,6 % en dollars. « Mon PEA » est la performance calculée par BoursoBank.
        </p>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={perfData} layout="vertical" margin={{ left: narrow ? 0 : 10, right: 56, top: 0, bottom: 0 }}>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" horizontal={false} />
            <XAxis type="number" tickFormatter={(v) => `${v} %`} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={narrow ? 104 : 150} tick={{ fill: COLORS.inkMid, fontSize: narrow ? 10 : 11 }} tickLine={false} axisLine={false} />
            <Tooltip content={<PerfTooltip />} cursor={{ fill: 'transparent' }} />
            <Bar isAnimationActive={false} dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
              {perfData.map((d) => <Cell key={d.name} fill={d.fill} />)}
              <LabelList dataKey="value" position="right" formatter={(v) => `+${String(v).replace('.', ',')}\u00a0%`} style={{ fill: COLORS.ink, fontSize: 11, fontWeight: 600 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Alternatives */}
      <Card padding="p-0">
        <div className="px-5 sm:px-8 pt-5 sm:pt-7 pb-4 flex items-center gap-3">
          <span className="icon-chip"><ListChecks className="w-4 h-4" /></span>
          <div>
            <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Alternatives étudiées</h3>
            <p className="text-xs mt-0.5" style={{ color: COLORS.inkLight }}>Tous éligibles au PEA sauf mention contraire. Revue complète chaque mois de décembre.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: COLORS.cream }}>
                {['ETF', 'Frais', 'Décision', 'Pourquoi'].map((h, i) => (
                  <th key={h} className={`${i === 0 ? 'pl-5 sm:pl-8' : ''} text-left px-4 py-3 text-[10px] uppercase tracking-wider font-medium`} style={{ color: COLORS.inkLight }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALTERNATIVES.map((a, idx) => {
                const st = VERDICT_STYLE[a.verdict] || {};
                return (
                  <tr key={a.symbol} className="border-t align-top" style={{ borderColor: COLORS.border, backgroundColor: idx % 2 === 0 ? COLORS.paper : COLORS.rowAlt }}>
                    <td className="pl-5 sm:pl-8 px-4 py-3.5 whitespace-nowrap">
                      <div className="font-semibold" style={{ color: COLORS.ink }}>{a.symbol}</div>
                      <div className="text-[11px]" style={{ color: COLORS.inkLight }}>{a.name}</div>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums whitespace-nowrap" style={{ color: COLORS.inkMid }}>{a.ter}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><Badge color={st.color} bg={st.bg}>{a.verdict}</Badge></td>
                    <td className="px-4 pr-5 sm:pr-8 py-3.5 text-xs" style={{ color: COLORS.inkMid, lineHeight: 1.6, minWidth: '18rem' }}>{a.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-3 mb-3">
          <span className="icon-chip"><Layers className="w-4 h-4" /></span>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Recouvrement entre les lignes</h3>
        </div>
        <p className="text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.7, maxWidth: '54rem' }}>
          ESE, ETZ et PAEEM n'ont <strong style={{ color: COLORS.ink }}>aucune valeur en commun</strong> : États-Unis, Europe et pays émergents sont trois
          univers distincts. Le recouvrement est ailleurs : dans le <strong style={{ color: COLORS.ink }}>thème</strong>. Le S&P 500 (≈ 37 % de technologie)
          et les émergents (≈ 38 %, dont TSMC 15 %) dépendent tous deux du cycle des semi-conducteurs et de l'IA — c'est pourquoi les émergents
          sont plafonnés à 15 % et l'Europe, très peu exposée à la technologie, portée à 30 %.
        </p>
      </Card>
    </div>
  );
}
