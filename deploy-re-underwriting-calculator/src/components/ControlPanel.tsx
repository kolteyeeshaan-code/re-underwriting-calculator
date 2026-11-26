import {
  MILESTONE_KEYS,
  fmtNum,
  fmtAedM,
  fmtPct,
  parseNumericInput,
  parseTreasuryNumber,
  type Inputs,
  type MicroKey,
  type MicroState,
  type MilestoneKey,
  type Simulation,
  type DebtTranche,
  type TrancheId,
  type WalletATreatment,
  TRANCHE_META,
  WALLET_A_TREATMENTS,
} from '../engine/treasuryEngine';
import { Card, Field, Stat } from './ui';
import { AggregateStrip, MicroTable, Modal, type MicroRow } from './MicroMatrix';
import { PillBtn, Badge } from './eeshaan-koltey/ui';
import { Expand, Refresh } from './eeshaan-koltey/icons';
import { useState } from 'react';
import { EkSlider } from './EkSlider';
import { ChangeFlash } from './ChangeFlash';

interface Props {
  inputs: Inputs;
  micro: MicroState;
  tranches: DebtTranche[];
  sim: Simulation;
  update: (k: keyof Inputs, v: number) => void;
  updateMicro: (k: MicroKey, v: number) => void;
  updateTranche: (id: TrancheId, patch: Partial<Omit<DebtTranche, 'id'>>) => void;
  updateWalletATreatment: (treatment: WalletATreatment) => void;
  resetTranches: () => void;
  sizeTranchesToRequirement: () => void;
  applyIdealBaseCase: () => void;
  applyForcedDrawCase: () => void;
  resetMicro: () => void;
  reset: () => void;
  onNext: () => void;
}

const MILESTONE_META: Record<MilestoneKey, { label: string; sub: string; color: string }> = {
  buyerMilestone1: { label: 'Booking / 20% Milestone', sub: 'Ground & foundation', color: '#F4C74B' },
  buyerMilestone2: { label: '40% Milestone', sub: 'Structural core', color: '#F0A93B' },
  buyerMilestone3: { label: '60% Milestone', sub: 'MEP & facade', color: '#AEBEE9' },
  buyerMilestone4: { label: '80% Milestone', sub: 'Interior fit-out', color: '#8CA0DC' },
};

const C = {
  land: '#579973',
  closing: '#7BB694',
  hard: '#F4C74B',
  soft: '#AEBEE9',
  buffer: '#FA6C5D',
};

const pctOf = (v: number, total: number) => (total > 0 ? (v / total) * 100 : 0);
const aedFull = (v: number) => `AED ${fmtNum(v)}`;
const psf = (v: number) => `${fmtNum(v, 2)}`;

/** Tranche-strip metric tile: wraps its label instead of truncating it. */
function TrancheStat({
  label,
  value,
  sub,
  title,
  tone = 'light',
}: {
  label: string;
  value: string;
  /** Native tooltip explaining the figure. */
  title?: string;
  sub?: string;
  tone?: 'light' | 'dark' | 'amber';
}) {
  return (
    <div
      title={title}
      className={`min-w-0 rounded-[18px] p-3 sm:p-3.5 ${
        tone === 'amber'
          ? 'bg-[#FBF7E9] border border-[#F4C74B]/50 shadow-sm'
          : tone === 'dark'
            ? 'bg-[#16181C] text-white shadow-md'
            : 'bg-white border border-[rgba(22,24,28,0.09)] shadow-sm'
      }`}
    >
      <div className={`text-[10px] sm:text-[10.5px] font-medium uppercase tracking-wider leading-tight ${tone === 'dark' ? 'text-white/70' : 'text-[#5F646B]'}`}>
        {label}
      </div>
      <div className={`mt-1 break-words text-[16px] sm:text-[18px] xl:text-[19px] font-semibold tracking-tight tabular-nums ${tone === 'dark' ? 'text-white' : 'text-[#16181C]'}`}>
        <ChangeFlash value={value}>{value}</ChangeFlash>
      </div>
      {sub && (
        <div className={`mt-0.5 break-words text-[11px] leading-snug ${tone === 'dark' ? 'text-white/60' : 'text-[#5F646B]'}`}>{sub}</div>
      )}
    </div>
  );
}

function ExpandButton({ onClick, count }: { onClick: () => void; count: string }) {
  return (
    <PillBtn
      tone="soft"
      onClick={onClick}
      icon={<Expand className="h-3.5 w-3.5" />}
      className="px-3 py-1.5 sm:px-4 sm:py-2 text-[12px] sm:text-[13px]"
    >
      <span>Expand Micro-Matrix</span>
      <span className="ml-1 rounded-full bg-[rgba(22,24,28,0.06)] px-2 py-0.5 text-[10.5px] font-medium text-ink">
        {count}
      </span>
    </PillBtn>
  );
}

interface Segment {
  label: string;
  value: number;
  color: string;
}

function MiniStack({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-[rgba(22,24,28,0.06)]">
        {segments.map((s) => (
          <div key={s.label} className="h-full" style={{ width: `${pctOf(s.value, total)}%`, background: s.color }} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5">
        {segments.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-[11.5px] font-light text-[#5F646B]">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
            {s.label} <b className="tabular-nums text-[#16181C] font-medium">{pctOf(s.value, total).toFixed(0)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function SummaryTile({
  title,
  value,
  unit,
  sub,
  segments,
  children,
  accent,
  className = '',
}: {
  title: string;
  value: string;
  unit: string;
  sub?: string;
  segments?: Segment[];
  children?: React.ReactNode;
  accent: string;
  className?: string;
}) {
  return (
    <div className={`relative flex min-w-0 sm:min-w-[220px] flex-1 basis-full sm:basis-[220px] flex-col overflow-hidden rounded-[20px] bg-white p-3.5 sm:p-4 border border-[rgba(22,24,28,0.08)] shadow-sm ${className}`}>
      <div className="absolute inset-y-0 left-0 w-1 rounded-l" style={{ background: accent }} />
      <div className="text-[11px] font-normal uppercase tracking-wider text-[#5F646B]">{title}</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
        <span className="text-[20px] sm:text-[22px] font-light tabular-nums tracking-tight text-[#16181C]">{value}</span>
        <span className="text-[12px] font-normal text-[#5F646B]">{unit}</span>
      </div>
      {sub && <div className="mt-0.5 break-words text-[11.5px] sm:text-[12px] font-light text-[#5F646B]">{sub}</div>}
      {segments && <div className="mt-3">{<MiniStack segments={segments} />}</div>}
      {children && <div className="mt-4 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

const Formula = ({ children }: { children: React.ReactNode }) => (
  <code className="mt-1 block rounded-[12px] bg-[#16181C] px-3 py-2 font-mono text-[11px] text-[#F4C74B] leading-relaxed">
    {children}
  </code>
);

export default function ControlPanel({ inputs, micro, tranches, sim, update, updateMicro, updateTranche, updateWalletATreatment, resetTranches, sizeTranchesToRequirement, applyIdealBaseCase, applyForcedDrawCase, resetMicro, reset, onNext }: Props) {
  const u = (k: keyof Inputs) => (v: number) => update(k, v);
  const [modal, setModal] = useState<null | 'land' | 'costs'>(null);
  const close = () => setModal(null);

  const gfa = sim.gfa;
  const hardTotal = inputs.constructionCostGfa;
  const softTotal = inputs.approvalsCostGfa;
  const bufferPct = inputs.escalationsPct + inputs.contingenciesPct;
  const bufferAed = sim.escalations + sim.contingencies;
  const loadedHard = hardTotal * (1 + bufferPct / 100);

  /* ---- land matrix rows ---- */
  const landRows: MicroRow[] = [
    {
      key: 'landPurchase',
      label: 'Land Purchase Price (Base)',
      sublabel: 'Agreed consideration for the plot',
      tip: (
        <>
          <b>Base land consideration.</b> Absolute agreed plot consideration.
          <Formula>Securitised Land Value = Purchase Price + Closing Costs</Formula>
        </>
      ),
      value: micro.landPurchase,
      unit: 'AED',
      step: 1_000_000,
      onChange: (v) => updateMicro('landPurchase', v),
      share: pctOf(micro.landPurchase, inputs.landValue),
      impact: fmtAedM(micro.landPurchase),
    },
    {
      key: 'landClosing',
      label: 'Closing Costs & Stamp Duty',
      sublabel: `Transaction costs · ${pctOf(micro.landClosing, micro.landPurchase).toFixed(2)}% of base`,
      tip: (
        <>
          <b>Transaction friction.</b> Capitalised DLD transfer fee (4%), registration and brokerage.
          <Formula>Closing % of base = Closing ÷ Purchase Price</Formula>
        </>
      ),
      value: micro.landClosing,
      unit: 'AED',
      step: 100_000,
      onChange: (v) => updateMicro('landClosing', v),
      share: pctOf(micro.landClosing, inputs.landValue),
      impact: fmtAedM(micro.landClosing),
    },
  ];

  /* ---- hard rows ---- */
  const hardRow = (key: MicroKey, label: string, sublabel: string, tipBody: string): MicroRow => ({
    key,
    label,
    sublabel,
    tip: (
      <>
        <b>{label}.</b> {tipBody}
        <Formula>AED impact = rate × GFA ({fmtNum(gfa)} sf)</Formula>
      </>
    ),
    value: micro[key],
    unit: 'AED / GFA sf',
    step: 1,
    onChange: (v) => updateMicro(key, v),
    share: pctOf(micro[key], hardTotal),
    impact: fmtAedM(micro[key] * gfa),
  });

  const hardRows: MicroRow[] = [
    hardRow('hardCivil', 'Site Prep & Civil Works', 'Enabling, excavation, piling, substructure', 'Enabling works, excavation, shoring and substructure packages.'),
    hardRow('hardStructural', 'Structural & Core Construction', 'Frame, slabs, vertical core, building envelope', 'Reinforced frame, slabs, vertical cores and facade envelope.'),
    hardRow('hardFinishes', 'Interior Fit-Out & Finishes', 'Internal finishes, joinery, MEP architectural fit-out', 'Internal finishes, joinery, fixtures and fit-out packages.'),
  ];

  const softRow = (key: MicroKey, label: string, sublabel: string, tipBody: string): MicroRow => ({
    key,
    label,
    sublabel,
    tip: (
      <>
        <b>{label}.</b> {tipBody}
        <Formula>AED impact = rate × GFA ({fmtNum(gfa)} sf)</Formula>
      </>
    ),
    value: micro[key],
    unit: 'AED / GFA sf',
    step: 0.5,
    onChange: (v) => updateMicro(key, v),
    share: pctOf(micro[key], softTotal),
    impact: fmtAedM(micro[key] * gfa),
  });

  const softRows: MicroRow[] = [
    softRow('softDesign', 'Architectural & Engineering Design', 'Concept through IFC drawings', 'Consultant design fees from concept through IFC.'),
    softRow('softPermits', 'Permits & Municipal Fees', 'DDA, Trakhees, DEWA, NOC clearances', 'Building permits, authority approvals and connection fees.'),
    softRow('softLegal', 'Legal & Professional Retainers', 'Counsel, audit, RERA escrow compliance', 'Legal counsel, audit and RERA escrow setup.'),
    softRow('softMarketing', 'Marketing & Sales Commissions', 'Launch gallery, campaigns, broker network', 'Launch campaign, sales gallery and brokerage.'),
  ];

  const bufferRows: MicroRow[] = [
    {
      key: 'escalationsPct',
      label: 'Project Escalations',
      sublabel: 'Price inflation cushion over build period',
      tip: (
        <>
          <b>Escalation premium</b> loaded on total Hard Costs.
          <Formula>Escalations = Hard × GFA × {inputs.escalationsPct}%</Formula>
        </>
      ),
      value: inputs.escalationsPct,
      unit: '% of Hard',
      step: 0.1,
      onChange: u('escalationsPct'),
      share: pctOf(inputs.escalationsPct, bufferPct),
      impact: fmtAedM(sim.escalations),
    },
    {
      key: 'contingenciesPct',
      label: 'Project Contingencies',
      sublabel: 'Unforeseen site and procurement risk',
      tip: (
        <>
          <b>Contingency premium</b> loaded on total Hard Costs.
          <Formula>Contingency = Hard × GFA × {inputs.contingenciesPct}%</Formula>
        </>
      ),
      value: inputs.contingenciesPct,
      unit: '% of Hard',
      step: 0.1,
      onChange: u('contingenciesPct'),
      share: pctOf(inputs.contingenciesPct, bufferPct),
      impact: fmtAedM(sim.contingencies),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title + Action Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] sm:text-[26px] font-light leading-tight tracking-[-0.02em] text-[#16181C]">
            Underwriting Control Panel
          </h2>
          <p className="mt-0.5 text-[12.5px] sm:text-[13px] font-normal text-[#5F646B] max-w-2xl">
            Live parameter matrix. Adjust any parameter below to immediately recalculate the dual-Sankey capital flow, Wallet B carry, priority ladder, and developer surplus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PillBtn tone="soft" icon={<Refresh />} onClick={reset}>
            Reset Defaults
          </PillBtn>
          <PillBtn tone="dark" onClick={onNext}>
            View Exec Dashboard →
          </PillBtn>
        </div>
      </div>

      {/* High-level live metrics strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat tone="dark" label="Implied GFA" value={`${fmtNum(sim.gfa)} sf`} />
        <Stat tone="dark" label="Net Saleable Area" value={`${fmtNum(sim.nsa)} sf`} />
        <Stat tone="dark" label="Gross Dev Value" value={fmtAedM(sim.gdv)} />
        <Stat tone="dark" label="Total Dev Cost" value={fmtAedM(sim.totalDevelopmentCost)} />
        <Stat tone="dark" label="External Debt Req" value={fmtAedM(sim.externalDebtRequired)} />
        <Stat tone="amber" label="Project Surplus" value={fmtAedM(sim.totalProjectSurplus)} sub={`${sim.margin.toFixed(1)}% margin`} />
      </div>

      <div className="flex flex-wrap gap-5 sm:gap-6">
        {/* Card 1: Land */}
        <Card
          className="min-w-0 sm:min-w-[320px] flex-1 basis-full lg:basis-[460px]"
          icon="01"
          title="Land &amp; Asset Parameters"
          subtitle="Plot footprint and permissible envelope drive GFA and sellable economic area."
          right={<ExpandButton onClick={() => setModal('land')} count="2 items" />}
        >
          <div className="flex flex-wrap gap-4">
            <Field label="Plot Parcel Size" unit="sqft" value={inputs.parcelSize} onChange={u('parcelSize')} step={100} />
            <Field label="Permissible FAR" unit="x" value={inputs.far} onChange={u('far')} step={0.01} slider sliderMax={6} />
            <Field label="FAR Efficiency (E)" unit="%" value={inputs.farEfficiency} onChange={u('farEfficiency')} step={1} max={100} slider sliderMax={100} />
          </div>

          <SummaryTile
            className="mt-5"
            accent={C.land}
            title="Securitised Land Value · Aggregated"
            value={fmtAedM(inputs.landValue)}
            unit="AED"
            sub={`${aedFull(inputs.landValue)} = Base purchase + transaction friction`}
            segments={[
              { label: 'Purchase price', value: micro.landPurchase, color: C.land },
              { label: 'Closing & stamp duty', value: micro.landClosing, color: C.closing },
            ]}
          >
            <Field
              label="Override aggregate"
              unit="AED"
              value={Math.round(inputs.landValue)}
              onChange={u('landValue')}
              step={1_000_000}
              proRata
            />
          </SummaryTile>

          <p className="mt-4 text-[12px] font-normal text-[#5F646B]">
            GFA = {fmtNum(inputs.parcelSize)} × {inputs.far} = <b className="text-[#16181C]">{fmtNum(sim.gfa)} sf</b> · NSA ={' '}
            <b className="text-[#16181C]">{fmtNum(sim.nsa)} sf</b> · Land cost ={' '}
            <b className="text-[#16181C]">AED {fmtNum(inputs.landValue / Math.max(gfa, 1))}/GFA sf</b>
          </p>
        </Card>

        {/* Card 2: Revenue */}
        <Card
          className="min-w-0 sm:min-w-[300px] flex-1 basis-full lg:basis-[320px]"
          icon="02"
          title="Revenue &amp; Sales Modeling"
          subtitle="Gross Development Value = Net Sellable Area × target average selling rate."
        >
          <div className="flex flex-wrap gap-4">
            <Field label="Target Average Selling Rate" unit="AED / PSF" value={inputs.sellingPricePsf} onChange={u('sellingPricePsf')} step={25} slider sliderMax={6000} />
          </div>
          <div className="mt-5 rounded-[20px] bg-[#FBF7E9] p-4 sm:p-5 border border-[#F4C74B]/40">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#7A4A0E]">Implied GDV Potential</div>
            <div className="mt-1 text-[23px] sm:text-[26px] font-light tracking-tight text-[#16181C] tabular-nums">{fmtAedM(sim.gdv)}</div>
            <div className="text-[12px] font-normal text-[#5F646B] mt-1">
              {fmtNum(sim.nsa)} sf NSA × AED {fmtNum(inputs.sellingPricePsf)}/sf
            </div>
          </div>
        </Card>

        {/* Card 3: Hard & Soft Costs */}
        <Card
          className="min-w-0 sm:min-w-[320px] flex-1 basis-full lg:basis-[460px]"
          icon="03"
          title="Hard &amp; Soft Costs Management"
          subtitle="Construction and approvals aggregated from itemised rates; buffers load on top of Hard Costs."
          right={<ExpandButton onClick={() => setModal('costs')} count="9 items" />}
        >
          <div className="flex flex-wrap gap-4">
            <SummaryTile
              accent={C.hard}
              title="Target Construction Cost · Aggregated"
              value={psf(hardTotal)}
              unit="AED / GFA sf"
              sub={`${fmtAedM(sim.baseConstruction)} base construction`}
              segments={[
                { label: 'Civil', value: micro.hardCivil, color: '#F4C74B' },
                { label: 'Structural', value: micro.hardStructural, color: '#F0A93B' },
                { label: 'Finishes', value: micro.hardFinishes, color: '#D98A21' },
              ]}
            >
              <Field label="Override aggregate" unit="AED / GFA sf" value={Number(hardTotal.toFixed(2))} onChange={u('constructionCostGfa')} step={5} proRata />
            </SummaryTile>

            <SummaryTile
              accent={C.soft}
              title="Cost of Approvals · Aggregated"
              value={psf(softTotal)}
              unit="AED / GFA sf"
              sub={`${fmtAedM(sim.approvals)} soft budget`}
              segments={[
                { label: 'Design', value: micro.softDesign, color: '#AEBEE9' },
                { label: 'Permits', value: micro.softPermits, color: '#8CA0DC' },
                { label: 'Legal', value: micro.softLegal, color: '#6B81C4' },
                { label: 'Marketing', value: micro.softMarketing, color: '#DDE4F8' },
              ]}
            >
              <Field label="Override aggregate" unit="AED / GFA sf" value={Number(softTotal.toFixed(2))} onChange={u('approvalsCostGfa')} step={1} proRata />
            </SummaryTile>
          </div>

          <div className="mt-4 rounded-[18px] bg-[#FDF6E3] p-4 border border-[#FBE6A4] text-[12.5px] text-[#7A4A0E]">
            <div className="font-semibold uppercase tracking-wider text-[11px] mb-0.5">Project Buffer Allocation</div>
            <div>
              +{bufferPct.toFixed(1)}% on Hard Costs · <b>{fmtAedM(bufferAed)}</b> (Escalations: {inputs.escalationsPct}% · Contingencies: {inputs.contingenciesPct}%) · Loaded rate: <b>{psf(loadedHard)}</b> / GFA sf
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4">
            <Field label="PMC Fee Charges" unit="%" value={inputs.pmcChargesPct} onChange={u('pmcChargesPct')} step={0.1} slider sliderMax={15} />
            <Field label="Working Capital Allotment" unit="AED / GFA sf" value={inputs.workingCapitalGfa} onChange={u('workingCapitalGfa')} step={5} hint="Starting operational cash buffer" />
          </div>
          <p className="mt-4 text-[12px] font-normal text-[#5F646B]">
            Direct development cost (pre-VAT): <b className="text-[#16181C]">{fmtAedM(sim.directDevelopmentCosts)}</b>
          </p>
        </Card>

        {/* Card 4: Debt & Capitalization */}
        <Card
          className="min-w-0 sm:min-w-[300px] flex-1 basis-full lg:basis-[320px]"
          icon="04"
          title="Cost of Capital &amp; Capitalisation"
          subtitle="Premium Capital (RERA 20% of construction + Working Capital) is always advanced and charged the full multiple (1 + ARR)^Promise Horizon. Flexible Wallet B pays simple hurdle on drawn balances only; undrawn B earns the single user-keyed yield."
        >
          <div className="flex flex-wrap gap-4">
            <Field label="Financing ARR" unit="% p.a." value={inputs.financingArr} onChange={u('financingArr')} step={0.25} slider sliderMax={30} hint="Compounds Premium Capital over the promise horizon" />
            <Field label="Project Duration" unit="years" value={inputs.projectDurationYears} onChange={u('projectDurationYears')} step={0.5} slider sliderMax={8} hint="Programme length; does not change the Premium multiple" />
            <Field label="Promise Horizon" unit="years" value={inputs.promiseHorizonYears} onChange={u('promiseHorizonYears')} step={0.5} slider sliderMax={10} hint={`Exit multiple @ ${sim.premiumMultiple.toFixed(3)}× · independent of project duration`} />
            <Field label="UAE VAT Layer" unit="%" value={inputs.vatRate} onChange={u('vatRate')} step={0.5} slider sliderMax={15} />
          </div>
          <p className="mt-4 text-[12px] font-normal text-[#5F646B]">
            Net cost of capital: <b className="text-[#16181C]">{fmtAedM(sim.totalFinancingCost)}</b> — Premium Capital {fmtAedM(sim.premiumCost)} @ {sim.premiumMultiple.toFixed(3)}× + B hurdle {fmtAedM(sim.walletBHurdle)} + fees {fmtAedM(sim.commitmentFees)} − B yield {fmtAedM(sim.walletBYield)} · {fmtAedM(sim.walletBInvested)} still invested.
          </p>
        </Card>
      </div>

      {/* Card 5: Escrow Milestones & Dubai Law No. 8 */}
      <Card
        icon="05"
        title="Buyer Escrow Milestone Schedules"
        subtitle="Progressive collection triggers mapped to construction progress gates under Dubai Law No. 8 of 2007."
      >
        <div className="flex flex-wrap gap-6 lg:gap-8">
          <div className="min-w-0 sm:min-w-[320px] flex-[3] basis-full lg:basis-[520px] space-y-5">
            {MILESTONE_KEYS.map((k) => {
              const m = MILESTONE_META[k];
              return (
                <div key={k}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="inline-block h-2.5 w-2.5 rounded-full align-middle mr-1.5" style={{ background: m.color }} />
                      <span className="text-[13px] sm:text-[13.5px] font-medium text-[#16181C]">{m.label}</span>{' '}
                      <span className="block sm:inline text-[11px] sm:text-[11.5px] font-light text-muted">{m.sub}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[12px] font-light text-muted sm:inline">{fmtAedM(sim.gdv * (inputs[k] / 100))}</span>
                      <div className="eeshaan-koltey-field flex items-center px-2 py-1 bg-white">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={1}
                          value={inputs[k]}
                          aria-label={`${m.label} collection percentage`}
                          onChange={(e) => update(k, parseNumericInput(e.target.value))}
                          className="w-12 sm:w-14 text-right text-[13px] font-medium tabular-nums outline-none text-[#16181C]"
                        />
                        <span className="ml-1 text-[11px] font-light text-muted">%</span>
                      </div>
                    </div>
                  </div>
                  <EkSlider
                    label={`${m.label} collection slider`}
                    min={0}
                    max={100}
                    step={1}
                    value={inputs[k]}
                    onChange={(next) => update(k, parseTreasuryNumber(next, 100))}
                    thick
                  />
                </div>
              );
            })}

            <div className="rounded-[20px] bg-[rgba(246,247,249,0.7)] p-3.5 sm:p-4 border border-[rgba(22,24,28,0.06)]">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1 text-[12.5px] sm:text-[13px]">
                <span className="font-medium text-[#16181C]">Total collection schedule</span>
                <span className="font-bold tabular-nums text-amber">{(sim.milestoneSum + sim.handoverPct).toFixed(0)}% of GDV</span>
              </div>
              <div className="flex h-3.5 overflow-hidden rounded-full bg-[rgba(22,24,28,0.08)]">
                {MILESTONE_KEYS.map((k) => (
                  <div
                    key={k}
                    style={{ width: `${inputs[k]}%`, background: MILESTONE_META[k].color }}
                    className="flex items-center justify-center text-[9px] font-bold text-ink"
                  >
                    {inputs[k] >= 8 ? `${inputs[k]}%` : ''}
                  </div>
                ))}
                <div style={{ width: `${sim.handoverPct}%` }} className="flex items-center justify-center bg-ink text-[9px] font-bold text-white">
                  {sim.handoverPct >= 8 ? `${sim.handoverPct}%` : ''}
                </div>
              </div>
              <p className="mt-2 text-[12px] font-light text-muted">
                Handover tranche (auto-balanced remainder): <b className="text-[#16181C]">{sim.handoverPct}%</b> · {fmtAedM(sim.gdv * (sim.handoverPct / 100))}
              </p>
            </div>
          </div>

          <div className="min-w-0 sm:min-w-[260px] flex-1 basis-full lg:basis-[260px]">
            <Field
              label="Statutory RERA Escrow Retention"
              unit="%"
              value={inputs.reraRetentionPct}
              onChange={u('reraRetentionPct')}
              step={0.5}
              max={100 - sim.defectsPct}
              slider
              sliderMax={25}
              hint="Trapped in escrow until building completion."
            />
            <div className="mt-4 rounded-[18px] bg-white p-3.5 border border-hair shadow-sm">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-[#16181C]">Post-handover defects lock</span>
                <Badge tone="amber">🔒 5% fixed by law</Badge>
              </div>
              <p className="mt-1.5 text-[11.5px] font-light text-muted leading-relaxed">
                Non-negotiable statutory holdback under Dubai Law No. 8 of 2007: locked for 12 months post-handover.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <Stat label="Milestone-unlocked operating capital" value={fmtAedM(sim.unlockedPool)} sub="GDV − retention − defects lock" />
            </div>
          </div>
        </div>

        {/* Dubai Law No. 8 framework summary panel */}
        <div className="mt-6 overflow-hidden rounded-[22px] border border-[rgba(22,24,28,0.08)] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[rgba(246,247,249,0.8)] border-b border-[rgba(22,24,28,0.06)]">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-medium text-white uppercase tracking-wider">Regulatory</span>
              <h4 className="text-[14px] font-medium text-[#16181C]">Dubai Law No. 8 of 2007 Framework</h4>
            </div>
            <span className="text-[11.5px] font-light text-muted">Dual-tier ring-fenced escrow protection</span>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div className="rounded-[18px] bg-[rgba(246,247,249,0.6)] p-4 border border-hair">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{fmtNum(sim.retentionPctEff, 1)}% Active Project Retention</span>
                <span className="text-[11px] font-normal text-muted">M0 → M{sim.handoverMonth}</span>
              </div>
              <div className="text-[22px] font-light tracking-tight tabular-nums text-[#16181C]">{fmtAedM(sim.retentionPool)}</div>
              <p className="mt-1 text-[11.5px] font-light text-muted">Trapped inside the escrow network until the building is certified as complete.</p>
            </div>

            <div className="rounded-[18px] bg-[#FDF6E3] p-4 border border-[#FBE6A4]">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#7A4A0E]">🔒 5% Defects Liability Pool</span>
                <span className="text-[11px] font-medium text-[#7A4A0E]">M{sim.handoverMonth} → M{sim.dlpEndMonth}</span>
              </div>
              <div className="text-[22px] font-light tracking-tight tabular-nums text-[#16181C]">{fmtAedM(sim.defectsPool)}</div>
              <p className="mt-1 text-[11.5px] font-normal text-[#7A4A0E]">
                Locked for 12 months post-handover. RERA may release directly to third-party contractors if defects are ignored.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Treasury Policy strip: three-wallet snapshot, reference path and live practical pricing */}
      <Card
        icon="◆"
        title="Treasury Policy"
        subtitle="Premium Capital (RERA 20% + Working Capital) is always advanced at the full multiple · flexible Wallet B is drawn only when needed · Wallet C buyer inflows fund uses first, so draws stay minimal."
      >
        <div className="flex flex-wrap gap-4">
          <div className="min-w-0 flex-1 basis-[220px]">
            <div className="mb-1.5 text-[12px] font-medium text-[#16181C]">Wallet A treatment</div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Wallet A treatment">
              {WALLET_A_TREATMENTS.map((option) => {
                const selected = inputs.walletATreatment === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateWalletATreatment(option.value)}
                    className={`press rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      selected ? 'bg-[#16181C] text-white' : 'bg-[rgba(22,24,28,0.045)] text-[#5F646B] hover:text-[#16181C]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11.5px] font-normal text-[#5F646B]">
              {fmtAedM(sim.walletALock)} locked · {fmtAedM(sim.walletARelease)} released to milestone construction · {fmtAedM(sim.walletARestricted)} held restricted
            </p>
          </div>
          <Field label="Wallet B yield" unit="% p.a." value={inputs.walletBYieldPct} onChange={u('walletBYieldPct')} step={0.25} slider sliderMax={15} hint="Single user-keyed rate on still-invested balances" />
          <Field label="Wallet B hurdle" unit="% p.a." value={inputs.walletBHurdlePct} onChange={u('walletBHurdlePct')} step={0.25} slider sliderMax={30} hint="Cost on the lock and every drawn balance" />
        </div>

        <div className="mt-4 rounded-[18px] border border-[#F4C74B]/50 bg-[#FBF7E9] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A4A0E]">Premium Capital · RERA 20% + Working Capital</div>
            <span className="rounded-full bg-[#16181C] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white" title="Multiple = (1 + Financing ARR / 100) ^ Promise Horizon Years">
              @ {sim.premiumMultiple.toFixed(3)}× · {fmtPct(inputs.financingArr, 2)} over {fmtNum(inputs.promiseHorizonYears, 1)} yrs
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <TrancheStat label="RERA Lock · 20% of construction" value={fmtAedM(sim.premiumReraLock)} sub={`of ${fmtAedM(sim.baseConstruction)} verified construction`} title="Exactly 20% of verified construction cost only. Soft costs, VAT and buffers are excluded." />
            <TrancheStat label="Working Capital" value={fmtAedM(sim.premiumWorkingCapital)} sub="Full Working Capital budget" title="The full Working Capital budget set in the cost inputs. Always advanced." />
            <TrancheStat tone="dark" label="Total Premium Capital" value={fmtAedM(sim.premiumCapital)} sub={`${fmtAedM(sim.premiumRepayment)} at the ${sim.premiumMultiple.toFixed(3)}× multiple`} title="RERA Lock + Working Capital. Always advanced and always charged the full multiple." />
            <TrancheStat tone="amber" label="Premium cost" value={fmtAedM(sim.premiumCost)} sub={`@ ${sim.premiumMultiple.toFixed(3)}× · capped, independent of draws`} title="Premium Capital × (multiple − 1). Capping the cost of locked capital protects developer margin if GDV or selling prices fall." />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[#7A4A0E]">
            The cost of capital that must be locked is capped at the multiple, so margin is protected if GDV falls. Everything else stays flexible in Wallet B: draws are minimised by maximising buyer deposits.
          </p>
        </div>

        <div className={`mt-4 rounded-[18px] border p-4 ${sim.isIdealBase ? 'border-[#CFE3D6] bg-[#EFF6F1]' : 'border-[#FBE6A4] bg-[#FDF6E3]'}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 basis-[320px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${sim.isIdealBase ? 'bg-white/80 text-[#2F5C44]' : 'bg-white/80 text-[#7A4A0E]'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${sim.isIdealBase ? 'bg-[#7BB694]' : 'bg-amber'}`} />
                  {sim.isIdealBase ? 'Reference path' : 'Practical run'}
                </span>
                <span className="text-[13px] font-medium text-[#16181C]">{sim.pathLabel}</span>
              </div>
              {sim.isIdealBase ? (
                <p className="mt-2 text-[12px] leading-relaxed text-[#2F5C44]">
                  Base case assumes buyer-first funding; Wallet B remains invested unless advanced. Premium Capital of {fmtAedM(sim.premiumCapital)} is advanced and charged {fmtAedM(sim.premiumCost)} @ {sim.premiumMultiple.toFixed(3)}×; the {fmtAedM(sim.walletBInvested)} flexible B pool is still invested at {fmtPct(inputs.walletBYieldPct, 2)} and earns {fmtAedM(sim.walletBYield)} with no hurdle.
                </p>
              ) : (
                <p className="mt-2 text-[12px] leading-relaxed text-[#7A4A0E]">
                  Ideal base case keeps B invested. This run prices {fmtAedM(sim.forcedDrawAmount)} of forced B advances live — hurdle, yield forgone, carry and margin all move before export.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <PillBtn tone="white" active={sim.isIdealBase} onClick={applyIdealBaseCase} className="px-3 py-1.5 text-[11.5px]">
                Ideal base case
              </PillBtn>
              <PillBtn tone="white" active={!sim.isIdealBase && sim.walletBDrawnPctOfReserve > 99.999} onClick={applyForcedDrawCase} className="px-3 py-1.5 text-[11.5px]">
                Forced B draw stress
              </PillBtn>
            </div>
          </div>

          {!sim.isIdealBase && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#FBE6A4] pt-3 sm:grid-cols-5">
              <div>
                <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Hurdle on forced draw</div>
                <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={sim.forcedDrawHurdle}>{fmtAedM(sim.forcedDrawHurdle)}</ChangeFlash></div>
              </div>
              <div>
                <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Yield forgone</div>
                <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={sim.yieldForgone}>{fmtAedM(sim.yieldForgone)}</ChangeFlash></div>
              </div>
              <div>
                <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Net carry change</div>
                <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={sim.netCarryChange}>{fmtAedM(sim.netCarryChange)}</ChangeFlash></div>
              </div>
              <div>
                <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Surplus impact</div>
                <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={sim.surplusImpact}>{fmtAedM(sim.surplusImpact)}</ChangeFlash></div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-[9.5px] font-medium uppercase tracking-wider text-[#7A4A0E]">Margin impact</div>
                <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={sim.marginImpactPp.toFixed(2)}>{sim.marginImpactPp.toFixed(2)} pp</ChangeFlash></div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          <TrancheStat tone="amber" label="Premium Capital" value={fmtAedM(sim.premiumCapital)} sub={`RERA 20% + Working Capital · ${fmtAedM(sim.premiumCost)} @ ${sim.premiumMultiple.toFixed(3)}×`} title="Premium Capital = RERA Lock (exactly 20% of verified construction cost) + the full Working Capital budget. Always advanced and always charged the full exit multiple (1 + ARR)^Promise Horizon, regardless of project duration or draws." />
          <TrancheStat tone="dark" label="B drawn" value={fmtAedM(sim.forcedDrawAmount)} sub={`${fmtNum(sim.walletBDrawnPctOfReserve, 1)}% of ${fmtAedM(sim.walletBPool)} reserve`} />
          <TrancheStat label="B still invested" value={fmtAedM(sim.walletBInvested)} sub={`${fmtNum(sim.walletBInvestedPctOfReserve, 1)}% earning yield`} />
          <TrancheStat label="Yield earned" value={fmtAedM(sim.walletBYield)} sub={`${fmtPct(inputs.walletBYieldPct, 2)} on still-invested B`} />
          <TrancheStat label="Hurdle on drawn" value={fmtAedM(sim.walletBHurdle)} sub={`${fmtNum(inputs.walletBHurdlePct, 2)}% on advanced B`} />
          <TrancheStat label="Net carry" value={fmtAedM(sim.walletBNetCarry)} sub={`Yield − hurdle − ${fmtAedM(sim.commitmentFees)} fees`} />
          <TrancheStat label="Developer surplus" value={fmtAedM(sim.totalProjectSurplus)} sub={`${fmtPct(sim.margin, 2)} margin on GDV`} />
        </div>
        <p className="mt-3 text-[11.5px] font-light leading-relaxed text-[#5F646B]">
          Premium Capital is always charged the full {sim.premiumMultiple.toFixed(3)}× multiple; Wallet B pays hurdle only on what is drawn. Ideal base case: {fmtAedM(sim.idealTotalFinancingCost)} all-in financing cost sits on Premium Capital and the flexible B pool remains invested; practical runs price every advance from B. Wallet C applied {fmtAedM(sim.walletCApplied)} on a buyer-first basis.
        </p>
      </Card>

      {/* Card 6: Stage-linked Wallet B draw rights */}
      <Card
        icon="06"
        title="Wallet B Stage-linked Draw Rights"
        subtitle="Pre-Development plus the 20%, 40%, 60%, 80% and Handover gates. B stays invested until a right is advanced; hurdle is charged only on the amount actually drawn."
        right={
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge tone={sim.isIdealBase ? 'mint' : 'amber'} dot>
              {sim.isIdealBase ? 'Ideal base · B fully invested' : `${fmtAedM(sim.forcedDrawAmount)} advanced`}
            </Badge>
            <PillBtn tone="soft" onClick={applyIdealBaseCase} active={sim.isIdealBase} className="px-2.5 py-1.5 text-[11.5px] sm:px-3 sm:text-[12px]">
              Ideal base case
            </PillBtn>
            <PillBtn tone="ghost" onClick={applyForcedDrawCase} className="px-2 py-1.5 text-[11.5px] sm:px-2.5 sm:text-[12px]">
              Forced B draw stress
            </PillBtn>
            <PillBtn tone="soft" onClick={sizeTranchesToRequirement} className="px-2.5 py-1.5 text-[11.5px] sm:px-3 sm:text-[12px]">
              Size flexible B
            </PillBtn>
            <PillBtn tone="ghost" onClick={resetTranches} className="px-2 py-1.5 text-[11.5px] sm:px-2.5 sm:text-[12px]">
              Reset schedule
            </PillBtn>
          </div>
        }
      >
        {/* Live impact strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <TrancheStat tone="dark" label="Wallet B · flexible" value={fmtAedM(sim.walletBPool)} sub={`${fmtNum(sim.walletBReserveTarget > 0 ? (sim.walletBPool / sim.walletBReserveTarget) * 100 : 0, 1)}% of flexible target`} title="Flexible Capital = everything beyond Premium Capital (balance of construction, soft costs, VAT and buffers). Simple hurdle only on drawn balances; undrawn balances earn the Wallet B yield." />
          <TrancheStat label="B drawn / advanced" value={fmtAedM(sim.forcedDrawAmount)} sub={`${fmtNum(sim.walletBDrawnPctOfReserve, 1)}% of reserve · hurdle ${fmtAedM(sim.interestOnDrawn)}`} />
          <TrancheStat label="B still invested" value={fmtAedM(sim.walletBInvested)} sub={`Earns ${fmtAedM(sim.walletBYield)} yield · no hurdle`} />
          <TrancheStat label="Yield forgone" value={fmtAedM(sim.yieldForgone)} sub="Versus B fully invested" />
          <TrancheStat label="Net carry change" value={fmtAedM(sim.netCarryChange)} sub={`${fmtAedM(sim.commitmentFees)} fees included`} />
          <TrancheStat tone="amber" label="Surplus / margin impact" value={fmtAedM(sim.surplusImpact)} sub={`${sim.marginImpactPp.toFixed(2)} pp vs ideal · ${fmtPct(sim.margin, 2)} live margin`} />
        </div>

        {/* Ideal reference vs practical pricing */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-[18px] border border-[#CFE3D6] bg-[#EFF6F1] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2F5C44]">Ideal base case · reference</div>
              <PillBtn tone="white" onClick={applyIdealBaseCase} active={sim.isIdealBase} className="px-2.5 py-1 text-[11px]">Apply</PillBtn>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-[11.5px] text-[#2F5C44]">
              <span>Premium Capital cost @ {sim.premiumMultiple.toFixed(3)}×</span><b className="text-right tabular-nums">{fmtAedM(sim.premiumCost)}</b>
              <span>B still invested</span><b className="text-right tabular-nums">{fmtAedM(sim.walletBPool)} at {fmtPct(inputs.walletBYieldPct, 2)}</b>
              <span>Yield earned on B</span><b className="text-right tabular-nums">{fmtAedM(sim.idealWalletBYield)}</b>
              <span>B hurdle</span><b className="text-right tabular-nums">AED 0.00M</b>
              <span>Developer surplus</span><b className="text-right tabular-nums">{fmtAedM(sim.idealTotalProjectSurplus)}</b>
              <span>Margin</span><b className="text-right tabular-nums">{fmtPct(sim.idealMargin, 2)}</b>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#2F5C44]">
              Buyer-first base case: Premium Capital is the only financed slice; Wallet B remains invested unless advanced.
            </p>
          </div>
          <div className="rounded-[18px] border border-[#FBE6A4] bg-[#FDF6E3] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A4A0E]">Practical run · live</div>
              <span className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider ${sim.isIdealBase ? 'bg-white/70 text-[#2F5C44]' : 'bg-[#16181C] text-white'}`}>
                {sim.pathLabel}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-[11.5px] text-[#7A4A0E]">
              <span>Premium Capital cost @ {sim.premiumMultiple.toFixed(3)}×</span><b className="text-right tabular-nums">{fmtAedM(sim.premiumCost)}</b>
              <span>B advanced</span><b className="text-right tabular-nums">{fmtAedM(sim.forcedDrawAmount)}</b>
              <span>Hurdle on advanced B</span><b className="text-right tabular-nums">{fmtAedM(sim.forcedDrawHurdle)}</b>
              <span>Yield forgone</span><b className="text-right tabular-nums">{fmtAedM(sim.yieldForgone)}</b>
              <span>Developer surplus</span><b className="text-right tabular-nums">{fmtAedM(sim.totalProjectSurplus)}</b>
              <span>Margin impact</span><b className="text-right tabular-nums">{sim.marginImpactPp.toFixed(2)} pp</b>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#7A4A0E]">
              Every externality-driven advance is priced here. Undrawn B never enters the repayment ladder; drawn B earns no yield and pays the hurdle.
            </p>
          </div>
        </div>

        {/* Tranche editor */}
        <p className="mt-4 mb-1.5 text-[11px] font-light text-[#5F646B] sm:hidden">
          ← Swipe the schedule horizontally to edit sizes, gates and fees →
        </p>
        <div className="overflow-x-auto scroll-thin rounded-[20px] border border-[rgba(22,24,28,0.08)] bg-white shadow-sm">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgba(22,24,28,0.08)] bg-[rgba(246,247,249,0.7)] text-left text-[10.5px] font-medium uppercase tracking-wider text-[#5F646B]">
                <th scope="col" className="px-4 py-3">Draw right / progress gate</th>
                <th scope="col" className="px-3 py-3">Max drawable (AED)</th>
                <th scope="col" className="px-3 py-3">Draw election</th>
                <th scope="col" className="px-3 py-3">Draw month</th>
                <th scope="col" className="px-3 py-3">Fee % p.a.</th>
                <th scope="col" className="px-4 py-3 text-right">Drawn · hurdle vs ideal</th>
              </tr>
            </thead>
            <tbody>
              {TRANCHE_META.map((meta) => {
                const tranche = tranches.find((item) => item.id === meta.id);
                const live = sim.trancheSchedule.find((item) => item.id === meta.id);
                if (!tranche || !live) return null;
                const mode: 'full' | 'partial' | 'none' = tranche.drawPct >= 99.999 ? 'full' : tranche.drawPct <= 0.001 ? 'none' : 'partial';
                const setMode = (next: 'full' | 'partial' | 'none') =>
                  updateTranche(meta.id, { drawPct: next === 'full' ? 100 : next === 'none' ? 0 : (mode === 'partial' ? tranche.drawPct : 50) });
                const modeBtn = (value: 'full' | 'partial' | 'none', label: string) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMode(value)}
                    aria-pressed={mode === value}
                    className={`press rounded-full px-2 py-1 text-[10.5px] font-medium transition-colors ${
                      mode === value ? 'bg-[#16181C] text-white' : 'bg-[rgba(22,24,28,0.045)] text-[#5F646B] hover:text-[#16181C]'
                    }`}
                  >
                    {label}
                  </button>
                );
                return (
                  <tr key={meta.id} className="border-b border-[rgba(22,24,28,0.05)] last:border-b-0 align-top hover:bg-[rgba(246,247,249,0.4)]">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-[#16181C]"
                          style={{ background: meta.color }}
                        >
                          {meta.id === 'predev' ? 'PD' : meta.id}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[12.5px] font-medium text-[#16181C]">{meta.label}</span>
                          <span className="mt-0.5 block text-[11px] font-medium leading-snug text-[#5F646B]">{meta.gate}</span>
                          <span className="mt-0.5 block max-w-[260px] text-[11px] font-light leading-snug text-[#5F646B]">{meta.note}</span>
                        </div>
                      </div>
                    </th>
                    <td className="px-3 py-3">
                      <div className="eeshaan-koltey-field flex items-center px-2.5 py-1.5 bg-white">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={100000}
                          value={Math.round(tranche.capacity)}
                          aria-label={`${meta.label} maximum drawable AED`}
                          onChange={(e) => updateTranche(meta.id, { capacity: parseNumericInput(e.target.value) })}
                          className="w-[112px] bg-transparent text-[12.5px] font-medium tabular-nums text-[#16181C] outline-none"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${meta.label} draw election`}>
                        {modeBtn('full', 'Fully drawn')}
                        {modeBtn('partial', 'Partial')}
                        {modeBtn('none', 'Undrawn')}
                      </div>
                      {mode === 'partial' && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <div className="eeshaan-koltey-field flex items-center px-2 py-1 bg-white">
                            <input
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={100}
                              step={5}
                              value={Math.round(tranche.drawPct)}
                              aria-label={`${meta.label} drawn percentage`}
                              onChange={(e) => updateTranche(meta.id, { drawPct: parseNumericInput(e.target.value) })}
                              className="w-12 bg-transparent text-right text-[12px] font-medium tabular-nums text-[#16181C] outline-none"
                            />
                            <span className="ml-0.5 text-[10.5px] text-[#5F646B]">%</span>
                          </div>
                          <span className="text-[10.5px] font-light text-[#5F646B]">of capacity</span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="eeshaan-koltey-field flex items-center px-2.5 py-1.5 bg-white">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={meta.id === 'predev'
                            ? Math.max(0, Math.round(inputs.projectDurationYears * 12 * 0.2) - 1)
                            : Math.round(inputs.projectDurationYears * 12)}
                          step={1}
                          value={tranche.drawMonth}
                          aria-label={`${meta.label} planned draw month`}
                          onChange={(e) => updateTranche(meta.id, { drawMonth: parseNumericInput(e.target.value) })}
                          className="w-12 bg-transparent text-[12.5px] font-medium tabular-nums text-[#16181C] outline-none"
                        />
                        <span className="ml-1 text-[10.5px] font-medium uppercase tracking-wider text-[#5F646B]">mo</span>
                      </div>
                      <div className="mt-1 text-[10.5px] font-light text-[#5F646B]">of {Math.round(inputs.projectDurationYears * 12)}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="eeshaan-koltey-field flex items-center px-2.5 py-1.5 bg-white">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step={0.25}
                          value={tranche.commitmentFeePct}
                          aria-label={`${meta.label} commitment fee percent per annum`}
                          onChange={(e) => updateTranche(meta.id, { commitmentFeePct: parseNumericInput(e.target.value) })}
                          className="w-12 bg-transparent text-[12.5px] font-medium tabular-nums text-[#16181C] outline-none"
                        />
                        <span className="ml-1 text-[10.5px] font-medium uppercase tracking-wider text-[#5F646B]">%</span>
                      </div>
                      <div className="mt-1 text-[10.5px] font-light text-[#5F646B]">{fmtAedM(live.commitmentFee)} fee</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="text-[12.5px] font-semibold tabular-nums text-[#16181C]"><ChangeFlash value={live.drawn}>{fmtAedM(live.drawn)}</ChangeFlash></div>
                      <div className="text-[11px] font-light tabular-nums text-[#5F646B]">{fmtAedM(live.interest)} hurdle</div>
                      {live.drawn > 0.5 ? (
                        <div className={`mt-0.5 text-[11px] font-medium tabular-nums ${live.netCarryVsIdeal < 0 ? 'text-[#96291D]' : 'text-[#2F5C44]'}`}>
                          −{fmtAedM(live.yieldForgone)} yield · {fmtAedM(live.netCarryVsIdeal)} carry
                        </div>
                      ) : (
                        <div className="mt-0.5 text-[11px] font-medium tabular-nums text-[#2F5C44]">{fmtAedM(live.idealYield)} ideal yield</div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-[11.5px] font-light leading-relaxed text-[#5F646B]">
          Ideal base case keeps all six B rights undrawn; the Apply control sets every election without hand-zeroing each line.
          Every dirham then advanced shows its own hurdle, yield forgone and carry impact in the row above. Wallet C remains the buyer-first
          payment source and Wallet B is the priced backstop.
          {Math.abs(sim.facilitySizingResidual) > 1 && (
            <span className="ml-1 font-medium text-[#7A4A0E]">
              Committed partner capital differs from the {' '}{fmtAedM(sim.externalDebtRequired)} requirement by {fmtAedM(Math.abs(sim.facilitySizingResidual))};
              Premium Capital plus flexible Wallet B should reconcile to the requirement.
            </span>
          )}
        </p>
      </Card>

      {/* Modal: Land Micro-Matrix */}
      <Modal
        open={modal === 'land'}
        onClose={close}
        badge="Card 1 · Micro-Matrix"
        title="Securitised Land Value · Itemised Matrix"
        subtitle="Decompose acquisition consideration and closing friction. Aggregates update the engine live."
        footerLeft={
          <span>Committed: <b className="text-ink">{aedFull(inputs.landValue)}</b></span>
        }
      >
        <AggregateStrip
          items={[
            { label: 'Securitised Land Value', value: fmtAedM(inputs.landValue), sub: 'Σ line items' },
            { label: 'Closing % of Base', value: `${pctOf(micro.landClosing, micro.landPurchase).toFixed(2)}%` },
            { label: 'Land Cost / GFA sf', value: `AED ${fmtNum(inputs.landValue / Math.max(gfa, 1))}`, sub: `${fmtNum(gfa)} sf GFA` },
            { label: 'Land % of GDV', value: `${pctOf(inputs.landValue, sim.gdv).toFixed(1)}%` },
          ]}
        />
        <MicroTable
          title="Land Acquisition Matrix"
          description="Purchase price and capitalised closing costs."
          accent={C.land}
          inputHeader="Amount (AED)"
          impactHeader="Budget (AED M)"
          rows={landRows}
          totalLabel="Securitised Land Value"
          totalValue={fmtNum(inputs.landValue)}
          totalImpact={fmtAedM(inputs.landValue)}
        />
        <div className="flex justify-end">
          <button onClick={resetMicro} className="text-[12px] font-normal text-muted hover:text-ink transition-colors">
            Restore baseline ratios
          </button>
        </div>
      </Modal>

      {/* Modal: Costs Micro-Matrix */}
      <Modal
        open={modal === 'costs'}
        onClose={close}
        badge="Card 3 · Micro-Matrix"
        title="Hard, Soft &amp; Buffer Cost Matrix"
        subtitle="Itemised line items rolling up into Target Construction Cost, Cost of Approvals and buffer premiums."
        footerLeft={
          <span>
            Hard: <b className="text-ink">{psf(hardTotal)}</b> · Soft: <b className="text-ink">{psf(softTotal)}</b> · Buffers: <b className="text-ink">+{bufferPct.toFixed(1)}%</b>
          </span>
        }
      >
        <AggregateStrip
          items={[
            { label: 'Target Construction Cost', value: `${psf(hardTotal)}`, sub: 'AED / GFA sf (Σ hard)' },
            { label: 'Cost of Approvals', value: `${psf(softTotal)}`, sub: 'AED / GFA sf (Σ soft)' },
            { label: 'Loaded Hard Rate', value: `${psf(loadedHard)}`, sub: `incl. +${bufferPct.toFixed(1)}% buffers` },
            { label: 'Direct Dev Cost', value: fmtAedM(sim.directDevelopmentCosts), sub: 'pre-VAT' },
          ]}
        />

        <MicroTable
          title="Hard Costs Table"
          description="Priced in AED per GFA sf. Sum aggregates to Target Construction Cost."
          accent={C.hard}
          inputHeader="Rate (AED/sf)"
          impactHeader="Budget (AED M)"
          rows={hardRows}
          totalLabel="Total Hard Costs"
          totalValue={`${psf(hardTotal)} /sf`}
          totalImpact={fmtAedM(sim.baseConstruction)}
        />

        <MicroTable
          title="Soft Costs Table"
          description="Priced in AED per GFA sf. Sum aggregates to Cost of Approvals."
          accent={C.soft}
          inputHeader="Rate (AED/sf)"
          impactHeader="Budget (AED M)"
          rows={softRows}
          totalLabel="Total Soft Costs"
          totalValue={`${psf(softTotal)} /sf`}
          totalImpact={fmtAedM(sim.approvals)}
        />

        <MicroTable
          title="Project Buffers Table"
          description="Premium multipliers loaded on top of calculated total Hard Costs."
          accent={C.buffer}
          inputHeader="Loading (%)"
          impactHeader="Budget (AED M)"
          rows={bufferRows}
          totalLabel="Total Buffer Premium"
          totalValue={`+${bufferPct.toFixed(1)}%`}
          totalImpact={fmtAedM(bufferAed)}
        />

        <div className="flex items-center justify-between">
          <span className="text-[12px] font-light text-muted">
            PMC charges ({inputs.pmcChargesPct}%) set on the main card.
          </span>
          <button onClick={resetMicro} className="text-[12px] font-normal text-muted hover:text-ink transition-colors">
            Restore baseline ratios
          </button>
        </div>
      </Modal>
    </div>
  );
}
