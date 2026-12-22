"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { PRIORITY_COLORS, type Priority } from "@/lib/anomalies";

export function Methodology({ tiers }: { tiers: { priority: Priority; min: number; max: number }[] }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" className="shrink-0 rounded-lg border border-border bg-white px-3.5 py-[7px] text-[13px] font-medium hover:bg-slate-50">
          Methodology
        </button>
      </SheetTrigger>
    <SheetContent side="bottom" className="h-[85vh] sm:h-[80vh] overflow-y-auto">
      <SheetHeader className="sr-only">
        <SheetTitle>Analysis Methodology</SheetTitle>
        <SheetDescription>
          Technical foundations and interpretation guidelines for electoral integrity assessment
        </SheetDescription>
      </SheetHeader>
      <section className="bg-white rounded-lg p-4 md:p-8">
        <h2 className="mb-2 text-2xl md:text-3xl font-bold tracking-tight">
          Analysis Methodology
        </h2>
        <p className="text-muted-foreground mb-6">
          Technical foundations and interpretation guidelines for electoral integrity assessment
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-8">
          {/* Data Sources */}
          <div className="rounded-lg border border-border p-5">
            <h3 className="mb-4 text-base font-semibold">
              Data Sources
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold mt-0.5">→</span>
                <span>COMELEC barangay-level results (May 2025) via web scraping</span>
              </li>
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold mt-0.5">→</span>
                <span>PSA official barangay shapefiles</span>
              </li>
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold mt-0.5">→</span>
                <span>Computed accessibility features</span>
              </li>
            </ul>
          </div>

          {/* ML Computation */}
          <div className="rounded-lg border border-border p-5">
            <h3 className="mb-4 text-base font-semibold">
              ML Computation
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2 items-baseline">
                <span className="text-muted-foreground font-bold text-sm">→</span>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-foreground">Feature Engineering:</span>
                  <span className="text-muted-foreground ml-1">Derived spatial metrics and clusters including turnout rates, Moran’s I, and Getis-Ord Gi*.</span>
                </div>
              </li>

              <li className="flex gap-2 items-baseline">
                <span className="text-muted-foreground font-bold text-sm">→</span>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-foreground">Accessibility Modeling:</span>
                  <span className="text-muted-foreground ml-1">Predicted turnout based on infrastructure and accessibility.</span>
                </div>
              </li>

              <li className="flex gap-2 items-baseline">
                <span className="text-muted-foreground font-bold text-sm">→</span>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-foreground">Anomaly Detection:</span>
                  <span className="text-muted-foreground ml-1">Applied Isolation Forest and Local Outlier Factor (LOF) for Multi-Dimensional Anomaly Detection</span>
                </div>
              </li>

              <li className="flex gap-2 items-baseline">
                <span className="text-muted-foreground font-bold text-sm">→</span>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-foreground">Prioritization:</span>
                  <span className="text-muted-foreground ml-1">Ranked precincts into 4 audit tiers (Critical, High, Medium, Low) by anomaly score.</span>
                </div>
              </li>

              <li className="flex gap-2 items-baseline">
                <span className="text-muted-foreground font-bold text-sm">→</span>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-foreground">Validation:</span>
                  <span className="text-muted-foreground ml-1">Multi-seed checks to ensure outlier stability.</span>
                </div>
              </li>
            </ul>
          </div>

          {/* Interpretation */}
          <div className="rounded-lg border border-border p-5">
            <h3 className="mb-4 text-base font-semibold">
              Interpretation
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold text-base">1</span>
                <div>
                  <span className="font-semibold text-foreground block">Anomaly Score</span>
                  <span className="text-xs">0-100 deviation index</span>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold text-base">2</span>
                <div>
                  <span className="font-semibold text-foreground block">Residual Sigma</span>
                  <span className="text-xs">Standard deviations from expected</span>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold text-base">3</span>
                <div>
                  <span className="font-semibold text-foreground block">Turnout Discrepancy</span>
                  <span className="text-xs">Actual Turnout Rate vs. Predicted Turnout Rate</span>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-muted-foreground font-bold text-base">4</span>
                <div>
                  <span className="font-semibold text-foreground block">Extreme Z-score Deviations (|Z| &gt; 3)</span>
                  <span className="text-xs">Statistical threshold flags</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <h3 className="mb-2 text-base font-semibold">Priority tiers in this dataset</h3>
        <ul className="mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {tiers.map(({ priority, min, max }) => (
            <li key={priority} className="flex items-center gap-2">
              <span className="size-[9px] rounded-full" style={{ background: PRIORITY_COLORS[priority].solid }} />
              <b>{priority}</b>
              <span className="text-muted-foreground">
                scores {min.toFixed(1)} to {max.toFixed(1)}
              </span>
            </li>
          ))}
        </ul>

        {/* Disclaimer */}
        <div className="rounded-lg bg-slate-100 p-5">
          <p className="text-sm text-foreground leading-relaxed">
            <strong>Disclaimer:</strong> This analysis is for investigative research purposes only. Flagged anomalies represent statistical deviations that warrant further investigation by appropriate authorities. Machine learning models are tools for hypothesis generation and pattern identification, not deterministic proof of irregularities. All interpretations must be considered within their full statistical context and verified through official channels.
          </p>
        </div>
      </section>
    </SheetContent>
    </Sheet>
  );
}
