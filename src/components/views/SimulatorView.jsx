import { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { COLORS } from '../../theme/colors';
import { fmtEur } from '../../utils/formatters';
import { projectPortfolio } from '../../utils/calculations';
import { PHASE_1_THRESHOLD, PHASE_2_THRESHOLD, PEA_CEILING, INVESTED_GOAL, BROKER_SNAPSHOT } from '../../data/portfolio';
import { BROKER } from '../../data/broker';
import { BASE_MONTHLY } from '../../data/strategy2027';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import useCashBalance from '../../hooks/useCashBalance';
import usePortfolio from '../../hooks/usePortfolio';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import Slider from '../ui/Slider';
import CustomTooltip from '../ui/CustomTooltip';

export default function SimulatorView() {
  const { totalDeposited } = useTotalDeposited();
  const { cashBalance } = useCashBalance();
  const { totals } = usePortfolio();
  const [monthly, setMonthly] = useState(BASE_MONTHLY);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(6);

  // Départ = valeur de marché actuelle ; les versements déjà faits sont suivis à part
  // pour ne pas confondre capital versé et valeur du portefeuille.
  const startValue = Math.round(totals.totalValue > 0 ? totals.totalValue + cashBalance : BROKER_SNAPSHOT.totalValue);
  const alreadyDeposited = Math.round(totalDeposited);

  const data = useMemo(() => projectPortfolio(startValue, monthly, years, rate).map((d) => {
    const apports = alreadyDeposited + monthly * 12 * d.year;
    return { ...d, apports, plusValue: d.capital - apports };
  }), [startValue, alreadyDeposited, monthly, years, rate]);
  const final = data[data.length - 1];
  const totalApports = final.apports;
  const totalPV = final.plusValue;
  const multiplier = (final.capital / totalApports).toFixed(2);

  const psRate = BROKER.socialChargesPct / 100;
  const flatTaxRate = 0.128 + psRate;
  const gainFiscal = Math.max(0, totalPV) * (flatTaxRate - psRate);

  const yearsToGoal = Math.max(0, INVESTED_GOAL - alreadyDeposited) / (monthly * 12);

  const maxCapital = final.capital;
  const showPhase1Line = PHASE_1_THRESHOLD < maxCapital;
  const showPhase2Line = PHASE_2_THRESHOLD < maxCapital;
  const showCeilingLine = PEA_CEILING < maxCapital;

  return (
    <div className="space-y-8 sm:space-y-12">
      <SectionTitle
        eyebrow="Simulateur"
        title="Simulateur de projection"
        subtitle={`Projection long terme, purement hypothétique : le rendement choisi n'est ni garanti ni prévu. Départ ${fmtEur(startValue)} de valeur de marché, dont ${fmtEur(alreadyDeposited)} versés.`}
      />

      <Card padding="p-5 sm:p-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-12">
          <Slider label="DCA mensuel" value={monthly} min={100} max={1000} step={25} onChange={setMonthly} unit="€" color={COLORS.navy} />
          <Slider label="Horizon" value={years} min={5} max={30} step={1} onChange={setYears} unit="ans" color={COLORS.sand} />
          <Slider label="Rendement annualisé" value={rate} min={0} max={12} step={0.5} onChange={setRate} unit="%" color={COLORS.forest} />
        </div>

        <div className="mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-border">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-px" style={{ backgroundColor: COLORS.border }}>
            <div style={{ backgroundColor: COLORS.paper }} className="p-4 sm:p-6">
              <StatBlock label="Valeur projetée" value={fmtEur(final.capital)} accent={COLORS.navy} large />
            </div>
            <div style={{ backgroundColor: COLORS.paper }} className="p-4 sm:p-6">
              <StatBlock label="Capital versé" value={fmtEur(totalApports)} sub={`${fmtEur(alreadyDeposited)} déjà versés + ${monthly} €/mois`} large />
            </div>
            <div style={{ backgroundColor: COLORS.paper }} className="p-4 sm:p-6">
              <StatBlock label="Plus-values" value={`${totalPV >= 0 ? '+' : '−'}${fmtEur(Math.abs(totalPV))}`} sub={`×${multiplier} sur apports`} accent={COLORS.forest} large />
            </div>
            <div style={{ backgroundColor: COLORS.paper }} className="p-4 sm:p-6">
              <StatBlock label="Gain fiscal PEA vs CTO" value={`+${fmtEur(Math.round(gainFiscal))}`} sub="18,6 % de PS vs 31,4 % de flat tax" accent={COLORS.sand} large />
            </div>
            <div style={{ backgroundColor: COLORS.paper }} className="p-4 sm:p-6 col-span-2 lg:col-span-1">
              <StatBlock
                label="10 000 € versés"
                value={yearsToGoal === 0 ? 'Atteint' : `${Math.ceil(yearsToGoal * 12)} mois`}
                sub="Indépendant du rendement"
                accent={COLORS.navy}
                large
              />
            </div>
          </div>
        </div>
      </Card>

      <Card padding="p-4 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-3 mb-6">
          <div>
            <h3 className="text-lg sm:text-xl font-normal font-serif" style={{ color: COLORS.ink }}>
              Projection du patrimoine PEA
            </h3>
            <p className="text-xs sm:text-sm mt-1" style={{ color: COLORS.inkLight }}>
              Valeur projetée vs capital versé — repères en pointillés
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ backgroundColor: COLORS.navy }} />
              <span style={{ color: COLORS.inkMid }}>Valeur projetée (hypothèse)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ backgroundColor: COLORS.sand }} />
              <span style={{ color: COLORS.inkMid }}>Capital versé</span>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={data} margin={{ top: 10, right: 5, left: -10, bottom: 10 }}>
            <defs>
              <linearGradient id="capitalGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.navy} stopOpacity={0.25} />
                <stop offset="100%" stopColor={COLORS.navy} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="apportsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.sand} stopOpacity={0.2} />
                <stop offset="100%" stopColor={COLORS.sand} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={COLORS.border} strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: COLORS.inkLight, fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: COLORS.border }}
            />
            <YAxis
              tick={{ fill: COLORS.inkLight, fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: COLORS.border }}
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} />
            {showPhase1Line && (
              <ReferenceLine
                y={PHASE_1_THRESHOLD}
                stroke={COLORS.navy}
                strokeDasharray="6 4"
                strokeWidth={1}
                label={{ value: '20k', position: 'right', fill: COLORS.inkLight, fontSize: 9 }}
              />
            )}
            {showPhase2Line && (
              <ReferenceLine
                y={PHASE_2_THRESHOLD}
                stroke={COLORS.sand}
                strokeDasharray="6 4"
                strokeWidth={1}
                label={{ value: '80k', position: 'right', fill: COLORS.inkLight, fontSize: 9 }}
              />
            )}
            {showCeilingLine && (
              <ReferenceLine
                y={PEA_CEILING}
                stroke={COLORS.forest}
                strokeDasharray="6 4"
                strokeWidth={1}
                label={{ value: '150k — Plafond PEA', position: 'right', fill: COLORS.inkLight, fontSize: 9 }}
              />
            )}
            <Area type="monotone" dataKey="capital" name="Valeur projetée" stroke={COLORS.navy} strokeWidth={2.5} fill="url(#capitalGradient)" />
            <Area type="monotone" dataKey="apports" name="Capital versé" stroke={COLORS.sand} strokeWidth={2} strokeDasharray="4 4" fill="url(#apportsGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card padding="p-5 sm:p-8">
        <h3 className="text-lg sm:text-xl font-normal mb-4 sm:mb-6 font-serif" style={{ color: COLORS.ink }}>
          Jalons temporels
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          {[5, 10, 15, 20, years >= 25 ? 25 : years]
            .filter((v, i, a) => a.indexOf(v) === i)
            .slice(0, 5)
            .map((y) => {
              const point = data.find((d) => d.year === y);
              if (!point) return null;
              return (
                <div key={y} className="border-l pl-3 sm:pl-4" style={{ borderColor: COLORS.sand }}>
                  <div className="text-[10px] uppercase tracking-[0.15em] font-medium" style={{ color: COLORS.inkLight }}>
                    An {y}
                  </div>
                  <div className="text-lg sm:text-2xl font-light tabular-nums mt-1 sm:mt-2 font-serif" style={{ color: COLORS.ink }}>
                    {fmtEur(point.capital)}
                  </div>
                  <div className="text-[10px] sm:text-xs mt-1 tabular-nums" style={{ color: COLORS.forest }}>
                    {point.plusValue >= 0 ? '+' : '−'}{fmtEur(Math.abs(point.plusValue))} PV
                  </div>
                </div>
              );
            })}
        </div>
      </Card>
    </div>
  );
}
