export type Priority = "Critical" | "High" | "Medium" | "Low";

export interface Anomaly {
  id: number;
  name: string;
  municipality: string;
  province: string;
  region: number;
  lat: number;
  lng: number;
  anomalyScore: number;
  priority: Priority;
  turnout: number;
  expected: number;
  residual: number;
  precinctNumber: number;
  spatialDevZScore: number;
  giStarZScore: number;
  registeredVoters: number;
  actualVoters: number;
  overVotes: number;
  underVotes: number;
}

export const PRIORITIES: Priority[] = ["Critical", "High", "Medium", "Low"];

export const PRIORITY_COLORS: Record<Priority, { solid: string; soft: string }> = {
  Critical: { solid: "#b91c1c", soft: "#fee2e2" },
  High: { solid: "#c2410c", soft: "#ffedd5" },
  Medium: { solid: "#a16207", soft: "#fef9c3" },
  Low: { solid: "#64748b", soft: "#f1f5f9" },
};

// The data stores regions as numbers; .5 marks a region numbered between two others.
export const REGION_NAMES: Record<number, string> = {
  0: "NCR",
  1: "Ilocos Region",
  1.5: "CAR (Cordillera)",
  2: "Cagayan Valley",
  3: "Central Luzon",
  4: "Calabarzon",
  4.5: "Mimaropa",
  5: "Bicol Region",
  6: "Western Visayas",
  6.5: "Negros Island Region",
  7: "Central Visayas",
  8: "Eastern Visayas",
  9: "Zamboanga Peninsula",
  10: "Northern Mindanao",
  11: "Davao Region",
  12: "Soccsksargen",
  13: "Caraga",
  14: "BARMM",
};

// Source names are all caps; show them in title case.
const toTitleCase = (value: string) =>
  value
    .toLowerCase()
    .replace(/(^|[\s(\-./])(\p{L})/gu, (_, start: string, letter: string) => start + letter.toUpperCase())
    .replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii)\b/g, (numeral) => numeral.toUpperCase())
    .replace(/ (Del|De|Of) /g, (word) => word.toLowerCase());

// Fetched at run time so the data file stays out of the JavaScript bundle.
export async function loadAnomalies(): Promise<Anomaly[]> {
  const response = await fetch("/data/data.json");
  if (!response.ok) throw new Error(`Data request failed: ${response.status}`);
  return ((await response.json()) as Anomaly[]).map((item) => ({
    ...item,
    name: toTitleCase(item.name),
    municipality: toTitleCase(item.municipality),
    province: toTitleCase(item.province),
  }));
}

/** Plain-language reasons, using the |z| >= 3 threshold given in the methodology. */
export function extraReasons(item: Anomaly): string[] {
  const reasons: string[] = [];
  if (Math.abs(item.spatialDevZScore) >= 3) reasons.push("It also differs sharply from nearby precincts.");
  if (Math.abs(item.giStarZScore) >= 3) reasons.push("It sits in a statistically unusual local cluster.");
  if (item.turnout === 0 || item.turnout >= 1) {
    reasons.push(`Recorded turnout is ${item.turnout === 0 ? "0%" : "100%"}, so check the source record first.`);
  }
  return reasons;
}

export const formatNumber = (value: number) => value.toLocaleString("en-US");
export const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;
