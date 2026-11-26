import { useId, useState } from 'react';
import { fmtAedM, fmtNum, fmtPct, type Inputs, type SankeyData, type Simulation } from '../engine/treasuryEngine';
import { Modal } from './MicroMatrix';
import Sankey from './Sankey';
import MilestoneGantt from './MilestoneGantt';
import RepaymentLadder from './RepaymentLadder';
import { Badge, RoundBtn, Card as EeshaanKolteyCard, CardHead } from './eeshaan-koltey/ui';
import { Expand } from './eeshaan-koltey/icons';
import { ChangeFlash } from './ChangeFlash';

interface KpiProps {
  label: string;
  value: string;
  sub: string;
  tone?: 'amber' | 'neutral' | 'coral';
  className?: string;
}

function Kpi({ label, value, sub, tone = 'neutral', className = '' }: KpiProps) {
  return (
    <EeshaanKolteyCard variant={tone === 'amber' ? 'cream' : 'plain'} className={`min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
        <span className="min-w-0 text-[10.5px] sm:text-[11.5px] font-normal uppercase tracking-wider text-muted">{label}</span>
        {tone === 'amber' && <Badge tone="amber" className="hidden xl:inline-flex">Primary</Badge>}
      </div>
      <div className="break-words text-[20px] sm:text-[24px] xl:text-[26px] font-light tracking-[-0.03em] text-ink tabular-nums">
        <ChangeFlash value={value}>{value}</ChangeFlash>
      </div>
      <div className="mt-1.5 text-[11.5px] sm:text-[12px] font-light text-muted leading-snug">{sub}</div>
    </EeshaanKolteyCard>
  );
}

function SnapshotCell({
  label,
  value,
  note,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  note: string;
  tone?: 'neutral' | 'amber';
}) {
  return (
    <div className={`min-w-0 rounded-[18px] border p-3.5 ${tone === 'amber' ? 'border-[#F4C74B]/50 bg-[#FBF7E9]' : 'border-hair bg-[rgba(246,247,249,0.7)]'}`}>
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 break-words text-[17px] font-light tabular-nums tracking-[-0.02em] text-ink">
        <ChangeFlash value={value}>{value}</ChangeFlash>
      </div>
      <div className="mt-0.5 text-[11px] font-light leading-snug text-muted">{note}</div>
    </div>
  );
}

function SnapshotImpact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">{label}</div>
      <div className="mt-0.5 break-words text-[14px] font-semibold tabular-nums text-ink">{value}</div>
    </div>
  );
}

export default function Dashboard({ sim, inputs }: { sim: Simulation; inputs: Inputs }) {
  const surplusPositive = sim.totalProjectSurplus >= 0;
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] sm:text-[26px] font-light leading-tight tracking-[-0.02em] text-ink">
            Exec Committee Dashboard
          </h2>
          <p className="mt-0.5 text-[12.5px] sm:text-[13px] font-light text-muted">
            Underwriting snapshot for {fmtNum(sim.nsa)} sf NSA scheme at AED {fmtNum(inputs.sellingPricePsf)}/sf · {inputs.financingArr}% ARR · {inputs.promiseHorizonYears}-yr promise horizon ({sim.premiumMultiple.toFixed(3)}×) · {inputs.projectDurationYears}-yr programme
          </p>
        </div>
        <Badge tone={surplusPositive ? 'mint' : 'coral'} dot>
          {surplusPositive ? `Profitable · ${sim.margin.toFixed(1)}% margin` : 'Funding Shortfall'}
        </Badge>
      </div>

      {sim.shortfall > 0 && (
        <EeshaanKolteyCard variant="flat" className="p-4 border-coral/30 bg-[#FEECEA]/60 text-[#96291D] text-[12.5px] sm:text-[13px]">
          <b>Funding Shortfall Alert:</b> GDV does not cover Total Development Cost by {fmtAedM(sim.shortfall)}.
          The repayment ladder settles obligations in priority order, so land partner return is impaired first.
        </EeshaanKolteyCard>
      )}

      {/* KPI row in Eeshaan Koltey Card style */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-5">
        <Kpi
          label="Gross Dev Value (GDV)"
          value={fmtAedM(sim.gdv)}
          sub={`${fmtNum(sim.nsa)} sf × AED ${fmtNum(inputs.sellingPricePsf)}`}
          tone="amber"
        />
        <Kpi
          label="Total Dev Cost (TDC)"
          value={fmtAedM(sim.totalDevelopmentCost)}
          sub="Land + debt principal + compounded financing"
        />
        <Kpi
          label="Finance Partner Capital"
          value={fmtAedM(sim.forcedDrawAmount + sim.premiumCapital)}
          sub={`${fmtAedM(sim.premiumCapital)} Premium Capital + ${fmtAedM(sim.forcedDrawAmount)} B advanced · ${fmtAedM(sim.partnerCapitalCommitted)} committed`}
        />
        <Kpi
          label="Financing Cost · Net"
          value={fmtAedM(sim.totalFinancingCost)}
          sub={`${fmtAedM(sim.premiumCost)} Premium cost @ ${sim.premiumMultiple.toFixed(3)}× · hurdle on drawn B · yield credited`}
        />
        <Kpi
          className="col-span-2 sm:col-span-1"
          label="Unallocated Project Surplus"
          value={fmtAedM(sim.totalProjectSurplus)}
          sub={`${sim.margin.toFixed(1)}% margin on GDV`}
          tone={surplusPositive ? 'amber' : 'coral'}
        />
      </div>

      {/* Treasury Snapshot · three-wallet policy */}
      <EeshaanKolteyCard variant="plain" className="p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-4 mb-4">
          <div className="min-w-0">
            <h3 className="text-[16px] sm:text-[17px] font-medium tracking-tight text-ink">Treasury Snapshot · Three-Wallet Policy</h3>
            <p className="mt-0.5 text-[12px] sm:text-[12.5px] font-light text-muted">
              Base case assumes buyer-first funding; Wallet B remains invested unless advanced. Financing cost is charged only on capital locked or actually drawn.
            </p>
          </div>
          <Badge tone={sim.isIdealBase ? 'mint' : 'amber'} dot>
            {sim.pathLabel}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <SnapshotCell label="Premium Capital · RERA 20% + Working Capital" value={fmtAedM(sim.premiumCapital)} note={`${fmtAedM(sim.premiumReraLock)} lock + ${fmtAedM(sim.premiumWorkingCapital)} WC · ${fmtAedM(sim.premiumCost)} @ ${sim.premiumMultiple.toFixed(3)}×`} tone="amber" />
          <SnapshotCell label="Wallet B · drawn" value={fmtAedM(sim.forcedDrawAmount)} note={`${fmtNum(sim.walletBDrawnPctOfReserve, 1)}% of ${fmtAedM(sim.walletBPool)} reserve`} />
          <SnapshotCell label="Wallet B · still invested" value={fmtAedM(sim.walletBInvested)} note={`${fmtNum(sim.walletBInvestedPctOfReserve, 1)}% invested · no hurdle until advanced`} />
          <SnapshotCell label="Yield earned" value={fmtAedM(sim.walletBYield)} note={`${fmtPct(inputs.walletBYieldPct, 2)} p.a. on still-invested B`} />
          <SnapshotCell label="Hurdle on drawn B" value={fmtAedM(sim.walletBHurdle)} note={`${fmtNum(inputs.walletBHurdlePct, 2)}% p.a. on advanced balances`} />
          <SnapshotCell label="Net carry" value={fmtAedM(sim.walletBNetCarry)} note={`Yield − hurdle − ${fmtAedM(sim.commitmentFees)} fees`} />
          <SnapshotCell label="Developer surplus" value={fmtAedM(sim.totalProjectSurplus)} note={`${fmtPct(sim.margin, 2)} margin on GDV`} tone="amber" />
          <SnapshotCell label="Ideal base surplus" value={fmtAedM(sim.idealTotalProjectSurplus)} note={`${fmtPct(sim.idealMargin, 2)} reference margin · B fully invested`} />
        </div>

        {!sim.isIdealBase && (
          <div className="mt-3 grid grid-cols-2 gap-3 rounded-[18px] border border-[#FBE6A4] bg-[#FDF6E3] p-3.5 sm:grid-cols-5">
            <SnapshotImpact label="Hurdle on forced draw" value={fmtAedM(sim.forcedDrawHurdle)} />
            <SnapshotImpact label="Yield forgone" value={fmtAedM(sim.yieldForgone)} />
            <SnapshotImpact label="Net carry change" value={fmtAedM(sim.netCarryChange)} />
            <SnapshotImpact label="Surplus impact" value={fmtAedM(sim.surplusImpact)} />
            <SnapshotImpact label="Margin impact" value={`${sim.marginImpactPp.toFixed(2)} pp`} />
          </div>
        )}
        <p className="mt-3 text-[11.5px] font-light leading-relaxed text-muted">
          Ideal base case keeps B invested while practical runs price forced draws. Wallet C applied {fmtAedM(sim.walletCApplied)} buyer-first;
          drawn B is a priced backstop, not assumed baseline funding.
        </p>
      </EeshaanKolteyCard>

      {/* Stage-linked debt tranche strip */}
      <EeshaanKolteyCard variant="plain" className="p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-4 mb-4">
          <div className="min-w-0">
            <h3 className="text-[16px] sm:text-[17px] font-medium tracking-tight text-ink">Wallet B Stage-linked Draw Rights</h3>
            <p className="mt-0.5 text-[12px] sm:text-[12.5px] font-light text-muted">
              Pre-Development plus 20%, 40%, 60%, 80% and Handover buckets. Hurdle is charged only on capital actually advanced; every undrawn bucket earns the user-keyed yield.
            </p>
          </div>
          <Badge tone={sim.isIdealBase ? 'mint' : 'amber'} dot>
            {sim.isIdealBase ? `${fmtAedM(sim.walletBInvested)} still invested` : `${fmtAedM(sim.forcedDrawAmount)} advanced`}
          </Badge>
        </div>

        <div className="space-y-2">
          {sim.trancheSchedule.map((tranche) => {
            const capacityPct = sim.totalDebtFacility > 0 ? (tranche.capacity / sim.totalDebtFacility) * 100 : 0;
            const drawnShare = tranche.capacity > 0 ? (tranche.drawn / tranche.capacity) * 100 : 0;
            return (
              <div key={tranche.id} className="rounded-[18px] border border-hair bg-[rgba(246,247,249,0.7)] px-3.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-ink" style={{ background: tranche.color }}>{tranche.id === 'predev' ? 'PD' : tranche.id}</span>
                    <div className="min-w-0">
                      <span className="block text-[12.5px] font-medium text-ink">{tranche.label}</span>
                      <span className="text-[11px] font-light text-muted">
                        {tranche.gate} · {tranche.drawPct >= 99.999 ? 'Fully advanced' : tranche.drawPct <= 0.001 ? 'Fully invested' : `${fmtNum(tranche.drawPct)}% advanced`} · M{tranche.drawMonth} · fee {fmtNum(tranche.commitmentFeePct, 2)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-baseline gap-3 text-right">
                    <span className="text-[12px] font-light tabular-nums text-muted">{fmtAedM(tranche.drawn)} drawn</span>
                    <span className="text-[13px] font-medium tabular-nums text-ink">{fmtAedM(tranche.capacity)}</span>
                  </div>
                </div>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[rgba(22,24,28,0.06)]">
                  <div className="h-full" style={{ width: `${capacityPct * (drawnShare / 100)}%`, background: tranche.color }} />
                  <div className="h-full" style={{ width: `${capacityPct * (1 - drawnShare / 100)}%`, background: 'rgba(22,24,28,0.16)' }} />
                </div>
                <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-[10.5px] font-light text-muted">
                  <span>{fmtAedM(tranche.interest)} hurdle · {fmtAedM(tranche.commitmentFee)} fee</span>
                  <span>{tranche.undrawn > 0.5 ? `${fmtAedM(tranche.yieldEarned)} yield · ${fmtAedM(tranche.yieldForgone)} forgone` : 'Fully advanced · no yield'}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[18px] bg-[rgba(246,247,249,0.7)] px-4 py-3">
            <div className="text-[10.5px] font-medium uppercase tracking-wider text-muted">B still invested</div>
            <div className="mt-0.5 text-[18px] font-light tabular-nums text-ink"><ChangeFlash value={sim.walletBInvested}>{fmtAedM(sim.walletBInvested)}</ChangeFlash></div>
            <div className="text-[11px] font-light text-muted">earns {fmtAedM(sim.walletBYield)} · no hurdle</div>
          </div>
          <div className="rounded-[18px] bg-[rgba(246,247,249,0.7)] px-4 py-3">
            <div className="text-[10.5px] font-medium uppercase tracking-wider text-muted">Forced-draw cost vs ideal</div>
            <div className="mt-0.5 text-[18px] font-light tabular-nums text-ink"><ChangeFlash value={sim.surplusImpact}>{fmtAedM(sim.surplusImpact)}</ChangeFlash></div>
            <div className="text-[11px] font-light text-muted">hurdle {fmtAedM(sim.forcedDrawHurdle)} · yield forgone {fmtAedM(sim.yieldForgone)}</div>
          </div>
          <div className="rounded-[18px] bg-[#FDF6E3] border border-[#FBE6A4] px-4 py-3">
            <div className="text-[10.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Developer surplus · live</div>
            <div className="mt-0.5 text-[18px] font-light tabular-nums text-ink"><ChangeFlash value={sim.totalProjectSurplus}>{fmtAedM(sim.totalProjectSurplus)}</ChangeFlash></div>
            <div className="text-[11px] font-normal text-[#7A4A0E]">{fmtPct(sim.margin, 2)} margin · ideal {fmtAedM(sim.idealTotalProjectSurplus)}</div>
          </div>
        </div>
      </EeshaanKolteyCard>

      {/* 1 + 2 · Dual Sankey scoreboard in responsive grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SankeyCanvasCard
          index="1"
          title="Three-Wallet Underwriting & Fiscal Capitalisation"
          subtitle="Finance Partner capital splits into Premium Capital (RERA 20% of construction + Working Capital, always advanced) and flexible Wallet B. B is shown advanced versus still invested; uses are funded buyer-first from Wallet C, with drawn B covering only the residual."
          hint={`Partner capital ${fmtAedM(sim.partnerCapitalCommitted)} · Premium Capital ${fmtAedM(sim.premiumCapital)} @ ${sim.premiumMultiple.toFixed(3)}× · B drawn ${fmtAedM(sim.forcedDrawAmount)} / still invested ${fmtAedM(sim.walletBInvested)} · yield ${fmtAedM(sim.walletBYield)} · hurdle ${fmtAedM(sim.walletBHurdle)}.`}
          data={sim.underwritingSankey}
          uidSeed="macro-flow"
          balanced={sim.underwritingFlowAudit.balanced}
        >
          <div className="grid grid-cols-2 gap-3 border-t border-hair px-5 py-3.5 text-xs sm:grid-cols-4 bg-[rgba(246,247,249,0.5)]">
            <MiniStat label="Premium Capital @ multiple" value={`${fmtAedM(sim.premiumCapital)} @ ${sim.premiumMultiple.toFixed(3)}×`} />
            <MiniStat label="B drawn / still invested" value={`${fmtAedM(sim.forcedDrawAmount)} / ${fmtAedM(sim.walletBInvested)}`} />
            <MiniStat label="Yield earned" value={fmtAedM(sim.walletBYield)} />
            <MiniStat label="Hurdle on drawn" value={fmtAedM(sim.walletBHurdle)} />
          </div>
        </SankeyCanvasCard>

        <SankeyCanvasCard
          index="2"
          title="Escrow & Buyer-First Disbursement"
          subtitle="Unlocked escrow is the primary construction pay source; Wallet B is the backstop. Statutory retention and defects remain ring-fenced before settlement."
          hint={`Unlocked escrow ${fmtAedM(sim.unlockedPool)} is applied to project uses first; Wallet B ${sim.isIdealBase ? 'remains fully invested with no advance' : `has ${fmtAedM(sim.forcedDrawAmount)} advanced as a priced backstop`}.`}
          data={sim.escrowSankey}
          uidSeed="op-flow"
          balanced={sim.escrowFlowAudit.balanced}
        >
          <div className="grid grid-cols-2 gap-3 border-t border-hair px-5 py-3.5 text-xs sm:grid-cols-4 bg-[rgba(246,247,249,0.5)]">
            <MiniStat label="Unlocked escrow · pay first" value={fmtAedM(sim.unlockedPool)} />
            <MiniStat label="B backstop · advanced" value={fmtAedM(sim.forcedDrawAmount)} />
            <MiniStat label="B still invested" value={fmtAedM(sim.walletBInvested)} />
            <MiniStat label="Retention / defects" value={`${fmtAedM(sim.retentionPool)} / ${fmtAedM(sim.defectsPool)}`} />
          </div>
        </SankeyCanvasCard>
      </div>

      {/* Escrow detail strip */}
      <EeshaanKolteyCard
        variant="plain"
        className="p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="text-[16px] sm:text-[17px] font-medium tracking-tight text-ink">
              Escrow Protection &amp; Wallet Composition
            </h3>
            <p className="mt-0.5 text-[12px] sm:text-[12.5px] font-light text-muted">
              Dubai Law No. 8 of 2007 three-way escrow split alongside dedicated upfront operating wallets.
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <EscrowTier
            color="#7BB694"
            label="Milestone-Unlocked Operating Capital"
            value={sim.unlockedPool}
            pct={(sim.unlockedPool / Math.max(sim.gdv, 1)) * 100}
            note="GDV − retention − defects lock"
          />
          <EscrowTier
            color="#F4C74B"
            label={`${fmtNum(sim.retentionPctEff, 1)}% Active Project Retention`}
            value={sim.retentionPool}
            pct={sim.retentionPctEff}
            note="Withheld from draws until completion"
          />
          <EscrowTier
            color="#FA6C5D"
            label={`${sim.defectsPct}% Ring-Fenced Defects Liability`}
            value={sim.defectsPool}
            pct={sim.defectsPct}
            note={`Locked M${sim.handoverMonth} → M${sim.dlpEndMonth}`}
            locked
          />
          <EscrowTier
            color="#AEBEE9"
            label="Dedicated Site Wallets"
            value={sim.operatingWalletTotal}
            pct={(sim.operatingWalletTotal / Math.max(sim.gdv, 1)) * 100}
            note="Construction, working capital, soft costs & PMC"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="min-w-0">
            <h4 className="mb-2.5 text-[11.5px] sm:text-[12px] font-medium uppercase tracking-wider text-muted">
              Construction vs Collection Timeline · 12-Month Defects Liability Period
            </h4>
            <MilestoneGantt sim={sim} />
          </div>
          <div className="min-w-0 space-y-3">
            <h4 className="text-[11.5px] sm:text-[12px] font-medium uppercase tracking-wider text-muted">
              Wallet Composition &amp; Repayment Coverage
            </h4>
            <div className="space-y-2">
              {sim.walletLedger.map((wallet) => (
                <div
                  key={wallet.id}
                  className="rounded-[18px] bg-[rgba(246,247,249,0.7)] px-3.5 py-3 sm:px-4 border border-hair flex items-baseline justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[13px] font-medium text-ink">{wallet.label}</span>
                    <div className="text-[11.5px] font-light text-muted">{wallet.note}</div>
                  </div>
                  <span className="shrink-0 text-[13.5px] sm:text-[14px] font-medium tabular-nums text-ink">{fmtAedM(wallet.value)}</span>
                </div>
              ))}
            </div>

            <div
              className={`rounded-[18px] p-3.5 sm:p-4 text-[12px] sm:text-[12.5px] leading-relaxed border ${
                sim.repaymentShortfall > 0.05
                  ? 'bg-[#FEECEA] text-[#96291D] border-[#FCD6D2]'
                  : 'bg-[#EFF6F1] text-[#2F5C44] border-[#CFE3D6]'
              }`}
            >
              <b>Unlocked repayment coverage: {fmtNum(sim.repaymentCoveragePct, 1)}%.</b>{' '}
              {sim.repaymentShortfall > 0.05
                ? `${fmtAedM(sim.repaymentShortfall)} of principal, interest or land remains unsettled in this unlocked-pool view.`
                : `Principal, accrued interest and land are covered in full; ${fmtAedM(sim.unlockedSettlementSurplus)} surplus remains.`}
            </div>
          </div>
        </div>
      </EeshaanKolteyCard>

      {/* 3. Priority Ladder */}
      <EeshaanKolteyCard variant="plain" className="p-4 sm:p-6">
        <CardHead
          title="Capital Return Priority Repayment Ladder"
          sub="GDV settles obligations strictly bottom-up: financier principal → interest → land partner return → retained surplus"
          className="mb-4"
        />
        <RepaymentLadder sim={sim} />
      </EeshaanKolteyCard>
    </div>
  );
}

function EscrowTier({
  color,
  label,
  value,
  pct,
  note,
  locked,
}: {
  color: string;
  label: string;
  value: number;
  pct: number;
  note: string;
  locked?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-[20px] p-4 border ${
        locked ? 'bg-[#FEECEA]/70 border-[#FCD6D2]' : 'bg-white border-hair shadow-sm'
      }`}
    >
      <div className="flex items-start gap-2 text-[11px] font-normal uppercase tracking-wider text-muted">
        <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
        <span className="min-w-0">
          {locked && '🔒 '}
          {label}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[19px] sm:text-[20px] font-light tabular-nums text-ink">{fmtAedM(value)}</span>
        <span className="shrink-0 text-[12px] font-medium tabular-nums text-muted">{pct.toFixed(1)}%</span>
      </div>
      <div className="text-[11.5px] font-light text-muted mt-0.5">{note}</div>
    </div>
  );
}

function SankeyCanvasCard({
  index,
  title,
  subtitle,
  hint,
  data,
  uidSeed,
  balanced,
  children,
}: {
  index: string;
  title: string;
  subtitle: string;
  hint: string;
  data: SankeyData;
  uidSeed: string;
  balanced: boolean;
  children?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const headingId = useId();

  return (
    <>
      <EeshaanKolteyCard className="min-w-0 flex flex-col overflow-hidden border-hair">
        <header className="flex items-start justify-between gap-3 border-b border-hair px-4 py-3.5 sm:px-5 sm:py-4 bg-[rgba(246,247,249,0.5)]">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-medium text-white">
              {index}
            </span>
            <div className="min-w-0">
              <h3 id={headingId} className="text-[14.5px] sm:text-[15px] font-medium tracking-tight text-ink">
                {title}
              </h3>
              <p className="mt-0.5 text-[12px] font-light text-muted leading-tight">{subtitle}</p>
            </div>
          </div>
          <RoundBtn
            icon={<Expand />}
            label="Expand Canvas"
            size={36}
            tone="outline"
            onClick={() => setExpanded(true)}
          />
        </header>

        <div className="p-3 bg-white/70 min-w-0">
          <p className="mb-1.5 text-[11px] font-light text-muted sm:hidden">
            ← Swipe diagram horizontally or tap any flow ribbon →
          </p>
          <Sankey
            uid={`${uidSeed}-mini`}
            data={data}
            width={1360}
            height={520}
            marginLeft={186}
            marginRight={196}
            minWidth={620}
            compact
            showInspector
            className="w-full"
            format={fmtAedM}
          />
        </div>

        <div className="mt-auto">{children}</div>
      </EeshaanKolteyCard>

      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        size="fullscreen"
        closeLabel="Minimize Canvas"
        badge={`Diagram ${index}`}
        title={title}
        subtitle={hint}
        footerLeft={
          <span className={balanced ? 'text-[#2F5C44]' : 'text-[#96291D]'}>
            {balanced ? '✓ Flow conservation verified to AED 0.05.' : 'Review current capital allocations.'} Tap or hover any ribbon to inspect.
          </span>
        }
      >
        <div className="rounded-[18px] sm:rounded-[22px] bg-white p-3 sm:p-5 border border-hair">
          <Sankey
            uid={`${uidSeed}-modal`}
            data={data}
            width={1600}
            height={900}
            marginLeft={290}
            marginRight={300}
            minWidth={780}
            className="h-[64dvh] sm:h-[74vh] min-h-[340px] sm:min-h-[500px]"
            format={(v) => `AED ${fmtNum(v, 2)}`}
          />
        </div>
      </Modal>
    </>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-normal uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-0.5 text-[13.5px] font-medium tabular-nums text-ink">{value}</div>
    </div>
  );
}
