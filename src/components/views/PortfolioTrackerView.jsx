import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { RefreshCw, TrendingUp, TrendingDown, Clock, Wifi, WifiOff, AlertCircle, PieChart as PieIcon, Scale } from 'lucide-react';
import { COLORS } from '../../theme/colors';
import { fmtEur } from '../../utils/formatters';
import { useState, useEffect } from 'react';
import usePortfolio from '../../hooks/usePortfolio';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import useCashBalance from '../../hooks/useCashBalance';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import HeroCard from '../ui/HeroCard';
import DeltaPill from '../ui/DeltaPill';
import CustomTooltip from '../ui/CustomTooltip';

function formatTime(date) {
  if (!date) return '—';
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function PriceChange({ change, changePct }) {
  if (change == null) return <span style={{ color: COLORS.inkLight }}>—</span>;
  const positive = change >= 0;
  const color = positive ? COLORS.forest : COLORS.rust;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span className="inline-flex items-center gap-1 tabular-nums" style={{ color }}>
      <Icon className="w-3 h-3" />
      {positive ? '+' : ''}{change.toFixed(2)} ({positive ? '+' : ''}{changePct.toFixed(2)}%)
    </span>
  );
}

function MarketStateIndicator({ state }) {
  const isOpen = state === 'REGULAR';
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-medium">
      {isOpen ? (
        <>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: COLORS.forest }} />
          <span style={{ color: COLORS.forest }}>Marché ouvert</span>
        </>
      ) : (
        <>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS.inkLight }} />
          <span style={{ color: COLORS.inkLight }}>Marché fermé</span>
        </>
      )}
    </span>
  );
}

export default function PortfolioTrackerView() {
  const {
    holdings,
    totals,
    loading,
    error,
    lastUpdated,
    updateShares,
    setManualPrice,
    clearManualPrice,
    setCostBasis,
    refreshPrices,
    prices,
  } = usePortfolio();
  const { totalDeposited, setTotalDeposited } = useTotalDeposited();
  const { cashBalance, setCashBalance } = useCashBalance();
  const [depositedDraft, setDepositedDraft] = useState(String(totalDeposited));
  const [cashDraft, setCashDraft] = useState(String(cashBalance));
  useEffect(() => { setDepositedDraft(String(totalDeposited)); }, [totalDeposited]);
  useEffect(() => { setCashDraft(String(cashBalance)); }, [cashBalance]);

  const hasPrices = prices !== null && Object.keys(prices || {}).length > 0;
  const hasShares = holdings.some((h) => h.shares > 0);
  const hasAnyPrice = holdings.some((h) => h.price > 0);

  const showUnrealized = hasShares && hasAnyPrice && totals.totalInvested > 0;
  const totalPEA = totals.totalValue + cashBalance;

  const allocationData = holdings
    .filter((h) => h.currentValue > 0)
    .map((h) => ({ name: h.label, value: h.currentValue, color: h.color }));

  const deviationData = holdings.map((h) => ({
    name: h.label.replace('BNP Easy ', '').replace('Amundi PEA ', ''),
    deviation: Number(h.deviationFromTarget?.toFixed(1)) || 0,
    color: h.color,
  }));

  const marketState = holdings[0]?.marketState;

  const latentePositive = totals.totalUnrealizedPL >= 0;
  const dailyPositive = totals.totalDailyPL >= 0;

  return (
    <div className="space-y-7 sm:space-y-9">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <SectionTitle
          eyebrow="Portefeuille Live"
          title="Portefeuille en temps réel"
          subtitle="Suivi automatique de la valeur de vos ETF basé sur les cours Boursorama (rafraîchi toutes les 5 min). Entrez vos parts ; les cours sont remplaçables manuellement."
        />
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-full" style={{ backgroundColor: COLORS.paper, boxShadow: 'var(--shadow-soft)' }}>
            {hasPrices ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: COLORS.forest }}>
                <Wifi className="w-3.5 h-3.5" /> Connecté
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: COLORS.rust }}>
                <WifiOff className="w-3.5 h-3.5" /> Hors ligne
              </span>
            )}
            <span style={{ color: COLORS.border }}>|</span>
            <MarketStateIndicator state={marketState} />
            {lastUpdated && (
              <span className="hidden sm:flex items-center gap-1 tabular-nums text-xs" style={{ color: COLORS.inkLight }}>
                <Clock className="w-3 h-3" /> {formatTime(lastUpdated)}
              </span>
            )}
          </div>
          <button
            onClick={refreshPrices}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-opacity"
            style={{ backgroundColor: COLORS.navy, color: '#fff', opacity: loading ? 0.6 : 1 }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-inner text-sm" style={{ backgroundColor: COLORS.negBg, color: COLORS.rust }}>
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Hero — live valuation */}
      <HeroCard
        eyebrow="Évaluation titres"
        value={hasShares ? fmtEur(Math.round(totals.totalValue)) : '—'}
        sub={hasShares ? `Total PEA ${fmtEur(Math.round(totalPEA))} · Cumul versements ${fmtEur(Math.round(totalDeposited))}` : 'Entrez vos parts ci-dessous'}
        badge={showUnrealized ? <DeltaPill positive={latentePositive} size="lg">{latentePositive ? '+' : ''}{totals.totalUnrealizedPLPct.toFixed(2)} %</DeltaPill> : null}
      >
        {showUnrealized && (
          <div className="flex lg:flex-col gap-6 lg:gap-3 lg:items-end">
            <div>
              <div className="text-[11px] uppercase tracking-[0.16em] font-semibold" style={{ color: COLORS.heroInkDim }}>+/- Latente</div>
              <div className="text-xl font-extrabold tabular-nums mt-1" style={{ color: latentePositive ? '#7BD9B4' : '#F0A29A' }}>
                {latentePositive ? '+' : ''}{fmtEur(Math.round(totals.totalUnrealizedPL))}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.16em] font-semibold" style={{ color: COLORS.heroInkDim }}>P&L du jour</div>
              <div className="text-xl font-extrabold tabular-nums mt-1" style={{ color: dailyPositive ? '#7BD9B4' : '#F0A29A' }}>
                {dailyPositive ? '+' : ''}{fmtEur(Math.round(totals.totalDailyPL))} · {dailyPositive ? '+' : ''}{totals.totalDailyPLPct.toFixed(2)}%
              </div>
            </div>
          </div>
        )}
      </HeroCard>

      {/* Editable KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card padding="p-5" hover>
          <StatBlock label="Évaluation titres" value={hasShares ? fmtEur(Math.round(totals.totalValue)) : '—'} sub={`${holdings.length} ETF capitalisants`} large />
        </Card>
        <Card padding="p-5" hover>
          <div className="text-[10px] uppercase tracking-[0.16em] font-semibold mb-2.5" style={{ color: COLORS.inkLight }}>Solde espèces</div>
          <div className="flex items-baseline gap-1">
            <input type="number" min="0" step="0.01" value={cashDraft}
              onChange={(e) => setCashDraft(e.target.value)} onBlur={() => setCashBalance(cashDraft)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              className="w-24 sm:w-28 text-[26px] sm:text-4xl font-extrabold tabular-nums bg-transparent border-b focus:outline-none"
              style={{ color: COLORS.ink, borderColor: COLORS.border, letterSpacing: '-0.03em' }} />
            <span className="text-lg font-semibold" style={{ color: COLORS.inkLight }}>€</span>
          </div>
          <div className="text-xs mt-2.5 font-medium" style={{ color: COLORS.inkMid }}>Cash non investi · modifiable</div>
        </Card>
        <Card padding="p-5" hover>
          <div className="text-[10px] uppercase tracking-[0.16em] font-semibold mb-2.5" style={{ color: COLORS.inkLight }}>Cumul versements</div>
          <div className="flex items-baseline gap-1">
            <input type="number" min="0" step="1" value={depositedDraft}
              onChange={(e) => setDepositedDraft(e.target.value)} onBlur={() => setTotalDeposited(depositedDraft)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              className="w-24 sm:w-28 text-[26px] sm:text-4xl font-extrabold tabular-nums bg-transparent border-b focus:outline-none"
              style={{ color: COLORS.ink, borderColor: COLORS.border, letterSpacing: '-0.03em' }} />
            <span className="text-lg font-semibold" style={{ color: COLORS.inkLight }}>€</span>
          </div>
          <div className="text-xs mt-2.5 font-medium" style={{ color: COLORS.inkMid }}>Cash déposé · modifiable</div>
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="P&L du jour"
            value={hasShares ? `${dailyPositive ? '+' : ''}${fmtEur(Math.round(totals.totalDailyPL))}` : '—'}
            sub={hasShares ? `${dailyPositive ? '+' : ''}${totals.totalDailyPLPct.toFixed(2)} %` : null}
            accent={hasShares ? (dailyPositive ? COLORS.forest : COLORS.rust) : COLORS.ink} large />
        </Card>
      </div>

      {/* Shares input + live prices table */}
      <Card padding="p-0">
        <div className="px-5 sm:px-8 pt-5 sm:pt-7 pb-4 flex items-center gap-3">
          <span className="icon-chip"><Scale className="w-4 h-4" /></span>
          <div>
          <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>
            Détail des positions
          </h3>
          <p className="text-xs mt-0.5" style={{ color: COLORS.inkLight }}>
            Valeurs de départ : relevé BoursoBank du 30/12/2026. Parts et prix de revient restent modifiables ; les achats saisis dans « Plan DCA » les mettent à jour automatiquement.
          </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: COLORS.cream }}>
                <th className="text-left px-5 sm:px-8 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>ETF</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Cours (€)</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Variation</th>
                <th className="text-center px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Parts</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Px. Revient</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Valeur</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>+/- Latente</th>
                <th className="text-right px-4 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Poids</th>
                <th className="text-right px-5 sm:px-8 py-3 text-[10px] uppercase tracking-wider font-medium" style={{ color: COLORS.inkLight }}>Cible</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map((etf, idx) => (
                <tr
                  key={etf.id}
                  className="border-t transition-colors"
                  style={{ borderColor: COLORS.border, backgroundColor: idx % 2 === 0 ? COLORS.paper : COLORS.rowAlt }}
                >
                  <td className="px-5 sm:px-8 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: etf.color }} />
                      <div className="min-w-0">
                        <div className="font-medium truncate" style={{ color: COLORS.ink }}>{etf.label}</div>
                        <div className="text-[10px] mt-0.5 font-mono" style={{ color: COLORS.inkLight }}>{etf.isin}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-right px-4 py-4 whitespace-nowrap" style={{ color: COLORS.ink }}>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={etf.manualPrice ?? ''}
                          onChange={(e) => setManualPrice(etf.id, e.target.value)}
                          placeholder={etf.livePrice ? etf.livePrice.toFixed(2) : '—'}
                          className="w-24 text-right py-1.5 px-2 rounded border text-sm tabular-nums font-medium"
                          style={{
                            borderColor: etf.isManual ? COLORS.sand : COLORS.border,
                            backgroundColor: COLORS.cream,
                            color: COLORS.ink,
                            outline: 'none',
                          }}
                          onFocus={(e) => { e.target.style.borderColor = COLORS.sand; }}
                          onBlur={(e) => { e.target.style.borderColor = etf.isManual ? COLORS.sand : COLORS.border; }}
                        />
                        <span className="tabular-nums font-medium" style={{ color: COLORS.inkLight }}>€</span>
                      </div>
                      <div className="text-[10px] flex items-center gap-2">
                        {etf.isManual ? (
                          <button
                            onClick={() => clearManualPrice(etf.id)}
                            className="uppercase tracking-wider underline"
                            style={{ color: COLORS.sand }}
                            title="Revenir au cours en direct"
                          >
                            Saisi · revenir au direct
                          </button>
                        ) : etf.livePrice ? (
                          <span style={{ color: COLORS.inkLight }}>
                            {etf.stale ? 'cache' : etf.cached ? 'live (cache)' : 'live'}
                          </span>
                        ) : (
                          <span style={{ color: COLORS.rust }}>aucun cours — saisir</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="text-right px-4 py-4 whitespace-nowrap">
                    <PriceChange change={etf.change} changePct={etf.changePct} />
                  </td>
                  <td className="text-center px-4 py-4">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={etf.shares || ''}
                      onChange={(e) => updateShares(etf.id, e.target.value)}
                      placeholder="0"
                      className="w-20 text-center py-1.5 px-2 rounded border text-sm tabular-nums font-medium"
                      style={{
                        borderColor: COLORS.border,
                        backgroundColor: COLORS.cream,
                        color: COLORS.ink,
                        outline: 'none',
                      }}
                      onFocus={(e) => { e.target.style.borderColor = COLORS.sand; }}
                      onBlur={(e) => { e.target.style.borderColor = COLORS.border; }}
                    />
                  </td>
                  <td className="text-right px-4 py-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={etf.costBasis || ''}
                        onChange={(e) => setCostBasis(etf.id, e.target.value)}
                        placeholder="0.00"
                        className="w-20 text-right py-1.5 px-2 rounded border text-sm tabular-nums"
                        style={{ borderColor: COLORS.border, backgroundColor: COLORS.cream, color: COLORS.ink, outline: 'none' }}
                        onFocus={(e) => { e.target.style.borderColor = COLORS.sand; }}
                        onBlur={(e) => { e.target.style.borderColor = COLORS.border; }}
                      />
                      <span className="tabular-nums" style={{ color: COLORS.inkLight }}>€</span>
                    </div>
                  </td>
                  <td className="text-right px-4 py-4 tabular-nums font-medium whitespace-nowrap" style={{ color: COLORS.ink }}>
                    {etf.shares > 0 && etf.price ? fmtEur(Math.round(etf.currentValue)) : '—'}
                  </td>
                  <td className="text-right px-4 py-4 whitespace-nowrap">
                    {etf.invested > 0 && etf.currentValue > 0 ? (
                      <div className="flex flex-col items-end leading-tight tabular-nums">
                        <span className="font-medium" style={{ color: etf.unrealizedPL >= 0 ? COLORS.forest : COLORS.rust }}>
                          {etf.unrealizedPL >= 0 ? '+' : ''}{fmtEur(Math.round(etf.unrealizedPL))}
                        </span>
                        <span className="text-[10px]" style={{ color: etf.unrealizedPL >= 0 ? COLORS.forest : COLORS.rust }}>
                          {etf.unrealizedPL >= 0 ? '+' : ''}{etf.unrealizedPLPct.toFixed(2)}%
                        </span>
                      </div>
                    ) : (
                      <span style={{ color: COLORS.inkLight }}>—</span>
                    )}
                  </td>
                  <td className="text-right px-4 py-4 tabular-nums whitespace-nowrap" style={{ color: COLORS.inkMid }}>
                    {etf.weightPct > 0 ? `${etf.weightPct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="text-right px-5 sm:px-8 py-4 tabular-nums whitespace-nowrap" style={{ color: COLORS.sand }}>
                    {etf.targetPct}%
                  </td>
                </tr>
              ))}
            </tbody>
            {hasShares && hasAnyPrice && (
              <tfoot>
                <tr className="border-t-2" style={{ borderColor: COLORS.ink, backgroundColor: COLORS.cream }}>
                  <td className="px-5 sm:px-8 py-4 font-medium font-serif" style={{ color: COLORS.ink }}>Total</td>
                  <td />
                  <td className="text-right px-4 py-4">
                    <PriceChange change={totals.totalDailyPL} changePct={totals.totalDailyPLPct} />
                  </td>
                  <td />
                  <td className="text-right px-4 py-4 tabular-nums" style={{ color: COLORS.inkMid }}>
                    {totals.totalInvested > 0 ? fmtEur(Math.round(totals.totalInvested)) : '—'}
                  </td>
                  <td className="text-right px-4 py-4 tabular-nums font-medium text-base" style={{ color: COLORS.ink }}>
                    {fmtEur(Math.round(totals.totalValue))}
                  </td>
                  <td className="text-right px-4 py-4 whitespace-nowrap">
                    {totals.totalInvested > 0 ? (
                      <div className="flex flex-col items-end leading-tight tabular-nums font-medium">
                        <span style={{ color: totals.totalUnrealizedPL >= 0 ? COLORS.forest : COLORS.rust }}>
                          {totals.totalUnrealizedPL >= 0 ? '+' : ''}{fmtEur(Math.round(totals.totalUnrealizedPL))}
                        </span>
                        <span className="text-[10px]" style={{ color: totals.totalUnrealizedPL >= 0 ? COLORS.forest : COLORS.rust }}>
                          {totals.totalUnrealizedPL >= 0 ? '+' : ''}{totals.totalUnrealizedPLPct.toFixed(2)}%
                        </span>
                      </div>
                    ) : <span style={{ color: COLORS.inkLight }}>—</span>}
                  </td>
                  <td className="text-right px-4 py-4 tabular-nums font-medium" style={{ color: COLORS.ink }}>100%</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>

      {/* Allocation charts */}
      {hasShares && hasAnyPrice && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {/* Actual allocation donut */}
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <span className="icon-chip"><PieIcon className="w-4 h-4" /></span>
              <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>
                Allocation actuelle
              </h3>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={allocationData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  innerRadius={52}
                  paddingAngle={3}
                  cornerRadius={5}
                  label={({ value }) => {
                    const total = allocationData.reduce((s, d) => s + d.value, 0);
                    return `${((value / total) * 100).toFixed(0)}%`;
                  }}
                  labelLine={false}
                >
                  {allocationData.map((e, i) => (
                    <Cell key={i} fill={e.color} stroke="var(--color-paper)" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-5 space-y-1">
              {holdings.filter((h) => h.currentValue > 0).map((h) => (
                <div key={h.id} className="flex items-center justify-between text-sm py-2 border-b last:border-0" style={{ borderColor: COLORS.border }}>
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: h.color }} />
                    <span className="font-medium" style={{ color: COLORS.ink }}>{h.label}</span>
                  </div>
                  <span className="tabular-nums font-bold ml-2" style={{ color: COLORS.ink }}>
                    {fmtEur(Math.round(h.currentValue))}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Deviation from target */}
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <span className="icon-chip"><Scale className="w-4 h-4" /></span>
              <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>
                Écart vs. cible
              </h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deviationData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}%`} style={{ fontSize: 11, fill: COLORS.inkLight }} />
                <YAxis type="category" dataKey="name" width={90} style={{ fontSize: 11, fill: COLORS.inkMid }} />
                <Tooltip
                  formatter={(value) => [`${value > 0 ? '+' : ''}${value}%`, 'Écart']}
                  contentStyle={{ backgroundColor: COLORS.paper, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="deviation" radius={[0, 4, 4, 0]}>
                  {deviationData.map((entry, i) => (
                    <Cell key={i} fill={entry.deviation >= 0 ? COLORS.forest : COLORS.rust} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {holdings.map((h) => (
                <div key={h.id} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0" style={{ borderColor: COLORS.border }}>
                  <span style={{ color: COLORS.inkMid }}>{h.label}</span>
                  <div className="flex items-center gap-3 tabular-nums text-xs">
                    <span style={{ color: COLORS.inkLight }}>{h.weightPct?.toFixed(1) || '0'}%</span>
                    <span style={{ color: COLORS.sand }}>→ {h.targetPct}%</span>
                    <span style={{ color: (h.deviationFromTarget || 0) >= 0 ? COLORS.forest : COLORS.rust }}>
                      {(h.deviationFromTarget || 0) >= 0 ? '+' : ''}{(h.deviationFromTarget || 0).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {!hasShares && hasAnyPrice && (
        <Card padding="p-8 sm:p-12">
          <div className="text-center">
            <div className="text-4xl mb-4 opacity-30">📊</div>
            <h3 className="text-lg font-serif mb-2" style={{ color: COLORS.ink }}>Entrez vos parts</h3>
            <p className="text-sm max-w-md mx-auto" style={{ color: COLORS.inkMid }}>
              Renseignez le nombre de parts détenues dans le tableau ci-dessus pour voir la valeur de votre portefeuille et sa répartition.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
