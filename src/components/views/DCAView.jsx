import { useMemo, useState } from 'react';
import { Target, Shield, Check, ShoppingCart, Scale, Archive, Undo2, AlertCircle } from 'lucide-react';
import { COLORS, colorWithAlpha } from '../../theme/colors';
import { fmtEur, fmtEur2 } from '../../utils/formatters';
import { ETF_HOLDINGS, BROKER_SNAPSHOT, REBALANCE_BAND_PCT } from '../../data/portfolio';
import { ORDER_CONSTRAINTS, BROKER, brokerageFee } from '../../data/broker';
import {
  PLAN_MONTHS, SCENARIOS, BASE_MONTHLY, MONTHLY_RULES, REBALANCING_RULES,
  monthKeyLabel, currentMonthKey,
} from '../../data/strategy2027';
import { dcaSchedule } from '../../data/dca';
import { buildRoadmap, planMonthlyPurchase, computeGaps } from '../../utils/allocation';
import usePortfolio from '../../hooks/usePortfolio';
import useTotalDeposited from '../../hooks/useTotalDeposited';
import useCashBalance from '../../hooks/useCashBalance';
import useInvestmentLog, { entryInvested } from '../../hooks/useInvestmentLog';
import Card from '../ui/Card';
import StatBlock from '../ui/StatBlock';
import SectionTitle from '../ui/SectionTitle';
import Badge from '../ui/Badge';

const ETF_BY_ID = Object.fromEntries(ETF_HOLDINGS.map((e) => [e.id, e]));
const SNAPSHOT_PRICE = Object.fromEntries(BROKER_SNAPSHOT.positions.map((p) => [p.id, p.price]));

// Plan figé : calculé une fois à partir du relevé du 30/12/2026, à cours constants.
function plannedRoadmap(monthly) {
  const positions = ETF_HOLDINGS.map((e) => {
    const snap = BROKER_SNAPSHOT.positions.find((p) => p.id === e.id);
    return { id: e.id, shares: snap.shares, price: snap.price, costBasis: snap.costBasis, targetPct: e.targetPct };
  });
  return buildRoadmap({ positions, cash: BROKER_SNAPSHOT.cash, monthly, months: PLAN_MONTHS.length, constraints: ORDER_CONSTRAINTS });
}

function orderLabel(o) {
  return `${o.shares} × ${ETF_BY_ID[o.id]?.symbol || o.id}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function StatusBadge({ status }) {
  if (status === 'done') return <Badge color={COLORS.forest} bg={COLORS.posBg}><Check className="w-3 h-3" /> Réalisé</Badge>;
  if (status === 'current') return <Badge color={COLORS.sandDark} bg={COLORS.ochreBg}>Ce mois-ci</Badge>;
  if (status === 'missed') return <Badge color={COLORS.rust} bg={COLORS.negBg}><AlertCircle className="w-3 h-3" /> Non réalisé</Badge>;
  return <Badge color={COLORS.inkLight}>À venir</Badge>;
}

function RuleList({ rules, color }) {
  return (
    <ol className="space-y-3 text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.6 }}>
      {rules.map((t, i) => (
        <li key={i} className="flex gap-3">
          <span className="tabular-nums font-semibold flex-shrink-0" style={{ color }}>{String(i + 1).padStart(2, '0')}</span>
          <span>{t}</span>
        </li>
      ))}
    </ol>
  );
}

export default function DCAView() {
  const { holdings, updateShares, setCostBasis } = usePortfolio();
  const { totalDeposited, setTotalDeposited } = useTotalDeposited();
  const { cashBalance, setCashBalance } = useCashBalance();
  const { entries, addEntry, removeEntry } = useInvestmentLog();

  const [monthly, setMonthly] = useState(BASE_MONTHLY);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [formError, setFormError] = useState(null);

  const nowKey = currentMonthKey();
  const roadmap = useMemo(() => plannedRoadmap(monthly), [monthly]);

  // --- Ordre du mois, recalculé sur les positions et cours actuels ---------
  const livePositions = useMemo(() => holdings.map((h) => ({
    id: h.id,
    shares: h.shares,
    price: h.price > 0 ? h.price : SNAPSHOT_PRICE[h.id],
    costBasis: h.costBasis,
    targetPct: h.targetPct,
    priceIsLive: h.price > 0,
  })), [holdings]);

  const available = cashBalance + monthly;
  const suggestion = useMemo(
    () => planMonthlyPurchase(livePositions, available, ORDER_CONSTRAINTS),
    [livePositions, available],
  );
  const gaps = useMemo(() => computeGaps(livePositions, available), [livePositions, available]);
  const allLive = livePositions.every((p) => p.priceIsLive);

  // --- Prévu / réalisé -----------------------------------------------------
  const entriesByMonth = useMemo(() => {
    const map = {};
    for (const e of entries) (map[e.month] ||= []).push(e);
    return map;
  }, [entries]);

  const rows = PLAN_MONTHS.map((key, i) => {
    const actual = entriesByMonth[key] || [];
    const status = actual.length > 0 ? 'done' : key === nowKey ? 'current' : key < nowKey ? 'missed' : 'upcoming';
    return { key, plan: roadmap.rows[i], actual, status };
  });

  const elapsed = rows.filter((r) => r.key <= nowKey);
  const plannedToDate = elapsed.length * monthly;
  const actualDeposited = entries.filter((e) => PLAN_MONTHS.includes(e.month)).reduce((s, e) => s + (e.deposit || 0), 0);
  const doneCount = rows.filter((r) => r.status === 'done').length;
  const lastEntry = entries[entries.length - 1];

  // --- Saisie d'un achat réel ----------------------------------------------
  function openForm() {
    setDraft({
      date: todayIso(),
      deposit: String(monthly),
      orders: (suggestion.orders.length ? suggestion.orders : [{ id: gaps[0]?.id || 'sp500', shares: 0, price: 0 }])
        .map((o) => ({ etfId: o.id, shares: String(o.shares), price: String(o.price) })),
    });
    setFormError(null);
    setFormOpen(true);
  }

  function parsedOrders() {
    return (draft?.orders || [])
      .map((o) => ({ etfId: o.etfId, shares: Math.floor(Number(o.shares)), price: Number(o.price) }))
      .filter((o) => o.shares > 0 && o.price > 0)
      .map((o) => ({ ...o, fee: brokerageFee(o.shares * o.price, o.etfId) }));
  }

  function submitForm() {
    const deposit = Math.max(0, Number(draft.deposit) || 0);
    const orders = parsedOrders();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return setFormError('Date invalide.');
    if (deposit === 0 && orders.length === 0) return setFormError('Saisis un versement ou au moins un achat.');
    if (new Set(orders.map((o) => o.etfId)).size !== orders.length) return setFormError('Un seul ordre par ETF : regroupe les parts sur une ligne.');
    const tooSmall = orders.find((o) => o.shares * o.price < BROKER.minOrder);
    if (tooSmall) return setFormError(`Ordre inférieur au minimum BoursoBank (${BROKER.minOrder} €).`);
    const cost = orders.reduce((s, o) => s + o.shares * o.price + o.fee, 0);
    if (cost > cashBalance + deposit + 0.005) {
      return setFormError(`Montant des achats (${fmtEur2(cost)}) supérieur au cash disponible (${fmtEur2(cashBalance + deposit)}).`);
    }

    for (const o of orders) {
      const h = holdings.find((x) => x.id === o.etfId);
      const newShares = h.shares + o.shares;
      const newCost = (h.shares * h.costBasis + o.shares * o.price + o.fee) / newShares;
      updateShares(o.etfId, newShares);
      setCostBasis(o.etfId, Math.round(newCost * 10000) / 10000);
    }
    setTotalDeposited(totalDeposited + deposit);
    setCashBalance(cashBalance + deposit - cost);
    addEntry({ month: draft.date.slice(0, 7), date: draft.date, deposit, orders });
    setFormOpen(false);
    setDraft(null);
  }

  function undoLast() {
    if (!lastEntry) return;
    for (const o of lastEntry.orders || []) {
      const h = holdings.find((x) => x.id === o.etfId);
      if (!h) continue;
      const newShares = Math.max(0, h.shares - o.shares);
      const newCost = newShares > 0
        ? (h.shares * h.costBasis - (o.shares * o.price + (o.fee || 0))) / newShares
        : h.costBasis;
      updateShares(o.etfId, newShares);
      setCostBasis(o.etfId, Math.round(Math.max(0, newCost) * 10000) / 10000);
    }
    setTotalDeposited(Math.max(0, totalDeposited - (lastEntry.deposit || 0)));
    setCashBalance(Math.max(0, cashBalance - (lastEntry.deposit || 0) + entryInvested(lastEntry)));
    removeEntry(lastEntry.id);
  }

  const inputStyle = { borderColor: COLORS.border, backgroundColor: COLORS.cream, color: COLORS.ink, outline: 'none' };
  const draftCost = formOpen ? parsedOrders().reduce((s, o) => s + o.shares * o.price + o.fee, 0) : 0;

  return (
    <div className="space-y-7 sm:space-y-9">
      <SectionTitle
        eyebrow="Plan DCA 2027"
        title="Quoi acheter ce mois-ci"
        subtitle="Un versement par mois, un ordre par mois : l'ETF le plus en retard sur sa cible reçoit tout le cash disponible. Le plan est indicatif — l'ordre du mois est recalculé sur tes positions et les cours du jour."
      />

      {/* Rythme de versement */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-[0.16em] font-semibold mr-1" style={{ color: COLORS.inkLight }}>Versement mensuel</span>
        {SCENARIOS.map((s) => {
          const active = s.monthly === monthly;
          return (
            <button
              key={s.id}
              onClick={() => setMonthly(s.monthly)}
              className="px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors"
              style={{
                backgroundColor: active ? COLORS.navy : COLORS.paper,
                color: active ? '#fff' : COLORS.inkMid,
                borderColor: active ? COLORS.navy : COLORS.border,
              }}
              aria-pressed={active}
            >
              {s.label} · {s.monthly} €
            </button>
          );
        })}
      </div>

      {/* Ordre du mois */}
      <Card className="relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: COLORS.sand }} />
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 mb-5">
              <span className="icon-chip"><ShoppingCart className="w-4 h-4" /></span>
              <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Ordre du mois</h3>
              <Badge color={allLive ? COLORS.forest : COLORS.sandDark} bg={allLive ? COLORS.posBg : COLORS.ochreBg}>
                {allLive ? 'Cours du jour' : 'Cours du 30/12/2026'}
              </Badge>
            </div>

            {suggestion.skipped ? (
              <p className="text-sm" style={{ color: COLORS.inkMid }}>{suggestion.reason}.</p>
            ) : (
              <div className="space-y-3">
                {suggestion.orders.map((o) => (
                  <div key={o.id} className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                    <span className="w-2.5 h-2.5 rounded-full self-center" style={{ backgroundColor: ETF_BY_ID[o.id].color }} />
                    <span className="text-2xl sm:text-3xl font-extrabold tabular-nums" style={{ color: COLORS.ink, letterSpacing: '-0.03em' }}>
                      {o.shares} parts {ETF_BY_ID[o.id].symbol}
                    </span>
                    <span className="text-sm tabular-nums" style={{ color: COLORS.inkMid }}>
                      {ETF_BY_ID[o.id].label} · ≈ {fmtEur2(o.amount)} à {fmtEur2(o.price)}
                      {o.fee > 0 ? ` · frais ${fmtEur2(o.fee)}` : ' · sans frais'}
                    </span>
                  </div>
                ))}
                <p className="text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.6 }}>
                  Cash disponible après versement : <strong style={{ color: COLORS.ink }}>{fmtEur2(available)}</strong>
                  {' '}({fmtEur2(cashBalance)} en espèces + {fmtEur(monthly)}). Reliquat reporté au mois suivant :{' '}
                  <strong style={{ color: COLORS.ink }}>{fmtEur2(suggestion.cashAfter)}</strong>.
                </p>
              </div>
            )}

            {!formOpen && (
              <button
                onClick={openForm}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold"
                style={{ backgroundColor: COLORS.navy, color: '#fff' }}
              >
                <Check className="w-3.5 h-3.5" /> Enregistrer l'opération réalisée
              </button>
            )}
          </div>

          {/* Pourquoi cet ETF */}
          <div className="w-full lg:w-80 flex-shrink-0">
            <div className="text-[11px] uppercase tracking-[0.16em] font-semibold mb-3" style={{ color: COLORS.inkLight }}>
              Retard sur la cible, après versement
            </div>
            <div className="space-y-2.5">
              {gaps.map((g) => {
                const etf = ETF_BY_ID[g.id];
                const maxAbs = Math.max(...gaps.map((x) => Math.abs(x.gap)), 1);
                const behind = g.gap > 0;
                return (
                  <div key={g.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-medium" style={{ color: COLORS.ink }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: etf.color }} />
                        {etf.symbol} <span style={{ color: COLORS.inkLight }}>cible {etf.targetPct} %</span>
                      </span>
                      <span className="tabular-nums font-semibold" style={{ color: COLORS.ink }}>
                        {behind ? `manque ${fmtEur(Math.round(g.gap))}` : `excédent ${fmtEur(Math.round(-g.gap))}`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: COLORS.border }}>
                      <div className="h-full rounded-full" style={{ width: `${(Math.abs(g.gap) / maxAbs) * 100}%`, backgroundColor: behind ? etf.color : COLORS.inkLight, opacity: behind ? 1 : 0.45 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Formulaire de saisie */}
        {formOpen && draft && (
          <div className="mt-6 pt-6 border-t" style={{ borderColor: COLORS.border }}>
            <div className="text-[11px] uppercase tracking-[0.16em] font-semibold mb-4" style={{ color: COLORS.sand }}>
              Opération réellement passée chez BoursoBank
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <label className="text-xs font-medium" style={{ color: COLORS.inkMid }}>
                Date
                <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="mt-1.5 w-full py-2 px-2.5 rounded border text-sm tabular-nums" style={inputStyle} />
              </label>
              <label className="text-xs font-medium" style={{ color: COLORS.inkMid }}>
                Versement (€)
                <input type="number" min="0" step="1" value={draft.deposit} onChange={(e) => setDraft({ ...draft, deposit: e.target.value })}
                  className="mt-1.5 w-full py-2 px-2.5 rounded border text-sm tabular-nums" style={inputStyle} />
              </label>
            </div>
            <div className="mt-4 space-y-3">
              {draft.orders.map((o, i) => {
                const amount = (Number(o.shares) || 0) * (Number(o.price) || 0);
                const update = (patch) => setDraft({ ...draft, orders: draft.orders.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end">
                    <label className="text-xs font-medium" style={{ color: COLORS.inkMid }}>
                      ETF
                      <select value={o.etfId} onChange={(e) => update({ etfId: e.target.value })}
                        className="mt-1.5 w-full py-2 px-2.5 rounded border text-sm" style={inputStyle}>
                        {ETF_HOLDINGS.map((e) => <option key={e.id} value={e.id}>{e.symbol} — {e.shortLabel}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium" style={{ color: COLORS.inkMid }}>
                      Parts
                      <input type="number" min="0" step="1" value={o.shares} onChange={(e) => update({ shares: e.target.value })}
                        className="mt-1.5 w-full py-2 px-2.5 rounded border text-sm tabular-nums" style={inputStyle} />
                    </label>
                    <label className="text-xs font-medium" style={{ color: COLORS.inkMid }}>
                      Cours d'exécution (€)
                      <input type="number" min="0" step="0.01" value={o.price} onChange={(e) => update({ price: e.target.value })}
                        className="mt-1.5 w-full py-2 px-2.5 rounded border text-sm tabular-nums" style={inputStyle} />
                    </label>
                    <div className="text-xs tabular-nums pb-2.5" style={{ color: COLORS.inkMid }}>
                      {fmtEur2(amount)} + frais {fmtEur2(brokerageFee(amount, o.etfId))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {draft.orders.length < 2 && (
                <button onClick={() => setDraft({ ...draft, orders: [...draft.orders, { etfId: gaps[1]?.id || 'sp500', shares: '', price: '' }] })}
                  className="text-xs font-semibold underline" style={{ color: COLORS.sand }}>
                  + Ajouter une deuxième ligne
                </button>
              )}
              <span className="text-xs tabular-nums" style={{ color: COLORS.inkLight }}>
                Total achats {fmtEur2(draftCost)} · cash après opération {fmtEur2(cashBalance + (Number(draft.deposit) || 0) - draftCost)}
              </span>
            </div>
            {formError && (
              <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-inner text-xs" style={{ backgroundColor: COLORS.negBg, color: COLORS.rust }}>
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {formError}
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={submitForm} className="px-4 py-2.5 rounded-full text-xs font-semibold" style={{ backgroundColor: COLORS.navy, color: '#fff' }}>
                Valider
              </button>
              <button onClick={() => { setFormOpen(false); setDraft(null); }} className="px-4 py-2.5 rounded-full text-xs font-semibold border" style={{ borderColor: COLORS.border, color: COLORS.inkMid }}>
                Annuler
              </button>
            </div>
            <p className="mt-3 text-[11px]" style={{ color: COLORS.inkLight, lineHeight: 1.6 }}>
              La validation met à jour les parts, le prix de revient, le cumul des versements et le solde espèces, puis ajoute l'opération au journal.
            </p>
          </div>
        )}
      </Card>

      {/* Suivi prévu / réalisé */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card padding="p-5" hover>
          <StatBlock label="Mois réalisés" value={`${doneCount} / ${PLAN_MONTHS.length}`} sub="Plan 2027" large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Versé en 2027" value={fmtEur(Math.round(actualDeposited))} sub="Réel, d'après le journal" large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock label="Prévu à ce jour" value={fmtEur(plannedToDate)} sub={`${elapsed.length} mois × ${monthly} €`} large />
        </Card>
        <Card padding="p-5" hover>
          <StatBlock
            label="Écart au plan"
            value={`${actualDeposited - plannedToDate >= 0 ? '+' : '−'}${fmtEur(Math.abs(Math.round(actualDeposited - plannedToDate)))}`}
            sub={actualDeposited - plannedToDate >= 0 ? 'Dans le plan' : 'En retard sur le plan'}
            accent={actualDeposited - plannedToDate >= 0 ? COLORS.forest : COLORS.rust}
            large
          />
        </Card>
      </div>

      {/* Feuille de route */}
      <Card padding="p-0">
        <div className="px-5 sm:px-8 pt-5 sm:pt-7 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="icon-chip"><Target className="w-4 h-4" /></span>
            <div>
              <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Feuille de route 2027</h3>
              <p className="text-xs mt-0.5" style={{ color: COLORS.inkLight }}>
                Prévu : simulation à cours constants du 30/12/2026, {monthly} €/mois. Réalisé : opérations saisies.
              </p>
            </div>
          </div>
          {lastEntry && (
            <button onClick={undoLast} className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full border self-start"
              style={{ borderColor: COLORS.border, color: COLORS.inkMid }}>
              <Undo2 className="w-3.5 h-3.5" /> Annuler la dernière saisie
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: COLORS.cream }}>
                {['Mois', 'Ordre prévu', 'Montant prévu', 'Poids après achat', 'Réalisé', 'Statut'].map((h, i) => (
                  <th key={h} className={`${i === 0 ? 'pl-5 sm:pl-8 text-left' : i >= 2 && i <= 3 ? 'text-right' : 'text-left'} px-4 py-3 text-[10px] uppercase tracking-wider font-medium`} style={{ color: COLORS.inkLight }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={r.key} className="border-t" style={{ borderColor: COLORS.border, backgroundColor: r.status === 'current' ? colorWithAlpha(COLORS.sand, 0.07) : idx % 2 === 0 ? COLORS.paper : COLORS.rowAlt }}>
                  <td className="pl-5 sm:pl-8 px-4 py-3.5 font-semibold whitespace-nowrap" style={{ color: COLORS.ink }}>{monthKeyLabel(r.key)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {r.plan.orders.length === 0 ? <span style={{ color: COLORS.inkLight }}>Report</span> : (
                      <div className="flex flex-col gap-1">
                        {r.plan.orders.map((o) => (
                          <span key={o.id} className="inline-flex items-center gap-2 font-medium tabular-nums" style={{ color: COLORS.ink }}>
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ETF_BY_ID[o.id].color }} />
                            {orderLabel(o)}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap" style={{ color: COLORS.inkMid }}>
                    {fmtEur2(r.plan.spent)}
                    {r.plan.fees > 0 && <span className="block text-[10px]" style={{ color: COLORS.inkLight }}>+ {fmtEur2(r.plan.fees)} de frais</span>}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap text-xs" style={{ color: COLORS.inkMid }}>
                    {r.plan.weights.map((w) => `${Math.round(w.weightPct)}`).join(' / ')} %
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums" style={{ color: COLORS.inkMid }}>
                    {r.actual.length === 0 ? <span style={{ color: COLORS.inkLight }}>—</span> : r.actual.map((e) => (
                      <div key={e.id} className="whitespace-nowrap">
                        <span className="font-semibold" style={{ color: COLORS.ink }}>+{fmtEur(e.deposit || 0)}</span>
                        {(e.orders || []).map((o, k) => (
                          <span key={k}> · {o.shares} × {ETF_BY_ID[o.etfId]?.symbol} à {fmtEur2(o.price)}</span>
                        ))}
                      </div>
                    ))}
                  </td>
                  <td className="px-4 pr-5 sm:pr-8 py-3.5 whitespace-nowrap"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2" style={{ borderColor: COLORS.ink, backgroundColor: COLORS.cream }}>
                <td className="pl-5 sm:pl-8 px-4 py-3.5 font-semibold" style={{ color: COLORS.ink }}>Total 2027</td>
                <td className="px-4 py-3.5 text-xs" style={{ color: COLORS.inkMid }}>{PLAN_MONTHS.length} versements de {monthly} €</td>
                <td className="px-4 py-3.5 text-right tabular-nums font-semibold" style={{ color: COLORS.ink }}>
                  {fmtEur2(roadmap.rows.reduce((s, r) => s + r.spent, 0))}
                  <span className="block text-[10px] font-normal" style={{ color: COLORS.inkLight }}>+ {fmtEur2(roadmap.rows.reduce((s, r) => s + r.fees, 0))} de frais</span>
                </td>
                <td className="px-4 py-3.5 text-right text-[10px]" style={{ color: COLORS.inkLight }}>ESE / ETZ / PAEEM</td>
                <td className="px-4 py-3.5 text-xs tabular-nums font-semibold" style={{ color: COLORS.ink }}>+{fmtEur(Math.round(actualDeposited))}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {/* Règles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <Card>
          <div className="flex items-center gap-3 mb-5">
            <span className="icon-chip"><Shield className="w-4 h-4" /></span>
            <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Règles d'achat mensuel</h3>
          </div>
          <RuleList rules={MONTHLY_RULES} color={COLORS.sand} />
        </Card>
        <Card>
          <div className="flex items-center gap-3 mb-5">
            <span className="icon-chip"><Scale className="w-4 h-4" /></span>
            <h3 className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Rééquilibrage (bande ± {REBALANCE_BAND_PCT} pts)</h3>
          </div>
          <RuleList rules={REBALANCING_RULES} color={COLORS.forest} />
        </Card>
      </div>

      {/* Archive 2026 */}
      <Card>
        <details>
          <summary className="flex items-center gap-3 cursor-pointer select-none">
            <span className="icon-chip"><Archive className="w-4 h-4" /></span>
            <span className="text-lg font-bold" style={{ color: COLORS.ink, letterSpacing: '-0.02em' }}>Plan 2026 (archivé)</span>
            <Badge color={COLORS.inkLight}>Historique</Badge>
          </summary>
          <p className="mt-4 text-sm" style={{ color: COLORS.inkMid, lineHeight: 1.6 }}>
            Ancien plan à 400 €/mois avec une poche d'actions à dividendes. Seules les deux premières étapes ont été réalisées ;
            le dernier achat date du 30/07/2026. Conservé pour mémoire, sans effet sur les calculs.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <tbody>
                {dcaSchedule.map((m) => (
                  <tr key={m.id} className="border-t" style={{ borderColor: COLORS.border, color: COLORS.inkMid }}>
                    <td className="py-2 pr-4 font-semibold whitespace-nowrap">{m.mois} · {m.label}</td>
                    <td className="py-2 pr-4">{m.action}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">{m.qte}</td>
                    <td className="py-2 text-right tabular-nums whitespace-nowrap">{fmtEur(m.montant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>
    </div>
  );
}
