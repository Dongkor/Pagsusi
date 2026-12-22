"use client";

import { PRIORITY_COLORS, REGION_NAMES, extraReasons, formatNumber, formatPercent, type Anomaly } from "@/lib/anomalies";

interface DetailPanelProps {
  anomaly: Anomaly | null;
  /** Precincts that share the selected record's coordinates. */
  siblings: Anomaly[];
  /** On narrow screens the panel is a bottom sheet that only shows when open. */
  open: boolean;
  onSelect: (id: number) => void;
  onClose: () => void;
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="mb-2 grid grid-cols-[64px_1fr_48px] items-center gap-2.5 text-xs">
      <span>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full" style={{ width: `${Math.min(100, value * 100)}%`, background: color }} />
      </div>
      <span className="text-right font-semibold">{formatPercent(value)}</span>
    </div>
  );
}

function Tiles({ items }: { items: [string, number][] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-border px-3 py-2">
          <small className="block text-xs text-muted-foreground">{label}</small>
          <b className="text-lg">{formatNumber(value)}</b>
        </div>
      ))}
    </div>
  );
}

const heading = "mt-6 mb-2 text-[13px] font-semibold";

export function DetailPanel({ anomaly, siblings, open, onSelect, onClose }: DetailPanelProps) {
  const base = `min-h-0 min-w-0 overflow-auto rounded-xl border border-border bg-white p-5 max-[900px]:fixed max-[900px]:inset-x-0 max-[900px]:bottom-0 max-[900px]:z-20 max-[900px]:max-h-[75vh] max-[900px]:rounded-b-none max-[900px]:shadow-2xl ${
    open ? "" : "max-[900px]:hidden"
  }`;

  if (!anomaly) {
    return (
      <aside className={base}>
        <p className="px-5 py-8 text-center text-muted-foreground">
          Select a precinct from the list or the map to see why it was flagged.
        </p>
      </aside>
    );
  }

  const gap = (anomaly.turnout - anomaly.expected) * 100;
  const color = PRIORITY_COLORS[anomaly.priority];

  return (
    <aside className={base} aria-live="polite">
      <button type="button" onClick={onClose} aria-label="Close details" className="float-right size-7 rounded-md text-[22px] leading-none text-muted-foreground hover:bg-slate-100">
        ×
      </button>
      <span className="inline-block rounded-md px-2 py-0.5 text-xs font-semibold" style={{ background: color.soft, color: color.solid }}>
        {anomaly.priority} priority
      </span>
      <h2 className="mt-2.5 text-xl font-bold leading-snug tracking-tight">{anomaly.name}</h2>
      <p className="text-[13px] text-muted-foreground">
        {anomaly.municipality}, {anomaly.province} · {REGION_NAMES[anomaly.region]}
      </p>

      {siblings.length > 1 ? (
        <label className="mt-3.5 block text-xs text-muted-foreground">
          {siblings.length} precincts at this location
          <select value={anomaly.id} onChange={(event) => onSelect(Number(event.target.value))} className="mt-1 h-[38px] w-full rounded-lg border border-border bg-white px-2.5 text-sm text-foreground">
            {siblings.map((item) => (
              <option key={item.id} value={item.id}>
                Precinct {item.precinctNumber} · score {item.anomalyScore.toFixed(1)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="text-[13px] text-muted-foreground">Precinct {anomaly.precinctNumber}</p>
      )}

      <div className="mt-5 flex items-baseline gap-2.5">
        <b className="text-[40px] leading-none tracking-tight" style={{ color: color.solid }}>
          {anomaly.anomalyScore.toFixed(1)}
        </b>
        <span className="text-[13px] text-muted-foreground">anomaly score out of 100</span>
      </div>
      <p className="mt-3 rounded-lg bg-slate-100 px-3.5 py-3">
        Turnout was{" "}
        <b>
          {Math.abs(gap).toFixed(1)} points {gap < 0 ? "below" : "above"}
        </b>{" "}
        what the model expected. {extraReasons(anomaly).join(" ")}
      </p>

      <h3 className={heading}>Turnout</h3>
      <Meter label="Actual" value={anomaly.turnout} color="#1d4ed8" />
      <Meter label="Expected" value={anomaly.expected} color="#94a3b8" />

      <h3 className={heading}>Voters</h3>
      <Tiles items={[["Registered", anomaly.registeredVoters], ["Voted", anomaly.actualVoters]]} />

      <h3 className={heading}>Senate votes not counted</h3>
      <Tiles items={[["Over-votes", anomaly.overVotes], ["Under-votes", anomaly.underVotes]]} />
      <p className="mt-1.5 text-xs text-muted-foreground">
        Each voter could choose up to 12 senators, so these can exceed the number of voters.
      </p>

      <h3 className={heading}>Statistical signals</h3>
      {[
        ["Turnout residual", "Distance from expected turnout", `${anomaly.residual.toFixed(2)}σ`],
        ["Neighbour difference", "Spatial deviation z-score", anomaly.spatialDevZScore.toFixed(2)],
        ["Local clustering", "Getis-Ord Gi* z-score", anomaly.giStarZScore.toFixed(2)],
      ].map(([label, hint, value]) => (
        <div key={label} className="flex items-center justify-between gap-3 border-b border-border py-2">
          <span>
            {label}
            <small className="block text-xs text-muted-foreground">{hint}</small>
          </span>
          <b>{value}</b>
        </div>
      ))}
      <p className="mt-4 text-xs text-muted-foreground">
        A flag is a statistical deviation that merits review. It is not proof of irregularity.
      </p>
    </aside>
  );
}
