"use client";

import { PRIORITY_COLORS, REGION_NAMES, formatNumber, type Anomaly } from "@/lib/anomalies";

export type SortKey = "score" | "gap" | "name";

interface AnomalyListProps {
  items: Anomaly[];
  limit: number;
  selectedId: number | null;
  query: string;
  region: string;
  regions: number[];
  sort: SortKey;
  filtered: boolean;
  /** Search or region matches left out by the priority filters. */
  hidden: number;
  onShowAll: () => void;
  onQuery: (value: string) => void;
  onRegion: (value: string) => void;
  onSort: (value: SortKey) => void;
  onClear: () => void;
  onMore: () => void;
  onSelect: (id: number) => void;
}

const field = "h-[38px] w-full min-w-0 rounded-lg border border-border bg-white px-2.5 max-[900px]:text-base";

export function AnomalyList(props: AnomalyListProps) {
  const { items, limit, selectedId } = props;

  return (
    <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white max-[900px]:h-[70vh] max-[900px]:flex-none">
      <div className="grid grid-cols-2 gap-2 border-b border-border p-3">
        <input
          type="search"
          value={props.query}
          onChange={(event) => props.onQuery(event.target.value)}
          placeholder="Search barangay, town or province"
          aria-label="Search"
          className={`${field} col-span-2`}
        />
        <select value={props.region} onChange={(event) => props.onRegion(event.target.value)} aria-label="Region" className={field}>
          <option value="">All regions</option>
          {props.regions.map((region) => (
            <option key={region} value={region}>
              {REGION_NAMES[region]}
            </option>
          ))}
        </select>
        <select value={props.sort} onChange={(event) => props.onSort(event.target.value as SortKey)} aria-label="Sort" className={field}>
          <option value="score">Highest score</option>
          <option value="gap">Biggest turnout gap</option>
          <option value="name">Name A to Z</option>
        </select>
        <div className="col-span-2 flex justify-between text-xs text-muted-foreground">
          <span role="status">
            {formatNumber(items.length)} {items.length === 1 ? "precinct" : "precincts"}
          </span>
          {props.filtered && (
            <button type="button" onClick={props.onClear} className="font-semibold text-accent-blue">
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {props.hidden > 0 && (
          <p className="border-b border-border bg-slate-50 px-3 py-2 text-xs text-muted-foreground">
            {formatNumber(props.hidden)} more in hidden priorities.{" "}
            <button type="button" onClick={props.onShowAll} className="font-semibold text-accent-blue">
              Show all
            </button>
          </p>
        )}
        {items.length === 0 && (
          <p className="px-5 py-8 text-center text-muted-foreground">
            No precincts match.
            <br />
            Try a different search or clear the filters.
          </p>
        )}
        {items.slice(0, limit).map((item) => {
          const selected = item.id === selectedId;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => props.onSelect(item.id)}
              aria-pressed={selected}
              className={`grid min-h-[60px] w-full grid-cols-[40px_minmax(0,1fr)] items-center gap-3 border-b border-border px-3 py-2.5 text-left focus-visible:-outline-offset-2 ${
                selected ? "bg-blue-50 shadow-[inset_3px_0_0_#1d4ed8]" : "hover:bg-slate-50"
              }`}
            >
              <span
                className="grid h-8 place-items-center rounded-lg text-[13px] font-bold text-white"
                style={{ background: PRIORITY_COLORS[item.priority].solid }}
                title={`${item.priority} priority, score ${item.anomalyScore}`}
              >
                {item.anomalyScore.toFixed(0)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {item.municipality}, {item.province}
                </span>
              </span>
            </button>
          );
        })}
        {items.length > limit && (
          <button type="button" onClick={props.onMore} className="m-3 w-[calc(100%-1.5rem)] rounded-lg border border-border py-2 text-[13px] font-medium hover:bg-slate-50">
            Show more ({formatNumber(items.length - limit)} left)
          </button>
        )}
      </div>
    </section>
  );
}
