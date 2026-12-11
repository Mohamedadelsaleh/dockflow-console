# Dockflow — port operations hub

Dockflow is a container terminal and vessel operations console. One screen shows the box you are tracking, its record, the live vessel view, yard performance and the route, in the visual language we build in: warm orange on paper white, Plus Jakarta Sans, soft cards and a quiet rail.

## What is on the screen

- **Track bar** — a single box search, `#DFDU 518204`, with the active container chip.
- **Headline block** — the console's own line, typed on the same beat as the panels around it.
- **Stat strip** — box integrity, reefer set point, yard dwell and the last survey date.
- **Container record** — type, tare, status, max payload and capacity for the box in view.
- **Container visual** — a real 3D box (three.js) built procedurally: corrugated sides, corner castings, door hardware and the Dockflow livery painted on the panel. Drag to turn, zoom controls to push in and pull back.
- **Performance overview** — on time, utilisation, turnaround and dwell for the terminal.
- **Route map** — the vessel's leg drawn over procedural terrain.
- **Recent containers** — the last four boxes through Rotterdam Maasvlakte, Antwerp Left Bank, Hamburg Waltershof and Le Havre Ocean.

## How it is built

- Next.js App Router, TypeScript, React 19.
- `three` for both scenes: `components/container3d.tsx` builds the box, `components/terrain3d.tsx` builds the terrain.
- The screen is a 22 second motion timeline: each panel resolves from wireframe to live as the timeline reaches it, and `?t=12.5` seeks to any point. `?shot=1` hides the transport bar for captures.
- Fonts: Plus Jakarta Sans, self-hosted through `next/font`.
- `npm run dev` for local work, `npm run build` for a production build.

## Palette

| Role | Value |
| --- | --- |
| Paper | `#F6F4F1` |
| Card | `#FFFFFF` |
| Ink | `#111113` |
| Accent | `#EF5711` |
| Accent deep | `#C7440C` |

Dockflow is our own product name and our own sample data. The box numbers, yards and figures are illustrative.

## Running it

```
npm install
node scripts/seed.mjs   # writes 48 boxes, 4 terminals, 1 voyage, 3 shifts
npm run dev
```

Needs `MONGODB_URI` and `MONGODB_DB` in `.env.local`. Every route reads from MongoDB on the server. Two server actions write to it: `setBoxState` on Containers and `advanceCall` on Route, and each one logs a row in the `events` collection.
