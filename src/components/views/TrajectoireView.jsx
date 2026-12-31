import { useState, useMemo } from 'react';
import {
  ComposedChart, LineChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Cell,
} from 'recharts';
import { Target, TrendingUp, Calendar, Wallet, AlertTriangle } from 'lucide-react';
import { COLORS, colorWithAlpha } from '../../theme/colors';
import { fmtEur, fmt } from '../../utils/formatters';
import { INVESTED_GOAL, BROKER_SNAPSHOT } from '../../data/portfolio';
import { CONTRIBUTIONS_2026 } from '../../data/history';
import {
  PLAN_MONTHS, PLAN_START, SCENARIOS, RETURN_ASSUMPTIONS, BASE_MONTHLY,
  addMonthsKey, monthKeyLabel, currentMonthKey,
} from '../../data/strategy2027';
import { contributionsToGoal, projectMarketValue } from '../../utils/allocation';
import usePortfolio from '../../hooks/usePortfolio';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import useCashBalance from '../../hooks/useCashBalance';
import useInvestmentLog from '../../hooks/useInvestmentLog';
import { useIsNarrow } from '../../hooks/useIsNarrow';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import Slider from '../ui/Slider';
import Badge from '../ui/Badge';
import CustomTooltip from '../ui/CustomTooltip';

const SCENARIO_STYLE = {
  prudent: { color: COLORS.inkLight, width: 2, dash: '5 4' },
  base: { color: COLORS.navyLight, width: 3, dash: undefined },
  accelere: { color: COLORS.sand, width: 2, dash: undefined },
};

function CardHeader({ icon: Icon, title, badge, sub }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="icon-chip"><Icon className="w-4 h-4" /></span>
        <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>{title}</h3>
        {badge}
      </div>
      {sub && <p className="text-xs sm:text-sm mt-2" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>{sub}</p>}
    </div>
  );
}

export default function TrajectoireView() {
  const narrow = useIsNarrow();
  const { totalDeposited } = useTotalDeposited();
  const { cashBalance } = useCashBalance();
  const { totals } = usePortfolio();
  const { entries } = useInvestmentLog();
  const [monthly, setMonthly] = useState(BASE_MONTHLY);

  const remaining = Math.max(0, INVESTED_GOAL - totalDeposited);
  const progressPct = Math.min((totalDeposited / INVESTED_GOAL) * 100, 100);
  const reached = totalDeposited >= INVESTED_GOAL;

  // Prochain mois de versement : jamais avant janvier 2027, jamais un mois déjà saisi.
  const nowKey = currentMonthKey();
  const doneMonths = useMemo(() => new Set(entries.filter((e) => (e.deposit || 0) > 0).map((e) => e.month)), [entries]);
  const nextKey = useMemo(() => {
    let k = nowKey > PLAN_START ? nowKey : PLAN_START;
    while (doneMonths.has(k)) k = addMonthsKey(k, 1);
    return k;
  }, [nowKey, doneMonths]);

  const reachDate = (m) => {
    const n = contributionsToGoal(totalDeposited, m, INVESTED_GOAL);
    if (n === 0) return { n: 0, label: 'Atteint' };
    if (n == null) return { n: null, label: '—' };
    return { n, key: addMonthsKey(nextKey, n - 1), label: monthKeyLabel(addMonthsKey(nextKey, n - 1)) };
  };

  const custom = reachDate(monthly);

  const scenarioRows = useMemo(() => {
    const list = SCENARIOS.map((s) => ({ ...s }));
    if (!list.some((s) => s.monthly === monthly)) list.push({ id: 'custom', label: 'Personnalisé', monthly, desc: 'Montant du curseur' });
    return list.sort((a, b) => a.monthly - b.monthly).map((s) => {
      const r = reachDate(s.monthly);
      const monthsLeft2027 = PLAN_MONTHS.filter((k) => k >= nextKey).length;
      return { ...s, reach: r, end2027: totalDeposited + monthsLeft2027 * s.monthly, isActive: s.monthly === monthly };
    });
  }, [monthly, totalDeposited, nextKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Capital versé cumulé par scénario (certain si les versements sont faits).
  const horizon = 27;
  const pathData = useMemo(() => {
    const rows = [{ key: addMonthsKey(nextKey, -1), label: 'Départ', prudent: totalDeposited, base: totalDeposited, accelere: totalDeposited }];
    for (let i = 0; i < horizon; i++) {
      const key = addMonthsKey(nextKey, i);
      const row = { key, label: monthKeyLabel(key) };
      for (const s of SCENARIOS) row[s.id] = Math.min(totalDeposited + (i + 1) * s.monthly, INVESTED_GOAL + 600);
      rows.push(row);
    }
    return rows;
  }, [totalDeposited, nextKey]);

  // Versements mensuels : historique 2026 + réalisé 2027, face au plan.
  const monthlyData = useMemo(() => {
    const actualByMonth = {};
    for (const e of entries) actualByMonth[e.month] = (actualByMonth[e.month] || 0) + (e.deposit || 0);
    const hist = CONTRIBUTIONS_2026.map((c) => ({ key: c.month, label: `${monthKeyLabel(c.month, false)} 26`, verse: c.deposit, plan: null, year: 2026 }));
    const plan = PLAN_MONTHS.map((k) => ({
      key: k, label: `${monthKeyLabel(k, false)} 27`, plan: monthly, year: 2027,
      verse: actualByMonth[k] ?? (k <= nowKey ? 0 : null),
    }));
    return [...hist, ...plan];
  }, [entries, monthly, nowKey]);

  // Valeur de marché : projection hypothétique à fin 2027.
  const liveValue = totals.totalValue > 0 ? totals.totalValue + cashBalance : BROKER_SNAPSHOT.totalValue;
  const monthsLeft2027 = PLAN_MONTHS.filter((k) => k >= nextKey).length;
  const investedEnd2027 = totalDeposited + monthsLeft2027 * monthly;
  const valueRows = RETURN_ASSUMPTIONS.map((a) => {
    const series = monthsLeft2027 > 0 ? projectMarketValue(liveValue, monthly, monthsLeft2027, a.rate) : [liveValue];
    const value = series[series.length - 1];
    return { ...a, value, gain: value - investedEnd2027 };
  });
  const maxValue = Math.max(...valueRows.map((v) => v.value), investedEnd2027);

  const graduations = [0, 2500, 5000, 7500, 10000];

  return (
    <div className="space-y-7 sm:space-y-9">
      <SectionTitle
        eyebrow="Objectif 10 000 €"
        title="Trajectoire vers 10 000 € versés"
        subtitle="L'objectif porte sur le capital que tu verses — pas sur la valeur de marché, qui fluctue. La date d'arrivée dépend donc uniquement du montant mensuel, pas de la Bourse."
      />

      {/* 1. Compteur */}
      <Card className="relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: COLORS.sand }} />
        <CardHeader icon={Target} title="Capital versé" badge={<Badge color={reached ? COLORS.forest : COLORS.sandDark} bg={reached ? COLORS.posBg : COLORS.ochreBg}>{reached ? 'Atteint' : 'En cours'}</Badge>} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8 mb-7">
          <StatBlock label="Déjà versé" icon={Wallet} value={fmtEur(Math.round(totalDeposited))} sub="Cumul des versements" large />
          <StatBlock label="Reste à verser" value={fmtEur(Math.round(remaining))} sub={`Objectif ${fmtEur(INVESTED_GOAL)}`} accent={COLORS.sandDark} large />
          <StatBlock label="Progression" value={`${progressPct.toFixed(1).replace('.', ',')} %`} sub={`${fmt(Math.round(totalDeposited))} / ${fmt(INVESTED_GOAL)} €`} large />
          <StatBlock label="Arrivée estimée" icon={Calendar} value={custom.label} sub={custom.n ? `${custom.n} versements de ${monthly} €` : null} large />
        </div>

        <div className="h-4 w-full relative rounded-full overflow-hidden" style={{ backgroundColor: COLORS.border }}>
          <div className="absolute left-0 top-0 h-full rounded-full" style={{ width: `${progressPct}%`, backgroundColor: COLORS.sand }} />
          {graduations.slice(1, -1).map((g) => (
            <div key={g} className="absolute top-0 h-full w-px" style={{ left: `${(g / INVESTED_GOAL) * 100}%`, backgroundColor: colorWithAlpha(COLORS.ink, 0.15) }} />
          ))}
        </div>
        <div className="flex justify-between text-[10px] tabular-nums mt-2" style={{ color: COLORS.inkLight }}>
          {graduations.map((g) => <span key={g}>{fmt(g)} €</span>)}
        </div>

        <div className="mt-7 max-w-md">
          <Slider label="Versement mensuel" value={monthly} min={100} max={600} step={25} onChange={setMonthly} unit="€" color={COLORS.sand} />
        </div>
      </Card>

      {/* 2. Scénarios */}
      <Card>
        <CardHeader
          icon={TrendingUp}
          title="Trois rythmes de versement"
          sub={`Prochain versement compté : ${monthKeyLabel(nextKey)}. Ces montants sont certains dès lors que les versements sont faits.`}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ color: COLORS.ink }}>
            <thead>
              <tr className="border-b" style={{ borderColor: COLORS.border }}>
                {(narrow
                  ? ['Scénario', 'Par mois', '', '10 000 €', 'Fin 2027']
                  : ['Scénario', 'Par mois', 'Versements restants', '10 000 € atteints', 'Versé fin 2027']
                ).map((h, i) => (
                  <th key={i} className={`py-2.5 px-1.5 sm:px-3 whitespace-nowrap sm:whitespace-normal text-[10px] uppercase tracking-[0.1em] sm:tracking-[0.15em] font-medium ${i === 0 ? 'text-left' : 'text-right'} ${i === 2 ? 'hidden sm:table-cell' : ''}`} style={{ color: COLORS.inkLight }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scenarioRows.map((row) => (
                <tr key={row.id} className="border-b last:border-0" style={{ borderColor: COLORS.border, backgroundColor: row.isActive ? colorWithAlpha(COLORS.sand, 0.07) : undefined }}>
                  <td className="py-3 px-1.5 sm:px-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{row.label}</span>
                      {row.isActive && <span className="hidden sm:inline-flex"><Badge color={COLORS.sandDark} bg={COLORS.ochreBg}>Sélectionné</Badge></span>}
                    </div>
                    <div className="hidden sm:block text-[11px] mt-0.5" style={{ color: COLORS.inkLight }}>{row.desc}</div>
                  </td>
                  <td className="py-3 px-1.5 sm:px-3 text-right tabular-nums font-semibold whitespace-nowrap">{fmtEur(row.monthly)}</td>
                  <td className="hidden sm:table-cell py-3 px-3 text-right tabular-nums">{row.reach.n ?? '—'}</td>
                  <td className="py-3 px-1.5 sm:px-3 text-right tabular-nums font-semibold whitespace-nowrap">{row.reach.label}</td>
                  <td className="py-3 px-1.5 sm:px-3 text-right tabular-nums whitespace-nowrap">
                    {fmtEur(Math.round(row.end2027))}
                    {row.end2027 >= INVESTED_GOAL && <span className="ml-1.5" style={{ color: COLORS.forest }}>✓</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-7">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs mb-3">
            {SCENARIOS.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-2" style={{ color: COLORS.inkMid }}>
                <svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={SCENARIO_STYLE[s.id].color} strokeWidth={SCENARIO_STYLE[s.id].width} strokeDasharray={SCENARIO_STYLE[s.id].dash} /></svg>
                {s.label} · {s.monthly} €/mois
              </span>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={pathData} margin={{ top: 10, right: 12, left: -6, bottom: 5 }}>
              <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={{ stroke: COLORS.border }} interval={5} />
              <YAxis domain={[Math.floor(totalDeposited / 1000) * 1000, INVESTED_GOAL + 600]} tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={40} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={INVESTED_GOAL} stroke={COLORS.forest} strokeDasharray="6 4" label={{ value: 'Objectif 10 000 €', position: 'insideTopLeft', fill: COLORS.inkMid, fontSize: 10 }} />
              {SCENARIOS.map((s) => (
                <Line key={s.id} isAnimationActive={false} type="stepAfter" dataKey={s.id} name={`${s.label} (${s.monthly} €)`} stroke={SCENARIO_STYLE[s.id].color} strokeWidth={SCENARIO_STYLE[s.id].width} strokeDasharray={SCENARIO_STYLE[s.id].dash} dot={false} activeDot={{ r: 4 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* 3. Prévu / réalisé */}
      <Card>
        <CardHeader
          icon={Calendar}
          title="Versements mensuels : réalisé et prévu"
          sub="Barres : ce qui a réellement été versé (2026 d'après l'export BoursoBank, 2027 d'après le journal). Trait : le plan 2027. Les mois futurs restent vides tant qu'ils ne sont pas saisis."
        />
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs mb-3" style={{ color: COLORS.inkMid }}>
          <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLORS.inkLight }} /> Versé en 2026</span>
          <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLORS.navyLight }} /> Versé en 2027</span>
          <span className="inline-flex items-center gap-2"><svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={COLORS.sand} strokeWidth="2" strokeDasharray="5 4" /></svg> Plan {monthly} €/mois</span>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={monthlyData} margin={{ top: 10, right: 12, left: -6, bottom: 5 }}>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={{ stroke: COLORS.border }} interval={narrow ? 5 : 1} />
            <YAxis tick={{ fill: COLORS.inkLight, fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine x="Janv. 27" stroke={COLORS.border} label={{ value: '2027', position: 'insideTopLeft', fill: COLORS.inkLight, fontSize: 10 }} />
            <Bar isAnimationActive={false} dataKey="verse" name="Versé" radius={[4, 4, 0, 0]} maxBarSize={26}>
              {monthlyData.map((d) => <Cell key={d.key} fill={d.year === 2026 ? COLORS.inkLight : COLORS.navyLight} />)}
            </Bar>
            <Line isAnimationActive={false} type="stepAfter" dataKey="plan" name="Plan" stroke={COLORS.sand} strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="mt-3 text-xs" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
          Versements 2026 estimés d'après les valorisations quotidiennes de l'export BoursoBank, arrondis à 50 €. Avant 2026 : 620 € versés depuis l'ouverture du PEA (27/11/2024).
        </p>
      </Card>

      {/* 4. Valeur de marché — hypothèses */}
      <Card>
        <CardHeader
          icon={AlertTriangle}
          title="Et la valeur de marché fin 2027 ?"
          badge={<Badge color={COLORS.sandDark} bg={COLORS.ochreBg}>Hypothèses</Badge>}
          sub={`Départ : ${fmtEur(Math.round(liveValue))} (titres + espèces), ${monthsLeft2027} versements de ${monthly} €. Aucun de ces rendements n'est garanti ni prévu : ils encadrent ce qui est plausible sur un an.`}
        />
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5 gap-3">
              <span className="font-semibold" style={{ color: COLORS.ink }}>Capital versé fin 2027 <span className="font-normal" style={{ color: COLORS.inkLight }}>· certain si le plan est tenu</span></span>
              <span className="tabular-nums font-bold whitespace-nowrap" style={{ color: COLORS.ink }}>{fmtEur(Math.round(investedEnd2027))}</span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: COLORS.border }}>
              <div className="h-full rounded-full" style={{ width: `${(investedEnd2027 / maxValue) * 100}%`, backgroundColor: COLORS.sand }} />
            </div>
          </div>
          {valueRows.map((v) => (
            <div key={v.id}>
              <div className="flex items-center justify-between text-sm mb-1.5 gap-3">
                <span style={{ color: COLORS.inkMid }}>
                  {v.label} <span className="tabular-nums whitespace-nowrap" style={{ color: COLORS.inkLight }}>· {v.rate > 0 ? '+' : ''}{v.rate} %/an</span>
                </span>
                <span className="tabular-nums whitespace-nowrap">
                  <span className="font-semibold" style={{ color: COLORS.ink }}>{fmtEur(Math.round(v.value))}</span>
                  <span className="ml-2 text-xs" style={{ color: COLORS.inkLight }}>
                    {v.gain >= 0 ? '+' : '−'}{fmtEur(Math.abs(Math.round(v.gain)))}<span className="hidden sm:inline"> vs versé</span>
                  </span>
                </span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: COLORS.border }}>
                <div className="h-full rounded-full" style={{ width: `${(v.value / maxValue) * 100}%`, backgroundColor: COLORS.navyLight, opacity: 0.75 }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
