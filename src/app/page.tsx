"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnomalyList, type SortKey } from "@/components/AnomalyList";
import { DetailPanel } from "@/components/DetailPanel";
import { MapDashboard } from "@/components/MapDashboard";
import { Methodology } from "@/components/Methodology";
import { PRIORITIES, PRIORITY_COLORS, formatNumber, loadAnomalies, type Anomaly, type Priority } from "@/lib/anomalies";
import icon from "./icon.svg";

const PAGE_SIZE = 60;
// Low is most of the data, so it starts hidden to keep the flagged precincts visible.
const DEFAULT_VISIBLE: Priority[] = PRIORITIES.filter((priority) => priority !== "Low");
const gapOf = (item: Anomaly) => Math.abs(item.turnout - item.expected);

export default function Home() {
  const [anomalies, setAnomalies] = useState<Anomaly[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadAnomalies().then(setAnomalies, () => setFailed(true));
  }, []);

  if (anomalies?.length) return <Explorer anomalies={anomalies} />;

  const problem = failed || anomalies !== null;
  return (
    <p role={problem ? "alert" : "status"} className="grid h-screen place-items-center px-6 text-center text-muted-foreground">
      {problem ? "The election data could not be loaded. Check that public/data/data.json exists, then reload." : "Loading precinct data…"}
    </p>
  );
}

function Explorer({ anomalies }: { anomalies: Anomaly[] }) {
  const { byId, regions, counts, highest, tiers } = useMemo(
    () => ({
      byId: new Map(anomalies.map((item) => [item.id, item])),
      regions: [...new Set(anomalies.map((item) => item.region))].sort((a, b) => a - b),
      counts: Object.fromEntries(
        PRIORITIES.map((priority) => [priority, anomalies.filter((item) => item.priority === priority).length]),
      ),
      highest: anomalies.reduce((top, item) => (item.anomalyScore > top.anomalyScore ? item : top)),
      tiers: PRIORITIES.flatMap((priority) => {
        const scores = anomalies.filter((item) => item.priority === priority).map((item) => item.anomalyScore);
        return scores.length ? [{ priority, min: Math.min(...scores), max: Math.max(...scores) }] : [];
      }),
    }),
    [anomalies],
  );
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("");
  const [sort, setSort] = useState<SortKey>("score");
  const [visible, setVisible] = useState<Priority[]>(DEFAULT_VISIBLE);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<number | null>(highest.id);
  const [focus, setFocus] = useState<{ anomaly: Anomaly } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const { items, hidden } = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = anomalies.filter(
      (item) =>
        (!region || item.region === Number(region)) &&
        (!term ||
          `${item.name} ${item.municipality} ${item.province} ${item.precinctNumber}`.toLowerCase().includes(term)),
    );
    const shown = matches.filter((item) => visible.includes(item.priority));
    shown.sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : sort === "gap" ? gapOf(b) - gapOf(a) : b.anomalyScore - a.anomalyScore,
    );
    return { items: shown, hidden: matches.length - shown.length };
  }, [anomalies, query, region, sort, visible]);

  const selected = selectedId === null ? null : (byId.get(selectedId) ?? null);
  const siblings = useMemo(
    () =>
      selected
        ? anomalies
            .filter((item) => item.lat === selected.lat && item.lng === selected.lng)
            .sort((a, b) => b.anomalyScore - a.anomalyScore)
        : [],
    [anomalies, selected],
  );

  const select = (id: number) => {
    setSelectedId(id);
    setSheetOpen(true);
  };
  const selectAndFly = (id: number) => {
    const anomaly = byId.get(id);
    if (anomaly) setFocus({ anomaly });
    select(id);
  };
  const close = () => {
    setSelectedId(null);
    setSheetOpen(false);
  };
  // Changing a filter returns the list to its first page.
  const filterBy = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setLimit(PAGE_SIZE);
  };

  return (
    <div className="flex h-screen flex-col max-[900px]:h-auto max-[900px]:min-h-screen">
      <header className="flex h-[72px] shrink-0 items-center gap-3.5 border-b border-border bg-white px-4 max-[900px]:h-auto max-[900px]:gap-2.5 max-[900px]:px-3 max-[900px]:py-2.5">
        <Image src={icon} alt="" width={40} height={40} className="shrink-0 max-[900px]:size-[34px]" />
        <div>
          <h1 className="text-[21px] font-bold leading-tight tracking-tight">Pagsusi</h1>
          <p className="text-[13.5px] leading-tight text-muted-foreground max-[900px]:hidden">
            Turnout anomalies in the 2025 Philippine Senate elections
          </p>
        </div>
        <span className="ml-auto whitespace-nowrap border-r border-border pr-4 text-[13px] text-muted-foreground max-[1000px]:hidden">
          COMELEC precinct results, May 2025
        </span>
        <div className="max-[1000px]:ml-auto">
          <Methodology tiers={tiers} />
        </div>
      </header>

      <main
        className="grid min-h-0 flex-1 grid-cols-[340px_minmax(0,1fr)_360px] grid-rows-[auto_minmax(0,1fr)] gap-4 p-4 max-[1180px]:grid-cols-[300px_minmax(0,1fr)_320px] max-[1180px]:gap-3 max-[1180px]:p-3 max-[900px]:flex max-[900px]:flex-col max-[900px]:gap-2 max-[900px]:p-2"
        onKeyDown={(event) => event.key === "Escape" && close()}
      >
        <div aria-label="Priority filters" className="col-span-3 flex flex-wrap items-center gap-2 max-[900px]:order-first max-[900px]:flex-nowrap max-[900px]:overflow-x-auto max-[900px]:[scrollbar-width:none]">
          {PRIORITIES.map((priority) => {
            const on = visible.includes(priority);
            return (
              <button
                type="button"
                key={priority}
                aria-pressed={on}
                onClick={() => filterBy(setVisible)(PRIORITIES.filter((p) => (p === priority ? !on : visible.includes(p))))}
                className={`flex shrink-0 items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-[13px] font-medium ${
                  on ? "bg-white" : "text-muted-foreground line-through"
                }`}
              >
                <span className={`size-[9px] rounded-full ${on ? "" : "opacity-30"}`} style={{ background: PRIORITY_COLORS[priority].solid }} />
                {priority}
                <b>{formatNumber(counts[priority])}</b>
              </button>
            );
          })}
          <span className="ml-1 text-xs text-muted-foreground max-[1180px]:hidden">Click a priority to show or hide it</span>
        </div>

        <AnomalyList
          items={items}
          limit={limit}
          selectedId={selectedId}
          query={query}
          region={region}
          regions={regions}
          sort={sort}
          filtered={Boolean(query || region) || visible.join() !== DEFAULT_VISIBLE.join()}
          hidden={query || region ? hidden : 0}
          onShowAll={() => filterBy(setVisible)(PRIORITIES)}
          onQuery={filterBy(setQuery)}
          onRegion={filterBy(setRegion)}
          onSort={filterBy(setSort)}
          onClear={() => {
            setQuery("");
            setRegion("");
            setVisible(DEFAULT_VISIBLE);
            setLimit(PAGE_SIZE);
          }}
          onMore={() => setLimit(limit + PAGE_SIZE)}
          onSelect={selectAndFly}
        />

        <section className="min-h-0 min-w-0 overflow-hidden rounded-xl border border-border bg-white max-[900px]:order-[-1] max-[900px]:h-[52vh] max-[900px]:flex-none">
          <MapDashboard data={items} selectedId={selectedId} focus={focus} onSelect={select} />
        </section>

        <DetailPanel anomaly={selected} siblings={siblings} open={sheetOpen} onSelect={select} onClose={close} />
      </main>
    </div>
  );
}
