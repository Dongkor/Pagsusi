# Pagsusi

Explore turnout anomalies found in the 2025 Philippine Senate elections, by precinct, on a map.

A flag is a statistical deviation that merits review. It is not proof of irregularity.

## Data

The app reads `public/data/data.json`. The file is not in Git, so copy it there before running or deploying.

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Check

```bash
npm run lint
npm run build
```

## Map tiles

OpenStreetMap is the default ([tile usage policy](https://operations.osmfoundation.org/policies/tiles/)). Other styles come from OpenFreeMap and Esri World Imagery. Check Esri's terms before publishing.
